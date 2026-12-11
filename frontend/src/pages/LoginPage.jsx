import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Briefcase, CheckCircle2, GraduationCap, ShieldCheck, UserCheck } from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../api/axios';
import AlertMessage from '../components/AlertMessage';

const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [roleTab, setRoleTab] = useState('student');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const nextErrors = {};
    if (!email.trim()) nextErrors.email = 'Email is required';
    else if (!/^\S+@\S+\.\S+$/.test(email.trim())) nextErrors.email = 'Enter a valid email address';

    if (!password) nextErrors.password = 'Password is required';
    else if (password.length < 6) nextErrors.password = 'Password must be at least 6 characters';

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      const data = await login(email.trim(), password, roleTab);
      navigate(data.user.role === 'admin' ? '/admin/dashboard' : '/student/dashboard');
    } catch (error) {
      setServerError(getErrorMessage(error, 'Unable to sign in. Please check your credentials.'));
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
          <h1>Connecting Talent with Top Campus Recruiters</h1>
          <p>
            A unified placement management portal for students to discover eligible campus drives
            and for placement officers to coordinate recruitment effortlessly.
          </p>

          <div className="auth-highlights">
            <div className="auth-highlight-item">
              <CheckCircle2 size={18} />
              <span>Real-time CGPA & backlog eligibility verification</span>
            </div>
            <div className="auth-highlight-item">
              <Briefcase size={18} />
              <span>One-click drive applications & live status tracking</span>
            </div>
            <div className="auth-highlight-item">
              <ShieldCheck size={18} />
              <span>Dedicated Admin analytics & candidate selection workflow</span>
            </div>
          </div>
        </div>

        <div style={{ fontSize: '0.84rem', color: '#bfdbfe' }}>
          Academic MERN Stack Project • Secure JWT Role-Based Portal
        </div>
      </div>

      <div className="auth-panel">
        <div className="auth-card">
          <h2 style={{ margin: '0 0 0.25rem', fontSize: '1.5rem' }}>Welcome Back</h2>
          <p style={{ margin: 0, color: '#64748b', fontSize: '0.92rem' }}>
            Sign in to access your {roleTab === 'admin' ? 'placement admin' : 'student'} dashboard
          </p>

          <div className="auth-tabs">
            <button
              type="button"
              className={`auth-tab ${roleTab === 'student' ? 'active' : ''}`}
              onClick={() => {
                setRoleTab('student');
                setServerError('');
              }}
            >
              <UserCheck size={16} />
              Student Login
            </button>
            <button
              type="button"
              className={`auth-tab ${roleTab === 'admin' ? 'active' : ''}`}
              onClick={() => {
                setRoleTab('admin');
                setServerError('');
              }}
            >
              <ShieldCheck size={16} />
              Admin Login
            </button>
          </div>

          <AlertMessage type="error" message={serverError} onClose={() => setServerError('')} />

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <label className="form-label" htmlFor="login-email">
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                className={`form-input ${errors.email ? 'input-error' : ''}`}
                placeholder={roleTab === 'admin' ? 'admin@college.edu' : 'student@college.edu'}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              {errors.email && <span className="field-error">{errors.email}</span>}
            </div>

            <div className="form-group" style={{ marginBottom: '1.25rem' }}>
              <label className="form-label" htmlFor="login-password">
                Password
              </label>
              <input
                id="login-password"
                type="password"
                className={`form-input ${errors.password ? 'input-error' : ''}`}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              {errors.password && <span className="field-error">{errors.password}</span>}
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', padding: '0.72rem' }}
              disabled={submitting}
            >
              {submitting ? 'Signing in...' : `Sign In as ${roleTab === 'admin' ? 'Admin' : 'Student'}`}
            </button>
          </form>

          {roleTab === 'student' && (
            <p style={{ textAlign: 'center', margin: '1.25rem 0 0', fontSize: '0.88rem', color: '#475569' }}>
              New student?{' '}
              <Link to="/register" style={{ color: '#2563eb', fontWeight: 600 }}>
                Create your student account
              </Link>
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
