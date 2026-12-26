import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowUpRight, BriefcaseBusiness, CalendarDays, Check, CirclePlus, Clock3, FileText, MapPin, Sparkles } from 'lucide-react';
import { Link } from '../router/Router.jsx';
import { getJob, getJobs, getStats } from '../services/jobService.js';

const statuses = ['Applied', 'Interview', 'Offer', 'Selected', 'Rejected'];
const dateText = (date) => date ? new Date(date).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' }) : 'Not set';

export function DashboardLanding() {
  const [stats, setStats] = useState({ total: 0, byStatus: {} });
  const [recent, setRecent] = useState([]);
  const [error, setError] = useState('');
  useEffect(() => {
    Promise.all([getStats(), getJobs({ page: 1, limit: 5, sort: 'createdAt', order: 'desc' })])
      .then(([summary, result]) => { setStats(summary); setRecent(result.items || []); })
      .catch(() => setError('Could not load dashboard data. Please try again.'));
  }, []);
  const max = Math.max(1, ...statuses.map((status) => stats.byStatus?.[status] || 0));
  return <section className="content"><div className="welcome"><div><div className="eyebrow">YOUR CAREER, IN FOCUS</div><h1>Good things take <span>tracking.</span></h1><p>Every application is a step toward what’s next. Here’s your progress.</p></div><Link className="primary" to="/applications"><CirclePlus size={17} /> Add application</Link></div>
    {error && <div className="alert" role="alert">{error}</div>}
    <div className="stats-grid">{[
      ['Total applications', stats.total || 0, BriefcaseBusiness, 'blue'], ['Applied', stats.byStatus?.Applied || 0, Clock3, 'amber'], ['Interviews', stats.byStatus?.Interview || 0, CalendarDays, 'violet'], ['Selected', stats.byStatus?.Selected || 0, Check, 'green']
    ].map(([label, value, Icon, tone]) => <article className="stat-card" key={label}><div className={`stat-icon ${tone}`}><Icon size={19} /></div><div className="stat-label">{label}</div><div className="stat-value">{value}</div><div className="stat-note">Live from your applications</div></article>)}</div>
    <div className="dashboard-columns"><section className="applications"><div className="section-heading"><div><h2>Status overview</h2><p>Your application pipeline at a glance.</p></div><Sparkles size={18} className="subtle-icon" /></div><div className="status-chart">{statuses.map((status) => <div className="chart-row" key={status}><span>{status}</span><div className="chart-track"><i className={`chart-fill fill-${status.toLowerCase()}`} style={{ width: `${Math.max(4, 100 * (stats.byStatus?.[status] || 0) / max)}%` }} /></div><strong>{stats.byStatus?.[status] || 0}</strong></div>)}</div></section>
      <section className="applications"><div className="section-heading"><div><h2>Recent applications</h2><p>Latest updates in your search.</p></div><Link className="text-link" to="/applications">View all <ArrowUpRight size={14} /></Link></div>{recent.length ? <div className="recent-list">{recent.map((job) => <Link className="recent-row" key={job._id} to={`/applications/${job._id}`}><span className="company-icon"><BriefcaseBusiness size={16} /></span><span className="recent-info"><strong>{job.company}</strong><small>{job.position}</small></span><span className={`status status-${job.status.toLowerCase()}`}><i />{job.status}</span></Link>)}</div> : <div className="compact-empty">No applications yet. <Link to="/applications">Add your first one</Link>.</div>}</section></div>
  </section>;
}

export function ApplicationDetailsPage({ id }) {
  const [job, setJob] = useState(null); const [error, setError] = useState(''); const [loading, setLoading] = useState(true);
  useEffect(() => { getJob(id).then(setJob).catch((err) => setError(err.response?.status === 404 ? 'Application not found.' : 'Could not load this application.')).finally(() => setLoading(false)); }, [id]);
  if (loading) return <section className="content"><div className="applications detail-loading">Loading application…</div></section>;
  if (!job) return <section className="content"><div className="alert" role="alert">{error}</div><Link className="back-link" to="/applications"><ArrowLeft size={16} /> Back to applications</Link></section>;
  return <section className="content"><Link className="back-link" to="/applications"><ArrowLeft size={16} /> All applications</Link><div className="detail-head"><div><div className="eyebrow">APPLICATION DETAILS</div><h1>{job.position}</h1><p>{job.company}{job.location ? ` · ${job.location}` : ''}</p></div><span className={`status status-${job.status.toLowerCase()}`}><i />{job.status}</span></div>
    <div className="detail-grid"><section className="applications detail-card"><div className="section-heading"><div><h2>Application overview</h2><p>Key details and timeline.</p></div></div><div className="detail-fields"><div><small>Company</small><strong>{job.company}</strong></div><div><small>Role</small><strong>{job.position}</strong></div><div><small>Status</small><strong>{job.status}</strong></div><div><small>Date applied</small><strong>{dateText(job.appliedDate)}</strong></div><div><small>Location</small><strong>{job.location || 'Not provided'}</strong></div><div><small>Salary</small><strong>{job.salary || 'Not provided'}</strong></div></div></section>
      <aside className="detail-side">{job.jobUrl && <a className="detail-link-card" href={job.jobUrl} target="_blank" rel="noreferrer"><span className="stat-icon blue"><ArrowUpRight size={18} /></span><span><strong>View job posting</strong><small>Opens in a new tab</small></span></a>}<section className="applications notes-card"><div className="section-heading"><div><h2><FileText size={16} /> Notes</h2></div></div><p>{job.notes || 'No notes added for this application.'}</p></section><div className="detail-date"><CalendarDays size={16} /> Applied {dateText(job.appliedDate)}</div>{job.location && <div className="detail-date"><MapPin size={16} />{job.location}</div>}</aside>
    </div>
  </section>;
}
