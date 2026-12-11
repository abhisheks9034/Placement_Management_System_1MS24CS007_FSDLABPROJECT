const express = require('express');
const {
  getCompanies,
  getCompanyById,
  createCompany,
  updateCompany,
  deleteCompany,
} = require('../controllers/companyController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.route('/').get(getCompanies).post(authorize('admin'), createCompany);
router
  .route('/:id')
  .get(getCompanyById)
  .put(authorize('admin'), updateCompany)
  .delete(authorize('admin'), deleteCompany);

module.exports = router;
