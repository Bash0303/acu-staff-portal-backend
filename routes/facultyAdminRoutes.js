const express = require('express');
const {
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

} = require('../controllers/facultyAdminController');
const { protect, facultyAdmin } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);
router.use(facultyAdmin);

// Dashboard routes
router.get('/dashboard-stats', getFacultyDashboardStats);

// Staff routes
router.get('/staff', getFacultyStaff);
router.put('/staff/:id', updateStaff);

// Leave routes
router.get('/leave-requests', getFacultyLeaveRequests);
router.put('/leave-requests/:id/approve', approveFacultyLeaveRequest);
router.put('/leave-requests/:id/reject', rejectFacultyLeaveRequest);
router.post('/apply-leave', applyFacultyAdminLeave);
router.get('/my-leave-applications', getMyLeaveApplications);

// Event routes
router.get('/events', getFacultyEvents);
router.post('/events', createFacultyEvent);
router.delete('/events/:id', deleteFacultyEvent);

// Profile routes
router.get('/profile', getFacultyAdminProfile);
router.put('/profile', updateFacultyAdminProfile);

module.exports = router;