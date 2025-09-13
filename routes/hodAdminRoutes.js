const express = require('express');
const {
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
} = require('../controllers/hodAdminController');
const { protect, hodAdmin } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);
router.use(hodAdmin);

// Dashboard routes
router.get('/dashboard-stats', getHODDashboardStats);

// Staff routes
router.get('/staff', getHODStaff);

// Leave routes
router.get('/leave-requests', getHODLeaveRequests);
router.put('/leave-requests/:id/approve', approveHODLeaveRequest);
router.put('/leave-requests/:id/reject', rejectHODLeaveRequest);
router.post('/apply-leave', applyHODAdminLeave);
router.get('/my-leave-applications', getMyLeaveApplications);

// Event routes
router.get('/events', getHODEvents);
router.post('/events', createHODEvent);
router.delete('/events/:id', deleteHODEvent);

// Course routes
router.get('/courses', getHODCourses);
router.post('/courses', createHODCourse);
router.delete('/courses/:id', deleteHODCourse);

// Course allocation routes
router.get('/course-allocations', getHODCourseAllocations);
router.post('/course-allocations', createHODCourseAllocation);

// Profile routes
router.get('/profile', getHODAdminProfile);
router.put('/profile', updateHODAdminProfile);

module.exports = router;