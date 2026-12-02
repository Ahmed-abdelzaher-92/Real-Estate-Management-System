import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useStore } from '../store';
import { StatusBadge } from './Public';

export function MyRequests() {
  const { t, fmtEGP } = useStore();
  const [rows, setRows] = useState(null);
  useEffect(() => { api('/purchase-requests').then(setRows).catch(() => setRows([])); }, []);
  return (
    <section className="section" style={{ marginTop: 28 }}>
      <h2>{t.myRequests}</h2>
      <div className="panel">
        {!rows ? <div className="skeleton" style={{ height: 200 }} /> : rows.length === 0 ? (
          <div className="empty">{t.noData}</div>
        ) : (
          <table>
            <thead><tr><th>{t.property}</th><th>{t.price}</th><th>{t.status}</th><th>{t.received}</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td><Link to={`/properties/${r.property_id}`} style={{ fontWeight: 700 }}>{r.property_title}</Link><br />
                    <small style={{ color: 'var(--muted)' }}>{r.property_location}</small></td>
                  <td><b>{fmtEGP(r.property_price)}</b></td>
                  <td><StatusBadge status={r.state} t={t} className="pill" /></td>
                  <td>{new Date(r.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}

export function MyInstallments() {
  const { t, fmtEGP } = useStore();
  const [rows, setRows] = useState(null);
  useEffect(() => { api('/installments').then(setRows).catch(() => setRows([])); }, []);
  return (
    <section className="section" style={{ marginTop: 28 }}>
      <h2>{t.payments}</h2>
      <div className="panel">
        {!rows ? <div className="skeleton" style={{ height: 200 }} /> : rows.length === 0 ? (
          <div className="empty">{t.noData}</div>
        ) : (
          <table>
            <thead><tr><th>{t.property}</th><th>{t.dueDate}</th><th>{t.amount}</th><th>{t.status}</th></tr></thead>
            <tbody>
              {rows.map((i) => (
                <tr key={i.id}>
                  <td><b>{i.property_title}</b></td>
                  <td>{i.due_date}</td>
                  <td><b>{fmtEGP(i.amount)}</b></td>
                  <td><StatusBadge status={i.status} t={{ ...t, due: t.paymentsDue, paid: t.paymentsPaid, overdue: t.paymentsOverdue }} className="pill" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
