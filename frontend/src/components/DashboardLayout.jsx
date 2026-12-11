import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Briefcase,
  Building2,
  ClipboardList,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  UserCircle,
  Users,
  X,
} from './Icons';
import { useAuth } from '../context/AuthContext';

const STUDENT_NAV = [
  { to: '/student/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/student/drives', label: 'Placement Drives', icon: Briefcase },
  { to: '/student/applications', label: 'My Applications', icon: ClipboardList },
  { to: '/student/profile', label: 'My Profile', icon: UserCircle },
];

const ADMIN_NAV = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/students', label: 'Students', icon: Users },
  { to: '/admin/companies', label: 'Companies', icon: Building2 },
  { to: '/admin/drives', label: 'Placement Drives', icon: Briefcase },
  { to: '/admin/applications', label: 'Applications', icon: ClipboardList },
];

const PAGE_TITLES = {
  '/student/dashboard': 'Student Dashboard',
  '/student/drives': 'Available Placement Drives',
  '/student/applications': 'My Applications',
  '/student/profile': 'Student Profile',
  '/admin/dashboard': 'Admin Placement Dashboard',
  '/admin/students': 'Manage Students',
  '/admin/companies': 'Manage Companies',
  '/admin/drives': 'Manage Placement Drives',
  '/admin/applications': 'Student Applications',
};

const DashboardLayout = () => {
  const { user, student, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = user?.role === 'admin' ? ADMIN_NAV : STUDENT_NAV;
  const pageTitle = PAGE_TITLES[location.pathname] || 'Placement Portal';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const initials = (user?.name || 'U')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="app-shell">
      <div
        className={`sidebar-overlay ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <div className="sidebar-brand-badge">
              <GraduationCap size={20} />
            </div>
            <span>CampusHire</span>
          </div>
          <button
            type="button"
            className="menu-toggle"
            style={{ background: 'transparent', borderColor: 'rgba(255,255,255,0.18)', color: '#fff' }}
            onClick={() => setSidebarOpen(false)}
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        <div className="sidebar-role-pill">
          {user?.role === 'admin' ? 'Admin Portal' : 'Student Portal'}
        </div>

        <nav className="sidebar-nav">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              <Icon size={18} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button
            type="button"
            onClick={handleLogout}
            className="nav-link"
            style={{ width: '100%', border: 'none', background: 'transparent', cursor: 'pointer' }}
          >
            <LogOut size={18} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="menu-toggle"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={18} />
            </button>
            <h1 className="topbar-title">{pageTitle}</h1>
          </div>

          <div className="topbar-user">
            {student && (
              <span className="badge badge-blue">
                {student.branch} • CGPA {Number(student.cgpa).toFixed(2)}
              </span>
            )}
            <div className="user-chip">
              <div className="user-avatar">{initials}</div>
              <div style={{ fontSize: '0.84rem', lineHeight: 1.2 }}>
                <div style={{ fontWeight: 600 }}>{user?.name}</div>
                <div style={{ fontSize: '0.73rem', color: '#64748b', textTransform: 'capitalize' }}>
                  {user?.role}
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
