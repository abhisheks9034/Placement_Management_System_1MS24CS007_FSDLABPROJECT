const express = require('express');
const {
  getAdminDashboard,
  getStudentDashboard,
} = require('../controllers/dashboardController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/admin', authorize('admin'), getAdminDashboard);
router.get('/student', authorize('student'), getStudentDashboard);

module.exports = router;
