import { useEffect, useState } from 'react';
import { Save } from '../../components/Icons';
import api, { getErrorMessage } from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { BRANCHES } from '../../constants/options';
import LoadingSpinner from '../../components/LoadingSpinner';
import AlertMessage from '../../components/AlertMessage';
import StatusBadge from '../../components/StatusBadge';

const StudentProfile = () => {
  const { setStudent, refreshProfile } = useAuth();
  const [form, setForm] = useState({
    name: '',
    usn: '',
    branch: 'CSE',
    cgpa: '',
    email: '',
    backlogs: '0',
    phone: '',
    graduationYear: '2026',
    skills: '',
    resumeLink: '',
  });
  const [isPlaced, setIsPlaced] = useState(false);
  const [placedCompany, setPlacedCompany] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const { data } = await api.get('/students/me');
        const s = data.student;
        setForm({
          name: s.name || '',
          usn: s.usn || '',
          branch: s.branch || 'CSE',
          cgpa: s.cgpa ?? '',
          email: s.email || '',
          backlogs: s.backlogs ?? 0,
          phone: s.phone || '',
          graduationYear: s.graduationYear || 2026,
          skills: Array.isArray(s.skills) ? s.skills.join(', ') : '',
          resumeLink: s.resumeLink || '',
        });
        setIsPlaced(Boolean(s.isPlaced));
        setPlacedCompany(s.placedCompany || null);
      } catch (err) {
        setFeedback({ type: 'error', message: getErrorMessage(err, 'Failed to load profile') });
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const validate = () => {
    const next = {};
    if (!form.name.trim() || form.name.trim().length < 2) next.name = 'Name is required';
    if (!form.usn.trim() || form.usn.trim().length < 4) next.usn = 'Valid USN is required';
    if (!form.email.trim() || !/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      next.email = 'Valid email is required';
    }
    const cgpaVal = Number(form.cgpa);
    if (form.cgpa === '' || Number.isNaN(cgpaVal) || cgpaVal < 0 || cgpaVal > 10) {
      next.cgpa = 'CGPA must be between 0 and 10';
    }
    const backlogsVal = Number(form.backlogs);
    if (form.backlogs === '' || !Number.isInteger(backlogsVal) || backlogsVal < 0) {
      next.backlogs = 'Backlogs must be a non-negative integer';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', message: '' });
    if (!validate()) return;

    setSaving(true);
    try {
      const { data } = await api.put('/students/me', {
        name: form.name.trim(),
        usn: form.usn.trim().toUpperCase(),
        branch: form.branch,
        cgpa: Number(form.cgpa),
        email: form.email.trim(),
        backlogs: Number(form.backlogs),
        phone: form.phone.trim(),
        graduationYear: Number(form.graduationYear),
        skills: form.skills,
        resumeLink: form.resumeLink.trim(),
      });
      setStudent(data.student);
      await refreshProfile();
      setFeedback({ type: 'success', message: 'Profile updated successfully!' });
    } catch (error) {
      setFeedback({ type: 'error', message: getErrorMessage(error, 'Failed to update profile') });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading your profile..." />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Student Profile</h2>
          <p className="page-subtitle">
            Keep your academic record up to date for accurate placement drive eligibility.
          </p>
        </div>
        <StatusBadge status={isPlaced ? 'Placed' : 'Unplaced'} />
      </div>

      <AlertMessage
        type={feedback.type || 'error'}
        message={feedback.message}
        onClose={() => setFeedback({ type: '', message: '' })}
      />

      {isPlaced && placedCompany && (
        <div className="alert alert-success">
          <span>
            Placed at <strong>{placedCompany.name}</strong> ({placedCompany.industry})
          </span>
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Academic & Contact Information</h3>
        </div>
        <div className="card-body">
          <form onSubmit={handleSubmit} noValidate>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label" htmlFor="prof-name">Full Name *</label>
                <input
                  id="prof-name"
                  name="name"
                  className={`form-input ${errors.name ? 'input-error' : ''}`}
                  value={form.name}
                  onChange={handleChange}
                />
                {errors.name && <span className="field-error">{errors.name}</span>}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="prof-usn">USN *</label>
                <input
                  id="prof-usn"
                  name="usn"
                  className={`form-input ${errors.usn ? 'input-error' : ''}`}
                  value={form.usn}
                  onChange={handleChange}
                />
                {errors.usn && <span className="field-error">{errors.usn}</span>}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="prof-email">Email *</label>
                <input
                  id="prof-email"
                  name="email"
                  type="email"
                  className={`form-input ${errors.email ? 'input-error' : ''}`}
                  value={form.email}
                  onChange={handleChange}
                />
                {errors.email && <span className="field-error">{errors.email}</span>}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="prof-branch">Branch *</label>
                <select
                  id="prof-branch"
                  name="branch"
                  className="form-select"
                  value={form.branch}
                  onChange={handleChange}
                >
                  {BRANCHES.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="prof-cgpa">CGPA (0 - 10) *</label>
                <input
                  id="prof-cgpa"
                  name="cgpa"
                  type="number"
                  step="0.01"
                  min="0"
                  max="10"
                  className={`form-input ${errors.cgpa ? 'input-error' : ''}`}
                  value={form.cgpa}
                  onChange={handleChange}
                />
                {errors.cgpa && <span className="field-error">{errors.cgpa}</span>}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="prof-backlogs">Active Backlogs *</label>
                <input
                  id="prof-backlogs"
                  name="backlogs"
                  type="number"
                  min="0"
                  step="1"
                  className={`form-input ${errors.backlogs ? 'input-error' : ''}`}
                  value={form.backlogs}
                  onChange={handleChange}
                />
                {errors.backlogs && <span className="field-error">{errors.backlogs}</span>}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="prof-phone">Phone Number</label>
                <input
                  id="prof-phone"
                  name="phone"
                  className="form-input"
                  value={form.phone}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="prof-year">Graduation Year</label>
                <input
                  id="prof-year"
                  name="graduationYear"
                  type="number"
                  className="form-input"
                  value={form.graduationYear}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="prof-skills">Skills (comma separated)</label>
                <input
                  id="prof-skills"
                  name="skills"
                  className="form-input"
                  placeholder="React, Node.js, MongoDB"
                  value={form.skills}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="prof-resume">Resume URL</label>
                <input
                  id="prof-resume"
                  name="resumeLink"
                  className="form-input"
                  placeholder="https://drive.google.com/..."
                  value={form.resumeLink}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div style={{ marginTop: '1.25rem', display: 'flex', justifyContent: 'flex-end' }}>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                <Save size={16} />
                {saving ? 'Saving Changes...' : 'Save Profile'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default StudentProfile;
