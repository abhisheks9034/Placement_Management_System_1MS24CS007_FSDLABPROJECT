import { useEffect, useState } from 'react';
import { Trash2 } from '../../components/Icons';
import api, { getErrorMessage } from '../../api/axios';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import AlertMessage from '../../components/AlertMessage';
import EmptyState from '../../components/EmptyState';
import ConfirmDialog from '../../components/ConfirmDialog';

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '-';

const StudentApplications = () => {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', message: '' });
  const [withdrawTarget, setWithdrawTarget] = useState(null);
  const [withdrawing, setWithdrawing] = useState(false);

  const fetchApplications = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/applications/me');
      setApplications(data.applications || []);
    } catch (error) {
      setFeedback({ type: 'error', message: getErrorMessage(error, 'Failed to load applications') });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplications();
  }, []);

  const handleWithdraw = async () => {
    if (!withdrawTarget) return;
    setWithdrawing(true);
    try {
      const { data } = await api.delete(`/applications/${withdrawTarget._id}`);
      setFeedback({ type: 'success', message: data.message });
      setApplications((prev) => prev.filter((a) => a._id !== withdrawTarget._id));
      setWithdrawTarget(null);
    } catch (error) {
      setFeedback({ type: 'error', message: getErrorMessage(error, 'Failed to withdraw application') });
      setWithdrawTarget(null);
    } finally {
      setWithdrawing(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>My Applications</h2>
          <p className="page-subtitle">
            Track every company you have applied to and view live selection status updates.
          </p>
        </div>
      </div>

      <AlertMessage
        type={feedback.type || 'error'}
        message={feedback.message}
        onClose={() => setFeedback({ type: '', message: '' })}
      />

      <div className="card">
        {loading ? (
          <LoadingSpinner label="Loading your applications..." />
        ) : applications.length === 0 ? (
          <EmptyState
            title="You haven't applied to any drives yet"
            description="Visit Placement Drives to check your eligibility and apply."
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Company</th>
                  <th>Job Role</th>
                  <th>Package</th>
                  <th>Drive Date</th>
                  <th>Applied On</th>
                  <th>Status</th>
                  <th>Remarks</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {applications.map((app) => (
                  <tr key={app._id}>
                    <td>
                      <div style={{ fontWeight: 700 }}>{app.company?.name}</div>
                      <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                        {app.company?.location}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{app.drive?.jobRole}</div>
                      <div style={{ fontSize: '0.78rem', color: '#64748b' }}>{app.drive?.jobType}</div>
                    </td>
                    <td>
                      <strong>{app.drive?.packageLPA} LPA</strong>
                    </td>
                    <td>{formatDate(app.drive?.driveDate)}</td>
                    <td>{formatDate(app.appliedAt)}</td>
                    <td>
                      <StatusBadge status={app.status} />
                    </td>
                    <td style={{ maxWidth: 240, color: '#475569' }}>
                      {app.remarks || <span style={{ color: '#94a3b8' }}>No remarks yet</span>}
                    </td>
                    <td>
                      {app.status === 'Applied' ? (
                        <button
                          type="button"
                          className="btn btn-ghost-danger btn-sm"
                          onClick={() => setWithdrawTarget(app)}
                        >
                          <Trash2 size={14} />
                          Withdraw
                        </button>
                      ) : (
                        <span style={{ fontSize: '0.78rem', color: '#94a3b8' }}>Locked</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={Boolean(withdrawTarget)}
        onClose={() => setWithdrawTarget(null)}
        onConfirm={handleWithdraw}
        loading={withdrawing}
        title="Withdraw Application"
        confirmText="Withdraw"
        message={`Are you sure you want to withdraw your application for ${withdrawTarget?.drive?.jobRole} at ${withdrawTarget?.company?.name}?`}
      />
    </div>
  );
};

export default StudentApplications;
