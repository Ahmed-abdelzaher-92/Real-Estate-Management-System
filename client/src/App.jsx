import React from 'react';
import { Routes, Route, Navigate, Link, NavLink, useNavigate } from 'react-router-dom';
import { useStore } from './store';
import { Home, Search, PropertyDetails, Login, Register } from './pages/Public';
import { MyRequests, MyInstallments } from './pages/Client';
import { AgentDashboard, AgentListings, PropertyForm, AgentRequests, AgentInquiries } from './pages/Agent';
import { AdminTransactions, TransactionDetail, AdminReports, AdminPayments } from './pages/Admin';

function Toast() {
  const { toast } = useStore();
  if (!toast) return null;
  return <div className="toast" role="status"><span className="tick">✓</span>{toast}</div>;
}

function TopNav() {
  const { user, logout, t, lang, setLang } = useStore();
  const nav = useNavigate();
  return (
    <nav className="topnav">
      <Link to="/" className="brand">
        <img src="/logo.svg" alt="REMS logo" />
        <span><b>REMS</b><small>Real Estate Management</small></span>
      </Link>
      <div className="links">
        <NavLink to="/" end>{t.home}</NavLink>
        <NavLink to="/search">{t.search}</NavLink>
        {user?.role === 'client' && <NavLink to="/requests">{t.myRequests}</NavLink>}
        {user?.role === 'client' && <NavLink to="/payments">{t.payments}</NavLink>}
        {(user?.role === 'agent') && <NavLink to="/agent">{t.dashboard}</NavLink>}
        {(user?.role === 'admin') && <NavLink to="/admin">{t.dashboard}</NavLink>}
      </div>
      <button className="btn btn-ghost btn-sm" onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}>{t.langBtn}</button>
      {user ? (
        <button className="btn btn-ghost btn-sm" onClick={() => { logout(); nav('/'); }}>{t.logout}</button>
      ) : (
        <>
          <Link className="btn btn-ghost btn-sm" to="/login">{t.login}</Link>
          <Link className="btn btn-navy btn-sm" to="/register">{t.signup}</Link>
        </>
      )}
    </nav>
  );
}

function SideNav({ kind }) {
  const { user, logout, t, lang, setLang } = useStore();
  const nav = useNavigate();
  const items = kind === 'agent'
    ? [['', t.dashboard], ['listings', t.myListings], ['requests', t.requests],
       ['inquiries', t.inquiries], ['new', t.registerProperty]]
    : [['', t.transactions], ['reports', t.reports], ['payments', t.payments]];
  return (
    <aside className="sidenav">
      <Link to="/" className="brand">
        <img src="/logo.svg" alt="REMS logo" />
        <span><b>REMS</b><small>{kind === 'agent' ? 'Agent workspace' : 'Admin console'}</small></span>
      </Link>
      {items.map(([to, label]) => (
        <NavLink key={to} to={`/${kind}${to ? '/' + to : ''}`} end={!to}>{label}</NavLink>
      ))}
      <div className="who">
        <span className="avatar">{(user?.full_name || '?')[0]}</span>
        <span>
          <b>{user?.full_name}</b>
          <small>{user?.role === 'agent' ? 'Real Estate Agent' : 'Administrator'}</small>
          <small>
            <a href="#" onClick={(e) => { e.preventDefault(); setLang(lang === 'ar' ? 'en' : 'ar'); }} style={{ color: '#C6D4E5' }}>{t.langBtn}</a>
            {' · '}
            <a href="#" onClick={(e) => { e.preventDefault(); logout(); nav('/'); }} style={{ color: '#C6D4E5' }}>{t.logout}</a>
          </small>
        </span>
      </div>
    </aside>
  );
}

function AgentShell({ children }) {
  return <div className="work"><SideNav kind="agent" /><main>{children}</main></div>;
}
function AdminShell({ children }) {
  return <div className="work"><SideNav kind="admin" /><main>{children}</main></div>;
}

function Guard({ role, children }) {
  const { user, booted } = useStore();
  if (!booted) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  const { user } = useStore();
  return (
    <>
      <Toast />
      <Routes>
        <Route path="/login" element={<><TopNav /><Login /></>} />
        <Route path="/register" element={<><TopNav /><Register /></>} />
        <Route path="/" element={<><TopNav /><Home /></>} />
        <Route path="/search" element={<><TopNav /><Search /></>} />
        <Route path="/properties/:id" element={<><TopNav /><PropertyDetails /></>} />
        <Route path="/requests" element={<Guard role="client"><TopNav /><MyRequests /></Guard>} />
        <Route path="/payments" element={<Guard role="client"><TopNav /><MyInstallments /></Guard>} />
        <Route path="/agent" element={<Guard role="agent"><AgentShell><AgentDashboard /></AgentShell></Guard>} />
        <Route path="/agent/listings" element={<Guard role="agent"><AgentShell><AgentListings /></AgentShell></Guard>} />
        <Route path="/agent/new" element={<Guard role="agent"><AgentShell><PropertyForm /></AgentShell></Guard>} />
        <Route path="/agent/edit/:id" element={<Guard role="agent"><AgentShell><PropertyForm edit /></AgentShell></Guard>} />
        <Route path="/agent/requests" element={<Guard role="agent"><AgentShell><AgentRequests /></AgentShell></Guard>} />
        <Route path="/agent/inquiries" element={<Guard role="agent"><AgentShell><AgentInquiries /></AgentShell></Guard>} />
        <Route path="/admin" element={<Guard role="admin"><AdminShell><AdminTransactions /></AdminShell></Guard>} />
        <Route path="/admin/transactions/:id" element={<Guard role="admin"><AdminShell><TransactionDetail /></AdminShell></Guard>} />
        <Route path="/admin/reports" element={<Guard role="admin"><AdminShell><AdminReports /></AdminShell></Guard>} />
        <Route path="/admin/payments" element={<Guard role="admin"><AdminShell><AdminPayments /></AdminShell></Guard>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
