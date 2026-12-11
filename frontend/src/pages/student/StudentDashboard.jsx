import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Briefcase, CheckCircle2, ClipboardList, Sparkles } from '../../components/Icons';
import api, { getErrorMessage } from '../../api/axios';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import AlertMessage from '../../components/AlertMessage';
import EmptyState from '../../components/EmptyState';

const StudentDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const res = await api.get('/dashboard/student');
        setData(res.data);
      } catch (err) {
        setError(getErrorMessage(err, 'Failed to load student dashboard'));
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, []);

  if (loading) return <LoadingSpinner label="Loading your placement dashboard..." />;

  const { student, stats, upcomingDrives = [], recentApplications = [] } = data || {};

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Welcome, {student?.name || 'Student'}</h2>
          <p className="page-subtitle">
            USN: <strong>{student?.usn}</strong> • Branch: <strong>{student?.branch}</strong> • CGPA:{' '}
            <strong>{Number(student?.cgpa || 0).toFixed(2)}</strong> • Backlogs:{' '}
            <strong>{student?.backlogs ?? 0}</strong>
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem' }}>
          <Link to="/student/drives" className="btn btn-primary">
            Explore Drives
          </Link>
          <Link to="/student/profile" className="btn btn-secondary">
            Edit Profile
          </Link>
        </div>
      </div>

      <AlertMessage type="error" message={error} onClose={() => setError('')} />

      {student?.isPlaced && (
        <div className="alert alert-success">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <Award size={20} />
            <span>
              Congratulations! You have been selected
              {student.placedCompany?.name ? ` at ${student.placedCompany.name}` : ''}.
            </span>
          </div>
          <StatusBadge status="Placed" />
        </div>
      )}

      <div className="stats-grid">
        <StatCard
          label="Active Drives"
          value={stats?.activeDrivesCount ?? 0}
          subtitle="Upcoming & ongoing drives"
          icon={Briefcase}
          tone="blue"
        />
        <StatCard
          label="Eligible For"
          value={stats?.eligibleDrivesCount ?? 0}
          subtitle="Matches your CGPA & backlogs"
          icon={CheckCircle2}
          tone="green"
        />
        <StatCard
          label="Applications Sent"
          value={stats?.appliedCount ?? 0}
          subtitle="Total drives applied"
          icon={ClipboardList}
          tone="purple"
        />
        <StatCard
          label="Shortlisted / Offers"
          value={`${stats?.shortlistedCount ?? 0} / ${stats?.selectedCount ?? 0}`}
          subtitle="Shortlisted & selected count"
          icon={Sparkles}
          tone="amber"
        />
      </div>

      <div className="two-col-grid">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Upcoming Placement Drives</h3>
            <Link to="/student/drives" style={{ fontSize: '0.84rem', color: '#2563eb', fontWeight: 600 }}>
              View all
            </Link>
          </div>
          <div className="card-body">
            {upcomingDrives.length === 0 ? (
              <EmptyState title="No active drives yet" description="Check back soon for new campus drives." />
            ) : (
              <div style={{ display: 'grid', gap: '0.85rem' }}>
                {upcomingDrives.map((drive) => (
                  <div
                    key={drive._id}
                    style={{
                      padding: '0.9rem',
                      border: '1px solid #e2e8f0',
                      borderRadius: '10px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '0.75rem',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '0.8rem', color: '#2563eb', fontWeight: 600 }}>
                        {drive.company?.name}
                      </div>
                      <div style={{ fontWeight: 700 }}>{drive.jobRole}</div>
                      <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
                        {drive.packageLPA} LPA • Min CGPA {drive.eligibilityCriteria?.minCGPA} • Max Backlogs{' '}
                        {drive.eligibilityCriteria?.maxBacklogs}
                      </div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.35rem' }}>
                      <StatusBadge
                        status={drive.eligibility?.eligible ? 'Eligible' : 'Ineligible'}
                      />
                      {drive.hasApplied && <StatusBadge status={drive.applicationStatus} />}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Recent Applications</h3>
            <Link
              to="/student/applications"
              style={{ fontSize: '0.84rem', color: '#2563eb', fontWeight: 600 }}
            >
              View all
            </Link>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            {recentApplications.length === 0 ? (
              <EmptyState
                title="No applications yet"
                description="Browse eligible drives and submit your first application."
              />
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Company</th>
                      <th>Role</th>
                      <th>Package</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentApplications.map((app) => (
                      <tr key={app._id}>
                        <td style={{ fontWeight: 600 }}>{app.company?.name}</td>
                        <td>{app.drive?.jobRole}</td>
                        <td>{app.drive?.packageLPA} LPA</td>
                        <td>
                          <StatusBadge status={app.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudentDashboard;
