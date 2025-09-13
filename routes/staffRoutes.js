const express = require('express');
const {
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
} = require('../controllers/staffController');
const { protect, admin, facultyAdmin, hodAdmin, staff } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

// These routes should be accessible by both admins and regular staff
router.get('/faculty/:faculty', getStaffByFaculty);
router.get('/department/:department', getStaffByDepartment);
router.get('/my-leave-applications', getMyLeaveApplications);

// Regular staff routes - only for non-admin users
router.use(staff);
router.get('/profile', getMyProfile);
router.put('/profile', updateProfile);
router.get('/statistics', getStaffStatistics); 
router.get('/dashboard-stats', getStaffDashboardStats);
router.get('/leave-applications', getStaffLeaveApplications);
router.post('/apply-leave', applyStaffLeave);
router.get('/events', getStaffEvents);
router.get('/course-allocations', getStaffCourseAllocations);
router.get('/profile', getStaffProfile);
router.put('/profile', updateStaffProfile);

module.exports = router;