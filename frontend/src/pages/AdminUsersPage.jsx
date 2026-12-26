import React, { useCallback, useEffect, useState } from 'react';
import { Search, ShieldCheck, UserRound, UserRoundX } from 'lucide-react';
import { listUsers, setUserRole, setUserStatus } from '../services/adminService.js';

const dateText = (date) => new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
export default function AdminUsersPage() {
  const [data, setData] = useState({ users: [], page: 1, pages: 1, total: 0, summary: { total: 0, active: 0, suspended: 0 } });
  const [search, setSearch] = useState(''); const [status, setStatus] = useState(''); const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState(''); const [error, setError] = useState(''); const [loading, setLoading] = useState(true);
  const refresh = useCallback(async () => { setLoading(true); setError(''); try { setData(await listUsers({ search, status: status || undefined, page, limit: 20 })); } catch (err) { setError(err.response?.data?.message || 'Could not load users.'); } finally { setLoading(false); } }, [search, status, page]);
  useEffect(() => { refresh(); }, [refresh]);
  async function changeStatus(user) {
    const next = user.status === 'active' ? 'suspended' : 'active';
    if (!window.confirm(`${next === 'suspended' ? 'Suspend' : 'Reactivate'} ${user.fullName}?`)) return;
    setBusyId(user.id); try { await setUserStatus(user.id, next); await refresh(); } catch (err) { setError(err.response?.data?.message || 'Could not update account status.'); } finally { setBusyId(''); }
  }
  async function changeRole(user) {
    const next = user.role === 'admin' ? 'user' : 'admin';
    if (!window.confirm(`${next === 'admin' ? 'Grant administrator access to' : 'Remove administrator access from'} ${user.fullName}?`)) return;
    setBusyId(user.id); try { await setUserRole(user.id, next); await refresh(); } catch (err) { setError(err.response?.data?.message || 'Could not update account role.'); } finally { setBusyId(''); }
  }
  return <section className="content"><div className="welcome"><div><div className="eyebrow">ADMINISTRATION</div><h1>User <span>management.</span></h1><p>Manage access and roles. Private application notes remain private.</p></div></div>{error && <div className="alert" role="alert">{error}</div>}
    <div className="stats-grid admin-stats">{[['Registered users', data.summary.total, UserRound, 'blue'], ['Active', data.summary.active, ShieldCheck, 'green'], ['Suspended', data.summary.suspended, UserRoundX, 'amber']].map(([label, value, Icon, tone]) => <article className="stat-card" key={label}><div className={`stat-icon ${tone}`}><Icon size={18} /></div><div className="stat-label">{label}</div><div className="stat-value">{value}</div></article>)}</div>
    <section className="applications"><div className="section-heading"><div><h2>Accounts</h2><p>{data.total} registered accounts</p></div></div><div className="toolbar"><label className="search-box"><Search size={16} /><input aria-label="Search users" placeholder="Search name or email" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} /></label><label className="filter-box"><span>Account:</span><select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="">All</option><option value="active">Active</option><option value="suspended">Suspended</option></select></label></div><div className="table-wrap"><table><thead><tr><th>USER</th><th>ROLE</th><th>STATUS</th><th>REGISTERED</th><th>APPLICATIONS</th><th>ACTIONS</th></tr></thead><tbody>{loading ? <tr><td className="empty-state" colSpan="6">Loading accounts…</td></tr> : data.users.length ? data.users.map((user) => <tr key={user.id}><td><div className="company-cell"><div className="avatar">{user.fullName.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()}</div><div><strong>{user.fullName}</strong><span>{user.email}</span></div></div></td><td><span className={`role-pill ${user.role}`}>{user.role}</span></td><td><span className={`status status-${user.status === 'active' ? 'offer' : 'rejected'}`}><i />{user.status}</span></td><td className="date-cell">{dateText(user.createdAt)}</td><td>{user.applicationCount}</td><td><div className="admin-actions"><button className="secondary" disabled={busyId === user.id} onClick={() => changeRole(user)}>{user.role === 'admin' ? 'Remove admin' : 'Make admin'}</button><button className="secondary" disabled={busyId === user.id} onClick={() => changeStatus(user)}>{user.status === 'active' ? 'Suspend' : 'Reactivate'}</button></div></td></tr>) : <tr><td className="empty-state" colSpan="6">No accounts match this search.</td></tr>}</tbody></table></div><div className="pagination"><span>Page {data.page} of {Math.max(1, data.pages)}</span><div><button className="secondary" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</button><button className="secondary" disabled={page >= data.pages} onClick={() => setPage((value) => value + 1)}>Next</button></div></div></section>
  </section>;
}
