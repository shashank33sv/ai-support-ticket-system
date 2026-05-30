import React, { useState, useEffect } from 'react';
import { fetchStats } from '../api';
import './StatsDashboard.css';

const PRIORITY_COLOR = { low: '#10b981', medium: '#f59e0b', high: '#f97316', critical: '#ef4444' };
const CATEGORY_COLOR = { billing: '#3b82f6', technical: '#8b5cf6', account: '#06b6d4', general: '#6b7280' };

function StatCard({ label, value, sub, color }) {
  return (
    <div className="stat-card" style={{ '--card-color': color }}>
      <div className="stat-value" style={{ color }}>{value}</div>
      <div className="stat-label">{label}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  );
}

function BreakdownBar({ data, colors, title }) {
  const total = Object.values(data).reduce((a, b) => a + b, 0);
  return (
    <div className="breakdown">
      <h3>{title}</h3>
      {total === 0 ? (
        <p className="no-data">No data yet</p>
      ) : (
        <>
          <div className="bar-track">
            {Object.entries(data).filter(([, v]) => v > 0).map(([key, val]) => (
              <div
                key={key}
                className="bar-segment"
                style={{ width: `${(val / total) * 100}%`, background: colors[key] }}
                title={`${key}: ${val}`}
              />
            ))}
          </div>
          <div className="breakdown-items">
            {Object.entries(data).map(([key, val]) => (
              <div key={key} className="breakdown-item">
                <span className="dot" style={{ background: colors[key] }} />
                <span className="item-label">{key}</span>
                <span className="item-count">{val}</span>
                <span className="item-pct">{total ? Math.round((val / total) * 100) : 0}%</span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default function StatsDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchStats()
      .then(setStats)
      .catch(() => setError('Failed to load stats'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="stats-loading">
      <div className="big-spinner" />
      <p>Loading dashboard...</p>
    </div>
  );

  if (error) return <div className="stats-error">{error}</div>;

  const resolvedClosed = (stats.status_breakdown.resolved || 0) + (stats.status_breakdown.closed || 0);

  return (
    <div className="stats-page">
      <div className="stats-header">
        <h2>Dashboard</h2>
        <p>Real-time aggregated metrics</p>
      </div>

      <div className="stat-cards">
        <StatCard
          label="Total Tickets"
          value={stats.total_tickets}
          color="var(--accent)"
        />
        <StatCard
          label="Open Tickets"
          value={stats.open_tickets}
          sub={`${stats.total_tickets ? Math.round((stats.open_tickets / stats.total_tickets) * 100) : 0}% active`}
          color="var(--info)"
        />
        <StatCard
          label="Resolved Cases"
          value={resolvedClosed}
          sub="Done & Closed"
          color="var(--success)"
        />
        <StatCard
          label="Daily Velocity"
          value={stats.avg_tickets_per_day}
          sub="Avg tickets / day"
          color="var(--warning)"
        />
      </div>

      <div className="breakdowns">
        <BreakdownBar
          title="⚡ Priority Distribution"
          data={stats.priority_breakdown}
          colors={PRIORITY_COLOR}
        />
        <BreakdownBar
          title="📁 Category Distribution"
          data={stats.category_breakdown}
          colors={CATEGORY_COLOR}
        />
      </div>
    </div>
  );
}
