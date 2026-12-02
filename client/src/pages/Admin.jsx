import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { useStore } from '../store';
import { StatusBadge } from './Public';

export function AdminTransactions() {
  const { t, fmtEGP } = useStore();
  const [rows, setRows] = useState(null);
  const [status, setStatus] = useState('');
  const load = () => api(`/transactions${status ? '?status=' + status : ''}`).then(setRows).catch(() => setRows([]));
  useEffect(() => { load(); }, [status]);
  return (
    <>
      <div className="head-row">
        <h1>{t.trxTitle}</h1>
        <div className="field" style={{ minWidth: 200 }}>
          <select aria-label={t.status} value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">{t.allStatuses}</option>
            <option value="pending">{t.pending}</option>
            <option value="approved">{t.approved}</option>
            <option value="rejected">{t.rejected}</option>
          </select>
        </div>
      </div>
      <div className="panel">
        {!rows ? <div className="skeleton" style={{ height: 220 }} /> : rows.length === 0 ? (
          <div className="empty">{t.noData}</div>
        ) : (
          <table>
            <thead><tr><th>ID</th><th>{t.client}</th><th>{t.property}</th><th>{t.agreedPrice}</th><th>{t.status}</th><th /></tr></thead>
            <tbody>
              {rows.map((x) => (
                <tr key={x.id}>
                  <td><b>TRX-{String(x.id).padStart(3, '0')}</b></td>
                  <td><b>{x.client_name}</b><br /><small style={{ color: 'var(--muted)' }}>{x.client_phone}</small></td>
                  <td>{x.property_title}<br /><small style={{ color: 'var(--muted)' }}>{x.property_location}</small></td>
                  <td><b>{fmtEGP(x.amount)}</b></td>
                  <td><StatusBadge status={x.status} t={t} className="pill" /></td>
                  <td><Link className="btn btn-navy btn-sm" to={`/admin/transactions/${x.id}`}>{t.review}</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}

export function TransactionDetail() {
  const { id } = useParams();
  const { t, fmtEGP, showToast } = useStore();
  const nav = useNavigate();
  const [x, setX] = useState(null);
  const [confirm, setConfirm] = useState(null); // 'approved' | 'rejected'
  const load = () => api(`/transactions/${id}`).then(setX).catch(() => nav('/admin'));
  useEffect(() => { load(); }, [id]);
  if (!x) return <div className="skeleton" style={{ height: 300 }} />;
  const decide = async () => {
    try {
      await api(`/transactions/${id}/decision`, { method: 'PATCH', body: { decision: confirm } });
      showToast(confirm === 'approved' ? t.trxApproved : t.trxRejected);
      setConfirm(null); load();
    } catch (e) { showToast(e.message); setConfirm(null); }
  };
  const trxNo = `TRX-${String(x.id).padStart(3, '0')}`;
  return (
    <>
      <p style={{ color: 'var(--muted)' }}><Link to="/admin">{t.trxTitle}</Link> / {trxNo}</p>
      <h1>{t.trxDetail} {trxNo}</h1>
      <div className="detail-grid">
        <div className="panel panel-pad">
          <h3 style={{ marginTop: 0 }}>{t.purchaseDetails}</h3>
          <dl className="kv">
            <dt>{t.client}</dt><dd>{x.client_name} — {x.client_phone}</dd>
            <dt>{t.nationalId}</dt><dd>{x.client_national_id || '—'}</dd>
            <dt>{t.property}</dt><dd>{x.property_title}, {x.property_location}</dd>
            <dt>{t.askingPrice}</dt><dd>{fmtEGP(x.property_price)}</dd>
            <dt>{t.agreedPrice}</dt><dd>{fmtEGP(x.amount)}</dd>
            <dt>{t.agent}</dt><dd>{x.agent_name}</dd>
            <dt>{t.status}</dt><dd><StatusBadge status={x.status} t={t} className="pill" /></dd>
          </dl>
        </div>
        <div className="panel panel-pad">
          <h3 style={{ marginTop: 0 }}>{t.decision}</h3>
          <p style={{ color: 'var(--muted)' }}>{t.decisionExplain}</p>
          {x.status === 'pending' ? (
            <>
              <button className="btn btn-ok btn-block" onClick={() => setConfirm('approved')}>{t.approveTrx}</button>
              <div style={{ height: 12 }} />
              <button className="btn btn-bad btn-block" onClick={() => setConfirm('rejected')}>{t.reject}</button>
            </>
          ) : (
            <div className={`alert ${x.status === 'approved' ? 'ok' : 'err'}`}>
              {x.status === 'approved' ? t.trxApproved : t.trxRejected}
              {x.decision_note && <div style={{ fontWeight: 400, marginTop: 6 }}>{x.decision_note}</div>}
            </div>
          )}
        </div>
      </div>
      {confirm && (
        <div className="modal-back" onClick={() => setConfirm(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="warn-icon">!</div>
            <h3>{confirm === 'approved' ? `${t.approveQ} ${trxNo}?` : `${t.reject} ${trxNo}?`}</h3>
            <p>{t.approveExplain}</p>
            <div className="row">
              <button className="btn btn-ghost" onClick={() => setConfirm(null)}>{t.goBack}</button>
              <button className={`btn ${confirm === 'approved' ? 'btn-ok' : 'btn-bad'}`} onClick={decide}>
                {confirm === 'approved' ? t.yesApprove : t.reject}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function AdminReports() {
  const { t, fmtEGP } = useStore();
  const [props_, setProps] = useState(null);
  const [clients, setClients] = useState(null);
  const [payments, setPayments] = useState(null);
  useEffect(() => {
    api('/reports/properties').then(setProps).catch(() => setProps({ byStatus: [], byType: [] }));
    api('/reports/clients').then(setClients).catch(() => setClients([]));
    api('/reports/payments').then(setPayments).catch(() => setPayments({ byMonth: [], recent: [] }));
  }, []);
  return (
    <>
      <h1>{t.reportsTitle}</h1>
      <div className="stats">
        {(props_?.byStatus || []).map((s) => (
          <div key={s.status} className={`stat c-${s.status === 'available' ? 'ok' : s.status === 'reserved' ? 'warn' : s.status === 'rented' ? 'info' : 'bad'}`}>
            <div className="l">{t[s.status] || s.status}</div><div className="n">{s.count}</div>
          </div>
        ))}
      </div>
      <div className="detail-grid">
        <div className="panel">
          <div className="panel-head"><h3>{t.clientsReport}</h3></div>
          {!clients ? <div className="skeleton" style={{ height: 180 }} /> : (
            <table>
              <thead><tr><th>{t.client}</th><th>{t.phone}</th><th>{t.requestCount}</th><th>{t.approvedCount}</th></tr></thead>
              <tbody>
                {clients.map((c) => (
                  <tr key={c.id}><td><b>{c.full_name}</b><br /><small style={{ color: 'var(--muted)' }}>{c.email}</small></td>
                    <td>{c.phone}</td><td>{c.request_count}</td><td>{c.approved_count}</td></tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div className="panel">
          <div className="panel-head"><h3>{t.paymentsReport}</h3></div>
          {!payments ? <div className="skeleton" style={{ height: 180 }} /> : (
            <table>
              <thead><tr><th>{t.month}</th><th>{t.count}</th><th>{t.total}</th></tr></thead>
              <tbody>
                {payments.byMonth.length === 0 && <tr><td colSpan="3" style={{ color: 'var(--muted)' }}>{t.noData}</td></tr>}
                {payments.byMonth.map((m) => (
                  <tr key={m.month}><td><b>{m.month}</b></td><td>{m.count}</td><td><b>{fmtEGP(m.total)}</b></td></tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
      <div style={{ height: 26 }} />
      <div className="panel">
        <div className="panel-head"><h3>{t.byType}</h3></div>
        <table>
          <thead><tr><th>{t.type}</th><th>{t.count}</th><th>{t.total}</th></tr></thead>
          <tbody>
            {(props_?.byType || []).map((x) => (
              <tr key={x.type}><td><b>{x.type}</b></td><td>{x.count}</td><td><b>{fmtEGP(x.total_value)}</b></td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export function AdminPayments() {
  const { t, fmtEGP, showToast } = useStore();
  const [rows, setRows] = useState(null);
  const load = () => api('/installments').then(setRows).catch(() => setRows([]));
  useEffect(() => { load(); }, []);
  const pay = async (i) => {
    try {
      const d = await api('/payments', { method: 'POST', body: { installmentId: i.id, amount: i.amount } });
      showToast(`${t.recordPayment} ✓ ${d.receipt_no}`);
      load();
    } catch (e) { showToast(e.message); }
  };
  return (
    <>
      <h1>{t.payments}</h1>
      <div className="panel">
        {!rows ? <div className="skeleton" style={{ height: 220 }} /> : rows.length === 0 ? (
          <div className="empty">{t.noData}</div>
        ) : (
          <table>
            <thead><tr><th>{t.client}</th><th>{t.property}</th><th>{t.dueDate}</th><th>{t.amount}</th><th>{t.status}</th><th /></tr></thead>
            <tbody>
              {rows.map((i) => (
                <tr key={i.id}>
                  <td><b>{i.client_name}</b></td>
                  <td>{i.property_title}</td>
                  <td>{i.due_date}</td>
                  <td><b>{fmtEGP(i.amount)}</b></td>
                  <td><StatusBadge status={i.status} t={{ ...t, due: t.paymentsDue, paid: t.paymentsPaid, overdue: t.paymentsOverdue }} className="pill" /></td>
                  <td>{i.status !== 'paid' && <button className="btn btn-ok btn-sm" onClick={() => pay(i)}>{t.recordPayment}</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
