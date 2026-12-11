const PlacementDrive = require('../models/PlacementDrive');
const Company = require('../models/Company');
const Student = require('../models/Student');
const Application = require('../models/Application');
const ApiError = require('../utils/ApiError');
const { evaluateEligibility } = require('../utils/eligibility');
const { syncStudentPlacementStatus } = require('../utils/placementSync');

/**
 * @desc    Get all placement drives (annotated with eligibility & application status for students)
 * @route   GET /api/drives
 * @access  Private
 */
const getDrives = async (req, res, next) => {
  try {
    const { status, search, companyId, eligibleOnly } = req.query;
    const filter = {};

    if (status && status !== 'ALL') {
      filter.status = status;
    }
    if (companyId) {
      filter.company = companyId;
    }

    let drives = await PlacementDrive.find(filter)
      .populate('company', 'name industry location website')
      .sort({ driveDate: 1, createdAt: -1 })
      .lean();

    if (search) {
      const term = search.trim().toLowerCase();
      drives = drives.filter(
        (d) =>
          d.title.toLowerCase().includes(term) ||
          d.jobRole.toLowerCase().includes(term) ||
          (d.company && d.company.name.toLowerCase().includes(term))
      );
    }

    const appCounts = await Application.aggregate([
      { $group: { _id: '$drive', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(appCounts.map((c) => [c._id.toString(), c.count]));

    if (req.user.role === 'student') {
      const student = await Student.findOne({ user: req.user._id }).lean();
      const myApps = student
        ? await Application.find({ student: student._id }).lean()
        : [];
      const appMap = new Map(myApps.map((a) => [a.drive.toString(), a]));

      drives = drives.map((drive) => {
        const eligibility = student
          ? evaluateEligibility(student, drive)
          : { criteriaMet: false, driveOpen: false, deadlinePassed: false, eligible: false, reasons: ['Student profile not found'] };
        const existingApp = appMap.get(drive._id.toString());

        return {
          ...drive,
          applicationCount: countMap.get(drive._id.toString()) || 0,
          eligibility,
          hasApplied: Boolean(existingApp),
          applicationStatus: existingApp ? existingApp.status : null,
          applicationId: existingApp ? existingApp._id : null,
        };
      });

      if (eligibleOnly === 'true') {
        drives = drives.filter((d) => d.eligibility.eligible);
      }
    } else {
      drives = drives.map((drive) => ({
        ...drive,
        applicationCount: countMap.get(drive._id.toString()) || 0,
      }));
    }

    res.json({
      success: true,
      count: drives.length,
      drives,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single placement drive by ID
 * @route   GET /api/drives/:id
 * @access  Private
 */
const getDriveById = async (req, res, next) => {
  try {
    const drive = await PlacementDrive.findById(req.params.id)
      .populate('company', 'name industry location website description hrName hrEmail')
      .lean();

    if (!drive) {
      return next(new ApiError(404, 'Placement drive not found'));
    }

    const applicationCount = await Application.countDocuments({ drive: drive._id });

    if (req.user.role === 'student') {
      const student = await Student.findOne({ user: req.user._id }).lean();
      const eligibility = student
        ? evaluateEligibility(student, drive)
        : { criteriaMet: false, eligible: false, reasons: ['Student profile not found'] };
      const existingApp = student
        ? await Application.findOne({ student: student._id, drive: drive._id }).lean()
        : null;

      return res.json({
        success: true,
        drive: {
          ...drive,
          applicationCount,
          eligibility,
          hasApplied: Boolean(existingApp),
          applicationStatus: existingApp ? existingApp.status : null,
          applicationId: existingApp ? existingApp._id : null,
        },
      });
    }

    res.json({
      success: true,
      drive: {
        ...drive,
        applicationCount,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a placement drive
 * @route   POST /api/drives
 * @access  Private (Admin)
 */
const createDrive = async (req, res, next) => {
  try {
    const {
      company,
      title,
      jobRole,
      jobType = 'Full-Time',
      packageLPA,
      location = '',
      description = '',
      driveDate,
      applicationDeadline,
      eligibilityCriteria = {},
      status = 'Upcoming',
    } = req.body;

    if (!company || !title || !jobRole || packageLPA === undefined || !driveDate || !applicationDeadline) {
      return next(
        new ApiError(
          400,
          'Company, drive title, job role, package (LPA), drive date, and application deadline are required'
        )
      );
    }

    const companyDoc = await Company.findById(company);
    if (!companyDoc) {
      return next(new ApiError(404, 'Selected company does not exist'));
    }

    const parsedPackage = Number(packageLPA);
    if (Number.isNaN(parsedPackage) || parsedPackage < 0) {
      return next(new ApiError(400, 'Package (LPA) must be a valid non-negative number'));
    }

    const minCGPA = Number(eligibilityCriteria.minCGPA ?? 0);
    const maxBacklogs = Number(eligibilityCriteria.maxBacklogs ?? 0);
    const allowedBranches = Array.isArray(eligibilityCriteria.allowedBranches)
      ? eligibilityCriteria.allowedBranches
      : [];

    if (Number.isNaN(minCGPA) || minCGPA < 0 || minCGPA > 10) {
      return next(new ApiError(400, 'Minimum CGPA must be between 0 and 10'));
    }
    if (!Number.isInteger(maxBacklogs) || maxBacklogs < 0) {
      return next(new ApiError(400, 'Maximum backlogs must be a non-negative whole number'));
    }

    const drive = await PlacementDrive.create({
      company,
      title: String(title).trim(),
      jobRole: String(jobRole).trim(),
      jobType,
      packageLPA: parsedPackage,
      location: String(location || companyDoc.location).trim(),
      description: String(description).trim(),
      driveDate,
      applicationDeadline,
      eligibilityCriteria: {
        minCGPA,
        maxBacklogs,
        allowedBranches,
      },
      status,
      createdBy: req.user._id,
    });

    const populated = await PlacementDrive.findById(drive._id).populate(
      'company',
      'name industry location website'
    );

    res.status(201).json({
      success: true,
      message: 'Placement drive created successfully',
      drive: populated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update a placement drive (including eligibility criteria)
 * @route   PUT /api/drives/:id
 * @access  Private (Admin)
 */
const updateDrive = async (req, res, next) => {
  try {
    const drive = await PlacementDrive.findById(req.params.id);
    if (!drive) {
      return next(new ApiError(404, 'Placement drive not found'));
    }

    const {
      company,
      title,
      jobRole,
      jobType,
      packageLPA,
      location,
      description,
      driveDate,
      applicationDeadline,
      eligibilityCriteria,
      status,
    } = req.body;

    if (company !== undefined) {
      const companyDoc = await Company.findById(company);
      if (!companyDoc) {
        return next(new ApiError(404, 'Selected company does not exist'));
      }
      drive.company = company;
    }

    if (title !== undefined) drive.title = String(title).trim();
    if (jobRole !== undefined) drive.jobRole = String(jobRole).trim();
    if (jobType !== undefined) drive.jobType = jobType;
    if (packageLPA !== undefined) drive.packageLPA = Number(packageLPA);
    if (location !== undefined) drive.location = String(location).trim();
    if (description !== undefined) drive.description = String(description).trim();
    if (driveDate !== undefined) drive.driveDate = driveDate;
    if (applicationDeadline !== undefined) drive.applicationDeadline = applicationDeadline;
    if (status !== undefined) drive.status = status;

    if (eligibilityCriteria !== undefined) {
      const minCGPA = Number(
        eligibilityCriteria.minCGPA ?? drive.eligibilityCriteria.minCGPA
      );
      const maxBacklogs = Number(
        eligibilityCriteria.maxBacklogs ?? drive.eligibilityCriteria.maxBacklogs
      );
      const allowedBranches = Array.isArray(eligibilityCriteria.allowedBranches)
        ? eligibilityCriteria.allowedBranches
        : drive.eligibilityCriteria.allowedBranches;

      if (Number.isNaN(minCGPA) || minCGPA < 0 || minCGPA > 10) {
        return next(new ApiError(400, 'Minimum CGPA must be between 0 and 10'));
      }
      if (!Number.isInteger(maxBacklogs) || maxBacklogs < 0) {
        return next(new ApiError(400, 'Maximum backlogs must be a non-negative whole number'));
      }

      drive.eligibilityCriteria = {
        minCGPA,
        maxBacklogs,
        allowedBranches,
      };
    }

    await drive.save();

    const populated = await PlacementDrive.findById(drive._id).populate(
      'company',
      'name industry location website'
    );

    res.json({
      success: true,
      message: 'Placement drive updated successfully',
      drive: populated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a placement drive and associated applications
 * @route   DELETE /api/drives/:id
 * @access  Private (Admin)
 */
const deleteDrive = async (req, res, next) => {
  try {
    const drive = await PlacementDrive.findById(req.params.id);
    if (!drive) {
      return next(new ApiError(404, 'Placement drive not found'));
    }

    const affectedApps = await Application.find({ drive: drive._id }).select('student');
    const affectedStudentIds = [...new Set(affectedApps.map((a) => a.student.toString()))];

    await Application.deleteMany({ drive: drive._id });
    await drive.deleteOne();

    await Promise.all(affectedStudentIds.map((id) => syncStudentPlacementStatus(id)));

    res.json({
      success: true,
      message: 'Placement drive deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDrives,
  getDriveById,
  createDrive,
  updateDrive,
  deleteDrive,
};
