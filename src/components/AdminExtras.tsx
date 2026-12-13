import React, { useEffect, useMemo, useState } from 'react';
import { staffApi } from '../services/api';

export type ApprovalType = 'Leave' | 'Account' | 'Expense' | 'Purchase' | 'Schedule';
export type ApprovalStatus = 'Pending' | 'Approved' | 'Rejected';

export interface ApprovalItem {
  id: string;
  type: ApprovalType;
  by: string;
  dept: string;
  detail: string;
  amt?: number;
  date: string;
  status: ApprovalStatus;
  reason?: string;
}

export interface WardItem {
  id: string;
  name: string;
  floor: string;
  total: number;
  occupied: number;
  incharge: string;
}

export interface AuditLogItem {
  id: string;
  time: string;
  actor: string;
  action: string;
  target: string;
  category: 'Approval' | 'Directory' | 'Security' | 'Finance' | 'Ward';
}

export interface HospitalProfile {
  name: string;
  tagline: string;
  phone: string;
  emergencyPhone: string;
  address: string;
  email: string;
}

export interface SecurityRules {
  twoStepLogin: boolean;
  autoCloseInactiveIds: boolean;
  smsReminders: boolean;
  requireLeaveApprovalOver3Days: boolean;
}

export const INITIAL_APPROVALS: ApprovalItem[] = [
  {
    id: 'APR-1041',
    type: 'Leave',
    by: 'Nasima Khatun',
    dept: 'Ward 3 Nursing',
    detail: '2 days Casual Leave (24–25 Dec 2026) — Family wedding in Cumilla',
    date: '13 Dec, 09:15 AM',
    status: 'Pending'
  },
  {
    id: 'APR-1042',
    type: 'Account',
    by: 'Dr. Mahmudul Hasan',
    dept: 'Cardiology',
    detail: 'New Consultant Doctor ID request (BMDC A-51904) — Morning & Evening OPD',
    date: '13 Dec, 09:42 AM',
    status: 'Pending'
  },
  {
    id: 'APR-1043',
    type: 'Expense',
    by: 'Accounts Desk',
    dept: 'Biomedical Engineering',
    detail: 'ECG & Patient Monitor calibration invoice settlement',
    amt: 48500,
    date: '13 Dec, 10:10 AM',
    status: 'Pending'
  },
  {
    id: 'APR-1044',
    type: 'Purchase',
    by: 'Central Pharmacy',
    dept: 'Pharmacy & Store',
    detail: 'Emergency IV Fluid & Antibiotic restock PO #PO-882',
    amt: 165000,
    date: '12 Dec, 04:30 PM',
    status: 'Pending'
  },
  {
    id: 'APR-1045',
    type: 'Schedule',
    by: 'Dr. Farhana Rahman',
    dept: 'Medicine',
    detail: 'Add extra Friday OPD slot (10:00 AM – 12:30 PM) for follow-up patients',
    date: '12 Dec, 02:05 PM',
    status: 'Approved'
  },
  {
    id: 'APR-1046',
    type: 'Leave',
    by: 'Tariqul Islam',
    dept: 'Diagnostic Lab',
    detail: '4 days Annual Leave — Personal travel',
    date: '11 Dec, 11:20 AM',
    status: 'Rejected',
    reason: 'Peak lab sample load this week; reschedule after 20 Dec.'
  }
];

export const INITIAL_WARDS: WardItem[] = [
  { id: 'W-01', name: 'General Ward 1 (Male)', floor: '2nd Floor', total: 40, occupied: 32, incharge: 'Sr. Ayesha Begum' },
  { id: 'W-02', name: 'General Ward 2 (Female)', floor: '2nd Floor', total: 40, occupied: 29, incharge: 'Sr. Nasima Khatun' },
  { id: 'W-03', name: 'Cabin Block (Deluxe & AC)', floor: '4th Floor', total: 28, occupied: 24, incharge: 'Sr. Farzana Yasmin' },
  { id: 'W-04', name: 'ICU (Intensive Care)', floor: '3rd Floor', total: 14, occupied: 13, incharge: 'Dr. Kamrul Hasan' },
  { id: 'W-05', name: 'CCU (Coronary Care)', floor: '3rd Floor', total: 12, occupied: 10, incharge: 'Dr. Farhana Rahman' },
  { id: 'W-06', name: 'NICU (Neonatal Care)', floor: '3rd Floor', total: 10, occupied: 7, incharge: 'Dr. Nusrat Jahan' },
  { id: 'W-07', name: 'Emergency Observation', floor: 'Ground Floor', total: 16, occupied: 11, incharge: 'Dr. Rafiqul Islam' }
];

export const INITIAL_AUDIT_LOGS: AuditLogItem[] = [
  { id: 'LOG-901', time: '13 Dec, 10:45 AM', actor: 'Super Admin', action: 'Verified daily revenue settlement', target: 'Accounts & Finance (৳ 4,28,500)', category: 'Finance' },
  { id: 'LOG-902', time: '13 Dec, 10:12 AM', actor: 'Super Admin', action: 'Updated ICU bed status', target: 'ICU Ward (13/14 occupied)', category: 'Ward' },
  { id: 'LOG-903', time: '12 Dec, 05:18 PM', actor: 'Super Admin', action: 'Approved OPD schedule change', target: 'Dr. Farhana Rahman (Medicine)', category: 'Approval' },
  { id: 'LOG-904', time: '12 Dec, 03:40 PM', actor: 'Super Admin', action: 'Enabled two-step login verification', target: 'System Security Policy', category: 'Security' },
  { id: 'LOG-905', time: '11 Dec, 01:15 PM', actor: 'Super Admin', action: 'Rejected leave request', target: 'Tariqul Islam (Diagnostic Lab)', category: 'Approval' }
];

const FLOW_7D = [
  { day: 'Mon', opd: 142, ipd: 28 },
  { day: 'Tue', opd: 168, ipd: 34 },
  { day: 'Wed', opd: 155, ipd: 31 },
  { day: 'Thu', opd: 184, ipd: 38 },
  { day: 'Fri', opd: 118, ipd: 22 },
  { day: 'Sat', opd: 176, ipd: 35 },
  { day: 'Sun', opd: 192, ipd: 41 }
];

const REV_EXP_6M = [
  { m: 'Jul', rev: 34, exp: 23 },
  { m: 'Aug', rev: 37, exp: 24 },
  { m: 'Sep', rev: 35, exp: 25 },
  { m: 'Oct', rev: 41, exp: 26 },
  { m: 'Nov', rev: 44, exp: 27 },
  { m: 'Dec', rev: 48, exp: 28 }
];

const PERM_ROLES = ['Doctor', 'Nurse', 'Lab Staff', 'Pharmacy', 'Accounts', 'Reception'] as const;
const PERM_MODULES = ['Patients', 'Prescriptions', 'Lab', 'Billing', 'Pharmacy', 'HR'] as const;

const INITIAL_PERMS: Record<string, Record<string, boolean>> = {
  Doctor: { Patients: true, Prescriptions: true, Lab: true, Billing: false, Pharmacy: false, HR: false },
  Nurse: { Patients: true, Prescriptions: true, Lab: true, Billing: false, Pharmacy: false, HR: false },
  'Lab Staff': { Patients: true, Prescriptions: false, Lab: true, Billing: false, Pharmacy: false, HR: false },
  Pharmacy: { Patients: false, Prescriptions: true, Lab: false, Billing: true, Pharmacy: true, HR: false },
  Accounts: { Patients: false, Prescriptions: false, Lab: false, Billing: true, Pharmacy: true, HR: true },
  Reception: { Patients: true, Prescriptions: false, Lab: true, Billing: true, Pharmacy: false, HR: false }
};

function formatTaka(n: number) {
  return '৳ ' + n.toLocaleString('en-IN');
}

export const AdminOverviewEnhancements: React.FC<{
  approvals: ApprovalItem[];
  wards: WardItem[];
  auditLogs: AuditLogItem[];
  activeDoctorsCount: number;
  activeStaffCount: number;
  totalAppointmentsCount: number;
  onNavigate: (tab: 'doctors' | 'users' | 'approvals' | 'wards' | 'audit') => void;
  onQuickApprove: (id: string) => void;
}> = ({
  approvals,
  wards,
  auditLogs,
  activeDoctorsCount,
  activeStaffCount,
  totalAppointmentsCount,
  onNavigate,
  onQuickApprove
}) => {
  const pendingApprovals = useMemo(() => approvals.filter((a) => a.status === 'Pending'), [approvals]);
  const totalBeds = useMemo(() => wards.reduce((s, w) => s + w.total, 0), [wards]);
  const occupiedBeds = useMemo(() => wards.reduce((s, w) => s + w.occupied, 0), [wards]);
  const occupancyPct = totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0;

  // SVG polyline points for 6-month revenue vs expense (in Lakh BDT)
  const chartW = 360;
  const chartH = 140;
  const maxVal = 55;
  const revPts = REV_EXP_6M.map((d, i) => {
    const x = 24 + (i * (chartW - 48)) / (REV_EXP_6M.length - 1);
    const y = chartH - 22 - ((d.rev / maxVal) * (chartH - 36));
    return `${x},${y.toFixed(1)}`;
  }).join(' ');
  const expPts = REV_EXP_6M.map((d, i) => {
    const x = 24 + (i * (chartW - 48)) / (REV_EXP_6M.length - 1);
    const y = chartH - 22 - ((d.exp / maxVal) * (chartH - 36));
    return `${x},${y.toFixed(1)}`;
  }).join(' ');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', marginTop: '20px' }}>
      {/* Quick Actions & Executive Snapshot */}
      <div className="card" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '14px' }}>
        <div>
          <h3 style={{ margin: '0 0 4px', fontSize: '1rem', fontWeight: 700, color: '#0B1B36' }}>Executive Quick Actions</h3>
          <p style={{ margin: 0, fontSize: '0.84rem', color: '#5A677D' }}>
            {pendingApprovals.length} pending approvals · {occupiedBeds}/{totalBeds} beds occupied ({occupancyPct}%) · {activeDoctorsCount} doctors · {activeStaffCount} staff IDs
          </p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
          <button type="button" className="btn btn-primary" onClick={() => onNavigate('doctors')}>
            + Add Doctor
          </button>
          <button type="button" className="btn btn-outline" onClick={() => onNavigate('users')}>
            + Add Staff ID
          </button>
          <button type="button" className="btn btn-gold" onClick={() => onNavigate('approvals')}>
            Review Approvals ({pendingApprovals.length})
          </button>
        </div>
      </div>

      {/* Patient Flow 7-Day + Bed Occupancy */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '18px' }}>
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#0B1B36' }}>7-Day Patient Flow (OPD vs IPD)</h3>
            <span style={{ fontSize: '0.78rem', color: '#5A677D', fontWeight: 600 }}>Live queue: {totalAppointmentsCount}</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '10px', alignItems: 'end', height: '165px', paddingTop: '12px' }}>
            {FLOW_7D.map((d) => {
              const opdH = Math.round((d.opd / 200) * 115);
              const ipdH = Math.round((d.ipd / 200) * 115);
              return (
                <div key={d.day} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
                  <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#0B1B36' }}>{d.opd + d.ipd}</span>
                  <div style={{ display: 'flex', alignItems: 'flex-end', gap: '4px', height: '118px' }}>
                    <div title={`OPD: ${d.opd}`} style={{ width: '13px', height: `${opdH}px`, background: '#F2CB05', borderRadius: '4px 4px 0 0' }} />
                    <div title={`IPD: ${d.ipd}`} style={{ width: '13px', height: `${ipdH}px`, background: '#0B1B36', borderRadius: '4px 4px 0 0' }} />
                  </div>
                  <span style={{ fontSize: '0.75rem', color: '#5A677D', fontWeight: 600 }}>{d.day}</span>
                </div>
              );
            })}
          </div>
          <div style={{ display: 'flex', gap: '16px', marginTop: '12px', fontSize: '0.78rem', color: '#5A677D' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '10px', height: '10px', borderRadius: '3px', background: '#F2CB05', display: 'inline-block' }} /> OPD Visits
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '10px', height: '10px', borderRadius: '3px', background: '#0B1B36', display: 'inline-block' }} /> IPD Admissions
            </span>
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#0B1B36' }}>Ward &amp; Bed Occupancy</h3>
            <button type="button" className="btn btn-outline" style={{ padding: '4px 10px', fontSize: '0.78rem' }} onClick={() => onNavigate('wards')}>
              View All Wards
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {wards.slice(0, 5).map((w) => {
              const pct = Math.round((w.occupied / w.total) * 100);
              const barColor = pct >= 90 ? '#B91C1C' : pct >= 78 ? '#D97706' : '#0B1B36';
              return (
                <div key={w.id}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', marginBottom: '4px' }}>
                    <span style={{ fontWeight: 600, color: '#0B1B36' }}>{w.name}</span>
                    <span style={{ color: '#5A677D', fontWeight: 600 }}>
                      {w.occupied}/{w.total} ({pct}%)
                    </span>
                  </div>
                  <div style={{ height: '8px', background: '#E2E8F0', borderRadius: '999px', overflow: 'hidden' }}>
                    <div style={{ width: `${pct}%`, height: '100%', background: barColor, borderRadius: '999px' }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Revenue vs Expense Chart + Waiting for Approval + Recent Audit Activity */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '18px' }}>
        <div className="card">
          <h3 style={{ margin: '0 0 10px', fontSize: '1rem', fontWeight: 700, color: '#0B1B36' }}>6-Month Revenue vs Expense (Lakh ৳)</h3>
          <svg viewBox={`0 0 ${chartW} ${chartH}`} style={{ width: '100%', height: 'auto', display: 'block' }} role="img" aria-label="Revenue versus expense 6-month trend">
            {[15, 30, 45].map((val) => {
              const y = chartH - 22 - ((val / maxVal) * (chartH - 36));
              return (
                <g key={val}>
                  <line x1="20" y1={y} x2={chartW - 16} y2={y} stroke="#E2E8F0" strokeDasharray="3 3" />
                  <text x="4" y={y + 4} fontSize="10" fill="#64748B">{val}</text>
                </g>
              );
            })}
            <polyline fill="none" stroke="#0B1B36" strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round" points={revPts} />
            <polyline fill="none" stroke="#D97706" strokeWidth="2.4" strokeDasharray="5 4" strokeLinejoin="round" strokeLinecap="round" points={expPts} />
            {REV_EXP_6M.map((d, i) => {
              const x = 24 + (i * (chartW - 48)) / (REV_EXP_6M.length - 1);
              return (
                <text key={d.m} x={x} y={chartH - 4} textAnchor="middle" fontSize="10.5" fill="#5A677D" fontWeight="600">
                  {d.m}
                </text>
              );
            })}
          </svg>
          <div style={{ display: 'flex', gap: '16px', marginTop: '8px', fontSize: '0.78rem', color: '#5A677D' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '14px', height: '3px', background: '#0B1B36', display: 'inline-block' }} /> Revenue (৳ 48L Dec)
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '14px', height: '3px', background: '#D97706', display: 'inline-block' }} /> Expense (৳ 28L Dec)
            </span>
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#0B1B36' }}>Waiting for Approval</h3>
            <button type="button" className="btn btn-outline" style={{ padding: '4px 10px', fontSize: '0.78rem' }} onClick={() => onNavigate('approvals')}>
              Open Inbox
            </button>
          </div>
          {pendingApprovals.length === 0 ? (
            <p style={{ margin: 0, color: '#5A677D', fontSize: '0.88rem' }}>All approval requests are cleared.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {pendingApprovals.slice(0, 3).map((item) => (
                <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', paddingBottom: '10px', borderBottom: '1px solid #E2E8F0' }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#0B1B36' }}>
                      [{item.type}] {item.by}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#5A677D', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {item.detail}
                    </div>
                  </div>
                  <button type="button" className="btn btn-gold" style={{ padding: '5px 10px', fontSize: '0.76rem', flexShrink: 0 }} onClick={() => onQuickApprove(item.id)}>
                    Approve
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#0B1B36' }}>Recent Admin Activity</h3>
            <button type="button" className="btn btn-outline" style={{ padding: '4px 10px', fontSize: '0.78rem' }} onClick={() => onNavigate('audit')}>
              Full Log
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
            {auditLogs.slice(0, 4).map((log) => (
              <div key={log.id} style={{ fontSize: '0.82rem', paddingBottom: '8px', borderBottom: '1px solid #E2E8F0' }}>
                <div style={{ fontWeight: 600, color: '#0B1B36' }}>{log.action}</div>
                <div style={{ color: '#5A677D', fontSize: '0.76rem' }}>
                  {log.target} · {log.time}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export const ApprovalsSection: React.FC<{
  approvals: ApprovalItem[];
  onApprove: (id: string) => void;
  onReject: (id: string, reason: string) => void;
}> = ({ approvals, onApprove, onReject }) => {
  const [typeFilter, setTypeFilter] = useState<'All' | ApprovalType>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | ApprovalStatus>('Pending');
  const [rejectTarget, setRejectTarget] = useState<ApprovalItem | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const filtered = useMemo(
    () =>
      approvals.filter(
        (a) => (typeFilter === 'All' || a.type === typeFilter) && (statusFilter === 'All' || a.status === statusFilter)
      ),
    [approvals, typeFilter, statusFilter]
  );

  const pendingCount = approvals.filter((a) => a.status === 'Pending').length;
  const approvedCount = approvals.filter((a) => a.status === 'Approved').length;
  const rejectedCount = approvals.filter((a) => a.status === 'Rejected').length;

  const confirmReject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;
    onReject(rejectTarget.id, rejectReason.trim() || 'Declined by administrator');
    setRejectTarget(null);
    setRejectReason('');
  };

  return (
    <div>
      <div className="kpi-grid" style={{ marginBottom: '20px' }}>
        <div className="card">
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#5A677D' }}>PENDING APPROVALS</div>
          <div style={{ fontSize: '1.9rem', fontWeight: 800, color: '#B45309', marginTop: '6px' }}>{pendingCount}</div>
        </div>
        <div className="card">
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#5A677D' }}>APPROVED</div>
          <div style={{ fontSize: '1.9rem', fontWeight: 800, color: '#15803D', marginTop: '6px' }}>{approvedCount}</div>
        </div>
        <div className="card">
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#5A677D' }}>REJECTED</div>
          <div style={{ fontSize: '1.9rem', fontWeight: 800, color: '#B91C1C', marginTop: '6px' }}>{rejectedCount}</div>
        </div>
      </div>

      <div className="card">
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '12px', marginBottom: '16px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {(['All', 'Leave', 'Account', 'Expense', 'Purchase', 'Schedule'] as const).map((t) => (
              <button
                key={t}
                type="button"
                className={`btn ${typeFilter === t ? 'btn-primary' : 'btn-outline'}`}
                style={{ padding: '6px 12px', fontSize: '0.82rem' }}
                onClick={() => setTypeFilter(t)}
              >
                {t}
              </button>
            ))}
          </div>
          <select
            className="input"
            style={{ width: 'auto', minWidth: '150px' }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'All' | ApprovalStatus)}
            aria-label="Filter approval status"
          >
            <option value="All">All Statuses</option>
            <option value="Pending">Pending Only</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>

        {filtered.length === 0 ? (
          <p style={{ color: '#5A677D', textAlign: 'center', padding: '24px 0' }}>No matching approval requests found.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {filtered.map((item) => (
              <div
                key={item.id}
                style={{
                  border: '1px solid #E2E8F0',
                  borderRadius: '10px',
                  padding: '14px 16px',
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '12px',
                  background: '#FAFCFF'
                }}
              >
                <div style={{ flex: '1 1 320px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '4px' }}>
                    <span className="badge badge-navy">{item.type}</span>
                    <strong style={{ color: '#0B1B36' }}>{item.by}</strong>
                    <span style={{ color: '#5A677D', fontSize: '0.82rem' }}>· {item.dept} · {item.date}</span>
                    <span
                      className={`badge ${
                        item.status === 'Approved' ? 'badge-success' : item.status === 'Rejected' ? 'badge-danger' : 'badge-warning'
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.9rem', color: '#1E293B' }}>{item.detail}</div>
                  {item.amt !== undefined && (
                    <div style={{ marginTop: '4px', fontWeight: 700, color: '#0B1B36', fontSize: '0.88rem' }}>
                      Amount: {formatTaka(item.amt)}
                    </div>
                  )}
                  {item.reason && (
                    <div style={{ marginTop: '4px', fontSize: '0.82rem', color: '#B91C1C' }}>
                      Rejection Note: {item.reason}
                    </div>
                  )}
                </div>

                {item.status === 'Pending' && (
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button type="button" className="btn btn-gold" onClick={() => onApprove(item.id)}>
                      Approve
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline"
                      style={{ color: '#B91C1C', borderColor: '#FCA5A5' }}
                      onClick={() => {
                        setRejectTarget(item);
                        setRejectReason('');
                      }}
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {rejectTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Reject request"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(6, 17, 36, 0.55)',
            display: 'grid',
            placeItems: 'center',
            zIndex: 50,
            padding: '16px'
          }}
        >
          <form onSubmit={confirmReject} className="card" style={{ width: '100%', maxWidth: '440px', margin: 0 }}>
            <h3 style={{ margin: '0 0 6px', color: '#0B1B36' }}>Reject Request ({rejectTarget.id})</h3>
            <p style={{ margin: '0 0 12px', fontSize: '0.86rem', color: '#5A677D' }}>
              Provide a clear reason for {rejectTarget.by} ({rejectTarget.type}).
            </p>
            <textarea
              className="input"
              rows={3}
              required
              placeholder="Enter rejection reason..."
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '14px' }}>
              <button type="button" className="btn btn-outline" onClick={() => setRejectTarget(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" style={{ background: '#B91C1C' }}>
                Confirm Reject
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export const WardsSection: React.FC<{
  wards: WardItem[];
  onAdjustOccupied: (id: string, delta: number) => void;
}> = ({ wards, onAdjustOccupied }) => {
  const totalBeds = wards.reduce((s, w) => s + w.total, 0);
  const occupiedBeds = wards.reduce((s, w) => s + w.occupied, 0);
  const availableBeds = totalBeds - occupiedBeds;

  return (
    <div>
      <div className="kpi-grid" style={{ marginBottom: '20px' }}>
        <div className="card">
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#5A677D' }}>TOTAL HOSPITAL BEDS</div>
          <div style={{ fontSize: '1.9rem', fontWeight: 800, color: '#0B1B36', marginTop: '6px' }}>{totalBeds}</div>
        </div>
        <div className="card">
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#5A677D' }}>OCCUPIED BEDS</div>
          <div style={{ fontSize: '1.9rem', fontWeight: 800, color: '#B45309', marginTop: '6px' }}>{occupiedBeds}</div>
        </div>
        <div className="card">
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#5A677D' }}>AVAILABLE BEDS</div>
          <div style={{ fontSize: '1.9rem', fontWeight: 800, color: '#15803D', marginTop: '6px' }}>{availableBeds}</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
        {wards.map((w) => {
          const pct = Math.round((w.occupied / w.total) * 100);
          const statusLabel = pct >= 90 ? 'Near Full' : pct >= 75 ? 'Busy' : 'Normal';
          const badgeClass = pct >= 90 ? 'badge-danger' : pct >= 75 ? 'badge-warning' : 'badge-success';
          const barColor = pct >= 90 ? '#B91C1C' : pct >= 75 ? '#D97706' : '#0B1B36';

          return (
            <div key={w.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#0B1B36' }}>{w.name}</h3>
                  <div style={{ fontSize: '0.8rem', color: '#5A677D' }}>{w.floor} · In-charge: {w.incharge}</div>
                </div>
                <span className={`badge ${badgeClass}`}>{statusLabel}</span>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '5px' }}>
                  <span style={{ color: '#5A677D' }}>Occupied: <strong style={{ color: '#0B1B36' }}>{w.occupied}</strong> / {w.total}</span>
                  <strong style={{ color: '#0B1B36' }}>{pct}%</strong>
                </div>
                <div style={{ height: '9px', background: '#E2E8F0', borderRadius: '999px', overflow: 'hidden' }}>
                  <div style={{ width: `${pct}%`, height: '100%', background: barColor, borderRadius: '999px' }} />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '6px', borderTop: '1px solid #E2E8F0' }}>
                <span style={{ fontSize: '0.8rem', color: '#15803D', fontWeight: 700 }}>
                  {w.total - w.occupied} beds free
                </span>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <button
                    type="button"
                    className="btn btn-outline"
                    style={{ padding: '4px 10px', fontSize: '0.8rem' }}
                    disabled={w.occupied <= 0}
                    onClick={() => onAdjustOccupied(w.id, -1)}
                  >
                    − Discharge
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ padding: '4px 10px', fontSize: '0.8rem' }}
                    disabled={w.occupied >= w.total}
                    onClick={() => onAdjustOccupied(w.id, 1)}
                  >
                    + Admit
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const AuditLogSection: React.FC<{
  logs: AuditLogItem[];
}> = ({ logs }) => {
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<'All' | AuditLogItem['category']>('All');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return logs.filter(
      (l) =>
        (cat === 'All' || l.category === cat) &&
        (!q || l.action.toLowerCase().includes(q) || l.target.toLowerCase().includes(q) || l.actor.toLowerCase().includes(q))
    );
  }, [logs, query, cat]);

  return (
    <div className="card">
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '12px', marginBottom: '16px' }}>
        <input
          type="search"
          className="input"
          style={{ maxWidth: '320px' }}
          placeholder="Search action, target, or admin..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search audit log"
        />
        <select
          className="input"
          style={{ width: 'auto', minWidth: '160px' }}
          value={cat}
          onChange={(e) => setCat(e.target.value as 'All' | AuditLogItem['category'])}
          aria-label="Filter audit category"
        >
          <option value="All">All Categories</option>
          <option value="Approval">Approvals</option>
          <option value="Directory">Directory &amp; IDs</option>
          <option value="Ward">Wards &amp; Beds</option>
          <option value="Finance">Finance</option>
          <option value="Security">Security &amp; Settings</option>
        </select>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Timestamp</th>
              <th>Category</th>
              <th>Admin / Actor</th>
              <th>Action</th>
              <th>Target</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((l) => (
              <tr key={l.id}>
                <td style={{ whiteSpace: 'nowrap', color: '#5A677D' }}>{l.time}</td>
                <td><span className="badge badge-navy">{l.category}</span></td>
                <td style={{ fontWeight: 600 }}>{l.actor}</td>
                <td>{l.action}</td>
                <td style={{ color: '#0B1B36', fontWeight: 600 }}>{l.target}</td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center', color: '#5A677D', padding: '24px' }}>
                  No audit entries match your search.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const AdminSettingsSection: React.FC<{
  token: string;
  onLogAction: (action: string, target: string, category: AuditLogItem['category']) => void;
}> = ({ token, onLogAction }) => {
  const [profile, setProfile] = useState<HospitalProfile>({
    name: 'Abraham Healthcare & Diagnostic Center',
    tagline: 'Precision Care, Compassionate Healing',
    phone: '+880 1700-000000',
    emergencyPhone: '16000',
    address: 'House 24, Road 7, Dhanmondi, Dhaka-1209',
    email: 'admin@abrahamhealthcare.com'
  });

  const [rules, setRules] = useState<SecurityRules>({
    twoStepLogin: true,
    autoCloseInactiveIds: true,
    smsReminders: true,
    requireLeaveApprovalOver3Days: true
  });

  const [perms, setPerms] = useState<Record<string, Record<string, boolean>>>(INITIAL_PERMS);
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    staffApi.getSettings().then((data) => {
      if (data?.profile) setProfile((prev) => ({ ...prev, ...data.profile }));
      if (data?.rules) setRules((prev) => ({ ...prev, ...data.rules }));
    });
  }, []);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await staffApi.updateSettings(token, { profile });
    onLogAction('Updated hospital profile settings', profile.name, 'Security');
    setSavedMsg(ok ? 'Hospital profile saved & synced to live website.' : 'Saved locally (server offline).');
    setTimeout(() => setSavedMsg(''), 3000);
  };

  const toggleRule = (key: keyof SecurityRules, label: string) => {
    setRules((prev) => {
      const nextVal = !prev[key];
      const nextRules = { ...prev, [key]: nextVal };
      staffApi.updateSettings(token, { rules: nextRules });
      onLogAction(`${nextVal ? 'Enabled' : 'Disabled'} security rule`, label, 'Security');
      return nextRules;
    });
  };

  const togglePerm = (role: string, mod: string) => {
    setPerms((prev) => {
      const nextVal = !prev[role][mod];
      onLogAction(`Updated module permission (${nextVal ? 'Granted' : 'Revoked'})`, `${role} → ${mod}`, 'Security');
      return {
        ...prev,
        [role]: { ...prev[role], [mod]: nextVal }
      };
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '18px' }}>
        <form className="card" onSubmit={saveProfile}>
          <h3 style={{ margin: '0 0 14px', fontSize: '1.05rem', fontWeight: 700, color: '#0B1B36' }}>Hospital Profile</h3>
          {savedMsg && (
            <div style={{ padding: '8px 12px', borderRadius: '8px', background: '#DCFCE7', color: '#166534', fontSize: '0.84rem', fontWeight: 600, marginBottom: '12px' }}>
              {savedMsg}
            </div>
          )}
          <div style={{ display: 'grid', gap: '10px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#5A677D', marginBottom: '4px' }}>Hospital Name</label>
              <input className="input" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#5A677D', marginBottom: '4px' }}>Tagline</label>
              <input className="input" value={profile.tagline} onChange={(e) => setProfile({ ...profile, tagline: e.target.value })} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#5A677D', marginBottom: '4px' }}>Appointment Phone</label>
                <input className="input" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#5A677D', marginBottom: '4px' }}>Emergency Hotline</label>
                <input className="input" value={profile.emergencyPhone} onChange={(e) => setProfile({ ...profile, emergencyPhone: e.target.value })} />
              </div>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#5A677D', marginBottom: '4px' }}>Address</label>
              <input className="input" value={profile.address} onChange={(e) => setProfile({ ...profile, address: e.target.value })} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#5A677D', marginBottom: '4px' }}>Official Email</label>
              <input className="input" type="email" value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} />
            </div>
          </div>
          <button type="submit" className="btn btn-primary" style={{ marginTop: '14px' }}>
            Save Profile
          </button>
        </form>

        <div className="card">
          <h3 style={{ margin: '0 0 14px', fontSize: '1.05rem', fontWeight: 700, color: '#0B1B36' }}>Security &amp; Governance Rules</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {(
              [
                ['twoStepLogin', 'Two-step login verification', 'Require OTP verification for Admin and Accounts roles'],
                ['autoCloseInactiveIds', 'Auto-suspend inactive IDs', 'Flag staff/doctor IDs inactive for more than 45 days'],
                ['smsReminders', 'Automated SMS reminders', 'Send appointment and lab report ready alerts to patients'],
                ['requireLeaveApprovalOver3Days', 'Strict leave escalation (> 3 days)', 'Require Super Admin sign-off on leave requests above 3 days']
              ] as const
            ).map(([key, title, desc]) => {
              const checked = rules[key];
              return (
                <div key={key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', paddingBottom: '12px', borderBottom: '1px solid #E2E8F0' }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#0B1B36' }}>{title}</div>
                    <div style={{ fontSize: '0.8rem', color: '#5A677D' }}>{desc}</div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={checked}
                    aria-label={title}
                    onClick={() => toggleRule(key, title)}
                    style={{
                      width: '46px',
                      height: '26px',
                      borderRadius: '999px',
                      border: 0,
                      cursor: 'pointer',
                      position: 'relative',
                      background: checked ? '#0B1B36' : '#CBD5E1',
                      flexShrink: 0,
                      transition: 'background 0.15s'
                    }}
                  >
                    <span
                      style={{
                        position: 'absolute',
                        top: '3px',
                        left: checked ? '23px' : '3px',
                        width: '20px',
                        height: '20px',
                        borderRadius: '50%',
                        background: checked ? '#F2CB05' : '#FFFFFF',
                        transition: 'left 0.15s'
                      }}
                    />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="card">
        <h3 style={{ margin: '0 0 6px', fontSize: '1.05rem', fontWeight: 700, color: '#0B1B36' }}>Role &amp; Module Permissions Matrix</h3>
        <p style={{ margin: '0 0 14px', fontSize: '0.84rem', color: '#5A677D' }}>
          Click any checkbox to grant or revoke module access. Changes are recorded in the Audit Log immediately.
        </p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Role</th>
                {PERM_MODULES.map((m) => (
                  <th key={m} style={{ textAlign: 'center' }}>{m}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PERM_ROLES.map((r) => (
                <tr key={r}>
                  <td style={{ fontWeight: 700, color: '#0B1B36' }}>{r}</td>
                  {PERM_MODULES.map((m) => (
                    <td key={m} style={{ textAlign: 'center' }}>
                      <input
                        type="checkbox"
                        checked={Boolean(perms[r]?.[m])}
                        onChange={() => togglePerm(r, m)}
                        aria-label={`${r} access to ${m}`}
                        style={{ width: '17px', height: '17px', accentColor: '#0B1B36', cursor: 'pointer' }}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
