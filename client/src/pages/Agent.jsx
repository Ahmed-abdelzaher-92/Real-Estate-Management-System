import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { useStore } from '../store';
import { StatusBadge } from './Public';

const ago = (d, lang) => {
  const s = (Date.now() - new Date(d)) / 1000;
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  return new Date(d).toLocaleDateString();
};

export function AgentDashboard() {
  const { t, user, fmtEGP, lang } = useStore();
  const [stats, setStats] = useState(null);
  const [reqs, setReqs] = useState(null);
  useEffect(() => {
    api('/properties?status=all&pageSize=50').then(async (d) => {
      const mine = d.items.filter((p) => p.agent_id === user.id);
      const by = (s) => mine.filter((p) => p.status === s).length;
      setStats({ available: by('available'), reserved: by('reserved'), rented: by('rented'), sold: by('sold') });
    }).catch(() => setStats({ available: 0, reserved: 0, rented: 0, sold: 0 }));
    api('/purchase-requests').then((r) => setReqs(r.filter((x) => x.state === 'pending').slice(0, 5))).catch(() => setReqs([]));
  }, []);
  const first = (user?.full_name || '').split(' ')[0];
  return (
    <>
      <div className="head-row">
        <div>
          <h1>{t.greeting(first)}</h1>
          <p className="date">{new Date().toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
        </div>
        <Link to="/agent/new" className="btn btn-gold">+ {t.registerProperty}</Link>
      </div>
      <div className="stats">
        <div className="stat c-ok"><div className="l">{t.statAvailable}</div><div className="n">{stats?.available ?? '—'}</div></div>
        <div className="stat c-warn"><div className="l">{t.statReserved}</div><div className="n">{stats?.reserved ?? '—'}</div></div>
        <div className="stat c-info"><div className="l">{t.statRented}</div><div className="n">{stats?.rented ?? '—'}</div></div>
        <div className="stat c-bad"><div className="l">{t.statSold}</div><div className="n">{stats?.sold ?? '—'}</div></div>
      </div>
      <div className="panel">
        <div className="panel-head"><h3>{t.newRequests}</h3><Link to="/agent/requests">{t.viewAll}</Link></div>
        {!reqs ? <div className="skeleton" style={{ height: 180 }} /> : reqs.length === 0 ? (
          <div className="empty">{t.noData}</div>
        ) : (
          <table>
            <thead><tr><th>{t.client}</th><th>{t.property}</th><th>{t.offered}</th><th>{t.received}</th><th>{t.status}</th><th /></tr></thead>
            <tbody>
              {reqs.map((r) => (
                <tr key={r.id}>
                  <td><b>{r.client_name}</b></td>
                  <td>{r.property_title}</td>
                  <td><b>{fmtEGP(r.property_price)}</b></td>
                  <td>{ago(r.created_at, lang)}</td>
                  <td><span className="pill new"><span className="dot" />{t.new_}</span></td>
                  <td><Link className="btn btn-navy btn-sm" to="/agent/requests">{t.review}</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}

export function AgentListings() {
  const { t, fmtEGP, showToast } = useStore();
  const [rows, setRows] = useState(null);
  const load = () => api('/properties?status=all&pageSize=50').then((d) => setRows(d.items.filter((p) => p.agent_id === user.id))).catch(() => setRows([]));
  useEffect(() => { load(); }, []);
  const setStatus = async (p, status) => {
    try { await api(`/properties/${p.id}/status`, { method: 'PATCH', body: { status } }); showToast(t.updated); load(); }
    catch (e) { showToast(e.message); }
  };
  return (
    <>
      <div className="head-row"><h1>{t.myListings}</h1><Link to="/agent/new" className="btn btn-gold">+ {t.registerProperty}</Link></div>
      <div className="panel">
        {!rows ? <div className="skeleton" style={{ height: 220 }} /> : (
          <table>
            <thead><tr><th>{t.property}</th><th>{t.price}</th><th>{t.status}</th><th>{t.type}</th><th /></tr></thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td><Link to={`/properties/${p.id}`} style={{ fontWeight: 700 }}>{p.title}</Link><br /><small style={{ color: 'var(--muted)' }}>{p.location}</small></td>
                  <td><b>{fmtEGP(p.price)}</b></td>
                  <td>
                    <select aria-label={t.status} value={p.status} onChange={(e) => setStatus(p, e.target.value)}
                      style={{ minHeight: 44, border: '1.5px solid var(--line)', borderRadius: 10, padding: '0 10px' }}>
                      {['available', 'reserved', 'rented', 'sold'].map((s) => <option key={s} value={s}>{t[s]}</option>)}
                    </select>
                  </td>
                  <td>{p.type}</td>
                  <td><Link className="btn btn-ghost btn-sm" to={`/agent/edit/${p.id}`}>{t.details}</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}

export function PropertyForm({ edit }) {
  const { t, showToast } = useStore();
  const nav = useNavigate();
  const { id } = useParams();
  const [f, setF] = useState({ title: '', location: '', type: 'apartment', price: '', description: '' });
  const [errs, setErrs] = useState({});
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (edit && id) api(`/properties/${id}`).then((p) => setF({ title: p.title, location: p.location, type: p.type, price: p.price, description: p.description || '' })).catch(() => nav('/agent/listings'));
  }, [edit, id]);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErrs({});
    try {
      let propId = id;
      if (edit) {
        await api(`/properties/${id}`, { method: 'PUT', body: { ...f, price: Number(f.price) } });
      } else {
        const d = await api('/properties', { method: 'POST', body: { ...f, price: Number(f.price) } });
        propId = d.id;
      }
      for (const file of files) {
        const fd = new FormData();
        fd.append('file', file);
        await api(`/properties/${propId}/images`, { method: 'POST', formData: fd });
      }
      showToast(edit ? t.updated : t.created);
      nav('/agent/listings');
    } catch (e2) {
      showToast(e2.message);
      for (const d of e2.details || []) setErrs((m) => ({ ...m, [d.field]: d.message }));
    } finally { setBusy(false); }
  };
  return (
    <>
      <h1>{edit ? t.details : t.registerTitle}</h1>
      <div className="panel panel-pad" style={{ maxWidth: 720 }}>
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="field"><label htmlFor="p-title">{t.title}</label>
            <input id="p-title" required minLength={3} maxLength={150} value={f.title} onChange={set('title')} />
            {errs.title && <span className="err">{errs.title}</span>}</div>
          <div className="field"><label htmlFor="p-loc">{t.location}</label>
            <input id="p-loc" required maxLength={200} value={f.location} onChange={set('location')} />
            {errs.location && <span className="err">{errs.location}</span>}</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div className="field"><label htmlFor="p-type">{t.type}</label>
              <select id="p-type" value={f.type} onChange={set('type')}>
                <option value="apartment">Apartment</option><option value="duplex">Duplex</option>
                <option value="studio">Studio</option><option value="villa">Villa</option>
              </select></div>
            <div className="field"><label htmlFor="p-price">{t.price} ({t.egp})</label>
              <input id="p-price" inputMode="decimal" required value={f.price} onChange={set('price')} />
              {errs.price && <span className="err">{errs.price}</span>}</div>
          </div>
          <div className="field"><label htmlFor="p-desc">{t.description}</label>
            <textarea id="p-desc" rows="4" maxLength={2000} value={f.description} onChange={set('description')} /></div>
          <div className="field"><label htmlFor="p-imgs">{t.uploadImages}</label>
            <input id="p-imgs" type="file" accept="image/jpeg,image/png,image/webp" multiple
              onChange={(e) => setFiles(Array.from(e.target.files || []))} /></div>
          <button className="btn btn-gold" disabled={busy}>{t.save}</button>
        </form>
      </div>
    </>
  );
}

function Confirm({ title, body, yesLabel, yesClass, onYes, onNo, t }) {
  return (
    <div className="modal-back" onClick={onNo}>
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="warn-icon">!</div>
        <h3>{title}</h3>
        <p>{body}</p>
        <div className="row">
          <button className="btn btn-ghost" onClick={onNo}>{t.goBack}</button>
          <button className={`btn ${yesClass}`} onClick={onYes}>{yesLabel}</button>
        </div>
      </div>
    </div>
  );
}

export function AgentRequests() {
  const { t, fmtEGP, showToast, lang } = useStore();
  const [rows, setRows] = useState(null);
  const [confirm, setConfirm] = useState(null); // { r, state }
  const load = () => api('/purchase-requests').then(setRows).catch(() => setRows([]));
  useEffect(() => { load(); }, []);
  const act = async () => {
    const { r, state } = confirm;
    try {
      await api(`/purchase-requests/${r.id}`, { method: 'PATCH', body: { state } });
      showToast(state === 'accepted' ? t.sentToAdmin : t.requestDeclined);
    } catch (e) { showToast(e.message); }
    setConfirm(null); load();
  };
  return (
    <>
      <h1>{t.requests}</h1>
      <div className="panel">
        {!rows ? <div className="skeleton" style={{ height: 220 }} /> : rows.length === 0 ? (
          <div className="empty">{t.noData}</div>
        ) : (
          <table>
            <thead><tr><th>{t.client}</th><th>{t.property}</th><th>{t.offered}</th><th>{t.received}</th><th>{t.status}</th><th /></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td><b>{r.client_name}</b><br /><small style={{ color: 'var(--muted)' }}>{r.client_phone}</small></td>
                  <td>{r.property_title}<br /><small style={{ color: 'var(--muted)' }}>{r.property_location}</small></td>
                  <td><b>{fmtEGP(r.property_price)}</b></td>
                  <td>{ago(r.created_at, lang)}</td>
                  <td><StatusBadge status={r.state} t={t} className="pill" /></td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    {r.state === 'pending' ? (
                      <>
                        <button className="btn btn-ok btn-sm" onClick={() => setConfirm({ r, state: 'accepted' })}>{t.accept}</button>{' '}
                        <button className="btn btn-bad btn-sm" onClick={() => setConfirm({ r, state: 'declined' })}>{t.decline}</button>
                      </>
                    ) : <Link className="btn btn-ghost btn-sm" to={`/properties/${r.property_id}`}>{t.open}</Link>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {confirm && (
        <Confirm
          t={t}
          title={confirm.state === 'accepted' ? t.acceptConfirm : t.declineConfirm}
          body={confirm.state === 'accepted' ? t.acceptExplain : `${confirm.r.client_name} - ${confirm.r.property_title}`}
          yesLabel={confirm.state === 'accepted' ? t.yesAccept : t.yesDecline}
          yesClass={confirm.state === 'accepted' ? 'btn-ok' : 'btn-bad'}
          onYes={act} onNo={() => setConfirm(null)}
        />
      )}
    </>
  );
}

export function AgentInquiries() {
  const { t, showToast } = useStore();
  const [rows, setRows] = useState(null);
  const load = () => api('/inquiries').then(setRows).catch(() => setRows([]));
  useEffect(() => { load(); }, []);
  const setState = async (i, state) => {
    try { await api(`/inquiries/${i.id}`, { method: 'PATCH', body: { state } }); load(); }
    catch (e) { showToast(e.message); }
  };
  return (
    <>
      <h1>{t.inquiries}</h1>
      <div className="panel">
        {!rows ? <div className="skeleton" style={{ height: 180 }} /> : rows.length === 0 ? (
          <div className="empty">{t.noData}</div>
        ) : (
          <table>
            <thead><tr><th>{t.client}</th><th>{t.property}</th><th>Message</th><th>{t.status}</th><th /></tr></thead>
            <tbody>
              {rows.map((i) => (
                <tr key={i.id}>
                  <td><b>{i.client_name}</b><br /><small style={{ color: 'var(--muted)' }}>{i.client_phone}</small></td>
                  <td>{i.property_title || '—'}</td>
                  <td>{i.message}</td>
                  <td><span className={`pill ${i.state === 'open' ? 'new' : 'contacted'}`}><span className="dot" />{i.state}</span></td>
                  <td>{i.state === 'open' && <button className="btn btn-navy btn-sm" onClick={() => setState(i, 'answered')}>{t.review}</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
