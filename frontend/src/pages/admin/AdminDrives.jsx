import { useEffect, useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from '../../components/Icons';
import api, { getErrorMessage } from '../../api/axios';
import { BRANCHES, DRIVE_STATUSES, JOB_TYPES } from '../../constants/options';
import LoadingSpinner from '../../components/LoadingSpinner';
import AlertMessage from '../../components/AlertMessage';
import EmptyState from '../../components/EmptyState';
import StatusBadge from '../../components/StatusBadge';
import Modal from '../../components/Modal';
import ConfirmDialog from '../../components/ConfirmDialog';

const toDateInput = (value) => {
  if (!value) return '';
  return new Date(value).toISOString().split('T')[0];
};

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '-';

const INITIAL_DRIVE = {
  company: '',
  title: '',
  jobRole: '',
  jobType: 'Full-Time',
  packageLPA: '',
  location: '',
  description: '',
  driveDate: '',
  applicationDeadline: '',
  status: 'Upcoming',
  minCGPA: '6.5',
  maxBacklogs: '0',
  allowedBranches: [],
};

const AdminDrives = () => {
  const [drives, setDrives] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingDrive, setEditingDrive] = useState(null);
  const [form, setForm] = useState(INITIAL_DRIVE);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (statusFilter !== 'ALL') params.status = statusFilter;

      const [drivesRes, companiesRes] = await Promise.all([
        api.get('/drives', { params }),
        api.get('/companies'),
      ]);
      setDrives(drivesRes.data.drives || []);
      setCompanies(companiesRes.data.companies || []);
    } catch (error) {
      setFeedback({ type: 'error', message: getErrorMessage(error, 'Failed to load placement drives') });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [statusFilter]);

  const openCreateModal = () => {
    setEditingDrive(null);
    setForm({
      ...INITIAL_DRIVE,
      company: companies[0]?._id || '',
    });
    setErrors({});
    setModalOpen(true);
  };

  const openEditModal = (drive) => {
    setEditingDrive(drive);
    setForm({
      company: drive.company?._id || '',
      title: drive.title || '',
      jobRole: drive.jobRole || '',
      jobType: drive.jobType || 'Full-Time',
      packageLPA: drive.packageLPA ?? '',
      location: drive.location || '',
      description: drive.description || '',
      driveDate: toDateInput(drive.driveDate),
      applicationDeadline: toDateInput(drive.applicationDeadline),
      status: drive.status || 'Upcoming',
      minCGPA: drive.eligibilityCriteria?.minCGPA ?? 0,
      maxBacklogs: drive.eligibilityCriteria?.maxBacklogs ?? 0,
      allowedBranches: drive.eligibilityCriteria?.allowedBranches || [],
    });
    setErrors({});
    setModalOpen(true);
  };

  const toggleBranch = (branch) => {
    setForm((prev) => ({
      ...prev,
      allowedBranches: prev.allowedBranches.includes(branch)
        ? prev.allowedBranches.filter((b) => b !== branch)
        : [...prev.allowedBranches, branch],
    }));
  };

  const validate = () => {
    const next = {};
    if (!form.company) next.company = 'Please select a company';
    if (!form.title.trim()) next.title = 'Drive title is required';
    if (!form.jobRole.trim()) next.jobRole = 'Job role is required';
    const pkg = Number(form.packageLPA);
    if (form.packageLPA === '' || Number.isNaN(pkg) || pkg < 0) {
      next.packageLPA = 'Valid package (LPA) is required';
    }
    if (!form.driveDate) next.driveDate = 'Drive date is required';
    if (!form.applicationDeadline) next.applicationDeadline = 'Application deadline is required';

    const minCgpa = Number(form.minCGPA);
    if (form.minCGPA === '' || Number.isNaN(minCgpa) || minCgpa < 0 || minCgpa > 10) {
      next.minCGPA = 'Min CGPA must be between 0 and 10';
    }
    const maxB = Number(form.maxBacklogs);
    if (form.maxBacklogs === '' || !Number.isInteger(maxB) || maxB < 0) {
      next.maxBacklogs = 'Max backlogs must be a whole number >= 0';
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);

    const payload = {
      company: form.company,
      title: form.title.trim(),
      jobRole: form.jobRole.trim(),
      jobType: form.jobType,
      packageLPA: Number(form.packageLPA),
      location: form.location.trim(),
      description: form.description.trim(),
      driveDate: form.driveDate,
      applicationDeadline: form.applicationDeadline,
      status: form.status,
      eligibilityCriteria: {
        minCGPA: Number(form.minCGPA),
        maxBacklogs: Number(form.maxBacklogs),
        allowedBranches: form.allowedBranches,
      },
    };

    try {
      if (editingDrive) {
        const { data } = await api.put(`/drives/${editingDrive._id}`, payload);
        setFeedback({ type: 'success', message: data.message });
      } else {
        const { data } = await api.post('/drives', payload);
        setFeedback({ type: 'success', message: data.message });
      }
      setModalOpen(false);
      fetchData();
    } catch (error) {
      setFeedback({ type: 'error', message: getErrorMessage(error, 'Failed to save placement drive') });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const { data } = await api.delete(`/drives/${deleteTarget._id}`);
      setFeedback({ type: 'success', message: data.message });
      setDeleteTarget(null);
      fetchData();
    } catch (error) {
      setFeedback({ type: 'error', message: getErrorMessage(error, 'Failed to delete drive') });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Manage Placement Drives & Eligibility</h2>
          <p className="page-subtitle">
            Create drives, update schedules, and configure CGPA, backlog, and branch criteria.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={openCreateModal}
          disabled={companies.length === 0}
        >
          <Plus size={17} />
          Create Drive
        </button>
      </div>

      {companies.length === 0 && !loading && (
        <AlertMessage
          type="error"
          message="Add at least one company in Manage Companies before creating a placement drive."
        />
      )}

      <AlertMessage
        type={feedback.type || 'error'}
        message={feedback.message}
        onClose={() => setFeedback({ type: '', message: '' })}
      />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          fetchData();
        }}
        className="toolbar"
      >
        <div className="search-box">
          <Search size={17} />
          <input
            type="text"
            className="form-input"
            placeholder="Search by company, job role, or drive title..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          className="form-select"
          style={{ width: 'auto', minWidth: 160 }}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="ALL">All Statuses</option>
          {DRIVE_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>

        <button type="submit" className="btn btn-secondary">
          Search
        </button>
      </form>

      <div className="card">
        {loading ? (
          <LoadingSpinner label="Loading placement drives..." />
        ) : drives.length === 0 ? (
          <EmptyState
            title="No placement drives found"
            description="Create a campus placement drive to open applications for students."
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Company & Drive</th>
                  <th>Role & Package</th>
                  <th>Eligibility Criteria</th>
                  <th>Schedule</th>
                  <th>Applicants</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {drives.map((d) => {
                  const crit = d.eligibilityCriteria || {};
                  return (
                    <tr key={d._id}>
                      <td>
                        <div style={{ fontWeight: 700 }}>{d.company?.name}</div>
                        <div style={{ fontSize: '0.78rem', color: '#64748b' }}>{d.title}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{d.jobRole}</div>
                        <div style={{ fontSize: '0.78rem', color: '#2563eb', fontWeight: 600 }}>
                          {d.packageLPA} LPA • {d.jobType}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontSize: '0.82rem' }}>
                          Min CGPA: <strong>{Number(crit.minCGPA ?? 0).toFixed(2)}</strong> • Max Backlogs:{' '}
                          <strong>{crit.maxBacklogs ?? 0}</strong>
                        </div>
                        <div style={{ fontSize: '0.76rem', color: '#64748b' }}>
                          {crit.allowedBranches?.length
                            ? crit.allowedBranches.join(', ')
                            : 'All Branches'}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontSize: '0.82rem' }}>Drive: {formatDate(d.driveDate)}</div>
                        <div style={{ fontSize: '0.76rem', color: '#64748b' }}>
                          Deadline: {formatDate(d.applicationDeadline)}
                        </div>
                      </td>
                      <td>
                        <strong>{d.applicationCount || 0}</strong>
                      </td>
                      <td>
                        <StatusBadge status={d.status} />
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.4rem' }}>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => openEditModal(d)}
                            title="Edit Drive & Eligibility"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost-danger btn-sm"
                            onClick={() => setDeleteTarget(d)}
                            title="Delete Drive"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingDrive ? 'Update Placement Drive' : 'Create Placement Drive'}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="drive-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editingDrive ? 'Update Drive' : 'Create Drive'}
            </button>
          </>
        }
      >
        <form id="drive-form" onSubmit={handleSave} noValidate>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Company *</label>
              <select
                className={`form-select ${errors.company ? 'input-error' : ''}`}
                value={form.company}
                onChange={(e) => setForm({ ...form, company: e.target.value })}
              >
                <option value="">Select company</option>
                {companies.map((c) => (
                  <option key={c._id} value={c._id}>{c.name}</option>
                ))}
              </select>
              {errors.company && <span className="field-error">{errors.company}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">Drive Status *</label>
              <select
                className="form-select"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                {DRIVE_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div className="form-group full-width">
              <label className="form-label">Drive Title *</label>
              <input
                className={`form-input ${errors.title ? 'input-error' : ''}`}
                placeholder="e.g. TechNova Campus Hiring 2026"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
              {errors.title && <span className="field-error">{errors.title}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">Job Role *</label>
              <input
                className={`form-input ${errors.jobRole ? 'input-error' : ''}`}
                placeholder="e.g. Software Development Engineer"
                value={form.jobRole}
                onChange={(e) => setForm({ ...form, jobRole: e.target.value })}
              />
              {errors.jobRole && <span className="field-error">{errors.jobRole}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">Job Type</label>
              <select
                className="form-select"
                value={form.jobType}
                onChange={(e) => setForm({ ...form, jobType: e.target.value })}
              >
                {JOB_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Package (LPA) *</label>
              <input
                type="number"
                step="0.1"
                min="0"
                className={`form-input ${errors.packageLPA ? 'input-error' : ''}`}
                value={form.packageLPA}
                onChange={(e) => setForm({ ...form, packageLPA: e.target.value })}
              />
              {errors.packageLPA && <span className="field-error">{errors.packageLPA}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">Location</label>
              <input
                className="form-input"
                placeholder="e.g. Bengaluru"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Drive Date *</label>
              <input
                type="date"
                className={`form-input ${errors.driveDate ? 'input-error' : ''}`}
                value={form.driveDate}
                onChange={(e) => setForm({ ...form, driveDate: e.target.value })}
              />
              {errors.driveDate && <span className="field-error">{errors.driveDate}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">Application Deadline *</label>
              <input
                type="date"
                className={`form-input ${errors.applicationDeadline ? 'input-error' : ''}`}
                value={form.applicationDeadline}
                onChange={(e) => setForm({ ...form, applicationDeadline: e.target.value })}
              />
              {errors.applicationDeadline && (
                <span className="field-error">{errors.applicationDeadline}</span>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">Minimum CGPA *</label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="10"
                className={`form-input ${errors.minCGPA ? 'input-error' : ''}`}
                value={form.minCGPA}
                onChange={(e) => setForm({ ...form, minCGPA: e.target.value })}
              />
              {errors.minCGPA && <span className="field-error">{errors.minCGPA}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">Max Allowed Backlogs *</label>
              <input
                type="number"
                min="0"
                step="1"
                className={`form-input ${errors.maxBacklogs ? 'input-error' : ''}`}
                value={form.maxBacklogs}
                onChange={(e) => setForm({ ...form, maxBacklogs: e.target.value })}
              />
              {errors.maxBacklogs && <span className="field-error">{errors.maxBacklogs}</span>}
            </div>

            <div className="form-group full-width">
              <label className="form-label">
                Allowed Branches (leave all unselected to allow every branch)
              </label>
              <div className="branch-checkbox-grid">
                {BRANCHES.map((branch) => {
                  const active = form.allowedBranches.includes(branch);
                  return (
                    <button
                      key={branch}
                      type="button"
                      className={`branch-chip ${active ? 'selected' : ''}`}
                      onClick={() => toggleBranch(branch)}
                    >
                      {branch}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="form-group full-width">
              <label className="form-label">Job Description & Notes</label>
              <textarea
                rows={3}
                className="form-textarea"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Placement Drive"
        confirmText="Delete"
        message={`Delete "${deleteTarget?.title}"? All applications submitted to this drive will also be removed.`}
      />
    </div>
  );
};

export default AdminDrives;
