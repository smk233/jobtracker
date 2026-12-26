import React from 'react';
import { useCallback, useEffect, useState } from 'react';
import { Activity, BarChart3, BriefcaseBusiness, Building2, CalendarDays, Check, ChevronDown, CirclePlus, LayoutDashboard, MapPin, Pencil, Search, Settings2, Trash2, UserRound, Users, X } from 'lucide-react';
import { Link, Navigate, RouterProvider, useLocation } from './router/Router.jsx';
import { createJob, deleteJob, getJobs, getStats, updateJob } from './services/jobService.js';
import { AuthProvider, useAuth } from './auth/AuthContext.jsx';
import { ForgotPasswordPage, LoginPage, RegisterPage, ResetPasswordPage } from './pages/AuthPages.jsx';
import { ApplicationDetailsPage, DashboardLanding } from './pages/ApplicationPages.jsx';
import { AnalyticsPage, CalendarPage, InterviewsPage, ProfilePage, SettingsPage } from './pages/WorkspacePages.jsx';
import AdminUsersPage from './pages/AdminUsersPage.jsx';

const STATUSES = ['Applied', 'Interview', 'Offer', 'Selected', 'Rejected'];
const emptyJob = () => ({ company: '', position: '', location: '', status: 'Applied', appliedDate: new Date().toISOString().slice(0, 10), salary: '', jobUrl: '', notes: '' });
const prettyDate = (date) => date ? new Date(`${String(date).slice(0, 10)}T00:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '—';

function WorkspaceShell({ title, children, onAdd }) {
  const { user, signOut } = useAuth();
  const pathname = useLocation().pathname;
  return <div className="shell"><aside className="sidebar"><Link className="brand" to="/dashboard"><span className="brand-mark"><BriefcaseBusiness size={20} /></span><span>jobtrack<span className="brand-dot">.</span></span></Link><div className="nav-caption">WORKSPACE</div><Link className={`nav-link ${pathname === '/dashboard' ? 'active' : ''}`} to="/dashboard"><LayoutDashboard size={18} /> Dashboard</Link><Link className={`nav-link ${pathname.startsWith('/applications') ? 'active' : ''}`} to="/applications"><BriefcaseBusiness size={18} /> Applications</Link><Link className={`nav-link ${pathname === '/interviews' ? 'active' : ''}`} to="/interviews"><CalendarDays size={18} /> Interviews</Link><Link className={`nav-link ${pathname === '/calendar' ? 'active' : ''}`} to="/calendar"><CalendarDays size={18} /> Calendar</Link><Link className={`nav-link ${pathname === '/analytics' ? 'active' : ''}`} to="/analytics"><BarChart3 size={18} /> Analytics</Link><div className="nav-caption nav-caption-lower">ACCOUNT</div><Link className={`nav-link ${pathname === '/profile' ? 'active' : ''}`} to="/profile"><UserRound size={18} /> Profile</Link><Link className={`nav-link ${pathname === '/settings' ? 'active' : ''}`} to="/settings"><Settings2 size={18} /> Settings</Link>{user?.role === 'admin' && <Link className={`nav-link ${pathname.startsWith('/admin') ? 'active' : ''}`} to="/admin/users"><Users size={18} /> User management</Link>}<div className="sidebar-bottom"><button className="profile profile-button" onClick={async () => { await signOut(); }}><div className="avatar">{(user?.fullName || 'JT').split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()}</div><div><strong>{user?.fullName || 'My workspace'}</strong><small>{user?.email || 'Personal tracker'}</small></div><ChevronDown size={16} /></button></div></aside><main id="top" className="main"><header className="topbar"><div className="mobile-brand"><span className="brand-mark"><BriefcaseBusiness size={18} /></span>jobtrack<span className="brand-dot">.</span></div><div className="breadcrumb">Workspace <span>/</span> <strong>{title}</strong></div>{onAdd && <button className="primary top-add" onClick={onAdd}><CirclePlus size={17} /> Add application</button>}</header>{children}</main></div>;
}

function ApplicationForm({ initial, onClose, onSave, busy, error }) {
  const [form, setForm] = useState(initial);
  const change = (key) => (event) => setForm((previous) => ({ ...previous, [key]: event.target.value }));
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="modal" role="dialog" aria-modal="true" aria-labelledby="form-title"><div className="modal-head"><div><div className="eyebrow">APPLICATION DETAILS</div><h2 id="form-title">{initial._id ? 'Edit application' : 'Add application'}</h2></div><button className="icon-button" aria-label="Close" onClick={onClose}><X size={19} /></button></div><form onSubmit={(event) => { event.preventDefault(); onSave(form); }}><div className="form-grid"><label>Company *<input required maxLength="120" value={form.company} onChange={change('company')} /></label><label>Role *<input required maxLength="120" value={form.position} onChange={change('position')} /></label><label>Status<select value={form.status} onChange={change('status')}>{STATUSES.map((status) => <option key={status}>{status}</option>)}</select></label><label>Date applied<input type="date" required value={String(form.appliedDate).slice(0, 10)} onChange={change('appliedDate')} /></label><label>Location<input maxLength="120" value={form.location} onChange={change('location')} placeholder="Remote or city" /></label><label>Salary<input maxLength="80" value={form.salary} onChange={change('salary')} placeholder="Optional" /></label><label className="full">Job link<input type="url" maxLength="2048" value={form.jobUrl} onChange={change('jobUrl')} placeholder="https://..." /></label><label className="full">Notes<textarea maxLength="5000" rows="3" value={form.notes} onChange={change('notes')} /></label></div>{error && <div className="auth-error form-error">{error}</div>}<div className="modal-actions"><button type="button" className="secondary" onClick={onClose}>Cancel</button><button className="primary" disabled={busy}>{busy ? 'Saving…' : initial._id ? 'Save changes' : 'Add application'}</button></div></form></section></div>;
}

function ApplicationsPage() {
  const [result, setResult] = useState({ items: [], page: 1, pages: 1, total: 0 });
  const [stats, setStats] = useState({ total: 0, byStatus: {} });
  const [search, setSearch] = useState(''); const [filter, setFilter] = useState('All');
  const [sort, setSort] = useState('appliedDate'); const [order, setOrder] = useState('desc'); const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState(null); const [busy, setBusy] = useState(false); const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  const refresh = useCallback(async () => {
    setError('');
    try {
      const [list, summary] = await Promise.all([getJobs({ search, status: filter, sort, order, page, limit: 10 }), getStats()]);
      setResult(list); setStats(summary);
    } catch (err) { setError(err.response?.data?.message || 'Could not load applications.'); }
    finally { setLoading(false); }
  }, [search, filter, sort, order, page]);
  useEffect(() => { refresh(); }, [refresh]);
  const startNew = () => setDialog(emptyJob());
  const save = async (form) => {
    setBusy(true); setError('');
    try { if (form._id) await updateJob(form._id, form); else await createJob(form); setDialog(null); await refresh(); }
    catch (err) { setError(err.response?.data?.message || 'Could not save this application.'); }
    finally { setBusy(false); }
  };
  const remove = async (job) => {
    if (!window.confirm(`Delete the ${job.position} application at ${job.company}?`)) return;
    try { await deleteJob(job._id); await refresh(); } catch { setError('Could not delete this application.'); }
  };
  const sortChange = (event) => { setSort(event.target.value); setPage(1); };
  return <WorkspaceShell title="Applications" onAdd={startNew}><section className="content"><div className="welcome"><div><div className="eyebrow">YOUR CAREER, IN FOCUS</div><h1>Applications <span>workspace.</span></h1><p>Track each opportunity and keep your next step clear.</p></div><button className="primary mobile-add" onClick={startNew}><CirclePlus size={17} /> Add application</button></div>
    <div className="stats-grid">{[['Applications', stats.total || 0, BriefcaseBusiness, 'blue'], ['Applied', stats.byStatus?.Applied || 0, Activity, 'amber'], ['Interviews', stats.byStatus?.Interview || 0, CalendarDays, 'violet'], ['Selected', stats.byStatus?.Selected || 0, Check, 'green']].map(([label, value, Icon, tone]) => <article className="stat-card" key={label}><div className={`stat-icon ${tone}`}><Icon size={19} /></div><div className="stat-label">{label}</div><div className="stat-value">{value}</div></article>)}</div>
    {error && <div className="alert" role="alert">{error}<button aria-label="Dismiss error" onClick={() => setError('')}><X size={16} /></button></div>}
    <section className="applications"><div className="section-heading"><div><h2>Applications</h2><p>Keep every opportunity moving forward.</p></div><span className="count-pill">{result.total} total</span></div><div className="toolbar"><label className="search-box"><Search size={17} /><input aria-label="Search applications" placeholder="Search company or role..." value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} /></label><label className="filter-box"><span>Status:</span><select aria-label="Filter by status" value={filter} onChange={(event) => { setFilter(event.target.value); setPage(1); }}><option>All</option>{STATUSES.map((status) => <option key={status}>{status}</option>)}</select><ChevronDown size={15} /></label><label className="filter-box"><span>Sort:</span><select aria-label="Sort applications" value={sort} onChange={sortChange}><option value="appliedDate">Applied date</option><option value="company">Company</option><option value="position">Role</option><option value="status">Status</option></select></label><button className="sort-order" onClick={() => setOrder((value) => value === 'asc' ? 'desc' : 'asc')}>{order === 'asc' ? 'Oldest / A–Z' : 'Newest / Z–A'}</button></div>
      <div className="table-wrap"><table><thead><tr><th>COMPANY &amp; ROLE</th><th>STATUS</th><th>APPLIED</th><th>LOCATION</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{loading ? <tr><td colSpan="5" className="empty-state">Loading your applications…</td></tr> : result.items.length ? result.items.map((job) => <tr key={job._id}><td><Link className="company-cell-link" to={`/applications/${job._id}`}><div className="company-cell"><div className="company-icon"><Building2 size={17} /></div><div><strong>{job.company}</strong><span>{job.position}</span></div></div></Link></td><td><span className={`status status-${job.status.toLowerCase()}`}><i />{job.status}</span></td><td className="date-cell">{prettyDate(job.appliedDate)}</td><td className="location-cell">{job.location ? <><MapPin size={14} />{job.location}</> : '—'}</td><td><div className="row-actions"><button aria-label={`Edit ${job.company}`} onClick={() => setDialog({ ...job, appliedDate: String(job.appliedDate).slice(0, 10) })}><Pencil size={15} /></button><button aria-label={`Delete ${job.company}`} onClick={() => remove(job)}><Trash2 size={15} /></button></div></td></tr>) : <tr><td colSpan="5" className="empty-state"><div className="empty-icon"><BriefcaseBusiness size={21} /></div><strong>{result.total ? 'No matching applications' : 'Your next opportunity starts here'}</strong><p>{result.total ? 'Try changing your search or status filter.' : 'Add an application to start building your career story.'}</p>{!result.total && <button className="primary" onClick={startNew}><CirclePlus size={16} /> Add your first application</button>}</td></tr>}</tbody></table></div>
      <div className="pagination"><span>Page {result.page || page} of {Math.max(1, result.pages || 1)}</span><div><button className="secondary" disabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)}>Previous</button><button className="secondary" disabled={page >= (result.pages || 1) || loading} onClick={() => setPage((value) => value + 1)}>Next</button></div></div>
    </section></section>{dialog && <ApplicationForm initial={dialog} busy={busy} error={error} onClose={() => setDialog(null)} onSave={save} />}</WorkspaceShell>;
}

function AppRoutes() {
  const { pathname } = useLocation(); const { user, loading } = useAuth();
  if (pathname === '/login') return user ? <Navigate to="/dashboard" replace /> : <LoginPage />;
  if (pathname === '/register') return user ? <Navigate to="/dashboard" replace /> : <RegisterPage />;
  if (pathname === '/forgot-password') return <ForgotPasswordPage />;
  if (pathname.startsWith('/reset-password/')) return <ResetPasswordPage />;
  if (loading) return <main className="auth-page"><div className="auth-card auth-loading">Restoring your secure session…</div></main>;
  if (!user) return <Navigate to="/login" replace />;
  if (pathname === '/' || pathname === '/dashboard') return <WorkspaceShell title="Dashboard"><DashboardLanding /></WorkspaceShell>;
  if (pathname === '/applications') return <ApplicationsPage />;
  if (pathname === '/interviews') return <WorkspaceShell title="Interviews"><InterviewsPage /></WorkspaceShell>;
  if (pathname === '/calendar') return <WorkspaceShell title="Calendar"><CalendarPage /></WorkspaceShell>;
  if (pathname === '/analytics') return <WorkspaceShell title="Analytics"><AnalyticsPage /></WorkspaceShell>;
  if (pathname === '/profile') return <WorkspaceShell title="Profile"><ProfilePage /></WorkspaceShell>;
  if (pathname === '/settings') return <WorkspaceShell title="Settings"><SettingsPage /></WorkspaceShell>;
  if (pathname === '/admin/users') return user.role === 'admin' ? <WorkspaceShell title="User management"><AdminUsersPage /></WorkspaceShell> : <Navigate to="/dashboard" replace />;
  const detail = pathname.match(/^\/applications\/([^/]+)\/?$/);
  if (detail) return <WorkspaceShell title="Application details"><ApplicationDetailsPage id={decodeURIComponent(detail[1])} /></WorkspaceShell>;
  return <main className="auth-page"><section className="auth-card"><h1>Page not found</h1><Link to="/dashboard">Return to dashboard</Link></section></main>;
}

export default function App() { return <RouterProvider><AuthProvider><AppRoutes /></AuthProvider></RouterProvider>; }
