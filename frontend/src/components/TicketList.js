import React, { useState, useEffect, useCallback } from 'react';
import { fetchTickets, updateTicket } from '../api';
import './TicketList.css';

const CATEGORIES = ['', 'billing', 'technical', 'account', 'general'];
const PRIORITIES = ['', 'low', 'medium', 'high', 'critical'];
const STATUSES = ['', 'open', 'in_progress', 'resolved', 'closed'];
const STATUS_FLOW = { open: 'in_progress', in_progress: 'resolved', resolved: 'closed', closed: 'open' };

const PRIORITY_COLOR = { low: '#10b981', medium: '#f59e0b', high: '#f97316', critical: '#ef4444' };
const STATUS_COLOR = { open: '#3b82f6', in_progress: '#f59e0b', resolved: '#10b981', closed: '#6b7280' };

function useDebounce(value, delay) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export default function TicketList() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ category: '', priority: '', status: '', search: '' });
  const [expanded, setExpanded] = useState(null);
  const [updating, setUpdating] = useState(null);

  const debouncedSearch = useDebounce(filters.search, 400);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchTickets({
        category: filters.category,
        priority: filters.priority,
        status: filters.status,
        search: debouncedSearch,
      });
      setTickets(data);
    } catch {
      setTickets([]);
    } finally {
      setLoading(false);
    }
  }, [filters.category, filters.priority, filters.status, debouncedSearch]);

  useEffect(() => { load(); }, [load]);

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({ ...prev, [name]: value }));
  };

  const advanceStatus = async (ticket) => {
    const next = STATUS_FLOW[ticket.status];
    setUpdating(ticket.id);
    try {
      const updated = await updateTicket(ticket.id, { status: next });
      setTickets(prev => prev.map(t => t.id === ticket.id ? updated : t));
    } catch {
      // silent
    } finally {
      setUpdating(null);
    }
  };

  const clearFilters = () => setFilters({ category: '', priority: '', status: '', search: '' });

  const hasFilters = filters.category || filters.priority || filters.status || filters.search;

  return (
    <div className="ticket-list-page">
      <div className="list-header">
        <h2>Support Tickets <span className="count-badge">{tickets.length}</span></h2>
      </div>

      <div className="filters">
        <input
          className="search-input"
          name="search"
          value={filters.search}
          onChange={handleFilterChange}
          placeholder="🔍 Search tickets..."
        />
        <select name="category" value={filters.category} onChange={handleFilterChange}>
          <option value="">All Categories</option>
          {CATEGORIES.filter(Boolean).map(c => (
            <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
          ))}
        </select>
        <select name="priority" value={filters.priority} onChange={handleFilterChange}>
          <option value="">All Priorities</option>
          {PRIORITIES.filter(Boolean).map(p => (
            <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>
          ))}
        </select>
        <select name="status" value={filters.status} onChange={handleFilterChange}>
          <option value="">All Statuses</option>
          {STATUSES.filter(Boolean).map(s => (
            <option key={s} value={s}>{s.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}</option>
          ))}
        </select>
        {hasFilters && (
          <button className="clear-btn" onClick={clearFilters}>✕ Clear</button>
        )}
      </div>

      {loading ? (
        <div className="loading-state">
          <div className="big-spinner" />
          <p>Loading tickets...</p>
        </div>
      ) : tickets.length === 0 ? (
        <div className="empty-state">
          <span>🎫</span>
          <p>{hasFilters ? 'No tickets match your filters.' : 'No tickets yet. Submit one!'}</p>
        </div>
      ) : (
        <div className="tickets">
          {tickets.map(ticket => (
            <div
              key={ticket.id}
              className={`ticket-card ${expanded === ticket.id ? 'expanded' : ''}`}
              onClick={() => setExpanded(expanded === ticket.id ? null : ticket.id)}
            >
              <div className="ticket-top">
                <div className="ticket-meta">
                  <span className="ticket-id">#{ticket.id}</span>
                  <span className="ticket-title">{ticket.title}</span>
                </div>
                <div className="ticket-badges">
                  <span className="badge" style={{ 
                    color: PRIORITY_COLOR[ticket.priority], 
                    borderColor: PRIORITY_COLOR[ticket.priority] + '40', 
                    background: PRIORITY_COLOR[ticket.priority] + '10' 
                  }}>
                    {ticket.priority}
                  </span>
                  <span className="badge" style={{ 
                    color: STATUS_COLOR[ticket.status], 
                    borderColor: STATUS_COLOR[ticket.status] + '40', 
                    background: STATUS_COLOR[ticket.status] + '10' 
                  }}>
                    {ticket.status.replace('_', ' ')}
                  </span>
                  <span className="badge cat-badge">{ticket.category}</span>
                </div>
              </div>

              <p className="ticket-desc">
                {expanded === ticket.id ? ticket.description : ticket.description.slice(0, 150) + (ticket.description.length > 150 ? '...' : '')}
              </p>

              <div className="ticket-footer">
                <span className="ticket-time">
                  📅 {new Date(ticket.created_at).toLocaleDateString()} at {new Date(ticket.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
                {expanded === ticket.id && ticket.status !== 'closed' && (
                  <button
                    className="advance-btn"
                    onClick={(e) => { e.stopPropagation(); advanceStatus(ticket); }}
                    disabled={updating === ticket.id}
                  >
                    {updating === ticket.id ? <span className="spinner" /> : `Mark as ${STATUS_FLOW[ticket.status].replace('_', ' ')} →`}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
