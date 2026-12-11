const Application = require('../models/Application');
const PlacementDrive = require('../models/PlacementDrive');
const Student = require('../models/Student');
const ApiError = require('../utils/ApiError');
const { evaluateEligibility } = require('../utils/eligibility');
const { syncStudentPlacementStatus } = require('../utils/placementSync');

/**
 * @desc    Student applies to an eligible placement drive
 * @route   POST /api/applications
 * @access  Private (Student)
 */
const applyToDrive = async (req, res, next) => {
  try {
    const { driveId } = req.body;
    if (!driveId) {
      return next(new ApiError(400, 'Placement drive ID is required'));
    }

    const student = await Student.findOne({ user: req.user._id });
    if (!student) {
      return next(new ApiError(404, 'Student profile not found'));
    }

    const drive = await PlacementDrive.findById(driveId).populate('company', 'name');
    if (!drive) {
      return next(new ApiError(404, 'Placement drive not found'));
    }

    const existingApplication = await Application.findOne({
      student: student._id,
      drive: drive._id,
    });
    if (existingApplication) {
      return next(new ApiError(409, 'You have already applied to this placement drive'));
    }

    const eligibility = evaluateEligibility(student, drive);
    if (!eligibility.eligible) {
      return next(
        new ApiError(
          400,
          `You are not eligible to apply: ${eligibility.reasons.join('; ')}`
        )
      );
    }

    const application = await Application.create({
      student: student._id,
      drive: drive._id,
      company: drive.company._id,
      status: 'Applied',
    });

    const populated = await Application.findById(application._id)
      .populate('company', 'name industry location')
      .populate('drive', 'title jobRole packageLPA driveDate status eligibilityCriteria');

    res.status(201).json({
      success: true,
      message: `Successfully applied to ${drive.company.name} — ${drive.jobRole}`,
      application: populated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get logged-in student's applications
 * @route   GET /api/applications/me
 * @access  Private (Student)
 */
const getMyApplications = async (req, res, next) => {
  try {
    const student = await Student.findOne({ user: req.user._id });
    if (!student) {
      return next(new ApiError(404, 'Student profile not found'));
    }

    const applications = await Application.find({ student: student._id })
      .populate('company', 'name industry location')
      .populate('drive', 'title jobRole jobType packageLPA driveDate applicationDeadline status')
      .sort({ appliedAt: -1 });

    res.json({
      success: true,
      count: applications.length,
      applications,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Withdraw an application (allowed only while status is 'Applied')
 * @route   DELETE /api/applications/:id
 * @access  Private (Student)
 */
const withdrawApplication = async (req, res, next) => {
  try {
    const student = await Student.findOne({ user: req.user._id });
    if (!student) {
      return next(new ApiError(404, 'Student profile not found'));
    }

    const application = await Application.findOne({
      _id: req.params.id,
      student: student._id,
    });
    if (!application) {
      return next(new ApiError(404, 'Application not found'));
    }

    if (application.status !== 'Applied') {
      return next(
        new ApiError(
          400,
          `Cannot withdraw application once its status is "${application.status}"`
        )
      );
    }

    await application.deleteOne();

    res.json({
      success: true,
      message: 'Application withdrawn successfully',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Admin views all student applications with filters
 * @route   GET /api/applications
 * @access  Private (Admin)
 */
const getAllApplications = async (req, res, next) => {
  try {
    const { status, driveId, companyId, branch, search } = req.query;
    const filter = {};

    if (status && status !== 'ALL') {
      filter.status = status;
    }
    if (driveId && driveId !== 'ALL') {
      filter.drive = driveId;
    }
    if (companyId && companyId !== 'ALL') {
      filter.company = companyId;
    }

    let applications = await Application.find(filter)
      .populate('student', 'name usn branch cgpa backlogs email phone isPlaced')
      .populate('company', 'name industry location')
      .populate('drive', 'title jobRole packageLPA driveDate status')
      .sort({ appliedAt: -1 })
      .lean();

    if (branch && branch !== 'ALL') {
      applications = applications.filter(
        (app) => app.student && app.student.branch === branch
      );
    }

    if (search) {
      const term = search.trim().toLowerCase();
      applications = applications.filter(
        (app) =>
          (app.student &&
            (app.student.name.toLowerCase().includes(term) ||
              app.student.usn.toLowerCase().includes(term) ||
              app.student.email.toLowerCase().includes(term))) ||
          (app.company && app.company.name.toLowerCase().includes(term)) ||
          (app.drive && app.drive.jobRole.toLowerCase().includes(term))
      );
    }

    res.json({
      success: true,
      count: applications.length,
      applications,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Admin updates application and selection status
 * @route   PUT /api/applications/:id/status
 * @access  Private (Admin)
 */
const updateApplicationStatus = async (req, res, next) => {
  try {
    const { status, remarks } = req.body;
    if (!status) {
      return next(new ApiError(400, 'Application status is required'));
    }

    const application = await Application.findById(req.params.id);
    if (!application) {
      return next(new ApiError(404, 'Application not found'));
    }

    application.status = status;
    if (remarks !== undefined) {
      application.remarks = String(remarks).trim();
    }
    application.updatedBy = req.user._id;

    await application.save();
    await syncStudentPlacementStatus(application.student);

    const updated = await Application.findById(application._id)
      .populate('student', 'name usn branch cgpa backlogs email isPlaced')
      .populate('company', 'name industry location')
      .populate('drive', 'title jobRole packageLPA driveDate status');

    res.json({
      success: true,
      message: `Application status updated to ${status}`,
      application: updated,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  applyToDrive,
  getMyApplications,
  withdrawApplication,
  getAllApplications,
  updateApplicationStatus,
};
