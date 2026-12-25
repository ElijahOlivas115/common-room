
interface ProgressBarProps {
  value: number;
  maximum: number;
  label?: string;
}

export default function ProgressBar({
  value,
  maximum,
  label = "Progress",
}: ProgressBarProps) {
  const percentage =
    maximum > 0
      ? Math.min(100, Math.max(0, (value / maximum) * 100))
      : 0;

  return (
    <div className="progress-container">
      <div
        className="progress-track"
        role="progressbar"
        aria-label={label}
        aria-valuenow={percentage}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="progress-fill"
          style={{ width: `${percentage}%` }}
        />
      </div>

      <div className="progress-label">
        <span>{value} / {maximum}</span>
        <span>{Math.round(percentage)}%</span>
      </div>
    </div>
  );
}
