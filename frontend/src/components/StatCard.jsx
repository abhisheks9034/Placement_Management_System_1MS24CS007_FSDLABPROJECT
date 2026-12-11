const StatCard = ({ label, value, subtitle, icon: Icon, tone = 'blue' }) => {
  const toneStyles = {
    blue: { bg: '#eff6ff', color: '#2563eb' },
    green: { bg: '#dcfce7', color: '#16a34a' },
    amber: { bg: '#fef3c7', color: '#d97706' },
    purple: { bg: '#ede9fe', color: '#7c3aed' },
    red: { bg: '#fee2e2', color: '#dc2626' },
  };
  const palette = toneStyles[tone] || toneStyles.blue;

  return (
    <div className="stat-card">
      <div>
        <div className="stat-label">{label}</div>
        <div className="stat-value">{value}</div>
        {subtitle && <div className="stat-sub">{subtitle}</div>}
      </div>
      {Icon && (
        <div className="stat-icon" style={{ background: palette.bg, color: palette.color }}>
          <Icon size={22} />
        </div>
      )}
    </div>
  );
};

export default StatCard;
