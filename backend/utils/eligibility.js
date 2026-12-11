/**
 * Evaluate whether a student meets a placement drive's eligibility criteria
 * and whether the drive is currently open for applications.
 */
const evaluateEligibility = (student, drive) => {
  const reasons = [];
  const criteria = drive.eligibilityCriteria || {};
  const minCGPA = typeof criteria.minCGPA === 'number' ? criteria.minCGPA : 0;
  const maxBacklogs = typeof criteria.maxBacklogs === 'number' ? criteria.maxBacklogs : 0;
  const allowedBranches = Array.isArray(criteria.allowedBranches)
    ? criteria.allowedBranches
    : [];

  if (Number(student.cgpa) < minCGPA) {
    reasons.push(`Minimum CGPA required is ${minCGPA.toFixed(2)} (yours: ${Number(student.cgpa).toFixed(2)})`);
  }

  if (Number(student.backlogs) > maxBacklogs) {
    reasons.push(`Maximum allowed backlogs is ${maxBacklogs} (yours: ${student.backlogs})`);
  }

  if (allowedBranches.length > 0 && !allowedBranches.includes(student.branch)) {
    reasons.push(`Eligible branches: ${allowedBranches.join(', ')} (yours: ${student.branch})`);
  }

  const now = new Date();
  const deadline = drive.applicationDeadline ? new Date(drive.applicationDeadline) : null;
  const deadlinePassed = deadline ? deadline < now : false;
  const driveOpen = drive.status === 'Upcoming' || drive.status === 'Ongoing';

  if (!driveOpen) {
    reasons.push(`Drive is currently ${drive.status}`);
  }
  if (deadlinePassed) {
    reasons.push('Application deadline has passed');
  }

  const criteriaMet =
    Number(student.cgpa) >= minCGPA &&
    Number(student.backlogs) <= maxBacklogs &&
    (allowedBranches.length === 0 || allowedBranches.includes(student.branch));

  return {
    criteriaMet,
    driveOpen,
    deadlinePassed,
    eligible: criteriaMet && driveOpen && !deadlinePassed,
    reasons,
  };
};

module.exports = { evaluateEligibility };
