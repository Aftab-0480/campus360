import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import './styles.css';
import SelfHelp from './SelfHelp.jsx';
import ResolveIssue from './ResolveIssue.jsx';
import { demoDirectory, offlineGuidance } from '../directory.js';

const categories = ['academic', 'wellbeing', 'financial', 'housing', 'accessibility'];
const labels = {
  academic: 'Academic', wellbeing: 'Wellbeing', financial: 'Finances',
  housing: 'Housing', accessibility: 'Accessibility'
};
const symbols = { academic: '▤', wellbeing: '♡', financial: '◇', housing: '⌂', accessibility: '◎' };
const transitions = { requested: ['confirmed', 'cancelled'], confirmed: ['completed', 'cancelled'] };

async function api(path, method = 'GET', data = {}) {
  const options = method === 'GET' ? {} : {
    method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
  };
  const response = await fetch('/api' + path, { ...options, signal: AbortSignal.timeout(10000) }).catch(() => {
    throw new Error('The server is unavailable. Try again shortly.');
  });
  if (response.status === 204) return null;
  const result = await response.json().catch(() => null);
  if (!response.ok) throw new Error(result?.error || 'The API is unavailable. Check that the server is running.');
  return result;
}

function useData(path) {
  const [state, setState] = useState({ data: null, error: '' });
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let current = true;
    api(path).then(data => {
      if (current) setState({ data, error: '' });
    }).catch(error => {
      if (current) setState({ data: null, error: error.message });
    });
    return () => { current = false; };
  }, [path, version]);
  return { ...state, refresh: () => setVersion(value => value + 1) };
}

function Notice({ error }) {
  return error ? <p role="alert" className="notice">{error}</p> : null;
}

function Directory({ user, search }) {
  const { data } = useData('/services');
  const [filter, setFilter] = useState(() => {
    const category = new URLSearchParams(search).get('category');
    return categories.includes(category) ? category : 'all';
  });
  const visible = (data ?? demoDirectory).filter(service => filter === 'all' || service.category === filter);
  return <>
    <section className="hero">
      <div className="hero-copy">
        <h1>Find the right<br />campus support.</h1>
        <p>Work through a common student problem, find the right campus service, or get help deciding where to start.</p>
        <div className="flex flex-wrap gap-3">
          <Link to="/resolve" className="button">Solve a student issue <span aria-hidden="true">→</span></Link>
          <Link to="/self-help" className="button secondary">Browse self-help guides</Link>
        </div>
      </div>
      <div className="hero-art" aria-hidden="true"><span>✳</span><span>✦</span><span>✧</span></div>
    </section>
    <section aria-labelledby="directory-title" className="mt-10">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
        <h2 id="directory-title">Support directory</h2>
        <label className="filter">Category
          <select value={filter} onChange={event => setFilter(event.target.value)}>
            <option value="all">All services</option>
            {categories.map(category => <option key={category} value={category}>{labels[category]}</option>)}
          </select>
        </label>
      </div>
      {!data && <p className="mb-4 text-sm">Showing the offline demo directory. Self-help guides are available.</p>}
      {visible.length === 0 && <p>No services match this category.</p>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map(service => <article key={service.slug} className="card service">
          <span className={'symbol ' + service.category} aria-hidden="true">{symbols[service.category]}</span>
          <p className="category">{labels[service.category]}</p>
          <h3>{service.name}</h3>
          <p>{service.description}</p>
          <details><summary>Preparation tip</summary><p>{service.resource}</p></details>
          <Link className="text-link" to={'/self-help?topic=' + service.category}>Open self-help guide →</Link>
          {user?.role === 'student' && service._id && <Link className="button secondary" to={'/appointments?service=' + service._id}>
            Request a demo appointment
          </Link>}
        </article>)}
      </div>
    </section>
  </>;
}

function AuthForm({ signup, onAuth }) {
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setError('');
    setBusy(true);
    try {
      const user = await api('/auth/' + (signup ? 'signup' : 'login'), 'POST', values);
      onAuth(user);
      const next = new URLSearchParams(window.location.search).get('next') ?? '';
      navigate(user.role === 'admin' ? '/admin' :
        /^\/appointments\?service=[a-f0-9]{24}$/.test(next) ? next : '/appointments');
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }
  return <section className="card mx-auto max-w-lg">
    <h1>{signup ? 'Create a student account' : 'Sign in'}</h1>
    <p>Use a fictional identity and an email ending in <strong>@campus.example</strong>.</p>
    <Notice error={error} />
    <form onSubmit={submit}>
      {signup && <label>Fictional full name<input name="fullName" required minLength={2} maxLength={80} placeholder="Avery Demo" /></label>}
      <label>Demo email<input name="email" type="email" autoComplete="username" required placeholder="avery@campus.example" /></label>
      {signup && <>
        <label>Demo student ID<input name="studentId" required placeholder="DEMO-001" maxLength={17} /></label>
        <label>Fictional department<input name="department" required minLength={2} maxLength={80} placeholder="Demo Sciences" /></label>
      </>}
      <label>Password<input name="password" type="password" autoComplete={signup ? 'new-password' : 'current-password'} minLength={12} required />
        {signup && <small>Use at least 12 characters and at most 72 UTF-8 bytes.</small>}
      </label>
      {signup && <label>Confirm password<input name="confirmPassword" type="password" autoComplete="new-password" required /></label>}
      <button className="button" disabled={busy}>{busy ? 'Please wait…' : signup ? 'Create account' : 'Sign in'}</button>
    </form>
    <p className="mt-5"><Link className="text-link" to={signup ? '/login' : '/signup'}>{signup ? 'Already registered? Sign in' : 'New student? Create an account'}</Link></p>
  </section>;
}

function Guide() {
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const category = values.get('category');
    if (!categories.includes(category)) return;
    const match = offlineGuidance(category);
    setResult(match);
    if (!values.has('useAI')) return;
    setBusy(true);
    try {
      const response = await api('/guidance', 'POST', { category, useAI: true });
      if (response?.source === 'ai') setResult({ ...match, source: 'ai' });
    } catch {
      // The offline result is already visible.
    } finally {
      setBusy(false);
    }
  }
  return <section className="card mx-auto max-w-xl">
    <h1>Support guide</h1>
    <p>Choose a topic for a fictional scenario. The guide points you to a campus service. For steps you can take yourself, open the <Link className="text-link" to="/self-help">self-help library</Link>.</p>
    <form onSubmit={submit}>
      <label>Topic<select name="category" required defaultValue="" disabled={busy} onChange={() => setResult(null)}>
        <option value="" disabled>Choose a topic</option>
        {categories.map(category => <option value={category} key={category}>{labels[category]}</option>)}
      </select></label>
      <label className="check"><input type="checkbox" name="useAI" disabled={busy} /> Try an AI check when the server is available</label>
      <button className="button" disabled={busy}>{busy ? 'Checking with AI…' : 'Get guidance'}</button>
    </form>
    {result && <div className="result" role="status">
      <strong>{result.source === 'ai' ? 'AI-checked routing' : 'Offline guidance'}</strong>
      <h2 className="mt-2">{result.service}</h2>
      <p>{result.message}</p><Link className="text-link" to={'/?category=' + result.category}>View matching campus service →</Link>
    </div>}
  </section>;
}

function Appointments({ admin = false }) {
  const { data, error, refresh } = useData(admin ? '/admin/appointments' : '/appointments');
  const directory = useData('/services');
  const [failure, setFailure] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const selected = new URLSearchParams(window.location.search).get('service') ?? '';
  async function mutate(path, method, body, reset) {
    setBusy(true);
    setMessage('');
    setFailure('');
    try {
      await api(path, method, body);
      reset?.();
      setMessage(admin ? 'Status updated.' : 'Demo appointment requested.');
    } catch (error) {
      setFailure(error.message);
    } finally {
      refresh();
      setBusy(false);
    }
  }
  function book(event) {
    event.preventDefault();
    const form = event.currentTarget;
    mutate('/appointments', 'POST', Object.fromEntries(new FormData(form)), () => form.reset());
  }
  return <>
    <div className="mb-6">
      <h1>{admin ? 'Coordinator dashboard' : 'My appointments'}</h1>
      <p>{admin ? 'Review simulated requests and update their status.' : 'Request a demo appointment and follow its progress here.'}</p>
    </div>
    {admin && data && <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
      {['requested', 'confirmed', 'completed', 'cancelled'].map(status => <div className="card metric" key={status}>
        <strong>{data.filter(row => row.status === status).length}</strong><span className="capitalize">{status}</span>
      </div>)}
    </div>}
    {!admin && <section className="card mb-6">
      <h2>Request an appointment</h2>
      <Notice error={directory.error} />
      {directory.data && <form onSubmit={book} className="booking">
        <label>Support service<select name="serviceId" required defaultValue={selected} key={selected}>
          <option value="">Choose a service</option>
          {directory.data.map(service => <option key={service._id} value={service._id}>{service.name}</option>)}
        </select></label>
        <label>Preferred day (UTC)<input name="preferredDay" type="date" min={new Date().toISOString().slice(0, 10)} required /></label>
        <button className="button" disabled={busy}>{busy ? 'Saving…' : 'Submit request'}</button>
      </form>}
    </section>}
    <section aria-labelledby="requests-title">
      <div className="flex items-center justify-between gap-3 mb-4"><h2 id="requests-title">Requests</h2>
        <button className="button secondary" onClick={refresh}>Refresh</button>
      </div>
      <Notice error={error || failure} />
      {message && <p className="result" role="status">{message}</p>}
      {!error && !data && <p role="status">Loading requests…</p>}
      {data?.length === 0 && <p className="card">No appointment requests yet.</p>}
      <div className="grid gap-3">{data?.map(row => <article className="card" key={row._id}>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div><h3>{row.service?.name ?? 'Support service'}</h3><p>Preferred day {row.preferredDay}</p>
            <small>Request {row._id}</small></div>
          <span className={'status ' + row.status}>{row.status}</span>
        </div>
        <details><summary>Status history</summary><ol>
          {row.history.map((item, index) => <li key={index} className="capitalize">{item.status} · {new Date(item.at).toLocaleString()}</li>)}
        </ol></details>
        {admin && transitions[row.status] && <div className="flex flex-wrap gap-2 mt-4">
          {transitions[row.status].map(status => <button className="button secondary" key={status} disabled={busy}
            onClick={() => mutate('/admin/appointments/' + row._id, 'PATCH', { from: row.status, status })}>
            {status === 'confirmed' ? 'Confirm' : status === 'completed' ? 'Mark complete' : 'Cancel request'}
          </button>)}
        </div>}
      </article>)}</div>
    </section>
  </>;
}

function Shell() {
  const { pathname, search } = useLocation();
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  useEffect(() => {
    api('/auth/me').then(setUser).catch(failure => setError(failure.message)).finally(() => setReady(true));
  }, []);
  async function logout() {
    try {
      await api('/auth/logout', 'POST');
      setUser(null);
      setError('');
      navigate('/');
    } catch (failure) { setError(failure.message); }
  }
  function guard(role, element) {
    if (!ready) return <p role="status">Checking your session…</p>;
    if (!user) return <Navigate to="/login" replace />;
    return user.role === role ? element : <Navigate to="/" replace />;
  }
  return <>
    <header>
      <div className="topbar">
        <Link to="/" className="brand"><span aria-hidden="true">✳</span> CampusCare <b>360</b></Link>
        <nav aria-label="Main navigation">
          <NavLink to="/" end>Directory</NavLink><NavLink to="/resolve">Solve an issue</NavLink>
          <NavLink to="/self-help">Self-help</NavLink><NavLink to="/guide">Support guide</NavLink>
          {user?.role === 'student' && <NavLink to="/appointments">My appointments</NavLink>}
          {user?.role === 'admin' && <NavLink to="/admin">Dashboard</NavLink>}
        </nav>
        {ready && (user ? <div className="flex items-center gap-3">
          <Link className="text-link" to="/profile">Profile</Link>
          <button className="button secondary" onClick={logout}>Sign out</button>
        </div> : <Link className="button secondary" to="/login">Sign in</Link>)}
      </div>
      <div className="demo">Fictional campus demo · Use synthetic information only</div>
    </header>
    <main>
      {pathname !== '/self-help' && pathname !== '/resolve' && <Notice error={error} />}
      <Routes>
        <Route path="/" element={<Directory key={search} user={user} search={search} />} />
        <Route path="/self-help" element={<SelfHelp key={search} search={search} />} />
        <Route path="/resolve" element={<ResolveIssue />} />
        <Route path="/guide" element={<Guide />} />
        <Route path="/login" element={user ? <Navigate to="/" replace /> : <AuthForm key="login" onAuth={setUser} />} />
        <Route path="/signup" element={user ? <Navigate to="/" replace /> : <AuthForm key="signup" signup onAuth={setUser} />} />
        <Route path="/appointments" element={guard('student', <Appointments key="student" />)} />
        <Route path="/admin" element={guard('admin', <Appointments key="admin" admin />)} />
        <Route path="/profile" element={ready ? user ? <section className="card mx-auto max-w-lg">
          <h1>My profile</h1><dl>
            <dt>Name</dt><dd>{user.fullName}</dd><dt>Email</dt><dd>{user.email}</dd>
            <dt>Role</dt><dd className="capitalize">{user.role}</dd>
            {user.studentId && <><dt>Student ID</dt><dd>{user.studentId}</dd><dt>Department</dt><dd>{user.department}</dd></>}
          </dl>
        </section> : <Navigate to="/login" replace /> : <p role="status">Checking your session…</p>} />
        <Route path="*" element={<section className="card"><h1>Page not found</h1><Link className="text-link" to="/">Return to directory</Link></section>} />
      </Routes>
    </main>
    <footer>CampusCare 360 · Student support portal prototype</footer>
  </>;
}

createRoot(document.getElementById('root')).render(<BrowserRouter><Shell /></BrowserRouter>);
