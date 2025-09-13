// const express = require('express');
// const {
//   getPendingApprovals,
//   approveStaff,
//   rejectStaff,
//   getAllStaff
// } = require('../controllers/adminController');
// const { protect, generalAdmin } = require('../middleware/authMiddleware');

// const router = express.Router();

// // All routes require authentication and general admin privileges
// router.use(protect);
// router.use(generalAdmin);

// router.get('/approval-requests', getPendingApprovals);
// router.put('/approve-staff/:id', approveStaff);
// router.put('/reject-staff/:id', rejectStaff);
// router.get('/staff', getAllStaff);

// module.exports = router;
// const express = require('express');
// const {
//   getPendingApprovals,
//   getApprovedAdmins,
//   approveStaff,
//   rejectStaff,
//   deactivateAdmin
// } = require('../controllers/adminController');
// const { protect, generalAdmin } = require('../middleware/authMiddleware');

// const router = express.Router();

// router.use(protect);
// router.use(generalAdmin);

// router.get('/approval-requests', getPendingApprovals);
// router.get('/approved-admins', getApprovedAdmins);
// router.put('/approve-staff/:id', approveStaff);
// router.put('/reject-staff/:id', rejectStaff);
// router.put('/deactivate-admin/:id', deactivateAdmin);

// module.exports = router;
const express = require('express');
const {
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
} = require('../controllers/adminController');
const { protect, generalAdmin } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);
router.use(generalAdmin);

// ==================== Dashboard routes ====================
router.get('/dashboard-stats', getDashboardStats);
router.get('/staff-statistics', getStaffStatistics);

// ==================== Event routes ====================
router.get('/events', getEvents);
router.post('/events', createEvent);
router.delete('/events/:id', deleteEvent);

// ==================== Faculty routes ====================
router.get('/faculties', getFaculties);
router.post('/faculties', createFaculty);
router.put('/faculties/:id/departments', addDepartment);

// ==================== Staff routes ====================
router.get('/staff', getAllStaff);

// ==================== Leave routes ====================
router.get('/leave-requests', getLeaveRequests);
router.put('/leave-requests/:id/approve', approveLeaveRequest);
router.put('/leave-requests/:id/reject', rejectLeaveRequest);

// ==================== Approval Workflow routes ====================
router.get('/approval-requests', getPendingApprovals);
router.get('/approved-admins', getApprovedAdmins);
router.put('/approve-staff/:id', approveStaff);
router.put('/reject-staff/:id', rejectStaff);
router.put('/deactivate-admin/:id', deactivateAdmin);
router.delete('/staff/:id', deleteStaff);
router.put('/staff/:id/status', updateStaffStatus);
// In your adminRoutes.js


module.exports = router;
