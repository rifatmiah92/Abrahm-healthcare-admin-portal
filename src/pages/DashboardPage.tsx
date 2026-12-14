import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  staffApi,
  resizeImageToDataUrl,
  Appointment,
  ReportItem,
  Doctor,
  ContactMessage,
  StaffUser,
  PortalStats,
  StaffRole
} from '../services/api';
import logoImg from '../assets/logo1.png';
import { ReceiptStudio } from '../components/ReceiptStudio';
import { LabTestStudio } from '../components/LabTestStudio';
import { LabReportStudio } from '../components/LabReportStudio';
import { AccountsSection } from '../components/AccountsSection';
import { DoctorPortalView } from '../components/DoctorPortalView';
import { LabWorkflowPortal } from '../components/LabWorkflowPortal';
import { StaffHubSection } from '../components/StaffHubSection';
import { HospitalDocumentsStudio } from '../components/HospitalDocumentsStudio';
import {
  AdminOverviewEnhancements,
  ApprovalsSection,
  WardsSection,
  AuditLogSection,
  AdminSettingsSection,
  ApprovalItem,
  AuditLogItem,
  WardItem,
  INITIAL_APPROVALS,
  INITIAL_WARDS,
  INITIAL_AUDIT_LOGS
} from '../components/AdminExtras';

type TabKey =
  | 'overview'
  | 'appointments'
  | 'receipt'
  | 'lab-receipt'
  | 'lab-report'
  | 'reports'
  | 'accounts'
  | 'staff-hub'
  | 'doctors'
  | 'users'
  | 'messages'
  | 'approvals'
  | 'wards'
  | 'audit'
  | 'settings'
  | 'documents';

export const DashboardPage: React.FC = () => {
  const { user, token, logout } = useAuth();
  const role = user?.role as StaffRole;
  const isAdmin = role === 'admin';
  const isStaffOrAdmin = role === 'admin' || role === 'staff';

  const [tab, setTab] = useState<TabKey>('overview');
  const [stats, setStats] = useState<PortalStats | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [users, setUsers] = useState<StaffUser[]>([]);
  const [userRoleTab, setUserRoleTab] = useState<'doctor' | 'staff' | 'patient' | 'admin'>('doctor');
  const [loading, setLoading] = useState(true);
  const [aptSearch, setAptSearch] = useState('');
  const [aptStatusFilter, setAptStatusFilter] = useState('All');
  const [reportSearch, setReportSearch] = useState('');
  const [reportStatusFilter, setReportStatusFilter] = useState<'All' | 'Processing' | 'Completed'>('All');
  const [selectedReceiptApt, setSelectedReceiptApt] = useState<Appointment | null>(null);
  const [selectedLabReport, setSelectedLabReport] = useState<ReportItem | null>(null);
  const [approvals, setApprovals] = useState<ApprovalItem[]>(INITIAL_APPROVALS);
  const [wards, setWards] = useState<WardItem[]>(INITIAL_WARDS);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>(INITIAL_AUDIT_LOGS);

  const pendingApprovalsCount = approvals.filter((a) => a.status === 'Pending').length;

  const recordAudit = (action: string, target: string, category: AuditLogItem['category']) => {
    const now = new Date();
    const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    setAuditLogs((prev) => [
      {
        id: `LOG-${Date.now().toString().slice(-4)}`,
        time: `Today, ${timeStr}`,
        actor: user?.name || 'Super Admin',
        action,
        target,
        category
      },
      ...prev
    ]);
  };

  const handleApproveItem = (id: string) => {
    const item = approvals.find((a) => a.id === id);
    if (!item) return;
    setApprovals((prev) => prev.map((a) => (a.id === id ? { ...a, status: 'Approved' } : a)));
    recordAudit(`Approved ${item.type} request`, `${item.by} (${item.dept})`, 'Approval');
  };

  const handleRejectItem = (id: string, reason: string) => {
    const item = approvals.find((a) => a.id === id);
    if (!item) return;
    setApprovals((prev) => prev.map((a) => (a.id === id ? { ...a, status: 'Rejected', reason } : a)));
    recordAudit(`Rejected ${item.type} request`, `${item.by} — ${reason}`, 'Approval');
  };

  const handleAdjustWardOccupied = (id: string, delta: number) => {
    setWards((prev) =>
      prev.map((w) => {
        if (w.id !== id) return w;
        const nextOcc = Math.max(0, Math.min(w.total, w.occupied + delta));
        if (nextOcc !== w.occupied) {
          if (token) {
            staffApi.updateWard(token, id, nextOcc);
          }
          recordAudit(
            delta > 0 ? 'Admitted patient to ward bed' : 'Discharged patient from ward bed',
            `${w.name} (${nextOcc}/${w.total})`,
            'Ward'
          );
        }
        return { ...w, occupied: nextOcc };
      })
    );
  };

  // Modals
  const [showReportModal, setShowReportModal] = useState(false);
  const [editingReportId, setEditingReportId] = useState<string | null>(null);
  const [resultRows, setResultRows] = useState<ReportItem['results']>([
    { parameter: 'Hemoglobin', value: '14.2', unit: 'g/dL', range: '13.5 - 17.5', status: 'Normal' }
  ]);
  const [showDoctorModal, setShowDoctorModal] = useState(false);
  const [editingDoctorId, setEditingDoctorId] = useState<string | null>(null);
  const [showUserModal, setShowUserModal] = useState(false);

  const [newReport, setNewReport] = useState({
    invoiceNo: `INV-${Math.floor(10000 + Math.random() * 90000)}`,
    patientName: '',
    phone: '',
    doctor: 'Dr. Farhan Ahmed (Cardiology)',
    department: 'Pathology & Biochemistry',
    testName: 'Complete Blood Count (CBC)',
    summary: 'All tested parameters are within normal reference intervals.',
    paramName: 'Hemoglobin',
    paramVal: '14.2',
    paramUnit: 'g/dL',
    paramRange: '13.5 - 17.5'
  });

  const [newDoctor, setNewDoctor] = useState({
    name: '',
    spec: 'Cardiology',
    dept: 'Cardiology',
    degrees: 'MBBS, FCPS',
    exp: '8 Yrs Exp.',
    image: '',
    chamber: 'Room 305, 3rd Floor',
    fee: '৳ 1,500',
    timeSlot: '05:00 PM - 09:00 PM'
  });

  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    role: 'doctor' as StaffRole,
    department: 'Cardiology'
  });

  const loadAll = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const [st, apts, reps, docs, wrds] = await Promise.all([
        staffApi.getStats(token),
        staffApi.getAppointments(token),
        staffApi.getReports(token),
        staffApi.getDoctors(),
        staffApi.getWards()
      ]);
      setStats(st);
      setAppointments(apts);
      setReports(reps);
      setDoctors(docs);
      if (wrds.length > 0) setWards(wrds);

      if (isStaffOrAdmin) {
        const msgs = await staffApi.getMessages(token);
        setMessages(msgs);
      }
      if (isAdmin) {
        const usrs = await staffApi.getUsers(token);
        setUsers(usrs);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [token]);

  const handleStatusChange = async (id: string, status: Appointment['status']) => {
    if (!token) return;
    const ok = await staffApi.updateAppointmentStatus(token, id, status);
    if (ok) {
      setAppointments((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
    }
  };

  const handleCreateReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    const validResults = resultRows.filter((r) => r.parameter.trim() && r.value.trim());

    if (editingReportId) {
      const updated = await staffApi.publishReportResults(token, editingReportId, {
        status: 'Completed',
        results: validResults,
        summary: newReport.summary,
        testName: newReport.testName
      });
      if (updated) {
        setShowReportModal(false);
        setEditingReportId(null);
        recordAudit('Published lab test results', `${updated.patientName} (${updated.invoiceNo})`, 'Directory');
        loadAll();
      } else {
        alert('Could not publish test results to database.');
      }
      return;
    }

    const created = await staffApi.createReport(token, {
      invoiceNo: newReport.invoiceNo,
      patientName: newReport.patientName,
      phone: newReport.phone,
      doctor: newReport.doctor,
      department: newReport.department,
      testName: newReport.testName,
      summary: newReport.summary,
      status: 'Completed',
      results: validResults.length > 0 ? validResults : [
        {
          parameter: newReport.paramName,
          value: newReport.paramVal,
          unit: newReport.paramUnit,
          range: newReport.paramRange,
          status: 'Normal'
        }
      ]
    });
    if (created) {
      setShowReportModal(false);
      setNewReport((p) => ({
        ...p,
        invoiceNo: `INV-${Math.floor(10000 + Math.random() * 90000)}`,
        patientName: '',
        phone: ''
      }));
      loadAll();
    } else {
      alert('Could not publish report. Please ensure Invoice No is unique.');
    }
  };

  const handleCreateDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    const created = await staffApi.createDoctor(token, newDoctor);
    if (created) {
      setShowDoctorModal(false);
      setNewDoctor((p) => ({ ...p, name: '' }));
      loadAll();
    } else {
      alert('Failed to add doctor.');
    }
  };

  const handleDeleteDoctor = async (id: string) => {
    if (!token || !confirm('Remove this doctor from the active directory?')) return;
    const ok = await staffApi.deleteDoctor(token, id);
    if (ok) setDoctors((prev) => prev.filter((d) => d.id !== id));
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    const res = await staffApi.createUser(token, newUser);
    if (res.success) {
      setShowUserModal(false);
      setNewUser({ name: '', email: '', phone: '', password: '', role: 'doctor', department: 'Cardiology' });
      loadAll();
    } else {
      alert(res.error || 'Failed to create account.');
    }
  };

  const handleDeleteUser = async (id: string, name: string) => {
    if (!token || !confirm(`Remove account for ${name}? They will no longer be able to log in.`)) return;
    const res = await staffApi.deleteUser(token, id);
    if (res.success) {
      setUsers((prev) => prev.filter((u) => u.id !== id));
    } else {
      alert(res.error || 'Failed to remove account.');
    }
  };

  const handleMarkResponded = async (id: string) => {
    if (!token) return;
    const ok = await staffApi.markMessageResponded(token, id);
    if (ok) {
      setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, status: 'Responded' } : m)));
    }
  };

  const handleReportStatusChange = async (id: string, status: ReportItem['status']) => {
    if (!token) return;
    const ok = await staffApi.updateReportStatus(token, id, status);
    if (ok) {
      setReports((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
    }
  };

  const pendingReportsCount = reports.filter((r) => r.status !== 'Completed').length;
  const completedReportsCount = reports.filter((r) => r.status === 'Completed').length;

  const filteredReports = reports.filter((r) => {
    const matchStatus =
      reportStatusFilter === 'All' ||
      (reportStatusFilter === 'Completed' ? r.status === 'Completed' : r.status !== 'Completed');
    const q = reportSearch.toLowerCase();
    const matchQuery =
      !q ||
      r.patientName.toLowerCase().includes(q) ||
      r.invoiceNo.toLowerCase().includes(q) ||
      r.phone.includes(q) ||
      r.testName.toLowerCase().includes(q);
    return matchStatus && matchQuery;
  });

  const filteredAppointments = appointments.filter((a) => {
    const matchesStatus = aptStatusFilter === 'All' || a.status === aptStatusFilter;
    const q = aptSearch.toLowerCase();
    const matchesQuery =
      !q ||
      a.patientName.toLowerCase().includes(q) ||
      a.doctorName.toLowerCase().includes(q) ||
      a.phone.includes(q) ||
      a.id.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  const navItems: { key: TabKey; label: string; visible: boolean; badge?: number }[] = [
    { key: 'overview', label: 'Command Overview', visible: true },
    { key: 'appointments', label: role === 'doctor' ? 'My Patient Queue' : 'Appointments', visible: true },
    { key: 'receipt', label: 'Appointment Receipt', visible: true },
    { key: 'lab-receipt', label: 'Lab Test Receipt', visible: true },
    { key: 'lab-report', label: 'Lab Report Studio', visible: true },
    { key: 'reports', label: 'Lab Reports', visible: true },
    { key: 'documents', label: 'Hospital Documents', visible: isStaffOrAdmin },
    { key: 'accounts', label: 'Accounts & Finance', visible: isStaffOrAdmin },
    { key: 'staff-hub', label: 'Staff Hub (HR & Shift)', visible: role === 'staff' },
    { key: 'approvals', label: 'Approvals Center', visible: isAdmin, badge: pendingApprovalsCount },
    { key: 'wards', label: 'Wards & Beds', visible: isAdmin },
    { key: 'doctors', label: 'Doctors Directory', visible: true },
    { key: 'messages', label: 'Helpdesk Inbox', visible: isStaffOrAdmin },
    { key: 'users', label: 'Staff & Accounts', visible: isAdmin },
    { key: 'audit', label: 'Audit Log', visible: isAdmin },
    { key: 'settings', label: 'Settings & Permissions', visible: isAdmin }
  ];

  if (role === 'doctor' && user && !loading) {
    return (
      <DoctorPortalView
        user={user}
        token={token || ''}
        appointments={appointments}
        reports={reports}
        onRefresh={loadAll}
        onLogout={logout}
      />
    );
  }

  return (
    <div className="portal-shell">
      {/* SIDEBAR */}
      <aside className="portal-sidebar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '4px 8px 24px', borderBottom: '1px solid rgba(255,255,255,0.1)', marginBottom: '18px' }}>
          <img src={logoImg} alt="Abraham Healthcare" style={{ height: '34px' }} />
          <div>
            <div style={{ fontSize: '13px', fontWeight: 700, color: '#fff' }}>Abraham Portal</div>
            <div style={{ fontSize: '10.5px', color: 'var(--gold)', fontWeight: 700, textTransform: 'uppercase' }}>{role} Workspace</div>
          </div>
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: '6px', flex: 1 }}>
          {navItems.filter((n) => n.visible).map((item) => (
            <button
              key={item.key}
              className={`nav-item ${tab === item.key ? 'active' : ''}`}
              onClick={() => setTab(item.key)}
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
            >
              <span>{item.label}</span>
              {typeof item.badge === 'number' && item.badge > 0 && (
                <span
                  style={{
                    background: '#DC2626',
                    color: '#fff',
                    fontSize: '11px',
                    fontWeight: 700,
                    borderRadius: '999px',
                    padding: '1px 7px',
                    lineHeight: 1.4
                  }}
                >
                  {item.badge}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div style={{ borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '16px', marginTop: '16px' }}>
          <div style={{ fontSize: '13px', fontWeight: 700, color: '#fff' }}>{user?.name}</div>
          <div style={{ fontSize: '11.5px', color: 'rgba(255,255,255,0.6)', marginBottom: '12px' }}>
            {user?.department || user?.email}
          </div>
          <button onClick={logout} className="btn btn-danger" style={{ width: '100%', background: 'rgba(220,38,38,0.18)', color: '#fca5a5' }}>
            Sign Out
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <div className="portal-main">
        <header className="portal-topbar">
          <div>
            <h1 style={{ fontSize: '20px', color: 'var(--navy-900)' }}>
              {navItems.find((n) => n.key === tab)?.label}
            </h1>
            <span style={{ fontSize: '12.5px', color: 'var(--ink-soft)' }}>
              Abraham Healthcare • Internal Clinical &amp; Administration System
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {isAdmin && (
              <button
                type="button"
                onClick={() => setTab('approvals')}
                title="Pending Approvals"
                aria-label={`Pending approvals: ${pendingApprovalsCount}`}
                style={{
                  position: 'relative',
                  width: '38px',
                  height: '38px',
                  borderRadius: '50%',
                  border: '1px solid #E2E8F0',
                  background: '#fff',
                  display: 'grid',
                  placeItems: 'center',
                  cursor: 'pointer',
                  color: 'var(--navy-900)'
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                  <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                </svg>
                {pendingApprovalsCount > 0 && (
                  <span
                    style={{
                      position: 'absolute',
                      top: '-4px',
                      right: '-4px',
                      background: '#DC2626',
                      color: '#fff',
                      fontSize: '10.5px',
                      fontWeight: 700,
                      borderRadius: '999px',
                      padding: '1px 6px'
                    }}
                  >
                    {pendingApprovalsCount}
                  </span>
                )}
              </button>
            )}
            <span className="badge" style={{ background: 'rgba(242, 203, 5, 0.2)', color: 'var(--navy-900)', textTransform: 'uppercase' }}>
              {role}
            </span>
            <button onClick={loadAll} className="btn btn-ghost">Refresh</button>
          </div>
        </header>

        <main className="portal-content">
          {loading ? (
            <div className="card" style={{ textAlign: 'center', padding: '48px', color: 'var(--ink-soft)' }}>
              Loading live hospital records from Neon PostgreSQL...
            </div>
          ) : (
            <>
              {/* OVERVIEW */}
              {tab === 'overview' && (
                <>
                  <div className="kpi-grid">
                    <div className="card">
                      <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--ink-soft)' }}>TOTAL APPOINTMENTS</span>
                      <div style={{ fontSize: '32px', fontWeight: 800, color: 'var(--navy-900)', margin: '6px 0' }}>
                        {role === 'doctor' ? appointments.length : (stats?.totalAppointments ?? appointments.length)}
                      </div>
                      <span style={{ fontSize: '12px', color: 'var(--success)', fontWeight: 600 }}>
                        {role === 'doctor' ? 'Assigned to your chamber' : 'Hospital-wide bookings'}
                      </span>
                    </div>

                    <div className="card">
                      <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--ink-soft)' }}>ACTIVE SERIALS</span>
                      <div style={{ fontSize: '32px', fontWeight: 800, color: 'var(--navy-900)', margin: '6px 0' }}>
                        {appointments.filter((a) => a.status === 'Confirmed').length}
                      </div>
                      <span style={{ fontSize: '12px', color: 'var(--warning)', fontWeight: 600 }}>Awaiting consultation</span>
                    </div>

                    <div className="card">
                      <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--ink-soft)' }}>DIAGNOSTIC REPORTS</span>
                      <div style={{ fontSize: '32px', fontWeight: 800, color: 'var(--navy-900)', margin: '6px 0' }}>
                        {stats?.totalReports ?? reports.length}
                      </div>
                      <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--info)' }}>
                        Completed: {completedReportsCount} • Pending: {pendingReportsCount}
                      </span>
                    </div>

                    <div className="card">
                      <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--ink-soft)' }}>ACTIVE DOCTORS</span>
                      <div style={{ fontSize: '32px', fontWeight: 800, color: 'var(--navy-900)', margin: '6px 0' }}>
                        {doctors.length}
                      </div>
                      <span style={{ fontSize: '12px', color: 'var(--ink-soft)', fontWeight: 600 }}>Specialist consultants</span>
                    </div>
                  </div>

                  <div className="card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                      <h3 style={{ fontSize: '17px', color: 'var(--navy-900)' }}>Recent Patient Appointments</h3>
                      <button onClick={() => setTab('appointments')} className="btn btn-ghost">View All</button>
                    </div>
                    <div className="table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>Serial</th>
                            <th>Patient</th>
                            <th>Doctor</th>
                            <th>Date</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {appointments.slice(0, 5).map((a) => (
                            <tr key={a.id}>
                              <td><b>#{a.serialNo}</b></td>
                              <td>{a.patientName}<div style={{ fontSize: '12px', color: 'var(--ink-soft)' }}>{a.phone}</div></td>
                              <td>{a.doctorName}</td>
                              <td>{a.date}</td>
                              <td>
                                <span className="badge" style={{
                                  background: a.status === 'Confirmed' ? 'rgba(22,163,74,0.12)' : a.status === 'Completed' ? 'rgba(37,99,235,0.12)' : 'rgba(220,38,38,0.12)',
                                  color: a.status === 'Confirmed' ? 'var(--success)' : a.status === 'Completed' ? 'var(--info)' : 'var(--danger)'
                                }}>
                                  {a.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                  {isAdmin && (
                    <AdminOverviewEnhancements
                      approvals={approvals}
                      wards={wards}
                      auditLogs={auditLogs}
                      activeDoctorsCount={doctors.length}
                      activeStaffCount={users.length}
                      totalAppointmentsCount={appointments.length}
                      onNavigate={(targetTab) => setTab(targetTab)}
                      onQuickApprove={handleApproveItem}
                    />
                  )}
                </>
              )}

              {/* APPOINTMENTS */}
              {tab === 'appointments' && (
                <div className="card">
                  <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '20px', justifyContent: 'space-between' }}>
                    <input
                      type="text"
                      className="input"
                      style={{ maxWidth: '320px' }}
                      placeholder="Search patient, doctor, phone, or ID..."
                      value={aptSearch}
                      onChange={(e) => setAptSearch(e.target.value)}
                    />
                    <select
                      className="input"
                      style={{ maxWidth: '180px' }}
                      value={aptStatusFilter}
                      onChange={(e) => setAptStatusFilter(e.target.value)}
                    >
                      <option value="All">All Statuses</option>
                      <option value="Confirmed">Confirmed</option>
                      <option value="Completed">Completed</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                  </div>

                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Serial / ID</th>
                          <th>Patient</th>
                          <th>Contact</th>
                          <th>Doctor &amp; Dept</th>
                          <th>Date &amp; Slot</th>
                          <th>Status</th>
                          <th>Update</th>
                          <th>Receipt</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredAppointments.map((apt) => (
                          <tr key={apt.id}>
                            <td><b>#{apt.serialNo}</b><div style={{ fontSize: '11px', color: 'var(--ink-soft)' }}>{apt.id}</div></td>
                            <td><b>{apt.patientName}</b></td>
                            <td>{apt.phone}{apt.email && <div style={{ fontSize: '12px', color: 'var(--ink-soft)' }}>{apt.email}</div>}</td>
                            <td><b>{apt.doctorName}</b><div style={{ fontSize: '12px', color: 'var(--ink-soft)' }}>{apt.department}</div></td>
                            <td>{apt.date}<div style={{ fontSize: '12px', color: 'var(--ink-soft)' }}>{apt.time}</div></td>
                            <td>
                              <span className="badge" style={{
                                background: apt.status === 'Confirmed' ? 'rgba(22,163,74,0.12)' : apt.status === 'Completed' ? 'rgba(37,99,235,0.12)' : 'rgba(220,38,38,0.12)',
                                color: apt.status === 'Confirmed' ? 'var(--success)' : apt.status === 'Completed' ? 'var(--info)' : 'var(--danger)'
                              }}>
                                {apt.status}
                              </span>
                            </td>
                            <td>
                              <select
                                className="input"
                                style={{ padding: '6px 10px', minWidth: '125px' }}
                                value={apt.status}
                                onChange={(e) => handleStatusChange(apt.id, e.target.value as Appointment['status'])}
                              >
                                <option value="Confirmed">Confirmed</option>
                                <option value="Completed">Completed</option>
                                <option value="Cancelled">Cancelled</option>
                              </select>
                            </td>
                            <td>
                              <button
                                type="button"
                                className="btn btn-gold"
                                style={{ padding: '6px 12px', minHeight: '32px', fontSize: '12px' }}
                                onClick={() => {
                                  setSelectedReceiptApt(apt);
                                  setTab('receipt');
                                }}
                              >
                                Print Receipt
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* RECEIPT STUDIO */}
              {tab === 'receipt' && (
                <ReceiptStudio initialAppointment={selectedReceiptApt} />
              )}

              {/* LAB TEST RECEIPT STUDIO */}
              {tab === 'lab-receipt' && (
                <LabTestStudio
                  token={token || ''}
                  role={role}
                  initialReport={selectedLabReport}
                  onReportSaved={loadAll}
                />
              )}

              {/* LABORATORY REPORT STUDIO */}
              {tab === 'lab-report' && (
                <LabReportStudio
                  token={token || ''}
                  role={role}
                  initialReport={selectedLabReport}
                  onReportSaved={loadAll}
                />
              )}

              {/* ACCOUNTS & FINANCE */}
              {tab === 'accounts' && isStaffOrAdmin && (
                <AccountsSection token={token || ''} role={role} />
              )}

              {/* STAFF HUB (HR, ATTENDANCE, ROSTER, LEAVE, PAYSLIPS) */}
              {tab === 'staff-hub' && role === 'staff' && user && (
                <StaffHubSection user={user} />
              )}

              {/* REPORTS */}
              {tab === 'reports' && (
                <div style={{ display: 'grid', gap: '22px' }}>
                  <LabWorkflowPortal token={token || ''} role={role} onReportPublished={loadAll} />

                  {/* SUMMARY PILLS */}
                  <div className="kpi-grid" style={{ marginBottom: 0 }}>
                    <div className="card" style={{ padding: '16px 18px' }}>
                      <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--ink-soft)' }}>TOTAL LAB REPORTS</span>
                      <div style={{ fontSize: '28px', fontWeight: 800, color: 'var(--navy-900)', marginTop: '4px' }}>{reports.length}</div>
                    </div>
                    <div className="card" style={{ padding: '16px 18px' }}>
                      <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--ink-soft)' }}>PENDING / PROCESSING</span>
                      <div style={{ fontSize: '28px', fontWeight: 800, color: '#b87a0a', marginTop: '4px' }}>{pendingReportsCount}</div>
                    </div>
                    <div className="card" style={{ padding: '16px 18px' }}>
                      <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--ink-soft)' }}>COMPLETED REPORTS</span>
                      <div style={{ fontSize: '28px', fontWeight: 800, color: '#1d7a45', marginTop: '4px' }}>{completedReportsCount}</div>
                    </div>
                  </div>

                  <div className="card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          onClick={() => setReportStatusFilter('All')}
                          className={`btn ${reportStatusFilter === 'All' ? 'btn-primary' : 'btn-ghost'}`}
                          style={{ minHeight: '36px', padding: '6px 14px' }}
                        >
                          All ({reports.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setReportStatusFilter('Processing')}
                          className={`btn ${reportStatusFilter === 'Processing' ? 'btn-primary' : 'btn-ghost'}`}
                          style={{ minHeight: '36px', padding: '6px 14px' }}
                        >
                          Pending / Processing ({pendingReportsCount})
                        </button>
                        <button
                          type="button"
                          onClick={() => setReportStatusFilter('Completed')}
                          className={`btn ${reportStatusFilter === 'Completed' ? 'btn-primary' : 'btn-ghost'}`}
                          style={{ minHeight: '36px', padding: '6px 14px' }}
                        >
                          Completed ({completedReportsCount})
                        </button>
                      </div>

                      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                        <input
                          type="search"
                          className="input"
                          style={{ maxWidth: '240px' }}
                          placeholder="Search invoice, patient, test..."
                          value={reportSearch}
                          onChange={(e) => setReportSearch(e.target.value)}
                        />
                        {isStaffOrAdmin && (
                          <button onClick={() => setShowReportModal(true)} className="btn btn-gold">+ Issue New Lab Report</button>
                        )}
                      </div>
                    </div>

                    <div className="table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>Invoice / ID</th>
                            <th>Patient</th>
                            <th>Test Name</th>
                            <th>Referred By</th>
                            <th>Date</th>
                            <th>Status</th>
                            {isStaffOrAdmin && <th>Update</th>}
                            <th>Receipt / Report</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredReports.length === 0 ? (
                            <tr>
                              <td colSpan={isStaffOrAdmin ? 8 : 7} style={{ textAlign: 'center', color: 'var(--ink-soft)', padding: '24px' }}>
                                No lab reports match this filter.
                              </td>
                            </tr>
                          ) : (
                            filteredReports.map((r) => (
                              <tr key={r.id}>
                                <td><b>{r.invoiceNo}</b><div style={{ fontSize: '11px', color: 'var(--ink-soft)' }}>{r.id}</div></td>
                                <td><b>{r.patientName}</b><div style={{ fontSize: '12px', color: 'var(--ink-soft)' }}>{r.phone}</div></td>
                                <td>{r.testName}</td>
                                <td>{r.doctor}</td>
                                <td>{r.date}</td>
                                <td>
                                  <span
                                    className="badge"
                                    style={
                                      r.status === 'Completed'
                                        ? { background: '#dff1e6', color: '#1d7a45' }
                                        : { background: '#fbf1d9', color: '#b87a0a' }
                                    }
                                  >
                                    {r.status}
                                  </span>
                                </td>
                                {isStaffOrAdmin && (
                                  <td>
                                    <select
                                      className="input"
                                      style={{ padding: '5px 8px', minWidth: '118px', fontSize: '12.5px' }}
                                      value={r.status}
                                      onChange={(e) => handleReportStatusChange(r.id, e.target.value as ReportItem['status'])}
                                    >
                                      <option value="Processing">Processing</option>
                                      <option value="Completed">Completed</option>
                                    </select>
                                  </td>
                                )}
                                <td>
                                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                                    {isStaffOrAdmin && (
                                      <button
                                        type="button"
                                        className="btn btn-primary"
                                        style={{ padding: '6px 10px', minHeight: '32px', fontSize: '12px' }}
                                        onClick={() => {
                                          setEditingReportId(r.id);
                                          setNewReport((p) => ({
                                            ...p,
                                            invoiceNo: r.invoiceNo,
                                            patientName: r.patientName,
                                            phone: r.phone,
                                            doctor: r.doctor,
                                            department: r.department,
                                            testName: r.testName,
                                            summary: r.summary || 'All tested parameters evaluated.'
                                          }));
                                          setResultRows(
                                            r.results && r.results.length > 0
                                              ? r.results
                                              : [{ parameter: r.testName, value: '', unit: 'mg/dL', range: 'Normal', status: 'Normal' }]
                                          );
                                          setShowReportModal(true);
                                        }}
                                      >
                                        Write Test Result
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      className="btn btn-gold"
                                      style={{ padding: '6px 10px', minHeight: '32px', fontSize: '12px' }}
                                      onClick={() => {
                                        setSelectedLabReport(r);
                                        setTab('lab-receipt');
                                      }}
                                    >
                                      Test Receipt
                                    </button>
                                    <button
                                      type="button"
                                      className="btn btn-outline"
                                      style={{ padding: '6px 10px', minHeight: '32px', fontSize: '12px' }}
                                      onClick={() => {
                                        setSelectedLabReport(r);
                                        setTab('lab-report');
                                      }}
                                    >
                                      Lab Report
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* DOCTORS */}
              {tab === 'doctors' && (
                <div className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
                    <h3 style={{ fontSize: '18px', color: 'var(--navy-900)' }}>Specialist Doctors ({doctors.length})</h3>
                    {isAdmin && (
                      <button
                        onClick={() => {
                          setEditingDoctorId(null);
                          setNewDoctor({
                            name: '',
                            spec: 'Cardiology',
                            dept: 'Cardiology',
                            degrees: 'MBBS, FCPS',
                            exp: '8 Yrs Exp.',
                            image: '',
                            chamber: 'Room 305, 3rd Floor',
                            fee: '৳ 1,500',
                            timeSlot: '05:00 PM - 09:00 PM'
                          });
                          setShowDoctorModal(true);
                        }}
                        className="btn btn-gold"
                      >
                        + Add Doctor
                      </button>
                    )}
                  </div>
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Name</th>
                          <th>Specialty</th>
                          <th>Chamber</th>
                          <th>Fee</th>
                          <th>Schedule</th>
                          {isAdmin && <th>Action</th>}
                        </tr>
                      </thead>
                      <tbody>
                        {doctors.map((d) => (
                          <tr key={d.id}>
                            <td><b>{d.name}</b><div style={{ fontSize: '12px', color: 'var(--ink-soft)' }}>{d.degrees}</div></td>
                            <td>{d.spec}</td>
                            <td>{d.chamber}</td>
                            <td><b>{d.fee}</b></td>
                            <td>{d.timeSlot}</td>
                            {isAdmin && (
                              <td>
                                <div style={{ display: 'flex', gap: '8px' }}>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingDoctorId(d.id);
                                      setNewDoctor({
                                        name: d.name,
                                        spec: d.spec,
                                        dept: d.dept || d.spec,
                                        degrees: d.degrees || '',
                                        exp: d.exp || '',
                                        image: d.image || '',
                                        chamber: d.chamber || '',
                                        fee: d.fee || '',
                                        timeSlot: d.timeSlot || ''
                                      });
                                      setShowDoctorModal(true);
                                    }}
                                    className="btn btn-outline"
                                    style={{ padding: '6px 12px', minHeight: '32px' }}
                                  >
                                    Edit
                                  </button>
                                  <button onClick={() => handleDeleteDoctor(d.id)} className="btn btn-danger" style={{ padding: '6px 12px', minHeight: '32px' }}>
                                    Remove
                                  </button>
                                </div>
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* MESSAGES */}
              {tab === 'messages' && isStaffOrAdmin && (
                <div className="card">
                  <h3 style={{ fontSize: '18px', color: 'var(--navy-900)', marginBottom: '18px' }}>Helpdesk Inquiries ({messages.length})</h3>
                  {messages.length === 0 ? (
                    <p style={{ color: 'var(--ink-soft)' }}>No helpdesk messages received yet.</p>
                  ) : (
                    <div style={{ display: 'grid', gap: '14px' }}>
                      {messages.map((m) => (
                        <div key={m.id} style={{ padding: '18px', borderRadius: '14px', border: '1px solid var(--line)', background: 'var(--paper-dim)' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                            <div>
                              <b>{m.name}</b> <span style={{ color: 'var(--ink-soft)', fontSize: '13px' }}>({m.phone})</span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              <span className="badge" style={{
                                background: m.status === 'Responded' ? 'rgba(22,163,74,0.12)' : 'rgba(217,119,6,0.14)',
                                color: m.status === 'Responded' ? 'var(--success)' : 'var(--warning)'
                              }}>
                                {m.status}
                              </span>
                              {m.status !== 'Responded' && (
                                <button onClick={() => handleMarkResponded(m.id)} className="btn btn-primary" style={{ minHeight: '32px', padding: '4px 12px', fontSize: '12px' }}>
                                  Mark Responded
                                </button>
                              )}
                            </div>
                          </div>
                          <div style={{ fontSize: '13px', fontWeight: 600, marginTop: '6px' }}>{m.subject}</div>
                          <p style={{ margin: '8px 0 0', background: '#fff', padding: '10px 12px', borderRadius: '8px', fontSize: '13.5px' }}>{m.message}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* USERS (ADMIN ONLY) */}
              {tab === 'users' && isAdmin && (() => {
                const roleTabs: { key: 'doctor' | 'staff' | 'patient' | 'admin'; label: string }[] = [
                  { key: 'doctor', label: 'Doctors' },
                  { key: 'staff', label: 'Staff' },
                  { key: 'patient', label: 'Patients' },
                  { key: 'admin', label: 'Admins' }
                ];
                const filteredUsers = users.filter((u) => u.role === userRoleTab);
                return (
                <div className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
                    <h3 style={{ fontSize: '18px', color: 'var(--navy-900)' }}>Hospital Staff, Doctors &amp; Patient Accounts ({users.length})</h3>
                    <button
                      onClick={() => {
                        const presetRole: StaffRole = userRoleTab === 'staff' ? 'staff' : userRoleTab === 'admin' ? 'admin' : 'doctor';
                        setNewUser((prev) => ({ ...prev, role: presetRole }));
                        setShowUserModal(true);
                      }}
                      className="btn btn-gold"
                    >
                      + Create Staff / Doctor Account
                    </button>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px', borderBottom: '1px solid var(--border)', paddingBottom: '12px' }}>
                    {roleTabs.map((rt) => {
                      const count = users.filter((u) => u.role === rt.key).length;
                      const active = userRoleTab === rt.key;
                      return (
                        <button
                          key={rt.key}
                          type="button"
                          onClick={() => setUserRoleTab(rt.key)}
                          className={active ? 'btn btn-primary' : 'btn btn-outline'}
                          style={{ padding: '7px 14px', fontSize: '13px' }}
                        >
                          {rt.label} ({count})
                        </button>
                      );
                    })}
                  </div>
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Name</th>
                          <th>Email</th>
                          <th>Phone</th>
                          <th>Password</th>
                          <th>Role</th>
                          <th>Department</th>
                          <th style={{ textAlign: 'right' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredUsers.length === 0 ? (
                          <tr>
                            <td colSpan={7} style={{ textAlign: 'center', color: 'var(--slate-500)', padding: '24px' }}>
                              No {userRoleTab} accounts found.
                            </td>
                          </tr>
                        ) : (
                          filteredUsers.map((u) => (
                            <tr key={u.id}>
                              <td><b>{u.name}</b></td>
                              <td>{u.email}</td>
                              <td>{u.phone || '—'}</td>
                              <td>
                                <code style={{ background: '#F1F5F9', color: '#0F172A', padding: '3px 8px', borderRadius: '6px', fontSize: '12.5px', fontWeight: 700, letterSpacing: '0.02em' }}>
                                  {u.plainPassword || '••••••'}
                                </code>
                              </td>
                              <td><span className="badge" style={{ background: 'rgba(11,27,54,0.08)', color: 'var(--navy-900)', textTransform: 'uppercase' }}>{u.role}</span></td>
                              <td>{u.department || '—'}</td>
                              <td style={{ textAlign: 'right' }}>
                                {u.id === user?.id ? (
                                  <span style={{ fontSize: '12px', color: 'var(--slate-400)' }}>Current Session</span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteUser(u.id, u.name)}
                                    className="btn btn-outline"
                                    style={{ padding: '5px 10px', fontSize: '12px', color: '#DC2626', borderColor: '#FCA5A5' }}
                                  >
                                    Remove
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
                );
              })()}

              {/* APPROVALS CENTER (ADMIN ONLY) */}
              {tab === 'approvals' && isAdmin && (
                <ApprovalsSection
                  approvals={approvals}
                  onApprove={handleApproveItem}
                  onReject={handleRejectItem}
                />
              )}

              {/* WARDS & BEDS (ADMIN ONLY) */}
              {tab === 'wards' && isAdmin && (
                <WardsSection
                  wards={wards}
                  onAdjustOccupied={handleAdjustWardOccupied}
                />
              )}

              {/* AUDIT LOG (ADMIN ONLY) */}
              {tab === 'audit' && isAdmin && (
                <AuditLogSection logs={auditLogs} />
              )}

              {/* SETTINGS & PERMISSIONS (ADMIN ONLY) */}
              {tab === 'settings' && isAdmin && (
                <AdminSettingsSection token={token || ''} onLogAction={recordAudit} />
              )}

              {/* HOSPITAL DOCUMENTS STUDIO (STAFF & ADMIN) */}
              {tab === 'documents' && isStaffOrAdmin && (
                <HospitalDocumentsStudio appointments={appointments} reports={reports} doctors={doctors} />
              )}
            </>
          )}
        </main>
      </div>

      {/* REPORT MODAL (WRITE TEST RESULT & PUBLISH TO DATABASE) */}
      {showReportModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(6,17,36,0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 999, padding: '20px' }}>
          <div className="card" style={{ maxWidth: '640px', width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
            <h3 style={{ marginBottom: '16px', color: 'var(--navy-900)' }}>
              {editingReportId ? 'Write Test Result & Publish Report' : 'Publish New Diagnostic Report'}
            </h3>
            <form onSubmit={handleCreateReport} style={{ display: 'grid', gap: '12px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <input className="input" placeholder="Invoice / Report ID" value={newReport.invoiceNo} onChange={(e) => setNewReport({ ...newReport, invoiceNo: e.target.value })} readOnly={!!editingReportId} required />
                <input className="input" placeholder="Patient Phone *" value={newReport.phone} onChange={(e) => setNewReport({ ...newReport, phone: e.target.value })} readOnly={!!editingReportId} required />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <input className="input" placeholder="Patient Name *" value={newReport.patientName} onChange={(e) => setNewReport({ ...newReport, patientName: e.target.value })} readOnly={!!editingReportId} required />
                <input className="input" placeholder="Test Name *" value={newReport.testName} onChange={(e) => setNewReport({ ...newReport, testName: e.target.value })} required />
              </div>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <label style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--navy-900)' }}>Test Parameters &amp; Results *</label>
                  <button
                    type="button"
                    className="btn btn-outline"
                    style={{ padding: '4px 10px', minHeight: '28px', fontSize: '12px' }}
                    onClick={() => setResultRows((prev) => [...prev, { parameter: '', value: '', unit: '', range: '', status: 'Normal' }])}
                  >
                    + Add Parameter
                  </button>
                </div>
                <div style={{ display: 'grid', gap: '8px' }}>
                  {resultRows.map((row, idx) => (
                    <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1.6fr 0.9fr 0.8fr 1.1fr 0.9fr', gap: '6px' }}>
                      <input
                        className="input"
                        placeholder="Parameter"
                        value={row.parameter}
                        onChange={(e) => setResultRows((prev) => prev.map((x, i) => (i === idx ? { ...x, parameter: e.target.value } : x)))}
                        required
                      />
                      <input
                        className="input"
                        placeholder="Value"
                        value={row.value}
                        onChange={(e) => setResultRows((prev) => prev.map((x, i) => (i === idx ? { ...x, value: e.target.value } : x)))}
                        required
                      />
                      <input
                        className="input"
                        placeholder="Unit"
                        value={row.unit}
                        onChange={(e) => setResultRows((prev) => prev.map((x, i) => (i === idx ? { ...x, unit: e.target.value } : x)))}
                      />
                      <input
                        className="input"
                        placeholder="Ref. Range"
                        value={row.range}
                        onChange={(e) => setResultRows((prev) => prev.map((x, i) => (i === idx ? { ...x, range: e.target.value } : x)))}
                      />
                      <select
                        className="input"
                        value={row.status}
                        onChange={(e) => setResultRows((prev) => prev.map((x, i) => (i === idx ? { ...x, status: e.target.value as 'Normal' | 'High' | 'Low' } : x)))}
                      >
                        <option value="Normal">Normal</option>
                        <option value="High">High</option>
                        <option value="Low">Low</option>
                      </select>
                    </div>
                  ))}
                </div>
              </div>
              <textarea className="input" rows={3} placeholder="Clinical Summary / Pathologist Note" value={newReport.summary} onChange={(e) => setNewReport({ ...newReport, summary: e.target.value })} />
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '6px' }}>
                <button type="button" onClick={() => { setShowReportModal(false); setEditingReportId(null); }} className="btn btn-ghost">Cancel</button>
                <button type="submit" className="btn btn-primary">Publish Report to Database</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD DOCTOR MODAL */}
      {showDoctorModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(6,17,36,0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 999, padding: '20px' }}>
          <div className="card" style={{ maxWidth: '520px', width: '100%' }}>
            <h3 style={{ marginBottom: '16px', color: 'var(--navy-900)' }}>
              {editingDoctorId ? 'Edit Specialist Doctor' : 'Add Specialist Doctor'}
            </h3>
            <form
              onSubmit={async (e) => {
                if (editingDoctorId) {
                  e.preventDefault();
                  if (!token) return;
                  const updated = await staffApi.updateDoctor(token, editingDoctorId, newDoctor);
                  if (updated) {
                    setDoctors((prev) => prev.map((d) => (d.id === editingDoctorId ? updated : d)));
                    recordAudit('Updated doctor profile', updated.name, 'Directory');
                    setShowDoctorModal(false);
                    setEditingDoctorId(null);
                  }
                } else {
                  await handleCreateDoctor(e);
                }
              }}
              style={{ display: 'grid', gap: '12px' }}
            >
              <input className="input" placeholder="Doctor Full Name *" value={newDoctor.name} onChange={(e) => setNewDoctor({ ...newDoctor, name: e.target.value })} required />
              <input className="input" placeholder="Specialty (e.g. Cardiology) *" value={newDoctor.spec} onChange={(e) => setNewDoctor({ ...newDoctor, spec: e.target.value, dept: e.target.value })} required />
              <input className="input" placeholder="Degrees" value={newDoctor.degrees} onChange={(e) => setNewDoctor({ ...newDoctor, degrees: e.target.value })} />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <input className="input" placeholder="Chamber Room" value={newDoctor.chamber} onChange={(e) => setNewDoctor({ ...newDoctor, chamber: e.target.value })} />
                <input className="input" placeholder="Consultation Fee" value={newDoctor.fee} onChange={(e) => setNewDoctor({ ...newDoctor, fee: e.target.value })} />
              </div>
              <input className="input" placeholder="Time Slot" value={newDoctor.timeSlot} onChange={(e) => setNewDoctor({ ...newDoctor, timeSlot: e.target.value })} />
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 12px', border: '1px dashed var(--line)', borderRadius: '10px', background: '#F8FAFC' }}>
                {newDoctor.image && (newDoctor.image.startsWith('data:') || newDoctor.image.startsWith('http')) ? (
                  <img src={newDoctor.image} alt="Preview" style={{ width: '48px', height: '48px', borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--navy-900)' }} />
                ) : (
                  <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: '#E2E8F0', display: 'grid', placeItems: 'center', fontSize: '12px', color: '#64748B', fontWeight: 700 }}>
                    Photo
                  </div>
                )}
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: 'var(--navy-900)', marginBottom: '4px' }}>
                    Doctor Profile Photo (Shown on Website)
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    style={{ fontSize: '12px' }}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const dataUrl = await resizeImageToDataUrl(file, 420);
                      setNewDoctor((prev) => ({ ...prev, image: dataUrl }));
                    }}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '6px' }}>
                <button type="button" onClick={() => setShowDoctorModal(false)} className="btn btn-ghost">Cancel</button>
                <button type="submit" className="btn btn-primary">Save Doctor</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD STAFF / DOCTOR USER MODAL */}
      {showUserModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(6,17,36,0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 999, padding: '20px' }}>
          <div className="card" style={{ maxWidth: '500px', width: '100%' }}>
            <h3 style={{ marginBottom: '16px', color: 'var(--navy-900)' }}>Create Staff / Doctor Account</h3>
            <form onSubmit={handleCreateUser} style={{ display: 'grid', gap: '12px' }}>
              <input className="input" placeholder="Full Name *" value={newUser.name} onChange={(e) => setNewUser({ ...newUser, name: e.target.value })} required />
              <input className="input" type="email" placeholder="Email Address *" value={newUser.email} onChange={(e) => setNewUser({ ...newUser, email: e.target.value })} required />
              <input className="input" placeholder="Phone Number *" value={newUser.phone} onChange={(e) => setNewUser({ ...newUser, phone: e.target.value })} required />
              <input className="input" type="password" minLength={6} placeholder="Set Login Password (min 6 chars) *" value={newUser.password} onChange={(e) => setNewUser({ ...newUser, password: e.target.value })} required />
              <div style={{ fontSize: '12px', color: 'var(--slate-500)', marginTop: '-6px' }}>
                Doctor or Staff will use this Email &amp; Password to log in to the portal.
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <select className="input" value={newUser.role} onChange={(e) => setNewUser({ ...newUser, role: e.target.value as StaffRole })}>
                  <option value="doctor">Doctor</option>
                  <option value="staff">Staff (Reception/Lab)</option>
                  <option value="admin">Administrator</option>
                </select>
                <input className="input" placeholder="Department" value={newUser.department} onChange={(e) => setNewUser({ ...newUser, department: e.target.value })} />
              </div>
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '6px' }}>
                <button type="button" onClick={() => setShowUserModal(false)} className="btn btn-ghost">Cancel</button>
                <button type="submit" className="btn btn-primary">Create Account</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
