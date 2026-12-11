import { useEffect, useState } from 'react';
import { Search } from '../../components/Icons';
import api, { getErrorMessage } from '../../api/axios';
import { DRIVE_STATUSES } from '../../constants/options';
import DriveCard from '../../components/DriveCard';
import LoadingSpinner from '../../components/LoadingSpinner';
import AlertMessage from '../../components/AlertMessage';
import EmptyState from '../../components/EmptyState';

const StudentDrives = () => {
  const [drives, setDrives] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [eligibleOnly, setEligibleOnly] = useState(false);
  const [applyingId, setApplyingId] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const fetchDrives = async () => {
    setLoading(true);
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (statusFilter !== 'ALL') params.status = statusFilter;
      if (eligibleOnly) params.eligibleOnly = 'true';

      const { data } = await api.get('/drives', { params });
      setDrives(data.drives || []);
    } catch (error) {
      setFeedback({ type: 'error', message: getErrorMessage(error, 'Failed to load placement drives') });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDrives();
  }, [statusFilter, eligibleOnly]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchDrives();
  };

  const handleApply = async (drive) => {
    setFeedback({ type: '', message: '' });
    setApplyingId(drive._id);
    try {
      const { data } = await api.post('/applications', { driveId: drive._id });
      setFeedback({ type: 'success', message: data.message });
      setDrives((prev) =>
        prev.map((d) =>
          d._id === drive._id
            ? { ...d, hasApplied: true, applicationStatus: 'Applied', applicationCount: (d.applicationCount || 0) + 1 }
            : d
        )
      );
    } catch (error) {
      setFeedback({ type: 'error', message: getErrorMessage(error, 'Failed to submit application') });
    } finally {
      setApplyingId(null);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Available Placement Drives</h2>
          <p className="page-subtitle">
            Eligibility is checked automatically against your CGPA, active backlogs, and branch.
          </p>
        </div>
      </div>

      <AlertMessage
        type={feedback.type || 'error'}
        message={feedback.message}
        onClose={() => setFeedback({ type: '', message: '' })}
      />

      <form onSubmit={handleSearchSubmit} className="toolbar">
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

        <label className={`branch-chip ${eligibleOnly ? 'selected' : ''}`}>
          <input
            type="checkbox"
            checked={eligibleOnly}
            onChange={(e) => setEligibleOnly(e.target.checked)}
            style={{ display: 'none' }}
          />
          Eligible Only
        </label>

        <button type="submit" className="btn btn-secondary">
          Search
        </button>
      </form>

      {loading ? (
        <LoadingSpinner label="Checking drive eligibility..." />
      ) : drives.length === 0 ? (
        <div className="card">
          <EmptyState
            title="No matching placement drives"
            description="Try adjusting your search or filter settings."
          />
        </div>
      ) : (
        <div className="cards-grid">
          {drives.map((drive) => (
            <DriveCard
              key={drive._id}
              drive={drive}
              onApply={handleApply}
              applyingId={applyingId}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default StudentDrives;
