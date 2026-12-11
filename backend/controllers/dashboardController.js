const Student = require('../models/Student');
const Company = require('../models/Company');
const PlacementDrive = require('../models/PlacementDrive');
const Application = require('../models/Application');
const ApiError = require('../utils/ApiError');
const { evaluateEligibility } = require('../utils/eligibility');

/**
 * @desc    Get placement statistics for Admin Dashboard
 * @route   GET /api/dashboard/admin
 * @access  Private (Admin)
 */
const getAdminDashboard = async (req, res, next) => {
  try {
    const [
      totalStudents,
      placedStudents,
      totalCompanies,
      totalDrives,
      activeDrives,
      totalApplications,
      statusAggregation,
      branchAggregation,
      companySelections,
      recentDrives,
      recentApplications,
    ] = await Promise.all([
      Student.countDocuments(),
      Student.countDocuments({ isPlaced: true }),
      Company.countDocuments(),
      PlacementDrive.countDocuments(),
      PlacementDrive.countDocuments({ status: { $in: ['Upcoming', 'Ongoing'] } }),
      Application.countDocuments(),
      Application.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Student.aggregate([
        {
          $group: {
            _id: '$branch',
            total: { $sum: 1 },
            placed: {
              $sum: { $cond: ['$isPlaced', 1, 0] },
            },
            avgCgpa: { $avg: '$cgpa' },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Application.aggregate([
        { $match: { status: 'Selected' } },
        { $group: { _id: '$company', selectedCount: { $sum: 1 } } },
        {
          $lookup: {
            from: 'companies',
            localField: '_id',
            foreignField: '_id',
            as: 'company',
          },
        },
        { $unwind: '$company' },
        {
          $project: {
            _id: 1,
            name: '$company.name',
            industry: '$company.industry',
            selectedCount: 1,
          },
        },
        { $sort: { selectedCount: -1 } },
        { $limit: 5 },
      ]),
      PlacementDrive.find()
        .populate('company', 'name industry location')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      Application.find()
        .populate('student', 'name usn branch cgpa')
        .populate('company', 'name')
        .populate('drive', 'jobRole packageLPA')
        .sort({ appliedAt: -1 })
        .limit(6)
        .lean(),
    ]);

    const placementRate =
      totalStudents > 0
        ? Number(((placedStudents / totalStudents) * 100).toFixed(1))
        : 0;

    const statusBreakdown = {
      Applied: 0,
      Shortlisted: 0,
      'Interview Scheduled': 0,
      Selected: 0,
      Rejected: 0,
    };
    statusAggregation.forEach((item) => {
      statusBreakdown[item._id] = item.count;
    });

    res.json({
      success: true,
      stats: {
        totalStudents,
        placedStudents,
        unplacedStudents: totalStudents - placedStudents,
        placementRate,
        totalCompanies,
        totalDrives,
        activeDrives,
        totalApplications,
      },
      statusBreakdown,
      branchStats: branchAggregation.map((b) => ({
        branch: b._id,
        total: b.total,
        placed: b.placed,
        avgCgpa: Number((b.avgCgpa || 0).toFixed(2)),
      })),
      topHiringCompanies: companySelections,
      recentDrives,
      recentApplications,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get personalized dashboard summary for Student
 * @route   GET /api/dashboard/student
 * @access  Private (Student)
 */
const getStudentDashboard = async (req, res, next) => {
  try {
    const student = await Student.findOne({ user: req.user._id })
      .populate('placedCompany', 'name industry location')
      .lean();

    if (!student) {
      return next(new ApiError(404, 'Student profile not found'));
    }

    const [drives, applications] = await Promise.all([
      PlacementDrive.find({ status: { $in: ['Upcoming', 'Ongoing'] } })
        .populate('company', 'name industry location')
        .sort({ driveDate: 1 })
        .lean(),
      Application.find({ student: student._id })
        .populate('company', 'name industry location')
        .populate('drive', 'title jobRole packageLPA driveDate status')
        .sort({ appliedAt: -1 })
        .lean(),
    ]);

    const appliedDriveIds = new Map(
      applications.map((app) => [app.drive?._id?.toString(), app.status])
    );

    const evaluatedDrives = drives.map((drive) => {
      const eligibility = evaluateEligibility(student, drive);
      const driveId = drive._id.toString();
      return {
        ...drive,
        eligibility,
        hasApplied: appliedDriveIds.has(driveId),
        applicationStatus: appliedDriveIds.get(driveId) || null,
      };
    });

    const eligibleDrivesCount = evaluatedDrives.filter(
      (d) => d.eligibility.eligible
    ).length;

    const shortlistedCount = applications.filter((a) =>
      ['Shortlisted', 'Interview Scheduled'].includes(a.status)
    ).length;
    const selectedCount = applications.filter((a) => a.status === 'Selected').length;

    res.json({
      success: true,
      student,
      stats: {
        activeDrivesCount: evaluatedDrives.length,
        eligibleDrivesCount,
        appliedCount: applications.length,
        shortlistedCount,
        selectedCount,
      },
      upcomingDrives: evaluatedDrives.slice(0, 4),
      recentApplications: applications.slice(0, 5),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getAdminDashboard, getStudentDashboard };
