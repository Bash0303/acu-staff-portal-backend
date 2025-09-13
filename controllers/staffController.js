// const User = require('../models/User');

// // @desc    Get staff by faculty (for Faculty Admin)
// // @route   GET /api/staff/faculty/:faculty
// // @access  Private (Faculty Admin)
// const getStaffByFaculty = async (req, res) => {
//   try {
//     const { faculty } = req.params;
    
//     const staff = await User.find({ 
//       faculty: faculty,
//       isApproved: true,
//       isActive: true
//     }).select('title fullName email staffNumber position department')
//       .sort({ fullName: 1 });

//     res.json({
//       success: true,
//       count: staff.length,
//       data: staff
//     });
//   } catch (error) {
//     console.error('Error fetching staff by faculty:', error);
//     res.status(500).json({
//       success: false,
//       message: 'Server error while fetching staff'
//     });
//   }
// };

// // @desc    Get staff by department (for HOD Admin)
// // @route   GET /api/staff/department/:department
// // @access  Private (HOD Admin)
// const getStaffByDepartment = async (req, res) => {
//   try {
//     const { department } = req.params;
    
//     const staff = await User.find({ 
//       department: department,
//       isApproved: true,
//       isActive: true
//     }).select('title fullName email staffNumber position')
//       .sort({ fullName: 1 });

//     res.json({
//       success: true,
//       count: staff.length,
//       data: staff
//     });
//   } catch (error) {
//     console.error('Error fetching staff by department:', error);
//     res.status(500).json({
//       success: false,
//       message: 'Server error while fetching staff'
//     });
//   }
// };

// // @desc    Get current user profile
// // @route   GET /api/staff/profile
// // @access  Private
// const getMyProfile = async (req, res) => {
//   try {
//     const user = await User.findById(req.user._id).select('-password');
    
//     if (!user) {
//       return res.status(404).json({
//         success: false,
//         message: 'User not found'
//       });
//     }

//     res.json({
//       success: true,
//       data: user
//     });
//   } catch (error) {
//     console.error('Error fetching profile:', error);
//     res.status(500).json({
//       success: false,
//       message: 'Server error while fetching profile'
//     });
//   }
// };

// // @desc    Update user profile
// // @route   PUT /api/staff/profile
// // @access  Private
// const updateProfile = async (req, res) => {
//   try {
//     const { title, fullName, phoneNumber, position, officeAddress, officeHours } = req.body;
    
//     const user = await User.findByIdAndUpdate(
//       req.user._id,
//       { 
//         title, 
//         fullName, 
//         phoneNumber, 
//         position, 
//         officeAddress, 
//         officeHours,
//         updatedAt: new Date()
//       },
//       { new: true, runValidators: true }
//     ).select('-password');

//     res.json({
//       success: true,
//       message: 'Profile updated successfully',
//       data: user
//     });
//   } catch (error) {
//     console.error('Error updating profile:', error);
//     res.status(500).json({
//       success: false,
//       message: 'Server error while updating profile'
//     });
//   }
// };

// module.exports = {
//   getStaffByFaculty,
//   getStaffByDepartment,
//   getMyProfile,
//   updateProfile
// };

const User = require('../models/User');
const Leave = require('../models/Leave');
const Event = require('../models/Event');
const Course = require('../models/Course');

// @desc    Get staff by faculty (for Faculty Admin)
// @route   GET /api/staff/faculty/:faculty
// @access  Private (Faculty Admin)
const getStaffByFaculty = async (req, res) => {
  try {
    const { faculty } = req.params;
    
    const staff = await User.find({ 
      faculty: faculty,
      isApproved: true,
      isActive: true
    }).select('title fullName email staffNumber position department')
      .sort({ fullName: 1 });

    res.json({
      success: true,
      count: staff.length,
      data: staff
    });
  } catch (error) {
    console.error('Error fetching staff by faculty:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching staff'
    });
  }
};

// @desc    Get staff by department (for HOD Admin)
// @route   GET /api/staff/department/:department
// @access  Private (HOD Admin)
const getStaffByDepartment = async (req, res) => {
  try {
    const { department } = req.params;
    
    const staff = await User.find({ 
      department: department,
      isApproved: true,
      isActive: true
    }).select('title fullName email staffNumber position')
      .sort({ fullName: 1 });

    res.json({
      success: true,
      count: staff.length,
      data: staff
    });
  } catch (error) {
    console.error('Error fetching staff by department:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching staff'
    });
  }
};

// @desc    Get current user profile
// @route   GET /api/staff/profile
// @access  Private
const getMyProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error('Error fetching profile:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching profile'
    });
  }
};

// @desc    Update user profile
// @route   PUT /api/staff/profile
// @access  Private
const updateProfile = async (req, res) => {
  try {
    const { title, fullName, phoneNumber, position, officeAddress, officeHours } = req.body;
    
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { 
        title, 
        fullName, 
        phoneNumber, 
        position, 
        officeAddress, 
        officeHours,
        updatedAt: new Date()
      },
      { new: true, runValidators: true }
    ).select('-password');

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: user
    });
  } catch (error) {
    console.error('Error updating profile:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating profile'
    });
  }
};

// @desc    Get staff statistics for dashboard
// @route   GET /api/staff/statistics
// @access  Private
const getStaffStatistics = async (req, res) => {
  try {
    const staffId = req.user._id;
    
    // Import models conditionally to avoid circular dependencies
    let Leave, Course, Event;
    
    try {
      Leave = require('../models/Leave');
      Course = require('../models/Course');
      Event = require('../models/Event');
    } catch (modelError) {
      console.log('Models not available yet, using default values');
    }

    // Get statistics with fallback values if models aren't available
    let courseCount = 0;
    let leaveBalance = 12; // Default value
    let eventCount = 0;

    if (Course) {
      try {
        courseCount = await Course.countDocuments({ 
          allocatedTo: staffId 
        });
      } catch (error) {
        console.log('Course model not available, using default');
      }
    }

    if (Event) {
      try {
        const currentDate = new Date();
        const oneWeekLater = new Date();
        oneWeekLater.setDate(currentDate.getDate() + 7);
        
        eventCount = await Event.countDocuments({
          date: { 
            $gte: currentDate,
            $lte: oneWeekLater
          }
        });
      } catch (error) {
        console.log('Event model not available, using default');
      }
    }

    res.json({
      success: true,
      data: {
        courseCount,
        leaveBalance,
        eventCount
      }
    });
  } catch (error) {
    console.error('Error fetching statistics:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching statistics'
    });
  }
};
// @desc    Get staff dashboard statistics
// @route   GET /api/staff/dashboard-stats
// @access  Private (Staff)
const getStaffDashboardStats = async (req, res) => {
  try {
    const staffId = req.user._id;
    
    // Get staff's leave requests
    const leaveRequests = await Leave.countDocuments({ staffId });
    const pendingLeaves = await Leave.countDocuments({ 
      staffId, 
      status: 'pending' 
    });
    const approvedLeaves = await Leave.countDocuments({ 
      staffId, 
      status: 'approved' 
    });
    
    // Get upcoming events for staff
    const upcomingEvents = await Event.countDocuments({
      $or: [
        { targetAudience: 'all' },
        { targetAudience: 'faculty', faculty: req.user.faculty },
        { targetAudience: 'department', department: req.user.department }
      ],
      date: { $gte: new Date() },
      status: 'published'
    });

    res.json({
      success: true,
      data: {
        totalLeaves: leaveRequests,
        pendingLeaves,
        approvedLeaves,
        upcomingEvents
      }
    });
  } catch (error) {
    console.error('Error in getStaffDashboardStats:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching staff dashboard statistics'
    });
  }
};

// @desc    Get staff's leave applications
// @route   GET /api/staff/leave-applications
// @access  Private (Staff)
const getStaffLeaveApplications = async (req, res) => {
  try {
    const staffId = req.user._id;
    
    const leaveApplications = await Leave.find({ staffId })
      .sort({ createdAt: -1 });
    
    res.json({
      success: true,
      data: leaveApplications
    });
  } catch (error) {
    console.error('Error in getStaffLeaveApplications:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching leave applications'
    });
  }
};

// @desc    Apply for leave as staff
// @route   POST /api/staff/apply-leave
// @access  Private (Staff)
const applyStaffLeave = async (req, res) => {
  try {
    const { leaveType, reason, startDate, endDate } = req.body;
    const staffId = req.user._id;
    
    // Calculate leave days
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = Math.abs(end - start);
    const days = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
    
    const leaveRequest = await Leave.create({
      staffId,
      leaveType,
      reason,
      startDate,
      endDate,
      days,
      approvedByHOD: false,
      approvedByDean: false,
      approvedByAdmin: false,
      status: 'pending'
    });
    
    res.status(201).json({
      success: true,
      message: 'Leave application submitted successfully. It will be reviewed by your HOD.',
      data: leaveRequest
    });
  } catch (error) {
    console.error('Error in applyStaffLeave:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while submitting leave application'
    });
  }
};

// @desc    Get events for staff
// @route   GET /api/staff/events
// @access  Private (Staff)
const getStaffEvents = async (req, res) => {
  try {
    const { faculty, department } = req.user;
    
    const events = await Event.find({
      $or: [
        { targetAudience: 'all' },
        { targetAudience: 'faculty', faculty },
        { targetAudience: 'department', department }
      ],
      status: 'published'
    })
    .populate('createdBy', 'email')
    .sort({ date: 1 });
    
    res.json({
      success: true,
      data: events
    });
  } catch (error) {
    console.error('Error in getStaffEvents:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching events'
    });
  }
};

// @desc    Get courses allocated to staff
// @route   GET /api/staff/course-allocations
// @access  Private (Staff)
const getStaffCourseAllocations = async (req, res) => {
  try {
    const staffId = req.user._id;
    
    const allocations = await Course.find({ 
      allocatedTo: staffId 
    })
    .select('courseCode courseTitle level courseUnit department dateAllocated')
    .sort({ courseCode: 1 });
    
    res.json({
      success: true,
      data: allocations
    });
  } catch (error) {
    console.error('Error in getStaffCourseAllocations:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching course allocations'
    });
  }
};

// @desc    Get staff profile
// @route   GET /api/staff/profile
// @access  Private (Staff)
const getStaffProfile = async (req, res) => {
  try {
    const staff = await req.user.populate('faculty department');
    
    res.json({
      success: true,
      data: {
        _id: staff._id,
        title: staff.title,
        fullName: staff.fullName,
        email: staff.email,
        phoneNumber: staff.phoneNumber,
        address: staff.address,
        staffNumber: staff.staffNumber,
        faculty: staff.faculty,
        department: staff.department,
        position: staff.position
      }
    });
  } catch (error) {
    console.error('Error in getStaffProfile:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching profile'
    });
  }
};

// @desc    Update staff profile
// @route   PUT /api/staff/profile
// @access  Private (Staff)
const updateStaffProfile = async (req, res) => {
  try {
    const { phoneNumber, address } = req.body;
    const staff = req.user;
    
    if (phoneNumber) staff.phoneNumber = phoneNumber;
    if (address) staff.address = address;
    
    await staff.save();
    
    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: {
        _id: staff._id,
        fullName: staff.fullName,
        email: staff.email,
        phoneNumber: staff.phoneNumber,
        address: staff.address
      }
    });
  } catch (error) {
    console.error('Error in updateStaffProfile:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating profile'
    });
  }
};
// @desc    Get my leave applications
// @route   GET /api/staff/my-leave-applications
// @access  Private (Staff)
const getMyLeaveApplications = async (req, res) => {
  try {
    const leaveApplications = await Leave.find({ 
      staffId: req.user._id 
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
  getStaffByFaculty,
  getStaffByDepartment,
  getMyProfile,
  updateProfile,
  getStaffStatistics,
  getStaffDashboardStats,
  getStaffLeaveApplications,
  applyStaffLeave,
  getStaffEvents,
  getStaffCourseAllocations,
  getStaffProfile,
  updateStaffProfile, 
  getMyLeaveApplications
}