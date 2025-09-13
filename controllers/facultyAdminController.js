const User = require('../models/User');
const Leave = require('../models/Leave');
const Event = require('../models/Event');
const Faculty = require('../models/Faculty');

// @desc    Get Faculty Admin Dashboard Statistics
// @route   GET /api/faculty-admin/dashboard-stats
// @access  Private (Faculty Admin)
const getFacultyDashboardStats = async (req, res) => {
  try {
    const faculty = req.admin.faculty;
    
    // Get staff count in faculty
    const staffCount = await User.countDocuments({ 
      faculty, 
      isApproved: true, 
      isActive: true 
    });
    
    // Get pending leave requests that need faculty admin approval
    const pendingLeaveRequests = await Leave.countDocuments({
      'staffId.faculty': faculty,
      approvedByHOD: true,
      approvedByDean: false,
      status: 'pending'
    });
    
    // Get upcoming events for the faculty
    const upcomingEvents = await Event.countDocuments({
      $or: [
        { targetAudience: 'all' },
        { faculty, targetAudience: 'faculty' }
      ],
      date: { $gte: new Date() },
      status: 'published'
    });
    
    // Get departments in faculty
    const facultyData = await Faculty.findOne({ name: faculty });
    const departmentCount = facultyData ? facultyData.departments.length : 0;

    res.json({
      success: true,
      data: {
        staffCount,
        pendingLeaveRequests,
        upcomingEvents,
        departmentCount
      }
    });
  } catch (error) {
    console.error('Error in getFacultyDashboardStats:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching faculty dashboard statistics'
    });
  }
};

// @desc    Get all staff in faculty
// @route   GET /api/faculty-admin/staff
// @access  Private (Faculty Admin)
const getFacultyStaff = async (req, res) => {
  try {
    const faculty = req.admin.faculty;
    const { department, search } = req.query;
    
    let query = { 
      faculty, 
      isApproved: true, 
      isActive: true 
    };
    
    if (department && department !== 'all') {
      query.department = department;
    }
    
    if (search) {
      query.$or = [
        { fullName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { staffNumber: { $regex: search, $options: 'i' } }
      ];
    }

    const staff = await User.find(query)
      .select('title fullName email staffNumber department position')
      .sort({ fullName: 1 });

    res.json({
      success: true,
      data: staff
    });
  } catch (error) {
    console.error('Error in getFacultyStaff:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching faculty staff'
    });
  }
};

// @desc    Update staff information
// @route   PUT /api/faculty-admin/staff/:id
// @access  Private (Faculty Admin)
const updateStaff = async (req, res) => {
  try {
    const { phoneNumber, position } = req.body;
    const faculty = req.admin.faculty;
    
    const staff = await User.findOne({
      _id: req.params.id,
      faculty,
      isApproved: true,
      isActive: true
    });
    
    if (!staff) {
      return res.status(404).json({
        success: false,
        message: 'Staff member not found in your faculty'
      });
    }
    
    if (phoneNumber) staff.phoneNumber = phoneNumber;
    if (position) staff.position = position;
    
    await staff.save();
    
    res.json({
      success: true,
      message: 'Staff information updated successfully',
      data: {
        _id: staff._id,
        fullName: staff.fullName,
        email: staff.email,
        phoneNumber: staff.phoneNumber,
        position: staff.position
      }
    });
  } catch (error) {
    console.error('Error in updateStaff:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating staff information'
    });
  }
};

// @desc    Get leave requests for faculty approval
// @route   GET /api/faculty-admin/leave-requests
// @access  Private (Faculty Admin)
const getFacultyLeaveRequests = async (req, res) => {
  try {
    const faculty = req.admin.faculty;
    
    console.log('Fetching leave requests for faculty:', faculty);
    
    // First get all HOD-approved leaves (remove status filter)
    const allLeaves = await Leave.find({
      approvedByHOD: true,
      approvedByDean: false
      // Remove the status filter to get all leaves
    }).populate('staffId', 'title fullName email faculty department position');
    
    console.log('All HOD-approved leaves:', allLeaves.length);
    
    // Then filter by faculty
    const facultyLeaves = allLeaves.filter(leave => 
      leave.staffId && leave.staffId.faculty === faculty
    );
    
    console.log('Filtered by faculty:', facultyLeaves.length);
    
    res.json({
      success: true,
      data: facultyLeaves
    });
  } catch (error) {
    console.error('Error in getFacultyLeaveRequests:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching leave requests'
    });
  }
};// @desc    Approve leave request (Faculty Admin)
// @route   PUT /api/faculty-admin/leave-requests/:id/approve
// @access  Private (Faculty Admin)
const approveFacultyLeaveRequest = async (req, res) => {
  try {
    const faculty = req.admin.faculty;
    
    const leaveRequest = await Leave.findById(req.params.id)
      .populate('staffId', 'faculty');
    
    if (!leaveRequest) {
      return res.status(404).json({
        success: false,
        message: 'Leave request not found'
      });
    }
    
    if (leaveRequest.staffId.faculty !== faculty) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to approve this leave request'
      });
    }
    
    if (!leaveRequest.approvedByHOD) {
      return res.status(400).json({
        success: false,
        message: 'Leave request must be approved by HOD first'
      });
    }
    
    leaveRequest.approvedByDean = true;
    await leaveRequest.save();
    
    res.json({
      success: true,
      message: 'Leave request approved successfully',
      data: leaveRequest
    });
  } catch (error) {
    console.error('Error in approveFacultyLeaveRequest:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while approving leave request'
    });
  }
};

// @desc    Reject leave request (Faculty Admin)
// @route   PUT /api/faculty-admin/leave-requests/:id/reject
// @access  Private (Faculty Admin)
const rejectFacultyLeaveRequest = async (req, res) => {
  try {
    const faculty = req.admin.faculty;
    const { comments } = req.body;
    
    const leaveRequest = await Leave.findById(req.params.id)
      .populate('staffId', 'faculty');
    
    if (!leaveRequest) {
      return res.status(404).json({
        success: false,
        message: 'Leave request not found'
      });
    }
    
    if (leaveRequest.staffId.faculty !== faculty) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to reject this leave request'
      });
    }
    
    leaveRequest.status = 'rejected';
    leaveRequest.comments = comments || 'Rejected by Faculty Dean';
    await leaveRequest.save();
    
    res.json({
      success: true,
      message: 'Leave request rejected successfully',
      data: leaveRequest
    });
  } catch (error) {
    console.error('Error in rejectFacultyLeaveRequest:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while rejecting leave request'
    });
  }
};

// @desc    Apply for leave as Faculty Admin
// @route   POST /api/faculty-admin/apply-leave
// @access  Private (Faculty Admin)
const applyFacultyAdminLeave = async (req, res) => {
  try {
    const { leaveType, reason, startDate, endDate } = req.body;
    
    // Calculate leave days
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = Math.abs(end - start);
    const days = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
    
    const leaveRequest = await Leave.create({
      staffId: req.admin._id,
      leaveType,
      reason,
      startDate,
      endDate,
      days,
      approvedByHOD: true, // Faculty admin doesn't need HOD approval
      approvedByDean: true, // Faculty admin doesn't need Dean approval
      status: 'pending' // Will be approved by General Admin
    });
    
    await leaveRequest.populate('staffId', 'title fullName email faculty department');
    
    res.status(201).json({
      success: true,
      message: 'Leave application submitted successfully',
      data: leaveRequest
    });
  } catch (error) {
    console.error('Error in applyFacultyAdminLeave:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while submitting leave application'
    });
  }
};

// @desc    Get faculty events
// @route   GET /api/faculty-admin/events
// @access  Private (Faculty Admin)
const getFacultyEvents = async (req, res) => {
  try {
    const faculty = req.admin.faculty;
    
    const events = await Event.find({
      $or: [
        { targetAudience: 'all' },
        { faculty, targetAudience: 'faculty' }
      ]
    })
    .populate('createdBy', 'email')
    .sort({ createdAt: -1 });
    
    res.json({
      success: true,
      data: events
    });
  } catch (error) {
    console.error('Error in getFacultyEvents:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching events'
    });
  }
};

// @desc    Create faculty event
// @route   POST /api/faculty-admin/events
// @access  Private (Faculty Admin)
const createFacultyEvent = async (req, res) => {
  try {
    const { title, description, date, category } = req.body;
    const faculty = req.admin.faculty;
    
    const event = await Event.create({
      title,
      description,
      date,
      category,
      targetAudience: 'faculty',
      faculty,
      createdBy: req.admin._id
    });
    
    res.status(201).json({
      success: true,
      message: 'Event created successfully',
      data: event
    });
  } catch (error) {
    console.error('Error in createFacultyEvent:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while creating event'
    });
  }
};

// @desc    Delete faculty event
// @route   DELETE /api/faculty-admin/events/:id
// @access  Private (Faculty Admin)
const deleteFacultyEvent = async (req, res) => {
  try {
    const faculty = req.admin.faculty;
    
    const event = await Event.findOne({
      _id: req.params.id,
      faculty,
      targetAudience: 'faculty'
    });
    
    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found or not authorized to delete'
      });
    }
    
    await Event.findByIdAndDelete(req.params.id);
    
    res.json({
      success: true,
      message: 'Event deleted successfully'
    });
  } catch (error) {
    console.error('Error in deleteFacultyEvent:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while deleting event'
    });
  }
};

// @desc    Get faculty admin profile
// @route   GET /api/faculty-admin/profile
// @access  Private (Faculty Admin)
const getFacultyAdminProfile = async (req, res) => {
  try {
    const admin = await User.findById(req.admin._id)
      .select('-password');
    
    res.json({
      success: true,
      data: admin
    });
  } catch (error) {
    console.error('Error in getFacultyAdminProfile:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching profile'
    });
  }
};

// @desc    Update faculty admin profile
// @route   PUT /api/faculty-admin/profile
// @access  Private (Faculty Admin)
const updateFacultyAdminProfile = async (req, res) => {
  try {
    const { phoneNumber, address } = req.body;
    
    const admin = await User.findById(req.admin._id);
    
    if (phoneNumber) admin.phoneNumber = phoneNumber;
    if (address) admin.address = address;
    
    await admin.save();
    
    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: {
        _id: admin._id,
        fullName: admin.fullName,
        email: admin.email,
        phoneNumber: admin.phoneNumber,
        address: admin.address
      }
    });
  } catch (error) {
    console.error('Error in updateFacultyAdminProfile:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating profile'
    });
  }
};
const getMyLeaveApplications = async (req, res) => {
  try {
    const leaveApplications = await Leave.find({ 
      staffId: req.admin._id 
    }).sort({ createdAt: -1 });

    res.json({
      success: true,
      data: leaveApplications
    });
  } catch (error) {
    console.error('Error in getMyLeaveApplications:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching leave applications'
    });
  }
};

module.exports = {
  getFacultyDashboardStats,
  getFacultyStaff,
  updateStaff,
  getFacultyLeaveRequests,
  approveFacultyLeaveRequest,
  rejectFacultyLeaveRequest,
  applyFacultyAdminLeave,
  getFacultyEvents,
  createFacultyEvent,
  deleteFacultyEvent,
  getFacultyAdminProfile,
  updateFacultyAdminProfile, 
  getMyLeaveApplications
};