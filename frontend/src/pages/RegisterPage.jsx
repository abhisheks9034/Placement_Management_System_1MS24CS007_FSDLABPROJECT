import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GraduationCap } from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../api/axios';
import { BRANCHES } from '../constants/options';
import AlertMessage from '../components/AlertMessage';

const RegisterPage = () => {
  const { registerStudent } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    usn: '',
    email: '',
    password: '',
    confirmPassword: '',
    branch: 'CSE',
    cgpa: '',
    backlogs: '0',
    phone: '',
    graduationYear: '2026',
    skills: '',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validate = () => {
    const next = {};
    if (!form.name.trim() || form.name.trim().length < 2) {
      next.name = 'Full name is required (min 2 characters)';
    }
    if (!form.usn.trim() || form.usn.trim().length < 4) {
      next.usn = 'Valid USN is required (min 4 characters)';
    }
    if (!form.email.trim() || !/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      next.email = 'Valid email is required';
    }
    if (!form.password || form.password.length < 6) {
      next.password = 'Password must be at least 6 characters';
    }
    if (form.confirmPassword !== form.password) {
      next.confirmPassword = 'Passwords do not match';
    }
    const cgpaNum = Number(form.cgpa);
    if (form.cgpa === '' || Number.isNaN(cgpaNum) || cgpaNum < 0 || cgpaNum > 10) {
      next.cgpa = 'CGPA must be between 0 and 10';
    }
    const backlogsNum = Number(form.backlogs);
    if (form.backlogs === '' || !Number.isInteger(backlogsNum) || backlogsNum < 0) {
      next.backlogs = 'Backlogs must be a whole number (0 or more)';
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      await registerStudent({
        name: form.name.trim(),
        usn: form.usn.trim().toUpperCase(),
        email: form.email.trim(),
        password: form.password,
        branch: form.branch,
        cgpa: Number(form.cgpa),
        backlogs: Number(form.backlogs),
        phone: form.phone.trim(),
        graduationYear: Number(form.graduationYear) || 2026,
        skills: form.skills,
      });
      navigate('/student/dashboard');
    } catch (error) {
      setServerError(getErrorMessage(error, 'Registration failed. Please check your details.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-hero">
        <div className="auth-brand">
          <div className="auth-brand-icon">
            <GraduationCap size={24} />
          </div>
          <span>CampusHire Placement Portal</span>
        </div>

        <div className="auth-hero-content">
          <h1>Create Your Student Placement Profile</h1>
          <p>
            Register once with your academic details (USN, branch, CGPA, and backlogs) to check
            your eligibility across all campus recruitment drives automatically.
          </p>
        </div>

        <div style={{ fontSize: '0.84rem', color: '#bfdbfe' }}>
          Already registered? Sign in to track your drives and offers.
        </div>
      </div>

      <div className="auth-panel">
        <div className="auth-card auth-card-wide">
          <h2 style={{ margin: '0 0 0.25rem', fontSize: '1.45rem' }}>Student Registration</h2>
          <p style={{ margin: '0 0 1.25rem', color: '#64748b', fontSize: '0.9rem' }}>
            Enter your academic and contact details to get started
          </p>

          <AlertMessage type="error" message={serverError} onClose={() => setServerError('')} />

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label" htmlFor="reg-name">Full Name *</label>
                <input
                  id="reg-name"
                  name="name"
                  className={`form-input ${errors.name ? 'input-error' : ''}`}
                  placeholder="e.g. Aarav Sharma"
                  value={form.name}
                  onChange={handleChange}
                />
                {errors.name && <span className="field-error">{errors.name}</span>}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="reg-usn">USN *</label>
                <input
                  id="reg-usn"
                  name="usn"
                  className={`form-input ${errors.usn ? 'input-error' : ''}`}
                  placeholder="e.g. 1MS22CS001"
                  value={form.usn}
                  onChange={handleChange}
                />
                {errors.usn && <span className="field-error">{errors.usn}</span>}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="reg-email">College Email *</label>
                <input
                  id="reg-email"
                  name="email"
                  type="email"
                  className={`form-input ${errors.email ? 'input-error' : ''}`}
                  placeholder="name@college.edu"
                  value={form.email}
                  onChange={handleChange}
                />
                {errors.email && <span className="field-error">{errors.email}</span>}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="reg-branch">Branch *</label>
                <select
                  id="reg-branch"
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
                <label className="form-label" htmlFor="reg-cgpa">CGPA (0 - 10) *</label>
                <input
                  id="reg-cgpa"
                  name="cgpa"
                  type="number"
                  step="0.01"
                  min="0"
                  max="10"
                  className={`form-input ${errors.cgpa ? 'input-error' : ''}`}
                  placeholder="e.g. 8.45"
                  value={form.cgpa}
                  onChange={handleChange}
                />
                {errors.cgpa && <span className="field-error">{errors.cgpa}</span>}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="reg-backlogs">Active Backlogs *</label>
                <input
                  id="reg-backlogs"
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
                <label className="form-label" htmlFor="reg-password">Password *</label>
                <input
                  id="reg-password"
                  name="password"
                  type="password"
                  className={`form-input ${errors.password ? 'input-error' : ''}`}
                  placeholder="Minimum 6 characters"
                  value={form.password}
                  onChange={handleChange}
                />
                {errors.password && <span className="field-error">{errors.password}</span>}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="reg-confirm">Confirm Password *</label>
                <input
                  id="reg-confirm"
                  name="confirmPassword"
                  type="password"
                  className={`form-input ${errors.confirmPassword ? 'input-error' : ''}`}
                  placeholder="Re-enter password"
                  value={form.confirmPassword}
                  onChange={handleChange}
                />
                {errors.confirmPassword && <span className="field-error">{errors.confirmPassword}</span>}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="reg-phone">Phone Number</label>
                <input
                  id="reg-phone"
                  name="phone"
                  className="form-input"
                  placeholder="+91-9876543210"
                  value={form.phone}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="reg-year">Graduation Year</label>
                <input
                  id="reg-year"
                  name="graduationYear"
                  type="number"
                  min="2020"
                  max="2035"
                  className="form-input"
                  value={form.graduationYear}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group full-width">
                <label className="form-label" htmlFor="reg-skills">Skills (comma separated)</label>
                <input
                  id="reg-skills"
                  name="skills"
                  className="form-input"
                  placeholder="React, Node.js, MongoDB, Java, SQL"
                  value={form.skills}
                  onChange={handleChange}
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', padding: '0.72rem', marginTop: '1.25rem' }}
              disabled={submitting}
            >
              {submitting ? 'Creating Account...' : 'Register & Continue'}
            </button>
          </form>

          <p style={{ textAlign: 'center', margin: '1.1rem 0 0', fontSize: '0.88rem', color: '#475569' }}>
            Already have an account?{' '}
            <Link to="/login" style={{ color: '#2563eb', fontWeight: 600 }}>
              Sign in here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
