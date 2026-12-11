import { useEffect, useState } from 'react';
import { Eye, Pencil, Plus, Search, Trash2 } from '../../components/Icons';
import api, { getErrorMessage } from '../../api/axios';
import { BRANCHES } from '../../constants/options';
import LoadingSpinner from '../../components/LoadingSpinner';
import AlertMessage from '../../components/AlertMessage';
import EmptyState from '../../components/EmptyState';
import StatusBadge from '../../components/StatusBadge';
import Modal from '../../components/Modal';
import ConfirmDialog from '../../components/ConfirmDialog';

const INITIAL_FORM = {
  name: '',
  usn: '',
  email: '',
  password: '',
  branch: 'CSE',
  cgpa: '',
  backlogs: '0',
  phone: '',
  graduationYear: '2026',
  skills: '',
};

const AdminStudents = () => {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState('ALL');
  const [placedFilter, setPlacedFilter] = useState('ALL');
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [detailData, setDetailData] = useState(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (branchFilter !== 'ALL') params.branch = branchFilter;
      if (placedFilter !== 'ALL') params.isPlaced = placedFilter;

      const { data } = await api.get('/students', { params });
      setStudents(data.students || []);
    } catch (error) {
      setFeedback({ type: 'error', message: getErrorMessage(error, 'Failed to load students') });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, [branchFilter, placedFilter]);

  const openCreateModal = () => {
    setEditingStudent(null);
    setForm(INITIAL_FORM);
    setFormErrors({});
    setModalOpen(true);
  };

  const openEditModal = (student) => {
    setEditingStudent(student);
    setForm({
      name: student.name || '',
      usn: student.usn || '',
      email: student.email || '',
      password: '',
      branch: student.branch || 'CSE',
      cgpa: student.cgpa ?? '',
      backlogs: student.backlogs ?? 0,
      phone: student.phone || '',
      graduationYear: student.graduationYear || 2026,
      skills: Array.isArray(student.skills) ? student.skills.join(', ') : '',
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const validateForm = () => {
    const next = {};
    if (!form.name.trim()) next.name = 'Name is required';
    if (!form.usn.trim()) next.usn = 'USN is required';
    if (!form.email.trim() || !/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      next.email = 'Valid email is required';
    }
    if (!editingStudent && (!form.password || form.password.length < 6)) {
      next.password = 'Password (min 6 chars) is required for new students';
    }
    const cgpaNum = Number(form.cgpa);
    if (form.cgpa === '' || Number.isNaN(cgpaNum) || cgpaNum < 0 || cgpaNum > 10) {
      next.cgpa = 'CGPA must be between 0 and 10';
    }
    const backlogsNum = Number(form.backlogs);
    if (form.backlogs === '' || !Number.isInteger(backlogsNum) || backlogsNum < 0) {
      next.backlogs = 'Backlogs must be a whole number >= 0';
    }
    setFormErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        usn: form.usn.trim().toUpperCase(),
        email: form.email.trim(),
        branch: form.branch,
        cgpa: Number(form.cgpa),
        backlogs: Number(form.backlogs),
        phone: form.phone.trim(),
        graduationYear: Number(form.graduationYear),
        skills: form.skills,
      };
      if (!editingStudent) {
        payload.password = form.password;
        const { data } = await api.post('/students', payload);
        setFeedback({ type: 'success', message: data.message });
      } else {
        const { data } = await api.put(`/students/${editingStudent._id}`, payload);
        setFeedback({ type: 'success', message: data.message });
      }
      setModalOpen(false);
      fetchStudents();
    } catch (error) {
      setFeedback({ type: 'error', message: getErrorMessage(error, 'Failed to save student') });
    } finally {
      setSaving(false);
    }
  };

  const viewDetails = async (studentId) => {
    try {
      const { data } = await api.get(`/students/${studentId}`);
      setDetailData(data);
      setDetailOpen(true);
    } catch (error) {
      setFeedback({ type: 'error', message: getErrorMessage(error, 'Failed to load student details') });
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const { data } = await api.delete(`/students/${deleteTarget._id}`);
      setFeedback({ type: 'success', message: data.message });
      setDeleteTarget(null);
      fetchStudents();
    } catch (error) {
      setFeedback({ type: 'error', message: getErrorMessage(error, 'Failed to delete student') });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Manage Student Records</h2>
          <p className="page-subtitle">
            View, search, filter, add, edit, or remove student academic records.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreateModal}>
          <Plus size={17} />
          Add Student
        </button>
      </div>

      <AlertMessage
        type={feedback.type || 'error'}
        message={feedback.message}
        onClose={() => setFeedback({ type: '', message: '' })}
      />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          fetchStudents();
        }}
        className="toolbar"
      >
        <div className="search-box">
          <Search size={17} />
          <input
            type="text"
            className="form-input"
            placeholder="Search by name, USN, or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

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
          style={{ width: 'auto', minWidth: 150 }}
          value={placedFilter}
          onChange={(e) => setPlacedFilter(e.target.value)}
        >
          <option value="ALL">All Statuses</option>
          <option value="true">Placed</option>
          <option value="false">Unplaced</option>
        </select>

        <button type="submit" className="btn btn-secondary">
          Search
        </button>
      </form>

      <div className="card">
        {loading ? (
          <LoadingSpinner label="Loading student records..." />
        ) : students.length === 0 ? (
          <EmptyState
            title="No student records found"
            description="Add a new student or adjust your filters."
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>USN</th>
                  <th>Branch</th>
                  <th>CGPA</th>
                  <th>Backlogs</th>
                  <th>Applications</th>
                  <th>Placement</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => (
                  <tr key={s._id}>
                    <td>
                      <div style={{ fontWeight: 700 }}>{s.name}</div>
                      <div style={{ fontSize: '0.78rem', color: '#64748b' }}>{s.email}</div>
                    </td>
                    <td>
                      <code>{s.usn}</code>
                    </td>
                    <td>{s.branch}</td>
                    <td>
                      <strong>{Number(s.cgpa).toFixed(2)}</strong>
                    </td>
                    <td>{s.backlogs}</td>
                    <td>{s.applicationCount || 0}</td>
                    <td>
                      <StatusBadge status={s.isPlaced ? 'Placed' : 'Unplaced'} />
                      {s.placedCompany?.name && (
                        <div style={{ fontSize: '0.75rem', color: '#16a34a', marginTop: 2 }}>
                          {s.placedCompany.name}
                        </div>
                      )}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => viewDetails(s._id)}
                          title="View Details"
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => openEditModal(s)}
                          title="Edit Student"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost-danger btn-sm"
                          onClick={() => setDeleteTarget(s)}
                          title="Delete Student"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingStudent ? `Edit Student — ${editingStudent.usn}` : 'Add New Student'}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="student-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editingStudent ? 'Update Student' : 'Create Student'}
            </button>
          </>
        }
      >
        <form id="student-form" onSubmit={handleSave} noValidate>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Full Name *</label>
              <input
                className={`form-input ${formErrors.name ? 'input-error' : ''}`}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
              {formErrors.name && <span className="field-error">{formErrors.name}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">USN *</label>
              <input
                className={`form-input ${formErrors.usn ? 'input-error' : ''}`}
                value={form.usn}
                onChange={(e) => setForm({ ...form, usn: e.target.value })}
              />
              {formErrors.usn && <span className="field-error">{formErrors.usn}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">Email *</label>
              <input
                type="email"
                className={`form-input ${formErrors.email ? 'input-error' : ''}`}
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
              {formErrors.email && <span className="field-error">{formErrors.email}</span>}
            </div>

            {!editingStudent && (
              <div className="form-group">
                <label className="form-label">Initial Password *</label>
                <input
                  type="password"
                  className={`form-input ${formErrors.password ? 'input-error' : ''}`}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
                {formErrors.password && <span className="field-error">{formErrors.password}</span>}
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Branch *</label>
              <select
                className="form-select"
                value={form.branch}
                onChange={(e) => setForm({ ...form, branch: e.target.value })}
              >
                {BRANCHES.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">CGPA *</label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="10"
                className={`form-input ${formErrors.cgpa ? 'input-error' : ''}`}
                value={form.cgpa}
                onChange={(e) => setForm({ ...form, cgpa: e.target.value })}
              />
              {formErrors.cgpa && <span className="field-error">{formErrors.cgpa}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">Backlogs *</label>
              <input
                type="number"
                min="0"
                step="1"
                className={`form-input ${formErrors.backlogs ? 'input-error' : ''}`}
                value={form.backlogs}
                onChange={(e) => setForm({ ...form, backlogs: e.target.value })}
              />
              {formErrors.backlogs && <span className="field-error">{formErrors.backlogs}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">Phone</label>
              <input
                className="form-input"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>

            <div className="form-group full-width">
              <label className="form-label">Skills (comma separated)</label>
              <input
                className="form-input"
                value={form.skills}
                onChange={(e) => setForm({ ...form, skills: e.target.value })}
              />
            </div>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={detailOpen}
        onClose={() => setDetailOpen(false)}
        title={detailData ? `${detailData.student?.name} (${detailData.student?.usn})` : 'Student Profile'}
      >
        {detailData && (
          <div style={{ display: 'grid', gap: '1rem' }}>
            <div className="criteria-box">
              <div><strong>Email:</strong> {detailData.student.email}</div>
              <div><strong>Branch:</strong> {detailData.student.branch}</div>
              <div><strong>CGPA:</strong> {Number(detailData.student.cgpa).toFixed(2)}</div>
              <div><strong>Backlogs:</strong> {detailData.student.backlogs}</div>
              <div><strong>Phone:</strong> {detailData.student.phone || 'Not provided'}</div>
              <div>
                <strong>Skills:</strong>{' '}
                {detailData.student.skills?.length ? detailData.student.skills.join(', ') : 'None listed'}
              </div>
            </div>

            <div>
              <h4 style={{ margin: '0 0 0.5rem' }}>
                Applications ({detailData.applications?.length || 0})
              </h4>
              {detailData.applications?.length === 0 ? (
                <p style={{ color: '#64748b', margin: 0 }}>No applications submitted yet.</p>
              ) : (
                <div style={{ display: 'grid', gap: '0.5rem' }}>
                  {detailData.applications.map((app) => (
                    <div
                      key={app._id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '0.65rem 0.8rem',
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 600 }}>{app.company?.name}</div>
                        <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
                          {app.drive?.jobRole} • {app.drive?.packageLPA} LPA
                        </div>
                      </div>
                      <StatusBadge status={app.status} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Student Record"
        confirmText="Delete"
        message={`Delete ${deleteTarget?.name} (${deleteTarget?.usn})? This will also remove their user account and all applications.`}
      />
    </div>
  );
};

export default AdminStudents;
