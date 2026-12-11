const express = require('express');
const {
  applyToDrive,
  getMyApplications,
  withdrawApplication,
  getAllApplications,
  updateApplicationStatus,
} = require('../controllers/applicationController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

// Student application routes
router.get('/me', authorize('student'), getMyApplications);
router.delete('/:id', authorize('student'), withdrawApplication);

// Admin & student shared root
router
  .route('/')
  .get(authorize('admin'), getAllApplications)
  .post(authorize('student'), applyToDrive);

// Admin status update
router.put('/:id/status', authorize('admin'), updateApplicationStatus);

module.exports = router;
