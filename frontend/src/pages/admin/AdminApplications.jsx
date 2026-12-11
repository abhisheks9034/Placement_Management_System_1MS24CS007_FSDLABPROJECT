import { useEffect, useState } from 'react';
import { Pencil, Search } from '../../components/Icons';
import api, { getErrorMessage } from '../../api/axios';
import { APPLICATION_STATUSES, BRANCHES } from '../../constants/options';
import LoadingSpinner from '../../components/LoadingSpinner';
import AlertMessage from '../../components/AlertMessage';
import EmptyState from '../../components/EmptyState';
import StatusBadge from '../../components/StatusBadge';
import Modal from '../../components/Modal';

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '-';

const AdminApplications = () => {
  const [applications, setApplications] = useState([]);
  const [drives, setDrives] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [driveFilter, setDriveFilter] = useState('ALL');
  const [branchFilter, setBranchFilter] = useState('ALL');
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const [selectedApp, setSelectedApp] = useState(null);
  const [nextStatus, setNextStatus] = useState('Applied');
  const [remarks, setRemarks] = useState('');
  const [updating, setUpdating] = useState(false);

  const fetchApplications = async () => {
    setLoading(true);
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (statusFilter !== 'ALL') params.status = statusFilter;
      if (driveFilter !== 'ALL') params.driveId = driveFilter;
      if (branchFilter !== 'ALL') params.branch = branchFilter;

      const [appsRes, drivesRes] = await Promise.all([
        api.get('/applications', { params }),
        api.get('/drives'),
      ]);
      setApplications(appsRes.data.applications || []);
      setDrives(drivesRes.data.drives || []);
    } catch (error) {
      setFeedback({ type: 'error', message: getErrorMessage(error, 'Failed to load applications') });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplications();
  }, [statusFilter, driveFilter, branchFilter]);

  const openUpdateModal = (app) => {
    setSelectedApp(app);
    setNextStatus(app.status);
    setRemarks(app.remarks || '');
  };

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    if (!selectedApp) return;
    setUpdating(true);
    try {
      const { data } = await api.put(`/applications/${selectedApp._id}/status`, {
        status: nextStatus,
        remarks,
      });
      setFeedback({ type: 'success', message: data.message });
      setApplications((prev) =>
        prev.map((a) => (a._id === selectedApp._id ? data.application : a))
      );
      setSelectedApp(null);
    } catch (error) {
      setFeedback({ type: 'error', message: getErrorMessage(error, 'Failed to update status') });
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Student Applications & Selection</h2>
          <p className="page-subtitle">
            Review candidate eligibility, filter by drive or branch, and update selection statuses.
          </p>
        </div>
      </div>

      <AlertMessage
        type={feedback.type || 'error'}
        message={feedback.message}
        onClose={() => setFeedback({ type: '', message: '' })}
      />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          fetchApplications();
        }}
        className="toolbar"
      >
        <div className="search-box">
          <Search size={17} />
          <input
            type="text"
            className="form-input"
            placeholder="Search student name, USN, company, or role..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          className="form-select"
          style={{ width: 'auto', minWidth: 160 }}
          value={driveFilter}
          onChange={(e) => setDriveFilter(e.target.value)}
        >
          <option value="ALL">All Drives</option>
          {drives.map((d) => (
            <option key={d._id} value={d._id}>
              {d.company?.name} — {d.jobRole}
            </option>
          ))}
        </select>

        <select
          className="form-select"
          style={{ width: 'auto', minWidth: 140 }}
          value={branchFilter}
          onChange={(e) => setBranchFilter(e.target.value)}
        >
          <option value="ALL">All Branches</option>
          {BRANCHES.map((b) => (
            <option key={b} value={b}>{b}</option>
          ))}
        </select>

        <select
          className="form-select"
          style={{ width: 'auto', minWidth: 165 }}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="ALL">All Statuses</option>
          {APPLICATION_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>

        <button type="submit" className="btn btn-secondary">
          Search
        </button>
      </form>

      <div className="card">
        {loading ? (
          <LoadingSpinner label="Loading student applications..." />
        ) : applications.length === 0 ? (
          <EmptyState
            title="No student applications found"
            description="Applications submitted by students will appear here."
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Academics</th>
                  <th>Company & Role</th>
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
                      <div style={{ fontWeight: 700 }}>{app.student?.name}</div>
                      <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                        {app.student?.usn} • {app.student?.email}
                      </div>
                    </td>
                    <td>
                      <div>
                        <strong>{app.student?.branch}</strong> • CGPA{' '}
                        <strong>{Number(app.student?.cgpa || 0).toFixed(2)}</strong>
                      </div>
                      <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                        Backlogs: {app.student?.backlogs ?? 0}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{app.company?.name}</div>
                      <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                        {app.drive?.jobRole} ({app.drive?.packageLPA} LPA)
                      </div>
                    </td>
                    <td>{formatDate(app.appliedAt)}</td>
                    <td>
                      <StatusBadge status={app.status} />
                    </td>
                    <td style={{ maxWidth: 220, color: '#475569' }}>
                      {app.remarks || <span style={{ color: '#94a3b8' }}>—</span>}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => openUpdateModal(app)}
                      >
                        <Pencil size={14} />
                        Update Status
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        isOpen={Boolean(selectedApp)}
        onClose={() => setSelectedApp(null)}
        title="Update Application Status"
        small
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setSelectedApp(null)}>
              Cancel
            </button>
            <button type="submit" form="status-form" className="btn btn-primary" disabled={updating}>
              {updating ? 'Updating...' : 'Save Status'}
            </button>
          </>
        }
      >
        {selectedApp && (
          <form id="status-form" onSubmit={handleStatusUpdate}>
            <div className="criteria-box" style={{ marginBottom: '1rem' }}>
              <div style={{ fontWeight: 700 }}>{selectedApp.student?.name}</div>
              <div style={{ fontSize: '0.82rem', color: '#475569' }}>
                {selectedApp.student?.usn} • {selectedApp.company?.name} — {selectedApp.drive?.jobRole}
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <label className="form-label">Selection Status</label>
              <select
                className="form-select"
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value)}
              >
                {APPLICATION_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Remarks / Interview Notes</label>
              <textarea
                rows={3}
                className="form-textarea"
                placeholder="e.g. Technical interview scheduled for Friday 10:00 AM"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
              />
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};

export default AdminApplications;
