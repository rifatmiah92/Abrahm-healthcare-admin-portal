import React, { useState } from 'react';
import logoImg from '../assets/logo1.png';
import { Appointment, ReportItem, StaffUser, staffApi } from '../services/api';
import { DoctorProfileView } from './DoctorProfileView';

interface DoctorPortalViewProps {
  user: StaffUser;
  token: string;
  appointments: Appointment[];
  reports: ReportItem[];
  onRefresh: () => void;
  onLogout: () => void;
}

type DocTab = 'appts' | 'patients' | 'rx' | 'labs' | 'sched' | 'profile';

interface PatientRecord {
  id: string;
  name: string;
  age: number;
  bg: string;
  bp: string;
  hr: number;
  wt: string;
  allergies: string;
  note: string;
}

interface LabReviewItem {
  id: string;
  patient: string;
  test: string;
  result: string;
  reference: string;
  flag: 'High' | 'Normal' | 'Low' | 'Pending';
  reviewed: boolean;
}

interface MedicineRow {
  medicine: string;
  dose: string;
  frequency: string;
  days: string;
}

const INITIAL_PATIENTS: PatientRecord[] = [
  { id: 'P-1042', name: 'Md. Abdul Karim', age: 58, bg: 'B+', bp: '138/88', hr: 76, wt: '72 kg', allergies: 'Penicillin', note: 'Type 2 diabetes. HbA1c improving. Continue Metformin, recheck in 3 months.' },
  { id: 'P-1187', name: 'Nasrin Akter', age: 34, bg: 'O+', bp: '118/76', hr: 72, wt: '58 kg', allergies: 'None known', note: 'Tension-type headache. Advised sleep routine and hydration.' },
  { id: 'P-1203', name: 'Rahim Uddin', age: 46, bg: 'A+', bp: '146/94', hr: 88, wt: '81 kg', allergies: 'None known', note: 'ECG ordered. Counselled on lifestyle modification.' },
  { id: 'P-0961', name: 'Shirin Sultana', age: 62, bg: 'AB+', bp: '152/92', hr: 80, wt: '66 kg', allergies: 'Sulfa drugs', note: 'Hypertension. Amlodipine dose under review.' },
  { id: 'P-1255', name: 'Jahid Hossain', age: 29, bg: 'B-', bp: '112/70', hr: 96, wt: '70 kg', allergies: 'None known', note: 'First visit this episode.' },
  { id: 'P-1010', name: 'Farida Begum', age: 51, bg: 'O+', bp: '124/80', hr: 70, wt: '63 kg', allergies: 'None known', note: 'Hypothyroidism. On Levothyroxine 75 mcg.' }
];

const INITIAL_LABS: LabReviewItem[] = [
  { id: 'L-1', patient: 'Md. Abdul Karim', test: 'HbA1c', result: '7.4 %', reference: '4.0–5.6 %', flag: 'High', reviewed: false },
  { id: 'L-2', patient: 'Rahim Uddin', test: 'Troponin I', result: '0.02 ng/mL', reference: '< 0.04', flag: 'Normal', reviewed: false },
  { id: 'L-3', patient: 'Farida Begum', test: 'TSH', result: '6.8 mIU/L', reference: '0.4–4.0', flag: 'High', reviewed: false },
  { id: 'L-4', patient: 'Shirin Sultana', test: 'Serum creatinine', result: '0.9 mg/dL', reference: '0.6–1.2', flag: 'Normal', reviewed: true },
  { id: 'L-5', patient: 'Jahid Hossain', test: 'CBC', result: 'Awaiting', reference: '—', flag: 'Pending', reviewed: false }
];

const WEEKLY_SCHEDULE: [string, string, string][] = [
  ['Sunday', '09:00 – 13:00', 'OPD, Room 302'],
  ['Monday', '09:00 – 13:00', 'OPD, Room 302'],
  ['Tuesday', '15:00 – 19:00', 'Evening Chamber'],
  ['Wednesday', '09:00 – 13:00', 'OPD, Room 302'],
  ['Thursday', 'On ward rounds', 'IPD, Ward 3 & 4'],
  ['Friday', 'Off', '—'],
  ['Saturday', 'On call', 'Emergency Wing']
];

export const DoctorPortalView: React.FC<DoctorPortalViewProps> = ({
  user,
  token,
  appointments: initialAppointments,
  reports,
  onRefresh,
  onLogout
}) => {
  const [tab, setTab] = useState<DocTab>('appts');
  const [appointments, setAppointments] = useState<Appointment[]>(initialAppointments);
  const [consultingIds, setConsultingIds] = useState<string[]>([]);
  const [patients] = useState<PatientRecord[]>(INITIAL_PATIENTS);
  const [activePatient, setActivePatient] = useState<(PatientRecord & { appointmentId: string; phone: string; email?: string }) | null>(null);
  const [activeLab, setActiveLab] = useState<LabReviewItem | null>(null);
  const [labDoctorNote, setLabDoctorNote] = useState('');

  // Merge DB reports into lab review queue alongside clinical samples
  const [labs, setLabs] = useState<LabReviewItem[]>(() => {
    const fromDb: LabReviewItem[] = reports.slice(0, 4).map((r, i) => ({
      id: `DB-${i}`,
      patient: r.patientName,
      test: r.testName,
      result: r.status === 'Completed' ? (r.results?.[0]?.value ? `${r.results[0].value} ${r.results[0].unit}` : 'Ready') : 'Awaiting',
      reference: r.results?.[0]?.range || '—',
      flag: r.status !== 'Completed' ? 'Pending' : r.results?.some((x) => x.status === 'High') ? 'High' : 'Normal',
      reviewed: false
    }));
    return [...fromDb, ...INITIAL_LABS];
  });

  // Prescription builder state
  const [rxPatientId, setRxPatientId] = useState<string>(INITIAL_PATIENTS[0].id);
  const [rxSex, setRxSex] = useState<'Male' | 'Female'>('Male');
  const [rxComplaints, setRxComplaints] = useState('Frequent urination, 2 weeks\nMild tingling in both feet\nFatigue');
  const [rxVitals, setRxVitals] = useState({ bp: '138/88 mmHg', pulse: '76 /min', temp: '98.4 °F', weight: '72 kg', spo2: '98 %' });
  const [rxDiagnosis, setRxDiagnosis] = useState('Type 2 diabetes mellitus\nHypertension, stage 1');
  const [rxInvestigations, setRxInvestigations] = useState('HbA1c\nFasting and 2-hr ABF blood sugar\nSerum creatinine\nLipid profile');
  const [rxAdvice, setRxAdvice] = useState('Avoid sugar, sweets and sugary drinks. Take small, frequent meals.\nWalk for 30 minutes daily.\nReduce salt in food.');
  const [rxFollowUp, setRxFollowUp] = useState('After 2 weeks, with all test reports.');
  const [meds, setMeds] = useState<MedicineRow[]>([
    { medicine: 'Tab. Metformin 500 mg', dose: 'After meal', frequency: '1 + 0 + 1', days: '30 days' },
    { medicine: 'Tab. Amlodipine 5 mg', dose: 'At night', frequency: '0 + 0 + 1', days: '30 days' },
    { medicine: 'Cap. Omeprazole 20 mg', dose: '30 min before breakfast', frequency: '1 + 0 + 0', days: '14 days' }
  ]);
  const [showRxPreview, setShowRxPreview] = useState(true);

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2000);
  };

  const handleAdvanceAppointment = async (apt: Appointment) => {
    setConsultingIds([apt.id]);
    const patRec: PatientRecord & { appointmentId: string; phone: string; email?: string } = {
      id: apt.id,
      appointmentId: apt.id,
      name: apt.patientName,
      age: Number(apt.patientAge) || 34,
      bg: 'B+',
      bp: '120/80',
      hr: 76,
      wt: '68 kg',
      allergies: 'None known',
      note: apt.notes || apt.department,
      phone: apt.phone,
      email: apt.email
    };
    setActivePatient(patRec);
    setRxPatientId(apt.id);
    setRxSex(apt.patientGender === 'Female' ? 'Female' : 'Male');
    setRxComplaints(apt.notes || '');
    setTab('patients');
    showToast(`Accepted ${apt.patientName} — moved to My Patients`);
  };

  const handleMarkReviewed = (id: string) => {
    setLabs((prev) => prev.map((l) => (l.id === id ? { ...l, reviewed: true } : l)));
    setActiveLab(null);
    setLabDoctorNote('');
    showToast('Lab report approved & sent to Patient Portal!');
  };

  const handleGenerateRx = async () => {
    const validMeds = meds.filter((m) => m.medicine.trim());
    if (validMeds.length === 0) {
      showToast('Add at least one medicine');
      return;
    }
    setShowRxPreview(true);
    const rxPat = activePatient || patients.find((p) => p.id === rxPatientId) || patients[0];
    const splitLines = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean);
    const saved = await staffApi.createPrescription(token, {
      patientName: rxPat.name,
      patientId: rxPat.id,
      patientPhone: activePatient?.phone || '',
      patientAge: String(rxPat.age),
      patientSex: rxSex,
      doctorName: user.name,
      doctorDept: user.department || 'Medicine',
      complaints: splitLines(rxComplaints),
      vitals: rxVitals,
      diagnosis: splitLines(rxDiagnosis),
      allergies: rxPat.allergies,
      investigations: splitLines(rxInvestigations),
      meds: validMeds,
      advice: splitLines(rxAdvice),
      followUp: rxFollowUp
    });

    if (activePatient) {
      await staffApi.updateAppointmentStatus(token, activePatient.appointmentId, 'Completed');
      setAppointments((prev) => prev.map((a) => (a.id === activePatient.appointmentId ? { ...a, status: 'Completed' } : a)));
      setConsultingIds([]);
      setActivePatient(null);
      onRefresh();
    }

    setTab('appts');
    showToast(saved ? 'Prescription sent to Patient Portal!' : 'Consultation completed & returned to Appointments');
  };

  const waitingCount = appointments.filter((a) => a.status === 'Confirmed' && !consultingIds.includes(a.id)).length;
  const seenCount = appointments.filter((a) => a.status === 'Completed').length;
  const toReviewCount = labs.filter((l) => !l.reviewed && l.flag !== 'Pending').length;
  const todayDayName = new Date().toLocaleDateString('en-US', { weekday: 'long' });

  const tabTitles: Record<DocTab, string> = {
    appts: "Today's Appointments",
    patients: 'My Patients',
    rx: 'Write Prescription',
    labs: 'Lab Reports',
    sched: 'OPD Schedule',
    profile: 'Doctor Profile & Booking'
  };

  const tagStyle = (status: string): React.CSSProperties => {
    const s = status.toLowerCase();
    if (s === 'completed' || s === 'reviewed') return { background: '#dff1e6', color: '#1d7a45' };
    if (s === 'consulting' || s === 'normal') return { background: '#e0ecf5', color: '#24577f' };
    if (s === 'high' || s === 'low' || s === 'cancelled') return { background: '#f9e2df', color: '#a8281f' };
    return { background: '#fbf1d9', color: '#b87a0a' };
  };

  return (
    <div className="portal-shell">
      <style>{`
        .dp-med-row { display: grid; grid-template-columns: 2fr 1.2fr 1fr 85px 32px; gap: 6px; margin-bottom: 6px; }
        .rx-page { max-width: 794px; margin: 0 auto; background: #ffffff; border: 1px solid #c9d3df; display: flex; flex-direction: column; color: #0F172A; font-size: 13.5px; line-height: 1.45; }
        .rx-head { display: flex; justify-content: space-between; gap: 16px; padding: 18px 24px 12px; border-bottom: 4px solid #0B1B36; }
        .rx-head h2 { font-size: 20px; color: #0B1B36; margin: 0; }
        .rx-head .addr { color: #64748B; font-size: 11.5px; margin-top: 2px; }
        .rx-doc { text-align: right; }
        .rx-doc b { font-size: 16px; color: #0B1B36; display: block; }
        .rx-doc div { font-size: 11.5px; color: #64748B; }
        .rx-pt { display: grid; grid-template-columns: 2fr 1fr 1fr 1.1fr; gap: 6px 12px; padding: 10px 24px; border-bottom: 1px solid #c9d3df; background: #f4f6fa; }
        .rx-pt small { display: block; color: #64748B; font-size: 10.5px; text-transform: uppercase; font-weight: 700; }
        .rx-pt b { font-size: 13.5px; color: #0B1B36; }
        .rx-body { display: grid; grid-template-columns: 210px 1fr; flex: 1; }
        .rx-left { border-right: 1px solid #c9d3df; padding: 14px 16px 14px 24px; font-size: 12.5px; }
        .rx-left h4 { font-size: 11px; color: #0B1B36; margin: 12px 0 4px; text-transform: uppercase; letter-spacing: 0.06em; }
        .rx-left h4:first-child { margin-top: 0; }
        .rx-left ul { padding-left: 16px; margin: 0; }
        .rx-vit { display: grid; grid-template-columns: auto 1fr; gap: 2px 10px; }
        .rx-vit span { color: #64748B; }
        .rx-right { padding: 14px 24px 14px 20px; }
        .rx-sym { font-family: Georgia, serif; font-size: 32px; font-weight: 700; color: #0B1B36; line-height: 1; margin-bottom: 8px; }
        .rx-meds { list-style: none; padding: 0; margin: 0; counter-reset: m; }
        .rx-meds li { counter-increment: m; position: relative; padding: 8px 0 8px 26px; border-bottom: 1px dashed #c9d3df; }
        .rx-meds li::before { content: counter(m)"."; position: absolute; left: 0; font-weight: 700; color: #0B1B36; }
        .rx-meds b { display: block; color: #0B1B36; }
        .rx-how { display: flex; flex-wrap: wrap; gap: 4px 14px; font-size: 12.5px; color: #64748B; }
        .rx-how em { font-style: normal; color: #0F172A; font-weight: 600; }
        .rx-sec { margin-top: 14px; }
        .rx-sec h4 { font-size: 11px; color: #0B1B36; margin-bottom: 4px; text-transform: uppercase; letter-spacing: 0.06em; }
        .rx-sec ul { padding-left: 18px; margin: 0; font-size: 12.5px; }
        .rx-follow { margin-top: 14px; padding: 9px 12px; border: 1px solid #0B1B36; border-radius: 6px; font-size: 12.5px; background: #f8fafc; }
        .rx-sign { display: flex; justify-content: space-between; align-items: flex-end; padding: 12px 24px 12px; }
        .rx-sign .sig { font-family: "Brush Script MT", "Segoe Script", cursive; font-size: 24px; color: #0B1B36; text-align: center; margin-bottom: -2px; }
        .rx-sign .line { width: 190px; border-top: 1px solid #0B1B36; padding-top: 4px; text-align: center; font-size: 12px; }
        .rx-foot { padding: 7px 24px; border-top: 1px solid #c9d3df; background: #f4f6fa; font-size: 11px; color: #64748B; display: flex; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
        @media screen and (max-width: 720px) { .dp-med-row { grid-template-columns: 1fr 1fr; } .rx-body { grid-template-columns: 1fr; } .rx-left { border-right: 0; border-bottom: 1px solid #c9d3df; } .rx-pt { grid-template-columns: 1fr 1fr; } }
        @page { size: A4; margin: 6mm; }
        @media print {
          html, body, #root { height: 277mm !important; max-height: 277mm !important; overflow: hidden !important; background: #fff !important; margin: 0 !important; padding: 0 !important; }
          body * { visibility: hidden !important; }
          .rx-page, .rx-page * { visibility: visible !important; }
          .rx-page {
            position: fixed !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            max-width: none !important;
            min-height: 274mm !important;
            border: 1px solid #c9d3df !important;
            margin: 0 !important;
            display: flex !important;
            flex-direction: column !important;
          }
          .rx-head { display: flex !important; flex-direction: row !important; justify-content: space-between !important; }
          .rx-pt { display: grid !important; grid-template-columns: 2fr 1fr 1fr 1.1fr !important; }
          .rx-body { display: grid !important; grid-template-columns: 210px 1fr !important; flex: 1 !important; }
          .rx-left { border-right: 1px solid #c9d3df !important; border-bottom: 0 !important; }
          * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
        }
      `}</style>

      {/* SIDEBAR */}
      <aside className="portal-sidebar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '4px 8px 14px' }}>
          <img src={logoImg} alt="Abraham Healthcare" style={{ height: '34px' }} />
          <div>
            <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#fff' }}>Abraham Healthcare</div>
            <div style={{ fontSize: '10.5px', color: 'var(--gold)', fontWeight: 700, textTransform: 'uppercase' }}>Doctor Portal</div>
          </div>
        </div>

        <div style={{ margin: '0 6px 16px', padding: '12px 0', borderTop: '1px solid rgba(255,255,255,0.14)', borderBottom: '1px solid rgba(255,255,255,0.14)', fontSize: '12.5px' }}>
          <b style={{ color: '#fff', display: 'block', fontSize: '14px' }}>{user.name}</b>
          <span style={{ color: 'rgba(255,255,255,0.7)' }}>Consultant, {user.department || 'Medicine'}</span>
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: '6px', flex: 1 }}>
          {(
            [
              ['appts', "Today's Appointments"],
              ['patients', 'My Patients'],
              ['rx', 'Write Prescription'],
              ['labs', 'Lab Reports'],
              ['sched', 'OPD Schedule'],
              ['profile', 'My Profile & Booking']
            ] as [DocTab, string][]
          ).map(([key, label]) => (
            <button key={key} className={`nav-item ${tab === key ? 'active' : ''}`} onClick={() => setTab(key)}>
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div style={{ borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '14px' }}>
          <button onClick={onLogout} className="btn btn-danger" style={{ width: '100%', background: 'rgba(220,38,38,0.18)', color: '#fca5a5' }}>
            Sign Out
          </button>
        </div>
      </aside>

      {/* MAIN */}
      <div className="portal-main">
        <header className="portal-topbar">
          <div>
            <h1 style={{ fontSize: '20px', color: 'var(--navy-900)' }}>{tabTitles[tab]}</h1>
            <span style={{ fontSize: '12.5px', color: 'var(--ink-soft)' }}>
              {new Date().toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            </span>
          </div>
          <button onClick={onRefresh} className="btn btn-ghost">Refresh</button>
        </header>

        <main className="portal-content">
          {/* 4 KPI CARDS */}
          <div className="kpi-grid dp-kpis">
            <div className="card" style={{ padding: '16px 18px' }}>
              <span style={{ fontSize: '12px', color: 'var(--ink-soft)', fontWeight: 600 }}>Appointments Today</span>
              <b style={{ display: 'block', fontSize: '26px', color: 'var(--navy-900)', marginTop: '4px' }}>{appointments.length}</b>
            </div>
            <div className="card" style={{ padding: '16px 18px' }}>
              <span style={{ fontSize: '12px', color: 'var(--ink-soft)', fontWeight: 600 }}>Waiting</span>
              <b style={{ display: 'block', fontSize: '26px', color: '#b87a0a', marginTop: '4px' }}>{waitingCount}</b>
            </div>
            <div className="card" style={{ padding: '16px 18px' }}>
              <span style={{ fontSize: '12px', color: 'var(--ink-soft)', fontWeight: 600 }}>Seen</span>
              <b style={{ display: 'block', fontSize: '26px', color: '#1d7a45', marginTop: '4px' }}>{seenCount}</b>
            </div>
            <div className="card" style={{ padding: '16px 18px' }}>
              <span style={{ fontSize: '12px', color: 'var(--ink-soft)', fontWeight: 600 }}>Lab Results to Review</span>
              <b style={{ display: 'block', fontSize: '26px', color: 'var(--navy-900)', marginTop: '4px' }}>{toReviewCount}</b>
            </div>
          </div>

          {/* TODAY'S APPOINTMENTS */}
          {tab === 'appts' && (
            <div className="card">
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Serial / Slot</th>
                      <th>Patient</th>
                      <th>Age</th>
                      <th>Reason / Notes</th>
                      <th>Status</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {appointments.length === 0 ? (
                      <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--ink-soft)', padding: '24px' }}>No appointments assigned to your chamber today.</td></tr>
                    ) : (
                      appointments.map((apt) => {
                        const isConsulting = consultingIds.includes(apt.id);
                        const displayStatus = isConsulting ? 'In consultation' : apt.status === 'Confirmed' ? 'Waiting' : apt.status;
                        return (
                          <tr key={apt.id}>
                            <td><b>#{apt.serialNo}</b><div style={{ fontSize: '11.5px', color: 'var(--ink-soft)' }}>{apt.time}</div></td>
                            <td><b>{apt.patientName}</b><div style={{ fontSize: '11.5px', color: 'var(--ink-soft)' }}>{apt.phone}</div></td>
                            <td>{apt.patientAge || '—'}</td>
                            <td>{apt.notes || apt.department}</td>
                            <td><span className="badge" style={tagStyle(isConsulting ? 'consulting' : apt.status)}>{displayStatus}</span></td>
                            <td>
                              {apt.status === 'Confirmed' && (
                                <button type="button" onClick={() => handleAdvanceAppointment(apt)} className="btn btn-primary" style={{ minHeight: '32px', padding: '5px 12px', fontSize: '12px' }}>
                                  {isConsulting ? 'Open Patient' : 'Accept & Consult'}
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* MY PATIENTS (1 ACTIVE ACCEPTED PATIENT AT A TIME) */}
          {tab === 'patients' && (
            !activePatient ? (
              <div className="card" style={{ textAlign: 'center', padding: '40px 24px' }}>
                <h3 style={{ fontSize: '18px', color: 'var(--navy-900)', marginBottom: '8px' }}>No Active Patient in Consultation</h3>
                <p style={{ color: 'var(--ink-soft)', fontSize: '14px', marginBottom: '18px' }}>
                  Accept a patient from Today&apos;s Appointments to view their details and write a prescription.
                </p>
                <button type="button" className="btn btn-primary" onClick={() => setTab('appts')}>
                  Go to Today&apos;s Appointments
                </button>
              </div>
            ) : (
              <div className="card" style={{ maxWidth: '720px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '14px' }}>
                  <h3 style={{ fontSize: '18px', color: 'var(--navy-900)', margin: 0 }}>
                    {activePatient.name} <span style={{ color: 'var(--ink-soft)', fontWeight: 500 }}>· {activePatient.id}</span>
                  </h3>
                  <span className="badge" style={tagStyle('consulting')}>Active Consultation</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '12px', marginBottom: '14px' }}>
                  <div style={{ background: 'var(--paper-dim)', padding: '10px 12px', borderRadius: '10px' }}>
                    <small style={{ color: 'var(--ink-soft)', display: 'block', fontSize: '11.5px' }}>Age / Sex</small>
                    <b>{activePatient.age} yrs · {rxSex}</b>
                  </div>
                  <div style={{ background: 'var(--paper-dim)', padding: '10px 12px', borderRadius: '10px' }}>
                    <small style={{ color: 'var(--ink-soft)', display: 'block', fontSize: '11.5px' }}>Phone</small>
                    <b>{activePatient.phone}</b>
                  </div>
                  <div style={{ background: 'var(--paper-dim)', padding: '10px 12px', borderRadius: '10px' }}>
                    <small style={{ color: 'var(--ink-soft)', display: 'block', fontSize: '11.5px' }}>Appointment ID</small>
                    <b>{activePatient.appointmentId}</b>
                  </div>
                </div>
                <div style={{ marginBottom: '16px', background: '#F8FAFC', padding: '12px 14px', borderRadius: '10px', border: '1px solid var(--line)' }}>
                  <small style={{ color: 'var(--ink-soft)', display: 'block', marginBottom: '4px', fontWeight: 700 }}>Symptoms / Visit Notes</small>
                  <p style={{ margin: 0, fontSize: '13.5px' }}>{activePatient.note}</p>
                </div>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => {
                      setRxPatientId(activePatient.id);
                      setTab('rx');
                    }}
                  >
                    Write Prescription
                  </button>
                  <button type="button" className="btn btn-outline" onClick={() => setTab('appts')}>
                    Back to Appointments
                  </button>
                </div>
              </div>
            )
          )}

          {/* WRITE PRESCRIPTION */}
          {tab === 'rx' && (() => {
            const rxPat = activePatient || patients.find((p) => p.id === rxPatientId) || patients[0];
            const splitLines = (txt: string) => txt.split('\n').map((s) => s.trim()).filter(Boolean);
            const todayStr = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
            return (
              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(320px, 400px) 1fr', gap: '20px', alignItems: 'start' }}>
                <div className="card dp-noprint" style={{ maxHeight: 'calc(100vh - 120px)', overflowY: 'auto' }}>
                  <h3 style={{ fontSize: '16px', color: 'var(--navy-900)', marginBottom: '12px' }}>Prescription Details</h3>
                  <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: '10px', marginBottom: '10px' }}>
                    <div>
                      <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '3px' }}>Patient</label>
                      {activePatient ? (
                        <input className="input" value={`${activePatient.name} (${activePatient.id})`} readOnly />
                      ) : (
                        <select className="input" value={rxPatientId} onChange={(e) => setRxPatientId(e.target.value)}>
                          {patients.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.id})</option>)}
                        </select>
                      )}
                    </div>
                    <div>
                      <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '3px' }}>Sex</label>
                      <select className="input" value={rxSex} onChange={(e) => setRxSex(e.target.value as 'Male' | 'Female')}>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                      </select>
                    </div>
                  </div>

                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '3px' }}>Chief Complaints (one per line)</label>
                  <textarea className="input" rows={2} value={rxComplaints} onChange={(e) => setRxComplaints(e.target.value)} style={{ marginBottom: '10px' }} />

                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '3px' }}>On Examination (Vitals)</label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '6px', marginBottom: '10px' }}>
                    <input className="input" placeholder="BP" value={rxVitals.bp} onChange={(e) => setRxVitals({ ...rxVitals, bp: e.target.value })} />
                    <input className="input" placeholder="Pulse" value={rxVitals.pulse} onChange={(e) => setRxVitals({ ...rxVitals, pulse: e.target.value })} />
                    <input className="input" placeholder="Temp" value={rxVitals.temp} onChange={(e) => setRxVitals({ ...rxVitals, temp: e.target.value })} />
                    <input className="input" placeholder="Weight" value={rxVitals.weight} onChange={(e) => setRxVitals({ ...rxVitals, weight: e.target.value })} />
                    <input className="input" placeholder="SpO2" value={rxVitals.spo2} onChange={(e) => setRxVitals({ ...rxVitals, spo2: e.target.value })} />
                  </div>

                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '3px' }}>Diagnosis (one per line)</label>
                  <textarea className="input" rows={2} value={rxDiagnosis} onChange={(e) => setRxDiagnosis(e.target.value)} style={{ marginBottom: '10px' }} />

                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '3px' }}>Investigations (one per line)</label>
                  <textarea className="input" rows={2} value={rxInvestigations} onChange={(e) => setRxInvestigations(e.target.value)} style={{ marginBottom: '10px' }} />

                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '5px' }}>Medicines (Rx)</label>
                  {meds.map((m, idx) => (
                    <div key={idx} className="dp-med-row">
                      <input className="input" placeholder="Tab. Metformin" value={m.medicine} onChange={(e) => { const n = [...meds]; n[idx].medicine = e.target.value; setMeds(n); }} />
                      <input className="input" placeholder="Timing" value={m.dose} onChange={(e) => { const n = [...meds]; n[idx].dose = e.target.value; setMeds(n); }} />
                      <select className="input" value={m.frequency} onChange={(e) => { const n = [...meds]; n[idx].frequency = e.target.value; setMeds(n); }}>
                        <option>1 + 0 + 1</option>
                        <option>1 + 1 + 1</option>
                        <option>0 + 0 + 1</option>
                        <option>1 + 0 + 0</option>
                        <option>0 + 1 + 0</option>
                        <option>SOS</option>
                      </select>
                      <input className="input" placeholder="Days" value={m.days} onChange={(e) => { const n = [...meds]; n[idx].days = e.target.value; setMeds(n); }} />
                      <button type="button" onClick={() => setMeds(meds.filter((_, i) => i !== idx))} className="btn btn-ghost" style={{ padding: 0 }}>×</button>
                    </div>
                  ))}
                  <button type="button" onClick={() => setMeds([...meds, { medicine: '', dose: 'After meal', frequency: '1 + 0 + 1', days: '7 days' }])} className="btn btn-ghost" style={{ width: '100%', marginBottom: '10px' }}>
                    + Add medicine
                  </button>

                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '3px' }}>Advice (one per line)</label>
                  <textarea className="input" rows={2} value={rxAdvice} onChange={(e) => setRxAdvice(e.target.value)} style={{ marginBottom: '10px' }} />

                  <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '3px' }}>Follow-up</label>
                  <input className="input" value={rxFollowUp} onChange={(e) => setRxFollowUp(e.target.value)} style={{ marginBottom: '14px' }} />

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button type="button" onClick={handleGenerateRx} className="btn btn-primary" style={{ flex: 1 }}>Update Rx</button>
                    <button type="button" onClick={() => window.print()} className="btn btn-gold" style={{ flex: 1 }}>Print Prescription</button>
                  </div>
                </div>

                {/* RIGHT A4 PRESCRIPTION PREVIEW */}
                {showRxPreview && (
                  <div className="rx-page">
                    <div className="rx-head">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <img src={logoImg} alt="Abraham Healthcare" style={{ height: '46px', background: '#0B1B36', padding: '6px 8px', borderRadius: '10px' }} />
                        <div>
                          <h2>Abraham Healthcare</h2>
                          <div className="addr">Plot 14, Block C, Gulshan-2, Dhaka 1212<br />Appointment: +880 999 123 456 · info@abrahamhealthcare.com</div>
                        </div>
                      </div>
                      <div className="rx-doc">
                        <b>{user.name}</b>
                        <div>MBBS, FCPS, MD</div>
                        <div>Consultant, {user.department || 'Medicine'}</div>
                        <div>BMDC Reg. No. A-48213</div>
                      </div>
                    </div>

                    <div className="rx-pt">
                      <div><small>Patient</small><b>{rxPat.name}</b></div>
                      <div><small>Age / Sex</small><b>{rxPat.age} yrs / {rxSex}</b></div>
                      <div><small>Patient ID</small><b>{rxPat.id}</b></div>
                      <div><small>Date</small><b>{todayStr}</b></div>
                    </div>

                    <div className="rx-body">
                      <div className="rx-left">
                        <h4>Chief Complaints</h4>
                        <ul>{splitLines(rxComplaints).map((c, i) => <li key={i}>{c}</li>)}</ul>

                        <h4>On Examination</h4>
                        <div className="rx-vit">
                          <span>BP</span><b>{rxVitals.bp}</b>
                          <span>Pulse</span><b>{rxVitals.pulse}</b>
                          <span>Temp</span><b>{rxVitals.temp}</b>
                          <span>Weight</span><b>{rxVitals.weight}</b>
                          <span>SpO₂</span><b>{rxVitals.spo2}</b>
                        </div>

                        <h4>Diagnosis</h4>
                        <ul>{splitLines(rxDiagnosis).map((d, i) => <li key={i}>{d}</li>)}</ul>

                        <h4>Known Allergy</h4>
                        <p style={{ margin: 0 }}><b style={{ color: rxPat.allergies === 'None known' ? '#0F172A' : '#a8281f' }}>{rxPat.allergies}</b></p>

                        <h4>Investigations</h4>
                        <ul>{splitLines(rxInvestigations).map((inv, i) => <li key={i}>{inv}</li>)}</ul>
                      </div>

                      <div className="rx-right">
                        <div className="rx-sym">Rx</div>
                        <ol className="rx-meds">
                          {meds.filter((m) => m.medicine.trim()).map((m, i) => (
                            <li key={i}>
                              <b>{m.medicine}</b>
                              <div className="rx-how">
                                <span><em>{m.frequency}</em></span>
                                {m.dose && <span>{m.dose}</span>}
                                {m.days && <span>Continue for <em>{m.days}</em></span>}
                              </div>
                            </li>
                          ))}
                        </ol>

                        {splitLines(rxAdvice).length > 0 && (
                          <div className="rx-sec">
                            <h4>Advice</h4>
                            <ul>{splitLines(rxAdvice).map((a, i) => <li key={i}>{a}</li>)}</ul>
                          </div>
                        )}

                        {rxFollowUp.trim() && (
                          <div className="rx-follow"><b>Follow-up:</b> {rxFollowUp}</div>
                        )}
                      </div>
                    </div>

                    <div className="rx-sign">
                      <div style={{ fontSize: '12px', color: '#64748B' }}>Chamber hours: Sun–Wed, 9:00 am – 1:00 pm</div>
                      <div>
                        <div className="sig">{user.name.replace(/^Dr\.\s*/i, '')}</div>
                        <div className="line">{user.name}</div>
                      </div>
                    </div>
                    <div className="rx-foot">
                      <span>This is a computer-generated prescription · Abraham Healthcare</span>
                      <span>Emergency: 999</span>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {/* LAB REPORTS (1 ACTIVE REPORT REVIEW -> SEND TO PATIENT & RETURN TO QUEUE) */}
          {tab === 'labs' && (
            activeLab ? (
              <div className="card" style={{ maxWidth: '680px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
                  <div>
                    <h3 style={{ fontSize: '18px', color: 'var(--navy-900)', margin: 0 }}>{activeLab.patient}</h3>
                    <div style={{ fontSize: '13px', color: 'var(--ink-soft)' }}>{activeLab.test} · {activeLab.id}</div>
                  </div>
                  <span className="badge" style={tagStyle(activeLab.flag)}>{activeLab.flag}</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '14px' }}>
                  <div style={{ background: 'var(--paper-dim)', padding: '10px 12px', borderRadius: '10px' }}>
                    <small style={{ color: 'var(--ink-soft)', display: 'block', fontSize: '11.5px' }}>Observed Result</small>
                    <b style={{ fontSize: '16px', color: 'var(--navy-900)' }}>{activeLab.result}</b>
                  </div>
                  <div style={{ background: 'var(--paper-dim)', padding: '10px 12px', borderRadius: '10px' }}>
                    <small style={{ color: 'var(--ink-soft)', display: 'block', fontSize: '11.5px' }}>Reference Range</small>
                    <b style={{ fontSize: '16px', color: 'var(--navy-900)' }}>{activeLab.reference}</b>
                  </div>
                </div>
                <label style={{ fontSize: '12.5px', fontWeight: 700, display: 'block', marginBottom: '6px' }}>Doctor&apos;s Clinical Note (Sent to Patient)</label>
                <textarea
                  className="input"
                  rows={3}
                  placeholder="Write clinical interpretation or advice for the patient..."
                  value={labDoctorNote}
                  onChange={(e) => setLabDoctorNote(e.target.value)}
                  style={{ marginBottom: '14px' }}
                />
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <button type="button" onClick={() => handleMarkReviewed(activeLab.id)} className="btn btn-primary">
                    Approve &amp; Send to Patient
                  </button>
                  <button type="button" onClick={() => { setActiveLab(null); setLabDoctorNote(''); }} className="btn btn-outline">
                    Back to Lab Queue
                  </button>
                </div>
              </div>
            ) : (
            <div className="card">
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Patient</th>
                      <th>Test</th>
                      <th>Result</th>
                      <th>Reference</th>
                      <th>Flag</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {labs.map((l) => (
                      <tr key={l.id}>
                        <td><b>{l.patient}</b></td>
                        <td>{l.test}</td>
                        <td><b>{l.result}</b></td>
                        <td>{l.reference}</td>
                        <td>
                          <span className="badge" style={tagStyle(l.reviewed ? 'reviewed' : l.flag)}>
                            {l.reviewed ? 'Reviewed' : l.flag}
                          </span>
                        </td>
                        <td>
                          {!l.reviewed && l.flag !== 'Pending' && (
                            <button
                              type="button"
                              onClick={() => {
                                setActiveLab(l);
                                setLabDoctorNote('');
                              }}
                              className="btn btn-primary"
                              style={{ minHeight: '32px', padding: '4px 12px', fontSize: '12px' }}
                            >
                              Accept &amp; Review
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            )
          )}

          {/* OPD SCHEDULE */}
          {tab === 'sched' && (
            <div className="card">
              <h3 style={{ fontSize: '16px', color: 'var(--navy-900)', marginBottom: '14px' }}>Weekly OPD Schedule</h3>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Day</th><th>Hours</th><th>Location</th></tr></thead>
                  <tbody>
                    {WEEKLY_SCHEDULE.map(([day, hrs, loc]) => {
                      const isToday = day === todayDayName;
                      return (
                        <tr key={day} style={{ background: isToday ? 'rgba(242, 203, 5, 0.14)' : undefined, fontWeight: isToday ? 700 : 400 }}>
                          <td>{day}{isToday ? ' (today)' : ''}</td>
                          <td>{hrs}</td>
                          <td>{loc}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* DOCTOR PROFILE & BOOKING */}
          {tab === 'profile' && (
            <DoctorProfileView user={user} token={token} onAppointmentBooked={onRefresh} />
          )}
        </main>
      </div>

      {toastMsg && (
        <div style={{ position: 'fixed', bottom: '20px', right: '20px', background: 'var(--navy-950)', color: '#fff', padding: '10px 18px', borderRadius: '10px', boxShadow: '0 10px 30px rgba(0,0,0,0.25)', zIndex: 1000, fontWeight: 600, fontSize: '13.5px' }}>
          {toastMsg}
        </div>
      )}
    </div>
  );
};
