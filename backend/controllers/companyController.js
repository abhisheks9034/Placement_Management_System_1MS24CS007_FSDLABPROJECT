const Company = require('../models/Company');
const PlacementDrive = require('../models/PlacementDrive');
const Application = require('../models/Application');
const ApiError = require('../utils/ApiError');
const { syncStudentPlacementStatus } = require('../utils/placementSync');

/**
 * @desc    Get all companies with drive counts
 * @route   GET /api/companies
 * @access  Private
 */
const getCompanies = async (req, res, next) => {
  try {
    const { search } = req.query;
    const filter = {};
    if (search) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ name: regex }, { industry: regex }, { location: regex }];
    }

    const companies = await Company.find(filter).sort({ createdAt: -1 }).lean();

    const driveCounts = await PlacementDrive.aggregate([
      { $group: { _id: '$company', count: { $sum: 1 } } },
    ]);
    const driveMap = new Map(driveCounts.map((d) => [d._id.toString(), d.count]));

    const enriched = companies.map((company) => ({
      ...company,
      driveCount: driveMap.get(company._id.toString()) || 0,
    }));

    res.json({
      success: true,
      count: enriched.length,
      companies: enriched,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single company by ID with its drives
 * @route   GET /api/companies/:id
 * @access  Private
 */
const getCompanyById = async (req, res, next) => {
  try {
    const company = await Company.findById(req.params.id);
    if (!company) {
      return next(new ApiError(404, 'Company not found'));
    }

    const drives = await PlacementDrive.find({ company: company._id }).sort({
      driveDate: 1,
    });

    res.json({
      success: true,
      company,
      drives,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new company
 * @route   POST /api/companies
 * @access  Private (Admin)
 */
const createCompany = async (req, res, next) => {
  try {
    const { name, industry, location, website, description, hrName, hrEmail, hrPhone } =
      req.body;

    if (!name || !industry || !location) {
      return next(new ApiError(400, 'Company name, industry, and location are required'));
    }

    const existing = await Company.findOne({
      name: { $regex: new RegExp(`^${String(name).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
    });
    if (existing) {
      return next(new ApiError(409, 'A company with this name already exists'));
    }

    const company = await Company.create({
      name: String(name).trim(),
      industry: String(industry).trim(),
      location: String(location).trim(),
      website: String(website || '').trim(),
      description: String(description || '').trim(),
      hrName: String(hrName || '').trim(),
      hrEmail: String(hrEmail || '').trim().toLowerCase(),
      hrPhone: String(hrPhone || '').trim(),
      createdBy: req.user._id,
    });

    res.status(201).json({
      success: true,
      message: 'Company added successfully',
      company,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update a company
 * @route   PUT /api/companies/:id
 * @access  Private (Admin)
 */
const updateCompany = async (req, res, next) => {
  try {
    const company = await Company.findById(req.params.id);
    if (!company) {
      return next(new ApiError(404, 'Company not found'));
    }

    const fields = [
      'name',
      'industry',
      'location',
      'website',
      'description',
      'hrName',
      'hrEmail',
      'hrPhone',
    ];

    fields.forEach((field) => {
      if (req.body[field] !== undefined) {
        company[field] =
          field === 'hrEmail'
            ? String(req.body[field]).trim().toLowerCase()
            : String(req.body[field]).trim();
      }
    });

    await company.save();

    res.json({
      success: true,
      message: 'Company updated successfully',
      company,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a company and cascade-delete its drives & applications
 * @route   DELETE /api/companies/:id
 * @access  Private (Admin)
 */
const deleteCompany = async (req, res, next) => {
  try {
    const company = await Company.findById(req.params.id);
    if (!company) {
      return next(new ApiError(404, 'Company not found'));
    }

    const affectedApps = await Application.find({ company: company._id }).select('student');
    const affectedStudentIds = [...new Set(affectedApps.map((a) => a.student.toString()))];

    await Application.deleteMany({ company: company._id });
    await PlacementDrive.deleteMany({ company: company._id });
    await company.deleteOne();

    await Promise.all(affectedStudentIds.map((id) => syncStudentPlacementStatus(id)));

    res.json({
      success: true,
      message: 'Company and its associated drives deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCompanies,
  getCompanyById,
  createCompany,
  updateCompany,
  deleteCompany,
};
