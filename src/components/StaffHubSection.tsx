import React, { useEffect, useState } from 'react';
import logoImg from '../assets/logo1.png';
import { StaffUser } from '../services/api';

interface StaffHubSectionProps {
  user: StaffUser;
}

type StaffSubTab = 'home' | 'roster' | 'leave' | 'pay' | 'notice';

interface LeaveRequest {
  type: string;
  from: string;
  to: string;
  status: 'Approved' | 'Pending' | 'Rejected';
}

const ROSTER_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const ROSTER_SHIFTS = ['Morning', 'Morning', 'Evening', 'Evening', 'Night', 'Off', 'Off'];

const NOTICES = [
  { title: 'Winter vaccination drive for staff', body: 'Register with HR by 18 Dec. Drive is on 21 Dec at the ground-floor clinic.', date: '12 Dec' },
  { title: 'New hand-hygiene audit schedule', body: 'Ward-wise audits start next week. Reception & Lab wing is on Tuesday evening.', date: '10 Dec' },
  { title: 'Salary for December', body: 'December salary will be credited on 30 December.', date: '08 Dec' },
  { title: 'Fire safety drill', body: 'Drill on 22 Dec at 11:00. All wings to follow the evacuation plan.', date: '05 Dec' }
];

const PAYSLIPS: Record<string, { basic: number; rent: number; med: number; night: number; ded: [string, number][] }> = {
  'November 2026': { basic: 32000, rent: 12800, med: 3000, night: 2400, ded: [['Provident fund', 3200], ['Income tax', 0], ['Meal deduction', 1500]] },
  'October 2026': { basic: 32000, rent: 12800, med: 3000, night: 1600, ded: [['Provident fund', 3200], ['Income tax', 0], ['Meal deduction', 1500]] },
  'September 2026': { basic: 32000, rent: 12800, med: 3000, night: 3200, ded: [['Provident fund', 3200], ['Income tax', 0], ['Meal deduction', 1500]] }
};

const taka = (n: number) => `৳ ${n.toLocaleString('en-IN')}`;

export const StaffHubSection: React.FC<StaffHubSectionProps> = ({ user }) => {
  const [subTab, setSubTab] = useState<StaffSubTab>('home');
  const [clockText, setClockText] = useState(() => new Date().toLocaleTimeString('en-GB'));
  const [checkInTime, setCheckInTime] = useState<string | null>(null);
  const [checkOutTime, setCheckOutTime] = useState<string | null>(null);

  const [leaves, setLeaves] = useState<LeaveRequest[]>([
    { type: 'Sick', from: '02 Nov', to: '03 Nov', status: 'Approved' },
    { type: 'Casual', from: '20 Oct', to: '20 Oct', status: 'Approved' },
    { type: 'Annual', from: '05 Sep', to: '09 Sep', status: 'Approved' }
  ]);
  const [leaveType, setLeaveType] = useState('Casual');
  const [leaveFrom, setLeaveFrom] = useState('2026-12-24');
  const [leaveTo, setLeaveTo] = useState('2026-12-25');
  const [leaveReason, setLeaveReason] = useState('');

  const [payMonth, setPayMonth] = useState('November 2026');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2000);
  };

  useEffect(() => {
    const id = setInterval(() => {
      setClockText(new Date().toLocaleTimeString('en-GB'));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const handleAttendance = () => {
    const now = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    if (!checkInTime) {
      setCheckInTime(now);
      showToast(`Checked in at ${now}`);
    } else if (!checkOutTime) {
      setCheckOutTime(now);
      showToast(`Checked out at ${now}`);
    }
  };

  const handleLeaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!leaveFrom || !leaveTo || leaveTo < leaveFrom) {
      showToast('Choose a valid date range');
      return;
    }
    const fmt = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
    setLeaves((prev) => [{ type: leaveType, from: fmt(leaveFrom), to: fmt(leaveTo), status: 'Pending' }, ...prev]);
    setLeaveReason('');
    showToast('Leave request sent to your supervisor');
  };

  const todayIdx = new Date().getDay();
  const slip = PAYSLIPS[payMonth];
  const grossPay = slip.basic + slip.rent + slip.med + slip.night;
  const totalDed = slip.ded.reduce((s, d) => s + d[1], 0);
  const netPay = grossPay - totalDed;

  const tagStyle = (status: string): React.CSSProperties => {
    const s = status.toLowerCase();
    if (s === 'approved' || s === 'morning' || s === 'present') return { background: '#dff1e6', color: '#1d7a45' };
    if (s === 'pending' || s === 'evening') return { background: '#fbf1d9', color: '#b87a0a' };
    if (s === 'night') return { background: '#e0ecf5', color: '#24577f' };
    if (s === 'rejected') return { background: '#f9e2df', color: '#a8281f' };
    return { background: '#f1f5f9', color: '#64748B' };
  };

  return (
    <div style={{ display: 'grid', gap: '18px' }}>
      <style>{`
        @media print {
          .portal-sidebar, .portal-topbar, .sh-noprint { display: none !important; }
          .portal-content { padding: 0 !important; }
          .sh-payslip { border: none !important; box-shadow: none !important; }
        }
      `}</style>

      {/* STAFF PROFILE & SUB-TABS HEADER */}
      <div className="card sh-noprint" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px', padding: '16px 20px' }}>
        <div>
          <b style={{ fontSize: '16px', color: 'var(--navy-900)' }}>{user.name}</b>
          <div style={{ fontSize: '12.5px', color: 'var(--ink-soft)' }}>
            {user.department || 'Hospital Staff'} · Employee ID: {user.id}
          </div>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {(
            [
              ['home', 'Attendance & Home'],
              ['roster', 'Duty Roster'],
              ['leave', 'Leave'],
              ['pay', 'Payslips'],
              ['notice', 'Notices']
            ] as [StaffSubTab, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setSubTab(key)}
              className={`btn ${subTab === key ? 'btn-primary' : 'btn-ghost'}`}
              style={{ minHeight: '36px', padding: '6px 14px' }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* HOME TAB */}
      {subTab === 'home' && (
        <div style={{ display: 'grid', gap: '18px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '18px' }}>
            <div className="card">
              <h3 style={{ fontSize: '16px', color: 'var(--navy-900)', marginBottom: '6px' }}>Today&apos;s Attendance</h3>
              <p style={{ margin: 0, fontSize: '13px', color: 'var(--ink-soft)' }}>
                Morning shift · 07:00 – 15:00 · {user.department || 'Main Campus'}
              </p>
              <div style={{ fontSize: '34px', fontWeight: 800, color: 'var(--navy-900)', fontVariantNumeric: 'tabular-nums', margin: '10px 0' }}>
                {clockText}
              </div>
              <p style={{ margin: '0 0 14px', fontSize: '13.5px', color: 'var(--ink-soft)' }}>
                {!checkInTime
                  ? 'You have not checked in yet.'
                  : !checkOutTime
                    ? `Checked in at ${checkInTime}. Have a good shift.`
                    : `Checked in ${checkInTime}, checked out ${checkOutTime}. Shift complete.`}
              </p>
              <button
                type="button"
                onClick={handleAttendance}
                disabled={!!checkOutTime}
                className="btn btn-primary"
              >
                {!checkInTime ? 'Check in' : !checkOutTime ? 'Check out' : 'Done for today'}
              </button>
            </div>

            <div className="card">
              <h3 style={{ fontSize: '16px', color: 'var(--navy-900)', marginBottom: '14px' }}>Leave Balance</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
                {[
                  ['Casual', 6],
                  ['Sick', 8],
                  ['Annual', 12]
                ].map(([label, days]) => (
                  <div key={String(label)} style={{ background: 'var(--paper-dim)', borderRadius: '12px', padding: '14px', textAlign: 'center', border: '1px solid var(--line)' }}>
                    <small style={{ color: 'var(--ink-soft)', display: 'block', fontSize: '12px' }}>{label}</small>
                    <b style={{ fontSize: '26px', color: 'var(--navy-900)', display: 'block', margin: '2px 0' }}>{days}</b>
                    <small style={{ color: 'var(--ink-soft)', fontSize: '11.5px' }}>days left</small>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="card">
            <h3 style={{ fontSize: '16px', color: 'var(--navy-900)', marginBottom: '12px' }}>Latest Notices</h3>
            {NOTICES.slice(0, 2).map((n, i) => (
              <div key={i} style={{ padding: '10px 0', borderBottom: i === 0 ? '1px solid var(--line)' : 'none' }}>
                <b style={{ color: 'var(--navy-900)' }}>{n.title}</b>
                <div style={{ fontSize: '13.5px', marginTop: '2px' }}>{n.body}</div>
                <small style={{ color: 'var(--ink-soft)' }}>{n.date}</small>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* DUTY ROSTER TAB */}
      {subTab === 'roster' && (
        <div className="card">
          <h3 style={{ fontSize: '16px', color: 'var(--navy-900)', marginBottom: '14px' }}>This Week&apos;s Duty Roster</h3>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  {ROSTER_DAYS.map((d, i) => (
                    <th key={d} style={{ background: i === todayIdx ? 'rgba(242, 203, 5, 0.2)' : undefined }}>
                      {d}{i === todayIdx ? ' (today)' : ''}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  {ROSTER_SHIFTS.map((sh, i) => (
                    <td key={i} style={{ background: i === todayIdx ? 'rgba(242, 203, 5, 0.12)' : undefined }}>
                      <span className="badge" style={tagStyle(sh)}>{sh}</span>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
          <p style={{ fontSize: '12px', color: 'var(--ink-soft)', marginTop: '10px', marginBottom: 0 }}>
            Morning 07:00–15:00 · Evening 15:00–23:00 · Night 23:00–07:00
          </p>
        </div>
      )}

      {/* LEAVE TAB */}
      {subTab === 'leave' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '18px', alignItems: 'start' }}>
          <div className="card">
            <h3 style={{ fontSize: '16px', color: 'var(--navy-900)', marginBottom: '14px' }}>Apply for Leave</h3>
            <form onSubmit={handleLeaveSubmit} style={{ display: 'grid', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, marginBottom: '4px' }}>Leave Type</label>
                <select className="input" value={leaveType} onChange={(e) => setLeaveType(e.target.value)}>
                  <option>Casual</option>
                  <option>Sick</option>
                  <option>Annual</option>
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, marginBottom: '4px' }}>From</label>
                  <input className="input" type="date" value={leaveFrom} onChange={(e) => setLeaveFrom(e.target.value)} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, marginBottom: '4px' }}>To</label>
                  <input className="input" type="date" value={leaveTo} onChange={(e) => setLeaveTo(e.target.value)} />
                </div>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, marginBottom: '4px' }}>Reason</label>
                <textarea className="input" rows={2} placeholder="Short reason for your supervisor..." value={leaveReason} onChange={(e) => setLeaveReason(e.target.value)} />
              </div>
              <button type="submit" className="btn btn-primary">Submit Request</button>
            </form>
          </div>

          <div className="card">
            <h3 style={{ fontSize: '16px', color: 'var(--navy-900)', marginBottom: '14px' }}>My Leave Requests</h3>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Type</th><th>From</th><th>To</th><th>Status</th></tr></thead>
                <tbody>
                  {leaves.map((l, i) => (
                    <tr key={i}>
                      <td><b>{l.type}</b></td>
                      <td>{l.from}</td>
                      <td>{l.to}</td>
                      <td><span className="badge" style={tagStyle(l.status)}>{l.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* PAYSLIPS TAB */}
      {subTab === 'pay' && (
        <div className="card sh-payslip">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <img src={logoImg} alt="Logo" style={{ height: '38px', background: '#0B1B36', padding: '5px 8px', borderRadius: '8px' }} />
              <div>
                <h3 style={{ fontSize: '17px', color: 'var(--navy-900)' }}>Abraham Healthcare — Staff Payslip</h3>
                <span style={{ fontSize: '12.5px', color: 'var(--ink-soft)' }}>{user.name} · {user.id}</span>
              </div>
            </div>
            <select className="input sh-noprint" style={{ maxWidth: '210px' }} value={payMonth} onChange={(e) => setPayMonth(e.target.value)}>
              {Object.keys(PAYSLIPS).map((m) => <option key={m}>{m}</option>)}
            </select>
          </div>

          <div className="table-wrap">
            <table>
              <thead><tr><th>Earnings</th><th style={{ textAlign: 'right' }}>Amount</th></tr></thead>
              <tbody>
                <tr><td>Basic salary</td><td style={{ textAlign: 'right' }}>{taka(slip.basic)}</td></tr>
                <tr><td>House rent</td><td style={{ textAlign: 'right' }}>{taka(slip.rent)}</td></tr>
                <tr><td>Medical allowance</td><td style={{ textAlign: 'right' }}>{taka(slip.med)}</td></tr>
                <tr><td>Night duty allowance</td><td style={{ textAlign: 'right' }}>{taka(slip.night)}</td></tr>
                <tr><td><b>Gross Earnings</b></td><td style={{ textAlign: 'right' }}><b>{taka(grossPay)}</b></td></tr>
                <tr><th style={{ paddingTop: '14px' }}>Deductions</th><th style={{ textAlign: 'right', paddingTop: '14px' }}>Amount</th></tr>
                {slip.ded.map(([lbl, amt]) => (
                  <tr key={lbl}><td>{lbl}</td><td style={{ textAlign: 'right' }}>{taka(amt)}</td></tr>
                ))}
                <tr>
                  <td style={{ fontWeight: 800, borderTop: '2px solid var(--navy-900)', color: 'var(--navy-900)' }}>Net Pay</td>
                  <td style={{ textAlign: 'right', fontWeight: 800, borderTop: '2px solid var(--navy-900)', color: 'var(--navy-900)', fontSize: '16px' }}>{taka(netPay)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <button type="button" onClick={() => window.print()} className="btn btn-primary sh-noprint" style={{ marginTop: '16px' }}>
            Print Payslip
          </button>
        </div>
      )}

      {/* NOTICES TAB */}
      {subTab === 'notice' && (
        <div className="card">
          <h3 style={{ fontSize: '16px', color: 'var(--navy-900)', marginBottom: '12px' }}>Hospital Staff Notices</h3>
          {NOTICES.map((n, i) => (
            <div key={i} style={{ padding: '12px 0', borderBottom: i < NOTICES.length - 1 ? '1px solid var(--line)' : 'none' }}>
              <b style={{ color: 'var(--navy-900)' }}>{n.title}</b>
              <div style={{ fontSize: '13.5px', marginTop: '3px' }}>{n.body}</div>
              <small style={{ color: 'var(--ink-soft)' }}>{n.date}</small>
            </div>
          ))}
        </div>
      )}

      {toastMsg && (
        <div style={{ position: 'fixed', bottom: '20px', right: '20px', background: 'var(--navy-950)', color: '#fff', padding: '10px 18px', borderRadius: '10px', boxShadow: '0 10px 30px rgba(0,0,0,0.25)', zIndex: 1000, fontWeight: 600, fontSize: '13.5px' }}>
          {toastMsg}
        </div>
      )}
    </div>
  );
};
