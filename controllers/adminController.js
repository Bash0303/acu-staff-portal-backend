
const User = require('../models/User');
const Leave = require('../models/Leave');
const Event = require('../models/Event');
const Faculty = require('../models/Faculty');
const ApprovalRequest = require('../models/ApprovalRequest');
const { sendEmail, EMAIL_TEMPLATES } = require('../utils/emailService'); // Add this


// ========================================================
// OLD DASHBOARD / EVENTS / FACULTY / STAFF / LEAVE ROUTES
// ========================================================

// @desc    Get dashboard statistics
// @route   GET /api/admin/dashboard-stats
// @access  Private (General Admin)
const getDashboardStats = async (req, res) => {
  try {
    console.log('Fetching dashboard statistics...');
    
    let totalStaff = 0;
    let pendingLeaveRequests = 0;
    let newRegistrations = 0;
    let upcomingEvents = 0;

    try {
      totalStaff = await User.countDocuments({ 
        isApproved: true, 
        isActive: true 
      });
    } catch (error) {
      console.log('User model not available, using default');
      totalStaff = 245;
    }

    try {
      pendingLeaveRequests = await Leave.countDocuments({ 
        status: 'pending',
        approvedByHOD: true,
        approvedByDean: true
      });
    } catch (error) {
      console.log('Leave model not available, using default');
      pendingLeaveRequests = 18;
    }

    try {
      const oneWeekAgo = new Date();
      oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
      newRegistrations = await User.countDocuments({ 
        createdAt: { $gte: oneWeekAgo },
        isApproved: true
      });
    } catch (error) {
      console.log('Error counting new registrations, using default');
      newRegistrations = 7;
    }

    try {
      upcomingEvents = await Event.countDocuments({
        date: { $gte: new Date() },
        status: 'published'
      });
    } catch (error) {
      console.log('Event model not available, using default');
      upcomingEvents = 5;
    }

    res.json({
      success: true,
      data: {
        totalStaff,
        pendingLeaveRequests,
        newRegistrations,
        upcomingEvents
      }
    });
  } catch (error) {
    console.error('Unexpected error in getDashboardStats:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching dashboard statistics',
      error: error.message
    });
  }
};

// @desc    Get all events
// @route   GET /api/admin/events
// @access  Private (General Admin)
const getEvents = async (req, res) => {
  try {
    console.log('Fetching events...');
    
    const events = await Event.find()
      .populate('createdBy', 'email')
      .sort({ createdAt: -1 });

    console.log('Events found:', events.length);
    
    res.json({
      success: true,
      count: events.length,
      data: events
    });
  } catch (error) {
    console.error('Error fetching events:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching events'
    });
  }
};

// @desc    Create new event
// @route   POST /api/admin/events
// @access  Private (General Admin)
const createEvent = async (req, res) => {
  try {
    console.log('Creating event with data:', req.body);
    
    const { title, description, date, category, targetAudience, faculty, department } = req.body;

    // Validate required fields
    if (!title || !description || !date || !category) {
      return res.status(400).json({
        success: false,
        message: 'Title, description, date, and category are required'
      });
    }

    const event = await Event.create({
      title,
      description,
      date,
      category,
      targetAudience: targetAudience || 'all',
      faculty,
      department,
      createdBy: req.admin._id
    });

    console.log('Event created successfully:', event._id);
    
    // Send event notification to all staff
    if (targetAudience === 'all') {
      const allStaff = await User.find({ isApproved: true, isActive: true }).select('email');
      
      for (const staff of allStaff) {
        const emailParams = {
          to_email: staff.email,
          event_title: title,
          event_date: new Date(date).toLocaleDateString(),
          event_description: description
        };
        
        await sendEmail(EMAIL_TEMPLATES.EVENT_NOTIFICATION, emailParams);
      }
    }
    
    res.status(201).json({
      success: true,
      message: 'Event created successfully',
      data: event
    });
  } catch (error) {
    console.error('Error creating event:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while creating event',
      error: error.message
    });
  }
};

// @desc    Delete event
// @route   DELETE /api/admin/events/:id
// @access  Private (General Admin)
const deleteEvent = async (req, res) => {
  try {
    console.log('Deleting event:', req.params.id);
    
    const event = await Event.findByIdAndDelete(req.params.id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found'
      });
    }

    console.log('Event deleted successfully:', req.params.id);
    
    res.json({
      success: true,
      message: 'Event deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting event:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while deleting event'
    });
  }
};

// @desc    Get all faculties
// @route   GET /api/admin/faculties
// @access  Private (General Admin)
const getFaculties = async (req, res) => {
  try {
    console.log('Fetching all faculties...');
    
    const faculties = await Faculty.find().sort({ name: 1 });
    console.log('Faculties found:', faculties.length);
    
    res.json({
      success: true,
      count: faculties.length,
      data: faculties
    });
  } catch (error) {
    console.error('Error fetching faculties:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching faculties'
    });
  }
};

// @desc    Create new faculty
// @route   POST /api/admin/faculties
// @access  Private (General Admin)
const createFaculty = async (req, res) => {
  try {
    const { name, departments, dean } = req.body;

    const faculty = await Faculty.create({
      name,
      departments: departments.split(',').map(dept => dept.trim()),
      dean
    });

    res.status(201).json({
      success: true,
      message: 'Faculty created successfully',
      data: faculty
    });
  } catch (error) {
    console.error('Error creating faculty:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while creating faculty'
    });
  }
};

// @desc    Add department to faculty
// @route   PUT /api/admin/faculties/:id/departments
// @access  Private (General Admin)
const addDepartment = async (req, res) => {
  try {
    const { departmentName } = req.body;

    const faculty = await Faculty.findById(req.params.id);

    if (!faculty) {
      return res.status(404).json({
        success: false,
        message: 'Faculty not found'
      });
    }

    faculty.departments.push(departmentName);
    await faculty.save();

    res.json({
      success: true,
      message: 'Department added successfully',
      data: faculty
    });
  } catch (error) {
    console.error('Error adding department:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while adding department'
    });
  }
};

// @desc    Get staff statistics by faculty
// @route   GET /api/admin/staff-statistics
// @access  Private (General Admin)
const getStaffStatistics = async (req, res) => {
  try {
    console.log('Fetching staff statistics...');
    
    const faculties = await Faculty.find({ status: 'active' });
    console.log('Faculties found:', faculties.length);
    
    if (faculties.length === 0) {
      return res.json({
        success: true,
        data: [],
        message: 'No faculties found in database'
      });
    }

    const stats = [];
    let totalStaff = 0;

    // Get all approved staff members
    const allStaff = await User.find({ 
      isApproved: true, 
      isActive: true 
    }).select('faculty');
    
    totalStaff = allStaff.length;
    console.log('Total approved staff:', totalStaff);

    for (const faculty of faculties) {
      // Use case-insensitive matching for faculty names
      const staffCount = allStaff.filter(user => 
        user.faculty && user.faculty.toLowerCase() === faculty.name.toLowerCase()
      ).length;

      console.log(`Staff count for ${faculty.name}: ${staffCount}`);

      stats.push({
        name: faculty.name,
        staff: staffCount,
        departments: faculty.departments.length
      });
    }

    const statsWithPercentage = stats.map(stat => ({
      ...stat,
      percentage: totalStaff > 0 ? ((stat.staff / totalStaff) * 100).toFixed(1) : '0.0'
    }));

    console.log('Final statistics:', statsWithPercentage);

    res.json({
      success: true,
      data: statsWithPercentage,
      totalStaff
    });
  } catch (error) {
    console.error('Error fetching staff statistics:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching staff statistics',
      error: error.message
    });
  }
};

const getAllStaff = async (req, res) => {
  try {
    const { status, search } = req.query;
    
    let query = { isApproved: true };
    
    // Only filter by isActive if we're not filtering by specific status
    if (!status || status === 'all') {
      query.isActive = true;
    }
    
    if (status && status !== 'all') {
      query.status = status;
    }
    
    if (search) {
      query.$or = [
        { fullName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { faculty: { $regex: search, $options: 'i' } },
        { department: { $regex: search, $options: 'i' } }
      ];
    }

    const staff = await User.find(query)
      .select('title fullName email faculty department position status')
      .sort({ fullName: 1 });

    res.json({
      success: true,
      data: staff
    });
  } catch (error) {
    console.error('Error fetching staff:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching staff'
    });
  }
};// @desc    Get leave requests for approval
// @route   GET /api/admin/leave-requests
// @access  Private (General Admin)
const getLeaveRequests = async (req, res) => {
  try {
    const leaveRequests = await Leave.find({
      approvedByHOD: true,
      approvedByDean: true,
      // Remove the status filter to get all leave requests
    }).populate('staffId', 'title fullName email faculty department position');

    res.json({
      success: true,
      data: leaveRequests
    });
  } catch (error) {
    console.error('Error fetching leave requests:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching leave requests'
    });
  }
};
// @desc    Approve leave request
// @route   PUT /api/admin/leave-requests/:id/approve
// @access  Private (General Admin)
const approveLeaveRequest = async (req, res) => {
  try {
    const leaveRequest = await Leave.findById(req.params.id)
      .populate('staffId', 'title fullName email');

    if (!leaveRequest) {
      return res.status(404).json({
        success: false,
        message: 'Leave request not found'
      });
    }

    leaveRequest.status = 'approved';
    await leaveRequest.save();

    // Send approval email
    const emailParams = {
      to_email: leaveRequest.staffId.email,
      staff_name: `${leaveRequest.staffId.title} ${leaveRequest.staffId.fullName}`,
      status: 'approved',
      leave_type: leaveRequest.leaveType,
      start_date: new Date(leaveRequest.startDate).toLocaleDateString(),
      end_date: new Date(leaveRequest.endDate).toLocaleDateString()
    };

    await sendEmail(EMAIL_TEMPLATES.LEAVE_APPROVAL, emailParams);

    res.json({
      success: true,
      message: 'Leave request approved successfully',
      data: leaveRequest
    });
  } catch (error) {
    console.error('Error approving leave request:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while approving leave request'
    });
  }
};
// @desc    Reject leave request
// @route   PUT /api/admin/leave-requests/:id/reject
// @access  Private (General Admin)
const rejectLeaveRequest = async (req, res) => {
  try {
    const leaveRequest = await Leave.findById(req.params.id)
      .populate('staffId', 'title fullName email');

    if (!leaveRequest) {
      return res.status(404).json({
        success: false,
        message: 'Leave request not found'
      });
    }

    leaveRequest.status = 'rejected';
    await leaveRequest.save();

    // Send rejection email
    const emailParams = {
      to_email: leaveRequest.staffId.email,
      staff_name: `${leaveRequest.staffId.title} ${leaveRequest.staffId.fullName}`,
      status: 'rejected',
      leave_type: leaveRequest.leaveType,
      start_date: new Date(leaveRequest.startDate).toLocaleDateString(),
      end_date: new Date(leaveRequest.endDate).toLocaleDateString()
    };

    await sendEmail(EMAIL_TEMPLATES.LEAVE_APPROVAL, emailParams);

    res.json({
      success: true,
      message: 'Leave request rejected successfully',
      data: leaveRequest
    });
  } catch (error) {
    console.error('Error rejecting leave request:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while rejecting leave request'
    });
  }
};


const getPendingApprovals = async (req, res) => {
  try {
    console.log('Fetching approval requests...');
    
    // Get pending approval requests for admin roles
    const approvalRequests = await ApprovalRequest.find({ 
      status: 'pending' 
    }).populate('staffId', 'title fullName email staffNumber faculty department position rank');

    // Get all staff waiting for approval (including regular staff)
    const pendingStaff = await User.find({ 
      isApproved: false,
      isActive: true,
      // Exclude staff who already have pending admin requests
      _id: { $nin: approvalRequests.map(req => req.staffId._id) }
    }).select('title fullName email staffNumber faculty department position rank createdAt');

    // Combine both arrays
    const allPendingRequests = [
      ...approvalRequests.map(req => ({
        _id: req._id,
        type: 'admin_request',
        staffId: req.staffId,
        requestedAdminType: req.requestedAdminType,
        faculty: req.faculty,
        department: req.department,
        status: req.status,
        createdAt: req.createdAt
      })),
      ...pendingStaff.map(staff => ({
        _id: staff._id,
        type: 'staff_registration',
        staffId: staff,
        requestedAdminType: null,
        faculty: staff.faculty,
        department: staff.department,
        status: 'pending',
        createdAt: staff.createdAt
      }))
    ];

    console.log(`Found ${allPendingRequests.length} pending requests`);
    
    res.json({
      success: true,
      count: allPendingRequests.length,
      data: allPendingRequests
    });
  } catch (error) {
    console.error('Error in getPendingApprovals:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching approval requests',
      error: error.message
    });
  }
};

// @desc    Get all approved admins
// @route   GET /api/admin/approved-admins
// @access  Private (General Admin)
const getApprovedAdmins = async (req, res) => {
  try {
    // Get approved admin requests
    const approvedRequests = await ApprovalRequest.find({ 
      status: 'approved',
      isActive: true
    }).populate('staffId', 'title fullName email staffNumber faculty department position rank adminTenureEnd')
      .populate('reviewedBy', 'email');
    
    // Also get all users who are currently active admins
    const activeAdmins = await User.find({
      isAdmin: true,
      isActiveAdmin: true,
      isApproved: true
    }).select('title fullName email staffNumber faculty department position rank adminType adminTenureEnd');
    
    // Combine both sources to ensure we get all admins
    const allAdmins = [
      ...approvedRequests.map(req => ({
        _id: req._id,
        staffId: req.staffId,
        requestedAdminType: req.requestedAdminType,
        faculty: req.faculty,
        department: req.department,
        status: req.status,
        reviewedBy: req.reviewedBy,
        reviewDate: req.reviewDate,
        comments: req.comments,
        isActive: req.isActive,
        createdAt: req.createdAt
      })),
      // Add users who are admins but might not be in ApprovalRequest
      ...activeAdmins.filter(admin => 
        !approvedRequests.some(req => req.staffId._id.toString() === admin._id.toString())
      ).map(admin => ({
        _id: admin._id,
        staffId: admin,
        requestedAdminType: admin.adminType,
        faculty: admin.faculty,
        department: admin.department,
        status: 'approved',
        reviewedBy: null,
        reviewDate: admin.createdAt,
        comments: 'Auto-approved during migration',
        isActive: admin.isActiveAdmin,
        createdAt: admin.createdAt
      }))
    ];

    res.json({
      success: true,
      count: allAdmins.length,
      data: allAdmins
    });
  } catch (error) {
    console.error('Error in getApprovedAdmins:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching approved admins',
      error: error.message
    });
  }
};

// @desc    Approve a staff member (admin request or regular staff)
// @route   PUT /api/admin/approve-staff/:id
// @access  Private (General Admin)
const approveStaff = async (req, res) => {
  try {
    const { id } = req.params;
    const comments = req.body?.comments || '';

    if (!req.admin) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized to perform this action'
      });
    }

    let approvalRequest = await ApprovalRequest.findById(id).populate('staffId');

    if (approvalRequest) {
      // This is an admin approval request
      if (approvalRequest.requestedAdminType === 'faculty' && !approvalRequest.faculty) {
        if (approvalRequest.staffId && approvalRequest.staffId.faculty) {
          approvalRequest.faculty = approvalRequest.staffId.faculty;
          await approvalRequest.save();
        } else {
          return res.status(400).json({
            success: false,
            message: 'Faculty field is required for Dean approval'
          });
        }
      }

      if (approvalRequest.requestedAdminType === 'hod' && !approvalRequest.department) {
        if (approvalRequest.staffId && approvalRequest.staffId.department) {
          approvalRequest.department = approvalRequest.staffId.department;
          await approvalRequest.save();
        } else {
          return res.status(400).json({
            success: false,
            message: 'Department field is required for HOD approval'
          });
        }
      }

      // Check for duplicate active admins
      if (approvalRequest.requestedAdminType === 'faculty') {
        const existingDean = await User.findOne({
          faculty: approvalRequest.faculty,
          adminType: 'faculty',
          isActiveAdmin: true,
          _id: { $ne: approvalRequest.staffId._id }
        });

        if (existingDean) {
          return res.status(400).json({
            success: false,
            message: `There is already an active Dean for ${approvalRequest.faculty} faculty`
          });
        }
      }

      if (approvalRequest.requestedAdminType === 'hod') {
        const existingHOD = await User.findOne({
          department: approvalRequest.department,
          adminType: 'hod',
          isActiveAdmin: true,
          _id: { $ne: approvalRequest.staffId._id }
        });

        if (existingHOD) {
          return res.status(400).json({
            success: false,
            message: `There is already an active HOD for ${approvalRequest.department} department`
          });
        }
      }

      const staffMember = await User.findById(approvalRequest.staffId._id);
      if (!staffMember) {
        return res.status(404).json({
          success: false,
          message: 'Staff member not found'
        });
      }

      // ✅ CRITICAL FIX: Update staff member to admin status
      staffMember.isApproved = true;
      staffMember.isAdmin = true;
      staffMember.adminType = approvalRequest.requestedAdminType;
      staffMember.isActiveAdmin = true;
      staffMember.adminTenureEnd = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000); // 1 year tenure

      await staffMember.save();

      // Update the approval request
      approvalRequest.status = 'approved';
      approvalRequest.reviewedBy = req.admin._id;
      approvalRequest.reviewDate = new Date();
      approvalRequest.comments = comments;
      approvalRequest.isActive = true;
      await approvalRequest.save();

      // Send registration approval email
      const emailParams = {
        to_email: staffMember.email,
        staff_name: `${staffMember.title} ${staffMember.fullName}`,
        staff_number: staffMember.staffNumber
      };

      await sendEmail(EMAIL_TEMPLATES.REGISTRATION_APPROVAL, emailParams);

      return res.json({
        success: true,
        message: 'Staff member approved as admin successfully',
        data: {
          staffMember: {
            _id: staffMember._id,
            fullName: staffMember.fullName,
            email: staffMember.email,
            staffNumber: staffMember.staffNumber,
            faculty: staffMember.faculty,
            department: staffMember.department,
            adminType: staffMember.adminType
          },
          approvalRequest: {
            _id: approvalRequest._id,
            status: approvalRequest.status
          }
        }
      });
    } else {
      // This is a regular staff registration approval
      const staffMember = await User.findById(id);

      if (!staffMember) {
        return res.status(404).json({
          success: false,
          message: 'Staff member not found'
        });
      }

      if (staffMember.isApproved) {
        return res.status(400).json({
          success: false,
          message: 'Staff member is already approved'
        });
      }

      // ✅ Regular staff approval (not admin)
      staffMember.isApproved = true;
      await staffMember.save();

      // Send registration approval email
      const emailParams = {
        to_email: staffMember.email,
        staff_name: `${staffMember.title} ${staffMember.fullName}`,
        staff_number: staffMember.staffNumber
      };

      await sendEmail(EMAIL_TEMPLATES.REGISTRATION_APPROVAL, emailParams);

      return res.json({
        success: true,
        message: 'Staff registration approved successfully',
        data: {
          staffMember: {
            _id: staffMember._id,
            fullName: staffMember.fullName,
            email: staffMember.email,
            staffNumber: staffMember.staffNumber,
            faculty: staffMember.faculty,
            department: staffMember.department
          }
        }
      });
    }
  } catch (error) {
    console.error('Error in approveStaff:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while approving staff',
      error: error.message
    });
  }
};
// @desc    Deactivate an admin
// @route   PUT /api/admin/deactivate-admin/:id
// @access  Private (General Admin)
const deactivateAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    const comments = req.body?.comments || '';

    if (!req.admin) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized to perform this action'
      });
    }

    const approvalRequest = await ApprovalRequest.findById(id).populate('staffId');

    if (!approvalRequest) {
      return res.status(404).json({
        success: false,
        message: 'Admin record not found'
      });
    }

    if (approvalRequest.status !== 'approved') {
      return res.status(400).json({
        success: false,
        message: 'This admin is not currently active'
      });
    }

    const staffMember = await User.findById(approvalRequest.staffId._id);
    if (!staffMember) {
      return res.status(404).json({
        success: false,
        message: 'Staff member not found'
      });
    }

    staffMember.isActiveAdmin = false;
    staffMember.adminType = '';
    await staffMember.save();

    approvalRequest.status = 'deactivated';
    approvalRequest.isActive = false;
    approvalRequest.comments = comments || `Deactivated: ${comments || 'Tenure expired'}`;
    await approvalRequest.save();

    res.json({
      success: true,
      message: 'Admin deactivated successfully',
      data: {
        staffMember: {
          _id: staffMember._id,
          fullName: staffMember.fullName,
          email: staffMember.email
        }
      }
    });
  } catch (error) {
    console.error('Error in deactivateAdmin:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while deactivating admin',
      error: error.message
    });
  }
};

// @desc    Reject a staff member (admin request or regular staff)
// @route   PUT /api/admin/reject-staff/:id
// @access  Private (General Admin)
const rejectStaff = async (req, res) => {
  try {
    const { id } = req.params;
    const comments = req.body?.comments || '';

    if (!req.admin) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized to perform this action'
      });
    }

    const approvalRequest = await ApprovalRequest.findById(id).populate('staffId');

    if (approvalRequest) {
      approvalRequest.status = 'rejected';
      approvalRequest.reviewedBy = req.admin._id ? req.admin._id : req.admin.id;
      approvalRequest.reviewDate = new Date();
      approvalRequest.comments = comments;
      await approvalRequest.save();

      return res.json({
        success: true,
        message: 'Admin request rejected successfully'
      });
    } else {
      const staffMember = await User.findById(id);
      
      if (!staffMember) {
        return res.status(404).json({
          success: false,
          message: 'Staff member not found'
        });
      }

      staffMember.isActive = false;
      await staffMember.save();

      return res.json({
        success: true,
        message: 'Staff registration rejected and account deactivated'
      });
    }
  } catch (error) {
    console.error('Error in rejectStaff:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while rejecting request',
      error: error.message
    });
  }
};
// @desc    Delete staff member
// @route   DELETE /api/admin/staff/:id
// @access  Private (General Admin)
const deleteStaff = async (req, res) => {
  try {
    const staff = await User.findById(req.params.id);
    
    if (!staff) {
      return res.status(404).json({
        success: false,
        message: 'Staff member not found'
      });
    }

    // Deactivate the staff member
    staff.isActive = false;
    staff.status = 'inactive'; // Also update status
    await staff.save();

    res.json({
      success: true,
      message: 'Staff member removed successfully'
    });
  } catch (error) {
    console.error('Error deleting staff:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while deleting staff'
    });
  }
};
// In your adminController.js
const updateStaffStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const staff = await User.findByIdAndUpdate(
      req.params.id,
      { 
        status,
        isActive: status !== 'inactive' // Set isActive based on status
      },
      { new: true, runValidators: true }
    ).select('title fullName email faculty department position status');

    if (!staff) {
      return res.status(404).json({
        success: false,
        message: 'Staff member not found'
      });
    }

    res.json({
      success: true,
      message: 'Staff status updated successfully',
      data: staff
    });
  } catch (error) {
    console.error('Error updating staff status:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating staff status'
    });
  }
};// ========================================================
// EXPORT ALL ROUTES
// ========================================================
module.exports = {
  // Old
  getDashboardStats,
  getEvents,
  createEvent,
  deleteEvent,
  getFaculties,
  createFaculty,
  addDepartment,
  getStaffStatistics,
  getAllStaff,
  getLeaveRequests,
  approveLeaveRequest,
  rejectLeaveRequest,

  // New
  getPendingApprovals,
  getApprovedAdmins,
  approveStaff,
  rejectStaff,
  deactivateAdmin,
  updateStaffStatus, 
  deleteStaff
};