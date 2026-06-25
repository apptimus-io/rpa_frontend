import type { DashboardTrends } from "@/types/domain";

export function SubmissionTrendChart({ days }: { days: DashboardTrends["days"] }) {
  if (!days.length) {
    return <div className="empty-state"><strong>No trend data</strong><span className="muted">Submission trend rows appear when backend history is available.</span></div>;
  }

  const maxSubmissions = Math.max(1, ...days.map((day) => day.submissions));

  return (
    <div className="trend-chart" role="img" aria-label="Submission trend by day">
      {days.map((day) => {
        const totalWidth = Math.max(8, Math.round((day.submissions / maxSubmissions) * 100));
        const completedWidth = day.submissions ? Math.round((day.completed / day.submissions) * totalWidth) : 0;
        const escalatedWidth = day.submissions ? Math.round((day.escalated / day.submissions) * totalWidth) : 0;
        return (
          <div className="trend-row" key={day.date}>
            <div className="trend-row-label">
              <strong>{day.date}</strong>
              <span className="muted">{day.submissions} total</span>
            </div>
            <div className="trend-track" aria-label={`${day.date}: ${day.submissions} submissions, ${day.completed} completed, ${day.escalated} escalated`}>
              <span className="trend-bar total" style={{ width: `${totalWidth}%` }} />
              <span className="trend-bar completed" style={{ width: `${completedWidth}%` }} />
              <span className="trend-bar escalated" style={{ width: `${escalatedWidth}%` }} />
            </div>
            <div className="trend-row-meta">
              <span>{day.completed} completed</span>
              <span>{day.escalated} escalated</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
