import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Briefcase, Building2, ClipboardList, Users } from '../../components/Icons';
import api, { getErrorMessage } from '../../api/axios';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import AlertMessage from '../../components/AlertMessage';
import EmptyState from '../../components/EmptyState';

const AdminDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await api.get('/dashboard/admin');
        setData(res.data);
      } catch (err) {
        setError(getErrorMessage(err, 'Failed to load placement statistics'));
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  if (loading) return <LoadingSpinner label="Loading placement analytics..." />;

  const {
    stats = {},
    statusBreakdown = {},
    branchStats = [],
    topHiringCompanies = [],
    recentDrives = [],
    recentApplications = [],
  } = data || {};

  const totalApps = Math.max(stats.totalApplications || 0, 1);

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Placement Statistics & Overview</h2>
          <p className="page-subtitle">
            Real-time campus placement analytics across students, companies, drives, and offers.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <Link to="/admin/drives" className="btn btn-primary">
            Manage Drives
          </Link>
          <Link to="/admin/applications" className="btn btn-secondary">
            Review Applications
          </Link>
        </div>
      </div>

      <AlertMessage type="error" message={error} onClose={() => setError('')} />

      <div className="stats-grid">
        <StatCard
          label="Total Students"
          value={stats.totalStudents ?? 0}
          subtitle={`${stats.placedStudents ?? 0} placed • ${stats.unplacedStudents ?? 0} unplaced`}
          icon={Users}
          tone="blue"
        />
        <StatCard
          label="Placement Rate"
          value={`${stats.placementRate ?? 0}%`}
          subtitle={`${stats.placedStudents ?? 0} students selected`}
          icon={Award}
          tone="green"
        />
        <StatCard
          label="Partner Companies"
          value={stats.totalCompanies ?? 0}
          subtitle={`${stats.activeDrives ?? 0} active of ${stats.totalDrives ?? 0} drives`}
          icon={Building2}
          tone="purple"
        />
        <StatCard
          label="Total Applications"
          value={stats.totalApplications ?? 0}
          subtitle={`${statusBreakdown.Shortlisted ?? 0} shortlisted • ${statusBreakdown.Selected ?? 0} selected`}
          icon={ClipboardList}
          tone="amber"
        />
      </div>

      <div className="two-col-grid" style={{ marginBottom: '1.25rem' }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Application Pipeline Breakdown</h3>
          </div>
          <div className="card-body">
            <div style={{ display: 'grid', gap: '0.9rem' }}>
              {Object.entries(statusBreakdown).map(([status, count]) => {
                const pct = Math.round((count / totalApps) * 100);
                return (
                  <div key={status}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        marginBottom: '0.35rem',
                        fontSize: '0.86rem',
                      }}
                    >
                      <StatusBadge status={status} />
                      <span style={{ fontWeight: 600 }}>
                        {count} ({stats.totalApplications ? `${pct}%` : '0%'})
                      </span>
                    </div>
                    <div className="progress-track">
                      <div
                        className="progress-fill"
                        style={{ width: `${stats.totalApplications ? pct : 0}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Branch-wise Placement Summary</h3>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            {branchStats.length === 0 ? (
              <EmptyState title="No student branch data yet" />
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Branch</th>
                      <th>Students</th>
                      <th>Placed</th>
                      <th>Avg CGPA</th>
                    </tr>
                  </thead>
                  <tbody>
                    {branchStats.map((b) => (
                      <tr key={b.branch}>
                        <td style={{ fontWeight: 700 }}>{b.branch}</td>
                        <td>{b.total}</td>
                        <td>
                          <span className="badge badge-green">{b.placed}</span>
                        </td>
                        <td>{Number(b.avgCgpa).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="two-col-grid">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Recent Placement Drives</h3>
            <Link to="/admin/drives" style={{ fontSize: '0.84rem', color: '#2563eb', fontWeight: 600 }}>
              View all
            </Link>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            {recentDrives.length === 0 ? (
              <EmptyState title="No placement drives created yet" />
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
                    {recentDrives.map((drive) => (
                      <tr key={drive._id}>
                        <td style={{ fontWeight: 600 }}>{drive.company?.name}</td>
                        <td>{drive.jobRole}</td>
                        <td>{drive.packageLPA} LPA</td>
                        <td>
                          <StatusBadge status={drive.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Recent Student Applications</h3>
            <Link
              to="/admin/applications"
              style={{ fontSize: '0.84rem', color: '#2563eb', fontWeight: 600 }}
            >
              View all
            </Link>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            {recentApplications.length === 0 ? (
              <EmptyState title="No applications submitted yet" />
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Company</th>
                      <th>Role</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentApplications.map((app) => (
                      <tr key={app._id}>
                        <td>
                          <div style={{ fontWeight: 600 }}>{app.student?.name}</div>
                          <div style={{ fontSize: '0.76rem', color: '#64748b' }}>
                            {app.student?.usn} • {app.student?.branch}
                          </div>
                        </td>
                        <td>{app.company?.name}</td>
                        <td>{app.drive?.jobRole}</td>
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

      {topHiringCompanies.length > 0 && (
        <div className="card" style={{ marginTop: '1.25rem' }}>
          <div className="card-header">
            <h3 className="card-title">Top Hiring Companies (Selected Students)</h3>
          </div>
          <div className="card-body">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
              {topHiringCompanies.map((c) => (
                <div
                  key={c._id}
                  style={{
                    border: '1px solid #e2e8f0',
                    borderRadius: '10px',
                    padding: '0.75rem 1rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                  }}
                >
                  <Briefcase size={18} color="#2563eb" />
                  <div>
                    <div style={{ fontWeight: 700 }}>{c.name}</div>
                    <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                      {c.selectedCount} student(s) selected
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
