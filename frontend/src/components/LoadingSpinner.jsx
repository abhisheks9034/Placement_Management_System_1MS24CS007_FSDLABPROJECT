const LoadingSpinner = ({ label = 'Loading data...' }) => (
  <div className="spinner-wrap">
    <div className="spinner" />
    <span>{label}</span>
  </div>
);

export default LoadingSpinner;
