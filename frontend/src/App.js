import React, { useState, useCallback } from 'react';
import TicketForm from './components/TicketForm';
import TicketList from './components/TicketList';
import StatsDashboard from './components/StatsDashboard';
import './App.css';

export default function App() {
  const [activeTab, setActiveTab] = useState('tickets');
  const [statsKey, setStatsKey] = useState(0);
  const [listKey, setListKey] = useState(0);

  const handleTicketCreated = useCallback(() => {
    setStatsKey(k => k + 1);
    setListKey(k => k + 1);
  }, []);

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-inner">
          <div className="logo">
            <span className="logo-icon">⚡</span>
            <span className="logo-text">SupportAI</span>
          </div>
          <nav className="nav">
            {['tickets', 'submit', 'stats'].map(tab => (
              <button
                key={tab}
                className={`nav-btn ${activeTab === tab ? 'active' : ''}`}
                onClick={() => setActiveTab(tab)}
              >
                {tab === 'tickets' && '🎫 Tickets'}
                {tab === 'submit' && '✏️ New Ticket'}
                {tab === 'stats' && '📊 Dashboard'}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="app-main">
        {activeTab === 'submit' && (
          <TicketForm onCreated={() => { handleTicketCreated(); setActiveTab('tickets'); }} />
        )}
        {activeTab === 'tickets' && (
          <TicketList key={listKey} />
        )}
        {activeTab === 'stats' && (
          <StatsDashboard key={statsKey} />
        )}
      </main>
    </div>
  );
}
