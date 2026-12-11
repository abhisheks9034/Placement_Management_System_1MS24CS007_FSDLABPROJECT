import { useEffect, useState } from 'react';
import { Globe, Mail, MapPin, Pencil, Plus, Search, Trash2 } from '../../components/Icons';
import api, { getErrorMessage } from '../../api/axios';
import LoadingSpinner from '../../components/LoadingSpinner';
import AlertMessage from '../../components/AlertMessage';
import EmptyState from '../../components/EmptyState';
import Modal from '../../components/Modal';
import ConfirmDialog from '../../components/ConfirmDialog';

const INITIAL_COMPANY = {
  name: '',
  industry: '',
  location: '',
  website: '',
  description: '',
  hrName: '',
  hrEmail: '',
  hrPhone: '',
};

const AdminCompanies = () => {
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState(null);
  const [form, setForm] = useState(INITIAL_COMPANY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchCompanies = async () => {
    setLoading(true);
    try {
      const params = search.trim() ? { search: search.trim() } : {};
      const { data } = await api.get('/companies', { params });
      setCompanies(data.companies || []);
    } catch (error) {
      setFeedback({ type: 'error', message: getErrorMessage(error, 'Failed to load companies') });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCompanies();
  }, []);

  const openCreateModal = () => {
    setEditingCompany(null);
    setForm(INITIAL_COMPANY);
    setErrors({});
    setModalOpen(true);
  };

  const openEditModal = (company) => {
    setEditingCompany(company);
    setForm({
      name: company.name || '',
      industry: company.industry || '',
      location: company.location || '',
      website: company.website || '',
      description: company.description || '',
      hrName: company.hrName || '',
      hrEmail: company.hrEmail || '',
      hrPhone: company.hrPhone || '',
    });
    setErrors({});
    setModalOpen(true);
  };

  const validate = () => {
    const next = {};
    if (!form.name.trim()) next.name = 'Company name is required';
    if (!form.industry.trim()) next.industry = 'Industry is required';
    if (!form.location.trim()) next.location = 'Location is required';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      if (editingCompany) {
        const { data } = await api.put(`/companies/${editingCompany._id}`, form);
        setFeedback({ type: 'success', message: data.message });
      } else {
        const { data } = await api.post('/companies', form);
        setFeedback({ type: 'success', message: data.message });
      }
      setModalOpen(false);
      fetchCompanies();
    } catch (error) {
      setFeedback({ type: 'error', message: getErrorMessage(error, 'Failed to save company') });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const { data } = await api.delete(`/companies/${deleteTarget._id}`);
      setFeedback({ type: 'success', message: data.message });
      setDeleteTarget(null);
      fetchCompanies();
    } catch (error) {
      setFeedback({ type: 'error', message: getErrorMessage(error, 'Failed to delete company') });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Manage Companies</h2>
          <p className="page-subtitle">
            Add and maintain recruiting companies, HR contacts, and campus partners.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreateModal}>
          <Plus size={17} />
          Add Company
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
          fetchCompanies();
        }}
        className="toolbar"
      >
        <div className="search-box">
          <Search size={17} />
          <input
            type="text"
            className="form-input"
            placeholder="Search companies by name, industry, or location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <button type="submit" className="btn btn-secondary">
          Search
        </button>
      </form>

      {loading ? (
        <LoadingSpinner label="Loading companies..." />
      ) : companies.length === 0 ? (
        <div className="card">
          <EmptyState
            title="No companies added yet"
            description="Add a recruiting company before creating placement drives."
            action={
              <button type="button" className="btn btn-primary" onClick={openCreateModal}>
                <Plus size={16} />
                Add First Company
              </button>
            }
          />
        </div>
      ) : (
        <div className="cards-grid">
          {companies.map((company) => (
            <div key={company._id} className="drive-card">
              <div className="drive-card-top">
                <div>
                  <div className="drive-company">{company.industry}</div>
                  <h3 className="drive-title">{company.name}</h3>
                </div>
                <span className="badge badge-blue">{company.driveCount || 0} Drive(s)</span>
              </div>

              <div className="drive-meta">
                <span className="drive-meta-item">
                  <MapPin size={15} />
                  {company.location}
                </span>
                {company.website && (
                  <a
                    href={company.website}
                    target="_blank"
                    rel="noreferrer"
                    className="drive-meta-item"
                    style={{ color: '#2563eb' }}
                  >
                    <Globe size={15} />
                    Website
                  </a>
                )}
              </div>

              {company.description && (
                <p style={{ margin: 0, fontSize: '0.86rem', color: '#475569' }}>
                  {company.description}
                </p>
              )}

              {(company.hrName || company.hrEmail) && (
                <div className="criteria-box">
                  <div style={{ fontWeight: 600, marginBottom: '0.2rem' }}>HR Contact</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', color: '#475569' }}>
                    {company.hrName && <span>{company.hrName}</span>}
                    {company.hrEmail && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Mail size={13} /> {company.hrEmail}
                      </span>
                    )}
                    {company.hrPhone && <span>{company.hrPhone}</span>}
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: 'auto' }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => openEditModal(company)}
                >
                  <Pencil size={14} />
                  Edit
                </button>
                <button
                  type="button"
                  className="btn btn-ghost-danger btn-sm"
                  onClick={() => setDeleteTarget(company)}
                >
                  <Trash2 size={14} />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingCompany ? `Edit ${editingCompany.name}` : 'Add Recruiting Company'}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="company-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editingCompany ? 'Update Company' : 'Add Company'}
            </button>
          </>
        }
      >
        <form id="company-form" onSubmit={handleSave} noValidate>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Company Name *</label>
              <input
                className={`form-input ${errors.name ? 'input-error' : ''}`}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
              {errors.name && <span className="field-error">{errors.name}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">Industry *</label>
              <input
                className={`form-input ${errors.industry ? 'input-error' : ''}`}
                placeholder="e.g. Cloud Software, FinTech"
                value={form.industry}
                onChange={(e) => setForm({ ...form, industry: e.target.value })}
              />
              {errors.industry && <span className="field-error">{errors.industry}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">Location *</label>
              <input
                className={`form-input ${errors.location ? 'input-error' : ''}`}
                placeholder="e.g. Bengaluru, India"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
              />
              {errors.location && <span className="field-error">{errors.location}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">Website</label>
              <input
                className="form-input"
                placeholder="https://company.com"
                value={form.website}
                onChange={(e) => setForm({ ...form, website: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">HR Name</label>
              <input
                className="form-input"
                value={form.hrName}
                onChange={(e) => setForm({ ...form, hrName: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">HR Email</label>
              <input
                type="email"
                className="form-input"
                value={form.hrEmail}
                onChange={(e) => setForm({ ...form, hrEmail: e.target.value })}
              />
            </div>

            <div className="form-group full-width">
              <label className="form-label">HR Phone</label>
              <input
                className="form-input"
                value={form.hrPhone}
                onChange={(e) => setForm({ ...form, hrPhone: e.target.value })}
              />
            </div>

            <div className="form-group full-width">
              <label className="form-label">Description</label>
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
        title="Delete Company"
        confirmText="Delete"
        message={`Delete ${deleteTarget?.name}? All placement drives and student applications associated with this company will also be removed.`}
      />
    </div>
  );
};

export default AdminCompanies;
