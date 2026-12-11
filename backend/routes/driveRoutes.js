const express = require('express');
const {
  getDrives,
  getDriveById,
  createDrive,
  updateDrive,
  deleteDrive,
} = require('../controllers/driveController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.route('/').get(getDrives).post(authorize('admin'), createDrive);
router
  .route('/:id')
  .get(getDriveById)
  .put(authorize('admin'), updateDrive)
  .delete(authorize('admin'), deleteDrive);

module.exports = router;
