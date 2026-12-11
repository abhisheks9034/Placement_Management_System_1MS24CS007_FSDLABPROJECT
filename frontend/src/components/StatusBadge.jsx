const STATUS_CLASS_MAP = {
  Applied: 'badge-blue',
  Shortlisted: 'badge-purple',
  'Interview Scheduled': 'badge-amber',
  Selected: 'badge-green',
  Rejected: 'badge-red',
  Upcoming: 'badge-blue',
  Ongoing: 'badge-green',
  Completed: 'badge-slate',
  Cancelled: 'badge-red',
  Placed: 'badge-green',
  Unplaced: 'badge-slate',
  Eligible: 'badge-green',
  Ineligible: 'badge-red',
};

const StatusBadge = ({ status }) => {
  const variant = STATUS_CLASS_MAP[status] || 'badge-slate';
  return <span className={`badge ${variant}`}>{status}</span>;
};

export default StatusBadge;
