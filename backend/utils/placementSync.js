const Application = require('../models/Application');
const Student = require('../models/Student');

/**
 * Recompute and persist a student's placement flags based on Selected applications.
 */
const syncStudentPlacementStatus = async (studentId) => {
  const selectedApp = await Application.findOne({
    student: studentId,
    status: 'Selected',
  }).sort({ updatedAt: -1 });

  await Student.findByIdAndUpdate(studentId, {
    isPlaced: Boolean(selectedApp),
    placedCompany: selectedApp ? selectedApp.company : null,
  });
};

module.exports = { syncStudentPlacementStatus };
