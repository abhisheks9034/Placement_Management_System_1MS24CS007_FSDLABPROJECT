import { Calendar, CheckCircle2, Clock, IndianRupee, MapPin, XCircle } from './Icons';
import StatusBadge from './StatusBadge';

const formatDate = (dateValue) => {
  if (!dateValue) return 'TBD';
  return new Date(dateValue).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const DriveCard = ({ drive, onApply, applyingId }) => {
  const criteria = drive.eligibilityCriteria || {};
  const branchesText =
    criteria.allowedBranches && criteria.allowedBranches.length > 0
      ? criteria.allowedBranches.join(', ')
      : 'All Branches';
  const eligibility = drive.eligibility || { eligible: false, reasons: [] };

  return (
    <div className="drive-card">
      <div className="drive-card-top">
        <div>
          <div className="drive-company">{drive.company?.name || 'Company'}</div>
          <h3 className="drive-title">{drive.jobRole}</h3>
          <div style={{ fontSize: '0.83rem', color: '#64748b', marginTop: '0.15rem' }}>
            {drive.title}
          </div>
        </div>
        <StatusBadge status={drive.status} />
      </div>

      <div className="drive-meta">
        <span className="drive-meta-item">
          <IndianRupee size={15} />
          <strong>{drive.packageLPA} LPA</strong>
        </span>
        <span className="drive-meta-item">
          <MapPin size={15} />
          {drive.location || drive.company?.location || 'Remote / On-site'}
        </span>
        <span className="drive-meta-item">
          <Calendar size={15} />
          Drive: {formatDate(drive.driveDate)}
        </span>
        <span className="drive-meta-item">
          <Clock size={15} />
          Deadline: {formatDate(drive.applicationDeadline)}
        </span>
      </div>

      {drive.description && (
        <p style={{ margin: 0, fontSize: '0.86rem', color: '#475569' }}>{drive.description}</p>
      )}

      <div className="criteria-box">
        <div style={{ fontWeight: 600, color: '#334155' }}>Eligibility Criteria</div>
        <div className="criteria-pills">
          <span className="pill">Min CGPA: {Number(criteria.minCGPA ?? 0).toFixed(2)}</span>
          <span className="pill">Max Backlogs: {criteria.maxBacklogs ?? 0}</span>
          <span className="pill">Branches: {branchesText}</span>
          <span className="pill">{drive.jobType}</span>
        </div>
      </div>

      <div className={`eligibility-banner ${eligibility.eligible ? 'eligible' : 'ineligible'}`}>
        {eligibility.eligible ? (
          <>
            <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>You meet all eligibility criteria and can apply for this drive.</span>
          </>
        ) : (
          <>
            <XCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>Not Eligible:</strong>{' '}
              {eligibility.reasons?.length
                ? eligibility.reasons.join(' • ')
                : 'Criteria not met'}
            </div>
          </>
        )}
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto' }}>
        <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
          {drive.applicationCount || 0} student(s) applied
        </span>

        {drive.hasApplied ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.8rem', color: '#475569', fontWeight: 600 }}>Status:</span>
            <StatusBadge status={drive.applicationStatus} />
          </div>
        ) : (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={!eligibility.eligible || applyingId === drive._id}
            onClick={() => onApply(drive)}
          >
            {applyingId === drive._id ? 'Submitting...' : 'Apply Now'}
          </button>
        )}
      </div>
    </div>
  );
};

export default DriveCard;
