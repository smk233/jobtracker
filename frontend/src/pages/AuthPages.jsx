import React, { useState } from 'react';
import { ArrowLeft, BriefcaseBusiness, CheckCircle2 } from 'lucide-react';
import { Link, useLocation, useNavigate, useParams } from '../router/Router.jsx';
import { requestPasswordReset, resetPassword } from '../services/authService.js';
import { useAuth } from '../auth/AuthContext.jsx';

function AuthShell({ eyebrow, title, subtitle, children, footer }) {
  return <main className="auth-page"><Link className="auth-brand" to="/"><span className="brand-mark"><BriefcaseBusiness size={19} /></span>jobtrack<span className="brand-dot">.</span></Link><section className="auth-card"><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p className="auth-subtitle">{subtitle}</p>{children}{footer && <div className="auth-footer">{footer}</div>}</section><div className="auth-footnote">Your next chapter, thoughtfully tracked.</div></main>;
}

function AuthError({ message }) { return message ? <div className="auth-error" role="alert">{message}</div> : null; }

export function LoginPage() {
  const { signIn } = useAuth(); const navigate = useNavigate(); const location = useLocation();
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault(); setError(''); setBusy(true);
    try { await signIn({ email, password }); navigate(location.state?.from || '/dashboard', { replace: true }); }
    catch (err) { setError(err.response?.data?.message || 'Could not sign in. Check your connection and try again.'); }
    finally { setBusy(false); }
  }
  return <AuthShell eyebrow="WELCOME BACK" title="Sign in to JobTrack" subtitle="Pick up where your job search left off." footer={<>New to JobTrack? <Link to="/register">Create an account</Link></>}><form className="auth-form" onSubmit={submit}><AuthError message={error} /><label>Email address<input autoComplete="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></label><label>Password<input autoComplete="current-password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Your password" /></label><div className="auth-inline"><span /> <Link to="/forgot-password">Forgot password?</Link></div><button className="primary auth-submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button></form></AuthShell>;
}

export function RegisterPage() {
  const { signUp } = useAuth(); const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: '', email: '', password: '', confirmPassword: '' }); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const change = (key) => (event) => setForm((previous) => ({ ...previous, [key]: event.target.value }));
  async function submit(event) {
    event.preventDefault(); setError('');
    if (form.password !== form.confirmPassword) return setError('Passwords do not match.');
    setBusy(true);
    try { await signUp({ fullName: form.fullName, email: form.email, password: form.password }); navigate('/dashboard', { replace: true }); }
    catch (err) { setError(err.response?.data?.message || 'Could not create your account. Try again.'); }
    finally { setBusy(false); }
  }
  return <AuthShell eyebrow="START YOUR NEXT CHAPTER" title="Create your account" subtitle="One place to keep every opportunity moving." footer={<>Already have an account? <Link to="/login">Sign in</Link></>}><form className="auth-form" onSubmit={submit}><AuthError message={error} /><label>Full name<input autoComplete="name" required maxLength="120" value={form.fullName} onChange={change('fullName')} placeholder="Your name" /></label><label>Email address<input autoComplete="email" type="email" required value={form.email} onChange={change('email')} placeholder="you@example.com" /></label><label>Password<input autoComplete="new-password" type="password" minLength="8" required value={form.password} onChange={change('password')} placeholder="At least 8 characters" /></label><label>Confirm password<input autoComplete="new-password" type="password" minLength="8" required value={form.confirmPassword} onChange={change('confirmPassword')} placeholder="Enter your password again" /></label><button className="primary auth-submit" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button></form></AuthShell>;
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState(''); const [error, setError] = useState(''); const [sent, setSent] = useState(false); const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError('');
    try { await requestPasswordReset(email); setSent(true); }
    catch (err) { setError(err.response?.data?.message || 'Could not request a reset email right now.'); }
    finally { setBusy(false); }
  }
  return <AuthShell eyebrow="ACCOUNT RECOVERY" title={sent ? 'Check your inbox' : 'Reset your password'} subtitle={sent ? 'If the email matches an account, reset instructions are on their way.' : 'We’ll email you a secure link to choose a new password.'} footer={<Link to="/login"><ArrowLeft size={14} /> Back to sign in</Link>}>{sent ? <div className="auth-success"><CheckCircle2 size={22} /> Reset instructions requested.</div> : <form className="auth-form" onSubmit={submit}><AuthError message={error} /><label>Email address<input autoComplete="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></label><button className="primary auth-submit" disabled={busy}>{busy ? 'Sending…' : 'Email reset link'}</button></form>}</AuthShell>;
}

export function ResetPasswordPage() {
  const { token = '' } = useParams(); const navigate = useNavigate();
  const [password, setPassword] = useState(''); const [confirm, setConfirm] = useState(''); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault(); setError('');
    if (password !== confirm) return setError('Passwords do not match.');
    setBusy(true);
    try { await resetPassword(token, password); navigate('/login', { replace: true, state: { notice: 'Password reset. Sign in with your new password.' } }); }
    catch (err) { setError(err.response?.data?.message || 'This reset link may be invalid or expired.'); }
    finally { setBusy(false); }
  }
  return <AuthShell eyebrow="ACCOUNT RECOVERY" title="Choose a new password" subtitle="Use at least 8 characters for your new password." footer={<Link to="/login"><ArrowLeft size={14} /> Back to sign in</Link>}><form className="auth-form" onSubmit={submit}><AuthError message={error} /><label>New password<input autoComplete="new-password" type="password" minLength="8" required value={password} onChange={(e) => setPassword(e.target.value)} /></label><label>Confirm new password<input autoComplete="new-password" type="password" minLength="8" required value={confirm} onChange={(e) => setConfirm(e.target.value)} /></label><button className="primary auth-submit" disabled={busy}>{busy ? 'Saving…' : 'Reset password'}</button></form></AuthShell>;
}
