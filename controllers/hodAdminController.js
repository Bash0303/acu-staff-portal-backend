const User = require('../models/User');
const Leave = require('../models/Leave');
const Event = require('../models/Event');
const Course = require('../models/Course');
const { sendEmail, EMAIL_TEMPLATES } = require('../utils/emailService'); // Add this

// @desc    Get HOD Admin Dashboard Statistics
// @route   GET /api/hod-admin/dashboard-stats
// @access  Private (HOD Admin)
const getHODDashboardStats = async (req, res) => {
  try {
    const department = req.admin.department;
    
    // Get staff count in department
    const staffCount = await User.countDocuments({ 
      department, 
      isApproved: true, 
      isActive: true 
    });
    
    // Get pending leave requests that need HOD approval
    const pendingLeaveRequests = await Leave.countDocuments({
      'staffId.department': department,
      approvedByHOD: false,
      status: 'pending'
    });
    
    // Get upcoming events for the department
    const upcomingEvents = await Event.countDocuments({
      $or: [
        { targetAudience: 'all' },
        { targetAudience: 'department', department }
      ],
      date: { $gte: new Date() },
      status: 'published'
    });

    res.json({
      success: true,
      data: {
        staffCount,
        pendingLeaveRequests,
        upcomingEvents
      }
    });
  } catch (error) {
    console.error('Error in getHODDashboardStats:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching HOD dashboard statistics'
    });
  }
};

// @desc    Get all staff in department
// @route   GET /api/hod-admin/staff
// @access  Private (HOD Admin)
const getHODStaff = async (req, res) => {
  try {
    const department = req.admin.department;
    
    const staff = await User.find({ 
      department, 
      isApproved: true, 
      isActive: true 
    })
    .select('title fullName email staffNumber position')
    .sort({ fullName: 1 });

    res.json({
      success: true,
      data: staff
    });
  } catch (error) {
    console.error('Error in getHODStaff:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching department staff'
    });
  }
};

// @desc    Get leave requests for HOD approval
// @route   GET /api/hod-admin/leave-requests
// @access  Private (HOD Admin)
const getHODLeaveRequests = async (req, res) => {
  try {
    const department = req.admin.department;
    
    console.log('Fetching leave requests for department:', department);
    
    // First get all leaves that belong to this department (remove status and approvedByHOD filters)
    const allLeaves = await Leave.find({
      // Remove the approvedByHOD and status filters to get all leaves
    }).populate('staffId', 'title fullName email staffNumber department position faculty');
    
    console.log('All leaves:', allLeaves.length);
    
    // Then filter by department and only show leaves that need HOD attention or were processed by this HOD
    const departmentLeaves = allLeaves.filter(leave => 
      leave.staffId && 
      leave.staffId.department === department &&
      // Show leaves that either need HOD approval or were already processed by HOD
      (leave.approvedByHOD === false || leave.status === 'approved' || leave.status === 'rejected')
    );
    
    console.log('Filtered by department:', departmentLeaves.length);
    
    res.json({
      success: true,
      data: departmentLeaves
    });
  } catch (error) {
    console.error('Error in getHODLeaveRequests:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching leave requests'
    });
  }
};// @desc    Approve leave request (HOD Admin)
// @route   PUT /api/hod-admin/leave-requests/:id/approve
// @access  Private (HOD Admin)
const approveHODLeaveRequest = async (req, res) => {
  try {
    const department = req.admin.department;

    const leaveRequest = await Leave.findById(req.params.id)
      .populate('staffId', 'department');

    if (!leaveRequest) {
      return res.status(404).json({
        success: false,
        message: 'Leave request not found'
      });
    }

    if (leaveRequest.staffId.department !== department) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to approve this leave request'
      });
    }

    leaveRequest.approvedByHOD = true;
    leaveRequest.status = 'approved'; // ✅ Add this
    await leaveRequest.save();

    res.json({
      success: true,
      message: 'Leave request approved successfully',
      data: leaveRequest
    });
  } catch (error) {
    console.error('Error in approveHODLeaveRequest:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while approving leave request'
    });
  }
};
// @desc    Reject leave request (HOD Admin)
// @route   PUT /api/hod-admin/leave-requests/:id/reject
// @access  Private (HOD Admin)
const rejectHODLeaveRequest = async (req, res) => {
  try {
    const department = req.admin.department;
    const { comments } = req.body;
    
    const leaveRequest = await Leave.findById(req.params.id)
      .populate('staffId', 'department');
    
    if (!leaveRequest) {
      return res.status(404).json({
        success: false,
        message: 'Leave request not found'
      });
    }
    
    if (leaveRequest.staffId.department !== department) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to reject this leave request'
      });
    }
    
    leaveRequest.status = 'rejected';
    leaveRequest.comments = comments || 'Rejected by HOD';
    await leaveRequest.save();
    
    res.json({
      success: true,
      message: 'Leave request rejected successfully',
      data: leaveRequest
    });
  } catch (error) {
    console.error('Error in rejectHODLeaveRequest:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while rejecting leave request'
    });
  }
};

// @desc    Apply for leave as HOD Admin
// @route   POST /api/hod-admin/apply-leave
// @access  Private (HOD Admin)
const applyHODAdminLeave = async (req, res) => {
  try {
    const { leaveType, reason, startDate, endDate } = req.body;
    const admin = req.admin;
    
    // Calculate leave days
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = Math.abs(end - start);
    const days = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
    
    // Create leave request with staffId as ObjectId
    const leaveRequest = await Leave.create({
      staffId: admin._id, // This should be the ObjectId
      leaveType,
      reason,
      startDate,
      endDate,
      days,
      approvedByHOD: true,
      approvedByDean: false,
      status: 'pending'
    });
    
    // Populate after creation for response
    await leaveRequest.populate('staffId', 'title fullName email faculty department');
    
    res.status(201).json({
      success: true,
      message: 'Leave application submitted successfully',
      data: leaveRequest
    });
  } catch (error) {
    console.error('Error in applyHODAdminLeave:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while submitting leave application'
    });
  }
};// @route   GET /api/hod-admin/events
// @access  Private (HOD Admin)
const getHODEvents = async (req, res) => {
  try {
    const department = req.admin.department;
    
    const events = await Event.find({
      $or: [
        { targetAudience: 'all' },
        { targetAudience: 'department', department }
      ]
    })
    .populate('createdBy', 'email')
    .sort({ createdAt: -1 });
    
    res.json({
      success: true,
      data: events
    });
  } catch (error) {
    console.error('Error in getHODEvents:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching events'
    });
  }
};

// @desc    Create department event
// @route   POST /api/hod-admin/events
// @access  Private (HOD Admin)
const createHODEvent = async (req, res) => {
  try {
    const { title, description, date, category } = req.body;
    const department = req.admin.department;
    
    const event = await Event.create({
      title,
      description,
      date,
      category,
      targetAudience: 'department',
      department,
      createdBy: req.admin._id
    });
    
    res.status(201).json({
      success: true,
      message: 'Event created successfully',
      data: event
    });
  } catch (error) {
    console.error('Error in createHODEvent:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while creating event'
    });
  }
};

// @desc    Delete department event
// @route   DELETE /api/hod-admin/events/:id
// @access  Private (HOD Admin)
const deleteHODEvent = async (req, res) => {
  try {
    const department = req.admin.department;
    
    const event = await Event.findOne({
      _id: req.params.id,
      department,
      targetAudience: 'department'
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
    console.error('Error in deleteHODEvent:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while deleting event'
    });
  }
};

// @desc    Get all courses
// @route   GET /api/hod-admin/courses
// @access  Private (HOD Admin)
const getHODCourses = async (req, res) => {
  try {
    const department = req.admin.department;
    
    const courses = await Course.find({ department })
      .select('courseCode courseTitle level courseUnit department allocatedTo')
      .populate('allocatedTo', 'title fullName')
      .sort({ courseCode: 1 });
    
    res.json({
      success: true,
      data: courses
    });
  } catch (error) {
    console.error('Error in getHODCourses:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching courses'
    });
  }
};

// @desc    Create new course
// @route   POST /api/hod-admin/courses
// @access  Private (HOD Admin)
const createHODCourse = async (req, res) => {
  try {
    const { courseCode, courseTitle, level, courseUnit } = req.body;
    const department = req.admin.department;
    
    // Check if course already exists
    const existingCourse = await Course.findOne({ 
      courseCode: courseCode.toUpperCase(), 
      department 
    });
    
    if (existingCourse) {
      return res.status(400).json({
        success: false,
        message: 'Course with this code already exists in your department'
      });
    }
    
    const course = await Course.create({
      courseCode: courseCode.toUpperCase(),
      courseTitle,
      level,
      courseUnit: parseInt(courseUnit),
      department
    });
    
    res.status(201).json({
      success: true,
      message: 'Course created successfully',
      data: course
    });
  } catch (error) {
    console.error('Error in createHODCourse:', error);
    
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'Course with this code already exists'
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Server error while creating course'
    });
  }
};

// @desc    Delete course
// @route   DELETE /api/hod-admin/courses/:id
// @access  Private (HOD Admin)
const deleteHODCourse = async (req, res) => {
  try {
    const department = req.admin.department;
    
    const course = await Course.findOne({
      _id: req.params.id,
      department
    });
    
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found or not authorized to delete'
      });
    }
    
    // Check if course is allocated to someone
    if (course.allocatedTo) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete course that is allocated to a staff member'
      });
    }
    
    await Course.findByIdAndDelete(req.params.id);
    
    res.json({
      success: true,
      message: 'Course deleted successfully'
    });
  } catch (error) {
    console.error('Error in deleteHODCourse:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while deleting course'
    });
  }
};

// @desc    Get course allocations
// @route   GET /api/hod-admin/course-allocations
// @access  Private (HOD Admin)
const getHODCourseAllocations = async (req, res) => {
  try {
    const department = req.admin.department;
    
    const allocations = await Course.find({ 
      department, 
      allocatedTo: { $exists: true, $ne: null } 
    })
      .select('courseCode courseTitle level courseUnit allocatedTo dateAllocated')
      .populate('allocatedTo', 'title fullName email staffNumber')
      .populate('allocatedBy', 'title fullName')
      .sort({ courseCode: 1 });
    
    res.json({
      success: true,
      data: allocations
    });
  } catch (error) {
    console.error('Error in getHODCourseAllocations:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching course allocations'
    });
  }
};

// @desc    Allocate course to staff
// @route   POST /api/hod-admin/course-allocations
// @access  Private (HOD Admin)
const createHODCourseAllocation = async (req, res) => {
  try {
    const { courseId, staffId } = req.body;
    const department = req.admin.department;
    
    // Check if course belongs to department
    const course = await Course.findOne({ _id: courseId, department });
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Course not found in your department'
      });
    }
    
    // Check if staff belongs to department
    const staff = await User.findOne({ 
      _id: staffId, 
      department, 
      isApproved: true,
      isActive: true 
    });
    
    if (!staff) {
      return res.status(404).json({
        success: false,
        message: 'Staff member not found in your department'
      });
    }
    
    // Check if course is already allocated
    if (course.allocatedTo) {
      return res.status(400).json({
        success: false,
        message: 'Course is already allocated to another staff member'
      });
    }
    
    // Update course with allocation
    course.allocatedTo = staffId;
    course.allocatedBy = req.admin._id;
    course.dateAllocated = new Date();
    await course.save();
    
    await course.populate('allocatedTo', 'title fullName email staffNumber');
    await course.populate('allocatedBy', 'title fullName');
    
    // Send course allocation email
    const emailParams = {
      to_email: staff.email,
      staff_name: `${staff.title} ${staff.fullName}`,
      course_code: course.courseCode,
      course_title: course.courseTitle,
      course_unit: course.courseUnit,
      level: course.level,
      date_allocated: new Date(course.dateAllocated).toLocaleDateString()
    };
    
    await sendEmail(EMAIL_TEMPLATES.COURSE_ALLOCATION, emailParams);
    
    res.status(201).json({
      success: true,
      message: 'Course allocated successfully',
      data: course
    });
  } catch (error) {
    console.error('Error in createHODCourseAllocation:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while allocating course'
    });
  }
};

// @desc    Get HOD admin profile
// @route   GET /api/hod-admin/profile
// @access  Private (HOD Admin)
const getHODAdminProfile = async (req, res) => {
  try {
    const admin = await User.findById(req.admin._id)
      .select('-password');
    
    res.json({
      success: true,
      data: admin
    });
  } catch (error) {
    console.error('Error in getHODAdminProfile:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching profile'
    });
  }
};

// @desc    Update HOD admin profile
// @route   PUT /api/hod-admin/profile
// @access  Private (HOD Admin)
const updateHODAdminProfile = async (req, res) => {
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
    console.error('Error in updateHODAdminProfile:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating profile'
    });
  }
};
// @desc    Get my leave applications
// @route   GET /api/hod-admin/my-leave-applications
// @access  Private (HOD Admin)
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
    console.error('Error fetching leave applications:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching leave applications'
    });
  }
};

module.exports = {
  getHODDashboardStats,
  getHODStaff,
  getHODLeaveRequests,
  approveHODLeaveRequest,
  rejectHODLeaveRequest,
  applyHODAdminLeave,
  getHODEvents,
  createHODEvent,
  deleteHODEvent,
  getHODCourses,
  createHODCourse,
  deleteHODCourse,
  getHODCourseAllocations,
  createHODCourseAllocation,
  getHODAdminProfile,
  updateHODAdminProfile, 
  getMyLeaveApplications
  
};