import { Inbox } from './Icons';

const EmptyState = ({ title = 'No records found', description = '', action = null }) => (
  <div className="empty-state">
    <Inbox size={36} strokeWidth={1.6} />
    <h4>{title}</h4>
    {description && <p style={{ margin: '0 0 1rem', fontSize: '0.9rem' }}>{description}</p>}
    {action}
  </div>
);

export default EmptyState;
