const express = require('express');
const {
  getMyProfile,
  updateMyProfile,
  getAllStudents,
  getStudentById,
  createStudent,
  updateStudent,
  deleteStudent,
} = require('../controllers/studentController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

// Student self-service profile routes
router.get('/me', authorize('student'), getMyProfile);
router.put('/me', authorize('student'), updateMyProfile);

// Admin student management routes
router.route('/').get(authorize('admin'), getAllStudents).post(authorize('admin'), createStudent);
router
  .route('/:id')
  .get(authorize('admin'), getStudentById)
  .put(authorize('admin'), updateStudent)
  .delete(authorize('admin'), deleteStudent);

module.exports = router;
