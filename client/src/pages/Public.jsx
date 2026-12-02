import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { useStore } from '../store';
import { PinIcon, BedIcon, BathIcon, AreaIcon } from '../icons';

export function StatusBadge({ status, t, className = 'badge' }) {
  return <span className={`${className} ${status}`}><span className="dot" />{t[status] || status}</span>;
}

export function PropertyCard({ p }) {
  const { t, fmtEGP } = useStore();
  return (
    <div className="card">
      <Link to={`/properties/${p.id}`} className="stretch">
        <div className="thumb">
          {p.cover_image && <img src={p.cover_image} alt={p.title} loading="lazy" />}
          <StatusBadge status={p.status} t={t} />
          <span className="price-chip">{fmtEGP(p.price)}</span>
        </div>
        <div className="body">
          <h3>{p.title}</h3>
          <span className="loc"><PinIcon /> {p.location}</span>
          <span className="specs">
            {p.bedrooms ? <span><BedIcon /> {p.bedrooms}</span> : null}
            {p.bathrooms ? <span><BathIcon /> {p.bathrooms}</span> : null}
            {p.area_m2 ? <span><AreaIcon /> {p.area_m2} {t.area}</span> : null}
          </span>
        </div>
      </Link>
    </div>
  );
}

export function SearchBar({ big }) {
  const { t } = useStore();
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const [f, setF] = useState({
    location: sp.get('location') || '', type: sp.get('type') || 'apartment',
    minPrice: sp.get('minPrice') || '', maxPrice: sp.get('maxPrice') || '',
  });
  const go = (e) => {
    e.preventDefault();
    const q = new URLSearchParams(Object.entries(f).filter(([, v]) => v));
    nav(`/search?${q}`);
  };
  return (
    <form className="search-card" onSubmit={go}>
      <div className="field">
        <label htmlFor="f-loc">{t.location}</label>
        <input id="f-loc" placeholder={t.locationPh} value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} />
      </div>
      <div className="field">
        <label htmlFor="f-type">{t.type}</label>
        <select id="f-type" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}>
          <option value="apartment">Apartment</option>
          <option value="duplex">Duplex</option>
          <option value="studio">Studio</option>
          <option value="villa">Villa</option>
        </select>
      </div>
      <div className="field">
        <label htmlFor="f-min">{t.minPrice}</label>
        <input id="f-min" inputMode="numeric" placeholder={t.egp} value={f.minPrice} onChange={(e) => setF({ ...f, minPrice: e.target.value })} />
      </div>
      <div className="field">
        <label htmlFor="f-max">{t.maxPrice}</label>
        <input id="f-max" inputMode="numeric" placeholder={t.egp} value={f.maxPrice} onChange={(e) => setF({ ...f, maxPrice: e.target.value })} />
      </div>
      <button className="btn btn-gold" type="submit">{t.searchBtn}</button>
    </form>
  );
}

export function Home() {
  const { t, user, showToast } = useStore();
  const [items, setItems] = useState(null);
  useEffect(() => { api('/properties?status=available&pageSize=6').then((d) => setItems(d.items)).catch(() => setItems([])); }, []);
  useEffect(() => {
    if (user && sessionStorage.getItem('rems_greeted') !== String(user.id)) {
      sessionStorage.setItem('rems_greeted', String(user.id));
      showToast(t.welcomeToast(user.full_name.split(' ')[0]));
    }
  }, [user]);
  return (
    <>
      <header className="hero" style={{ '--hero-img': 'url(/seed-media/hero.jpg)' }}>
        <h1>{t.heroTitle}</h1>
        <p>{t.heroSub}</p>
      </header>
      <SearchBar />
      <section className="section">
        <h2>{t.featured}</h2><span className="hint">{t.updatedToday}</span>
        {!items ? (
          <div className="grid">{[1, 2, 3].map((i) => <div key={i} className="card skeleton" style={{ height: 300 }} />)}</div>
        ) : (
          <div className="grid">{items.map((p) => <PropertyCard key={p.id} p={p} />)}</div>
        )}
        <div style={{ textAlign: 'center', marginTop: 28 }}>
          <Link className="btn btn-ghost" to="/search?status=all">{t.browseAll}</Link>
        </div>
      </section>
    </>
  );
}

export function Search() {
  const { t } = useStore();
  const [sp, setSp] = useSearchParams();
  const [data, setData] = useState(null);
  const q = sp.toString();
  useEffect(() => {
    setData(null);
    api(`/properties?${q}`).then(setData).catch(() => setData({ items: [], total: 0 }));
  }, [q]);
  return (
    <section className="section" style={{ marginTop: 28 }}>
      <SearchBar />
      <div style={{ height: 20 }} />
      <h2>{t.search}</h2>
      {data && <span className="hint">{data.total} {t.resultsFor}</span>}
      {!data ? (
        <div className="grid">{[1, 2, 3].map((i) => <div key={i} className="card skeleton" style={{ height: 300 }} />)}</div>
      ) : data.items.length === 0 ? (
        <div className="empty">{t.noResults}</div>
      ) : (
        <div className="grid">{data.items.map((p) => <PropertyCard key={p.id} p={p} />)}</div>
      )}
    </section>
  );
}

function RequestModal({ p, onClose }) {
  const { t, user, showToast } = useStore();
  const nav = useNavigate();
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr(null);
    try {
      await api('/purchase-requests', { method: 'POST', body: { propertyId: p.id, note } });
      showToast(t.requestSent);
      onClose();
      nav('/requests');
    } catch (e2) { setErr(e2.message); } finally { setBusy(false); }
  };
  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={t.requestTitle}>
        <h3>{t.requestTitle}</h3>
        <p><b>{p.title}</b> — {p.location}</p>
        {err && <div className="alert err">{err}</div>}
        <form onSubmit={submit}>
          <div className="field"><label>{t.fullName}</label><input value={user?.full_name || ''} disabled /></div>
          <div className="field"><label>{t.phone}</label><input value={user?.phone || ''} disabled /></div>
          <div className="field">
            <label htmlFor="req-note">{t.requestNote}</label>
            <textarea id="req-note" rows="3" maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
          <div className="row">
            <button type="button" className="btn btn-ghost" onClick={onClose}>{t.cancel}</button>
            <button type="submit" className="btn btn-gold" disabled={busy}>{t.sendRequest}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function PropertyDetails() {
  const { id } = useParams();
  const { t, user, fmtEGP, showToast } = useStore();
  const nav = useNavigate();
  const [p, setP] = useState(null);
  const [sel, setSel] = useState(0);
  const [showReq, setShowReq] = useState(false);
  const [q, setQ] = useState('');
  useEffect(() => { api(`/properties/${id}`).then(setP).catch(() => nav('/search')); }, [id]);
  if (!p) return <div className="section"><div className="card skeleton" style={{ height: 380 }} /></div>;
  const imgs = p.images || [];
  const ask = async (e) => {
    e.preventDefault();
    try { await api('/inquiries', { method: 'POST', body: { propertyId: p.id, message: q } }); showToast(t.questionSent); setQ(''); }
    catch (e2) { showToast(e2.message); }
  };
  return (
    <section className="section" style={{ marginTop: 28 }}>
      <div className="detail-grid">
        <div>
          <div className="detail-hero">
            {imgs[sel] ? <img src={imgs[sel].file_path} alt={p.title} /> : <div className="skeleton" style={{ height: 320 }} />}
          </div>
          {imgs.length > 1 && (
            <div className="thumbs">
              {imgs.map((im, i) => (
                <img key={im.id} src={im.file_path} alt="" className={i === sel ? 'sel' : ''} onClick={() => setSel(i)} />
              ))}
            </div>
          )}
          <div className="panel panel-pad" style={{ marginTop: 22 }}>
            <h3 style={{ marginTop: 0 }}>{t.description}</h3>
            <p style={{ color: 'var(--muted)', lineHeight: 1.9 }}>{p.description || '—'}</p>
          </div>
        </div>
        <div className="panel panel-pad">
          <StatusBadge status={p.status} t={t} className="pill" />
          <h2 style={{ margin: '12px 0 4px' }}>{p.title}</h2>
          <p className="loc" style={{ color: 'var(--muted)' }}><PinIcon /> {p.location}</p>
          <p style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--gold)', margin: '10px 0' }}>{fmtEGP(p.price)}</p>
          <dl className="kv">
            <dt>{t.type}</dt><dd>{p.type}</dd>
            <dt>{t.agentLabel}</dt><dd>{p.agent_name}</dd>
          </dl>
          <div style={{ height: 18 }} />
          <button
            className="btn btn-gold btn-block"
            disabled={p.status !== 'available'}
            onClick={() => {
              if (!user) { showToast(t.loginFirst); nav('/login'); return; }
              if (user.role !== 'client') { showToast(t.loginFirst); return; }
              setShowReq(true);
            }}
          >{t.requestBtn}</button>
          <div style={{ height: 14 }} />
          <form onSubmit={ask} style={{ display: 'flex', gap: 8 }}>
            <input aria-label={t.askQuestion} placeholder={t.askQuestion} value={q} onChange={(e) => setQ(e.target.value)}
              style={{ flex: 1, minHeight: 48, border: '1.5px solid var(--line)', borderRadius: 10, padding: '0 14px' }} />
            <button className="btn btn-navy" type="submit" disabled={!q.trim()}>{t.send}</button>
          </form>
        </div>
      </div>
      {showReq && <RequestModal p={p} onClose={() => setShowReq(false)} />}
    </section>
  );
}

export function Login() {
  const { t, setUser, showToast } = useStore();
  const nav = useNavigate();
  const [f, setF] = useState({ email: '', password: '' });
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr(null);
    try {
      const d = await api('/auth/login', { method: 'POST', body: f });
      setUser(d.user, d.token);
      showToast(t.welcomeToast(d.user.full_name.split(' ')[0]));
      nav(d.user.role === 'agent' ? '/agent' : d.user.role === 'admin' ? '/admin' : '/');
    } catch (e2) { setErr(e2.message); } finally { setBusy(false); }
  };
  return (
    <div className="auth-wrap">
      <div className="panel panel-pad">
        <h1>{t.loginTitle}</h1>
        <p style={{ color: 'var(--muted)' }}>{t.loginSub}</p>
        {err && <div className="alert err">{err}</div>}
        <form onSubmit={submit}>
          <div className="field"><label htmlFor="l-email">{t.email}</label>
            <input id="l-email" type="email" required autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
          <div className="field"><label htmlFor="l-pass">{t.password}</label>
            <input id="l-pass" type="password" required autoComplete="current-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></div>
          <button className="btn btn-gold btn-block" disabled={busy}>{t.login}</button>
        </form>
        <p className="swap"><Link to="/register" style={{ fontWeight: 700 }}>{t.needAccount}</Link></p>
        <div className="demo">
          <b>{t.demoTitle}:</b><br />
          Admin: <code>admin@rems.app / Admin@123</code><br />
          Agent: <code>mona@rems.app / Agent@123</code><br />
          Client: <code>ahmed@example.com / Client@123</code>
        </div>
      </div>
    </div>
  );
}

export function Register() {
  const { t, setUser } = useStore();
  const nav = useNavigate();
  const [f, setF] = useState({ full_name: '', email: '', phone: '', password: '', national_id: '', address: '' });
  const [errs, setErrs] = useState({});
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr(null); setErrs({});
    try {
      const d = await api('/auth/register', { method: 'POST', body: f });
      setUser(d.user, d.token);
      nav('/');
    } catch (e2) {
      setErr(e2.message);
      for (const d of e2.details || []) setErrs((m) => ({ ...m, [d.field]: d.message }));
    } finally { setBusy(false); }
  };
  return (
    <div className="auth-wrap">
      <div className="panel panel-pad">
        <h1>{t.signupTitle}</h1>
        <p style={{ color: 'var(--muted)' }}>{t.signupSub}</p>
        {err && <div className="alert err">{err}</div>}
        <form onSubmit={submit}>
          <div className="field"><label htmlFor="r-name">{t.fullName}</label>
            <input id="r-name" required value={f.full_name} onChange={set('full_name')} />
            {errs.full_name && <span className="err">{errs.full_name}</span>}</div>
          <div className="field"><label htmlFor="r-email">{t.email}</label>
            <input id="r-email" type="email" required value={f.email} onChange={set('email')} />
            {errs.email && <span className="err">{errs.email}</span>}</div>
          <div className="field"><label htmlFor="r-phone">{t.phone}</label>
            <input id="r-phone" inputMode="numeric" required value={f.phone} onChange={set('phone')} />
            {errs.phone && <span className="err">{errs.phone}</span>}</div>
          <div className="field"><label htmlFor="r-pass">{t.password}</label>
            <input id="r-pass" type="password" required autoComplete="new-password" value={f.password} onChange={set('password')} />
            {errs.password && <span className="err">{errs.password}</span>}</div>
          <div className="field"><label htmlFor="r-nid">{t.nationalId}</label>
            <input id="r-nid" inputMode="numeric" value={f.national_id} onChange={set('national_id')} /></div>
          <div className="field"><label htmlFor="r-addr">{t.address}</label>
            <input id="r-addr" value={f.address} onChange={set('address')} /></div>
          <button className="btn btn-gold btn-block" disabled={busy}>{t.signup}</button>
        </form>
        <p className="swap"><Link to="/login" style={{ fontWeight: 700 }}>{t.haveAccount}</Link></p>
      </div>
    </div>
  );
}
