import React, { useEffect, useMemo, useState } from 'react';
import logoImg from '../assets/logo1.png';
import { ReportItem, StaffRole, staffApi } from '../services/api';

interface ParamDef {
  name: string;
  unit: string;
  male: [number | null, number | null];
  female: [number | null, number | null];
  defVal: number;
}

interface SectionDef {
  title: string;
  rows: ParamDef[];
}

const SECTIONS: SectionDef[] = [
  {
    title: 'Hematology - Complete Blood Count',
    rows: [
      { name: 'Hemoglobin (Hb)', unit: 'g/dL', male: [13, 17], female: [12, 15], defVal: 12.4 },
      { name: 'Total WBC count', unit: '/cumm', male: [4000, 11000], female: [4000, 11000], defVal: 7800 },
      { name: 'Neutrophils', unit: '%', male: [40, 75], female: [40, 75], defVal: 62 },
      { name: 'Lymphocytes', unit: '%', male: [20, 45], female: [20, 45], defVal: 30 },
      { name: 'Monocytes', unit: '%', male: [2, 10], female: [2, 10], defVal: 5 },
      { name: 'Eosinophils', unit: '%', male: [1, 6], female: [1, 6], defVal: 3 },
      { name: 'RBC count', unit: 'million/cumm', male: [4.5, 5.5], female: [3.8, 4.8], defVal: 4.7 },
      { name: 'Platelet count', unit: '/cumm', male: [150000, 400000], female: [150000, 400000], defVal: 265000 },
      { name: 'ESR', unit: 'mm/1st hr', male: [0, 15], female: [0, 20], defVal: 22 }
    ]
  },
  {
    title: 'Biochemistry',
    rows: [
      { name: 'Blood glucose (fasting)', unit: 'mg/dL', male: [70, 99], female: [70, 99], defVal: 112 },
      { name: 'Serum creatinine', unit: 'mg/dL', male: [0.7, 1.3], female: [0.6, 1.1], defVal: 0.9 },
      { name: 'Total cholesterol', unit: 'mg/dL', male: [null, 200], female: [null, 200], defVal: 214 },
      { name: 'LDL cholesterol', unit: 'mg/dL', male: [null, 100], female: [null, 100], defVal: 128 },
      { name: 'HDL cholesterol', unit: 'mg/dL', male: [40, null], female: [50, null], defVal: 46 },
      { name: 'Triglycerides', unit: 'mg/dL', male: [null, 150], female: [null, 150], defVal: 168 }
    ]
  }
];

const DEFAULT_VALUES: (number | null)[] = SECTIONS.flatMap((s) => s.rows.map((r) => r.defVal));

const getTodayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const formatNiceDate = (iso: string) => {
  const p = (iso || '').split('-');
  if (p.length !== 3) return iso;
  const m = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${p[2]} ${m[parseInt(p[1], 10) - 1] || p[1]} ${p[0]}`;
};

const format12h = (t: string) => {
  if (!t || !t.includes(':')) return t;
  const [hStr, mStr] = t.split(':');
  const h = parseInt(hStr, 10);
  if (Number.isNaN(h)) return t;
  return `${h % 12 || 12}:${mStr} ${h >= 12 ? 'PM' : 'AM'}`;
};

const fmtNum = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 2 });

const refText = (r: [number | null, number | null]) => {
  if (r[0] === null && r[1] !== null) return `< ${fmtNum(r[1])}`;
  if (r[1] === null && r[0] !== null) return `> ${fmtNum(r[0])}`;
  if (r[0] !== null && r[1] !== null) return `${fmtNum(r[0])} - ${fmtNum(r[1])}`;
  return '—';
};

const calcFlag = (v: number | null, r: [number | null, number | null]): '' | 'H' | 'L' => {
  if (v === null || Number.isNaN(v)) return '';
  if (r[0] === null && r[1] !== null) return v >= r[1] ? 'H' : '';
  if (r[1] === null && r[0] !== null) return v <= r[0] ? 'L' : '';
  if (r[0] !== null && v < r[0]) return 'L';
  if (r[1] !== null && v > r[1]) return 'H';
  return '';
};

const createInitialForm = () => ({
  hospitalName: 'Abraham Healthcare',
  tagline: 'Diagnostic & Pathology Centre',
  address: 'Plot 14, Block C, Gulshan-2, Dhaka 1212  |  +880 999 123 456',
  reportNo: `RP-${Math.floor(100000 + Math.random() * 900000)}`,
  sampleId: `S-${Math.floor(10000 + Math.random() * 90000)}`,
  collectedDate: getTodayIso(),
  collectedTime: '09:15',
  reportedDate: getTodayIso(),
  reportedTime: '16:40',
  patientName: 'Mohammad Rahim',
  age: '34',
  gender: 'Male' as 'Male' | 'Female',
  patientId: 'P-30418',
  phone: '01712345678',
  referredBy: 'Dr. Farhan Ahmed',
  technologist: 'Md. Karim Uddin',
  pathologist: 'Dr. Shabnam Rahman',
  qualification: 'MBBS, MD (Pathology)'
});

interface LabReportStudioProps {
  token: string;
  role: StaffRole;
  initialReport?: ReportItem | null;
  onReportSaved?: () => void;
}

export const LabReportStudio: React.FC<LabReportStudioProps> = ({ token, role, initialReport, onReportSaved }) => {
  const [form, setForm] = useState(createInitialForm);
  const [vals, setVals] = useState<(number | null)[]>(() => [...DEFAULT_VALUES]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (initialReport) {
      setForm((prev) => ({
        ...prev,
        reportNo: initialReport.invoiceNo || prev.reportNo,
        patientId: initialReport.id || prev.patientId,
        reportedDate: initialReport.date || getTodayIso(),
        collectedDate: initialReport.date || getTodayIso(),
        patientName: initialReport.patientName,
        age: (initialReport.patientAge || '34').replace(/[^\d]/g, '') || '34',
        gender: initialReport.patientGender === 'Female' ? 'Female' : 'Male',
        phone: initialReport.phone,
        referredBy: initialReport.doctor || prev.referredBy,
        pathologist: initialReport.pathologist || prev.pathologist
      }));
    }
  }, [initialReport]);

  const barcodeBars = useMemo(() => {
    const str = form.sampleId || '0';
    let s = 0;
    for (let i = 0; i < str.length; i++) s = (s * 31 + str.charCodeAt(i)) >>> 0;
    const rects: { x: number; w: number }[] = [];
    let x = 0;
    let k = 0;
    while (x < 170) {
      s = (s * 1664525 + 1013904223) >>> 0;
      const bw = 1 + ((s >>> 24) % 3);
      const gap = 1 + ((s >>> 16) & 1);
      if (k % 2 === 0) rects.push({ x, w: bw });
      x += bw + (k % 2 ? gap : 0);
      k++;
    }
    return rects;
  }, [form.sampleId]);

  let flatIdx = 0;
  let totalChecked = 0;
  let outsideCount = 0;

  const computedSections = SECTIONS.map((sec) => ({
    title: sec.title,
    rows: sec.rows.map((row) => {
      const idx = flatIdx++;
      const v = vals[idx];
      const range = form.gender === 'Male' ? row.male : row.female;
      const fl = calcFlag(v, range);
      if (v !== null && !Number.isNaN(v)) totalChecked++;
      if (fl) outsideCount++;
      return { ...row, idx, v, range, fl };
    })
  }));

  const handlePublish = async () => {
    if (!form.patientName.trim() || !form.phone.trim() || !form.reportNo.trim()) {
      alert('Patient name, phone, and report number are required.');
      return;
    }
    setSaving(true);
    const resultsPayload = computedSections.flatMap((s) =>
      s.rows.map((r) => ({
        parameter: r.name,
        value: r.v === null || Number.isNaN(r.v) ? '-' : fmtNum(r.v),
        unit: r.unit,
        range: refText(r.range),
        status: (r.fl === 'H' ? 'High' : r.fl === 'L' ? 'Low' : 'Normal') as 'Normal' | 'High' | 'Low'
      }))
    );

    const created = await staffApi.createReport(token, {
      id: form.patientId.trim() || undefined,
      invoiceNo: form.reportNo.trim(),
      patientName: form.patientName.trim(),
      patientAge: `${form.age || '34'} Yrs`,
      patientGender: form.gender,
      phone: form.phone.trim(),
      doctor: form.referredBy.trim(),
      department: 'Hematology & Biochemistry',
      testName: 'Complete Blood Count (CBC) & Biochemistry Panel',
      date: form.reportedDate,
      status: 'Completed',
      results: resultsPayload,
      summary: `${outsideCount} of ${totalChecked} results are outside the reference range (${form.gender.toLowerCase()}).`,
      pathologist: `${form.pathologist} (${form.qualification})`
    });
    setSaving(false);
    if (created) {
      alert(`Laboratory Report ${created.invoiceNo} published to Neon PostgreSQL!`);
      onReportSaved?.();
    } else {
      alert('Could not publish report. Please ensure Report No / Invoice No is unique.');
    }
  };

  return (
    <div className="lr-app">
      <style>{`
        .lr-app { display: grid; grid-template-columns: 335px 1fr; gap: 24px; align-items: start; }
        .lr-panel {
          background: #ffffff;
          border-radius: 16px;
          padding: 20px;
          border: 1px solid var(--line);
          box-shadow: var(--shadow);
          position: sticky;
          top: 16px;
          max-height: calc(100vh - 32px);
          overflow-y: auto;
        }
        .lr-panel h3 {
          margin: 14px 0 8px;
          font-size: 0.72rem;
          letter-spacing: 1.2px;
          text-transform: uppercase;
          color: var(--navy-900);
          border-bottom: 1px solid var(--line);
          padding-bottom: 4px;
        }
        .lr-panel label { display: block; font-size: 0.76rem; font-weight: 600; margin: 7px 0 3px; color: var(--ink); }
        .lr-two { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
        .lr-phead { margin: 10px 0 6px; font-size: 0.7rem; font-weight: 800; color: var(--navy-900); letter-spacing: 0.8px; text-transform: uppercase; }
        .lr-prow { display: grid; grid-template-columns: 1fr 80px 60px; gap: 6px; align-items: center; margin-bottom: 5px; font-size: 0.78rem; }
        .lr-prow span.u { color: var(--ink-soft); font-size: 0.7rem; }

        .lr-receipt {
          position: relative;
          background: #ffffff;
          width: 100%;
          max-width: 760px;
          margin: 0 auto;
          border-radius: 10px;
          box-shadow: 0 14px 36px rgba(11, 27, 54, 0.12);
          overflow: hidden;
          padding-bottom: 12px;
        }
        .lr-in { position: relative; z-index: 1; padding: 4px 28px 4px; }
        .lr-rh { display: flex; align-items: center; gap: 14px; padding: 12px 0 10px; border-bottom: 2px solid #0B1B36; }
        .lr-rh img { height: 46px; background: #0B1B36; padding: 6px 8px; border-radius: 10px; }
        .lr-rh h1 { margin: 0; font-size: 1.35rem; color: #0B1B36; }
        .lr-rh .tag { font-size: 0.74rem; color: #C5A000; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; }
        .lr-rh .ct { margin-top: 2px; font-size: 0.74rem; color: #475569; }
        .lr-title { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; margin: 10px 0; }
        .lr-title h2 { margin: 0; font-size: 0.92rem; letter-spacing: 2px; background: #0B1B36; color: #F2CB05; padding: 6px 14px; border-radius: 6px; }
        .lr-meta { display: flex; gap: 18px; font-size: 0.82rem; }
        .lr-meta div { text-align: right; }
        .lr-meta small { display: block; font-size: 0.62rem; letter-spacing: 1px; color: #64748B; text-transform: uppercase; font-weight: 700; }
        .lr-cols { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
        .lr-box { border: 1px solid #E2E8F0; border-radius: 10px; padding: 10px 12px; background: #ffffff; }
        .lr-box h4 { margin: 0 0 6px; font-size: 0.66rem; letter-spacing: 1.2px; text-transform: uppercase; color: #0B1B36; display: flex; align-items: center; gap: 6px; }
        .lr-box h4::after { content: ""; flex: 1; height: 1px; background: #E2E8F0; }
        .lr-row { display: flex; justify-content: space-between; gap: 8px; padding: 3px 0; font-size: 0.82rem; border-bottom: 1px dashed #E2E8F0; }
        .lr-row:last-child { border-bottom: 0; }
        .lr-row span { color: #64748B; }
        .lr-gender { display: flex; gap: 12px; justify-content: flex-end; }
        .lr-gender i { font-style: normal; display: inline-flex; align-items: center; gap: 5px; font-weight: 600; }
        .lr-gender i::before { content: ""; width: 13px; height: 13px; border: 1.5px solid #0B1B36; border-radius: 3px; display: inline-block; }
        .lr-gender i.on::before { background: #0B1B36 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M3.5 8.5l3 3 6-7' fill='none' stroke='%23F2CB05' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center/11px no-repeat; }
        .lr-bc { display: flex; align-items: center; gap: 12px; margin-top: 6px; }
        .lr-bc svg { height: 36px; width: 150px; }
        .lr-bc small { display: block; font-size: 0.6rem; letter-spacing: 1px; color: #64748B; font-weight: 700; text-transform: uppercase; }
        .lr-bc b { font-size: 0.86rem; color: #0B1B36; }

        .lr-rt { margin-top: 10px; padding: 8px 10px; }
        .lr-rt table { width: 100%; border-collapse: collapse; font-size: 0.8rem; }
        .lr-rt th { background: #F4F6FA; color: #0B1B36; padding: 5px 6px; font-size: 0.64rem; letter-spacing: 0.8px; text-transform: uppercase; text-align: left; border: none; }
        .lr-rt td { padding: 3px 6px; border-top: 1px dashed #E2E8F0; border-bottom: none; }
        .lr-rt td:nth-child(2), .lr-rt th:nth-child(2) { text-align: center; }
        .lr-rt td:nth-child(3), .lr-rt th:nth-child(3) { text-align: center; width: 44px; }
        .lr-rt tr.sec td { background: #F4F6FA; color: #0B1B36; font-weight: 800; letter-spacing: 1px; font-size: 0.68rem; text-transform: uppercase; border-top: 1.5px solid #0B1B36; padding: 5px 6px; }
        .lr-rt td.v { font-weight: 800; font-size: 0.88rem; }
        .lr-rt td.v.H { color: #DC2626; }
        .lr-rt td.v.L { color: #C27A00; }
        .lr-fl { display: inline-block; min-width: 20px; border-radius: 4px; padding: 0 5px; font-weight: 800; font-size: 0.68rem; color: #fff; }
        .lr-fl.H { background: #DC2626; }
        .lr-fl.L { background: #E3A008; }
        .lr-rt td.u, .lr-rt td.r { color: #64748B; }

        .lr-sumb { margin-top: 8px; display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; font-size: 0.78rem; color: #64748B; }
        .lr-sumb b { color: #0B1B36; }
        .lr-lg2 { display: flex; gap: 12px; font-size: 0.72rem; }
        .lr-sigs { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-top: 22px; }
        .lr-sigs div { border-top: 1.5px solid #0B1B36; padding-top: 4px; text-align: center; font-size: 0.74rem; color: #64748B; }
        .lr-sigs b { display: block; color: #0B1B36; font-size: 0.82rem; }
        .lr-note { margin-top: 10px; font-size: 0.7rem; color: #64748B; }
        .lr-bar { margin-top: 8px; border-top: 1px solid #E2E8F0; padding-top: 6px; text-align: center; font-size: 0.68rem; color: #64748B; }

        @media (max-width: 1050px) { .lr-app { grid-template-columns: 1fr; } .lr-panel { position: static; max-height: none; } }
        @media (max-width: 640px) { .lr-cols, .lr-sigs { grid-template-columns: 1fr; } .lr-in { padding: 0 16px; } }
        @page { size: A4; margin: 8mm; }
        @media print {
          html, body, #root {
            height: 275mm !important;
            max-height: 275mm !important;
            overflow: hidden !important;
            background: #ffffff !important;
            padding: 0 !important;
            margin: 0 !important;
          }
          body * { visibility: hidden !important; }
          .lr-receipt, .lr-receipt * { visibility: visible !important; }
          .lr-receipt {
            position: fixed !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            max-width: none !important;
            margin: 0 !important;
            padding-bottom: 6px !important;
            box-shadow: none !important;
            border: none !important;
            border-radius: 0 !important;
            zoom: 0.92;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
            page-break-after: avoid !important;
            break-after: avoid !important;
          }
          * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
        }
      `}</style>

      {/* LEFT REPORT EDITOR */}
      <aside className="lr-panel">
        <h2 style={{ fontSize: '1.05rem', color: 'var(--navy-900)' }}>Report Details</h2>
        <p style={{ fontSize: '0.82rem', color: 'var(--ink-soft)', margin: '4px 0 8px' }}>
          High (H) and Low (L) flags calculate automatically from reference ranges and patient gender.
        </p>

        <h3>Hospital / Laboratory</h3>
        <label>Name</label>
        <input className="input" value={form.hospitalName} onChange={(e) => setForm({ ...form, hospitalName: e.target.value })} />
        <label>Tagline</label>
        <input className="input" value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} />
        <label>Address &amp; Phone</label>
        <input className="input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />

        <h3>Report</h3>
        <div className="lr-two">
          <div><label>Report No.</label><input className="input" value={form.reportNo} onChange={(e) => setForm({ ...form, reportNo: e.target.value })} /></div>
          <div><label>Sample ID</label><input className="input" value={form.sampleId} onChange={(e) => setForm({ ...form, sampleId: e.target.value })} /></div>
        </div>
        <div className="lr-two">
          <div><label>Collected On</label><input className="input" type="date" value={form.collectedDate} onChange={(e) => setForm({ ...form, collectedDate: e.target.value })} /></div>
          <div><label>Time</label><input className="input" type="time" value={form.collectedTime} onChange={(e) => setForm({ ...form, collectedTime: e.target.value })} /></div>
        </div>
        <div className="lr-two">
          <div><label>Reported On</label><input className="input" type="date" value={form.reportedDate} onChange={(e) => setForm({ ...form, reportedDate: e.target.value })} /></div>
          <div><label>Time</label><input className="input" type="time" value={form.reportedTime} onChange={(e) => setForm({ ...form, reportedTime: e.target.value })} /></div>
        </div>

        <h3>Patient</h3>
        <label>Patient Name</label>
        <input className="input" value={form.patientName} onChange={(e) => setForm({ ...form, patientName: e.target.value })} />
        <div className="lr-two">
          <div><label>Age</label><input className="input" type="number" min={0} value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} /></div>
          <div>
            <label>Gender</label>
            <select className="input" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value as 'Male' | 'Female' })}>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
            </select>
          </div>
        </div>
        <div className="lr-two">
          <div><label>Patient ID</label><input className="input" value={form.patientId} onChange={(e) => setForm({ ...form, patientId: e.target.value })} /></div>
          <div><label>Phone</label><input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
        </div>
        <label>Referred By (Doctor)</label>
        <input className="input" value={form.referredBy} onChange={(e) => setForm({ ...form, referredBy: e.target.value })} />

        <h3>Results</h3>
        {computedSections.map((sec) => (
          <div key={sec.title}>
            <div className="lr-phead">{sec.title}</div>
            {sec.rows.map((r) => (
              <div key={r.idx} className="lr-prow">
                <span style={{ fontWeight: 600 }}>{r.name}</span>
                <input
                  className="input"
                  style={{ padding: '6px 8px', fontSize: '0.82rem' }}
                  type="number"
                  step="any"
                  value={r.v === null ? '' : r.v}
                  onChange={(e) => {
                    const next = [...vals];
                    next[r.idx] = e.target.value === '' ? null : Number(e.target.value);
                    setVals(next);
                  }}
                />
                <span className="u">{r.unit}</span>
              </div>
            ))}
          </div>
        ))}

        <h3>Signatures</h3>
        <label>Medical Technologist</label>
        <input className="input" value={form.technologist} onChange={(e) => setForm({ ...form, technologist: e.target.value })} />
        <label>Consultant Pathologist</label>
        <input className="input" value={form.pathologist} onChange={(e) => setForm({ ...form, pathologist: e.target.value })} />
        <label>Qualification</label>
        <input className="input" value={form.qualification} onChange={(e) => setForm({ ...form, qualification: e.target.value })} />

        <div style={{ display: 'grid', gap: '8px', marginTop: '16px' }}>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button type="button" onClick={() => window.print()} className="btn btn-primary" style={{ flex: 1 }}>Print / Save PDF</button>
            <button type="button" onClick={() => { setForm(createInitialForm()); setVals([...DEFAULT_VALUES]); }} className="btn btn-ghost">Reset</button>
          </div>
          {(role === 'admin' || role === 'staff') && (
            <button type="button" onClick={handlePublish} disabled={saving} className="btn btn-gold" style={{ width: '100%' }}>
              {saving ? 'Publishing...' : 'Publish Report to Database'}
            </button>
          )}
        </div>
      </aside>

      {/* RIGHT LIVE LABORATORY REPORT */}
      <article className="lr-receipt">
        <div className="lr-in">
          <header className="lr-rh">
            <img src={logoImg} alt="Abraham Healthcare Logo" />
            <div>
              <h1>{form.hospitalName}</h1>
              <div className="tag">{form.tagline}</div>
              <div className="ct">{form.address}</div>
            </div>
          </header>

          <div className="lr-title">
            <h2>LABORATORY REPORT</h2>
            <div className="lr-meta">
              <div><small>Report No.</small><b>{form.reportNo}</b></div>
              <div><small>Reported On</small><b>{formatNiceDate(form.reportedDate)}, {format12h(form.reportedTime)}</b></div>
            </div>
          </div>

          <div className="lr-cols">
            <div className="lr-box">
              <h4>Patient</h4>
              <div className="lr-row"><span>Name</span><b>{form.patientName}</b></div>
              <div className="lr-row"><span>Age</span><b>{form.age} years</b></div>
              <div className="lr-row">
                <span>Gender</span>
                <div className="lr-gender">
                  <i className={form.gender === 'Male' ? 'on' : ''}>Male</i>
                  <i className={form.gender === 'Female' ? 'on' : ''}>Female</i>
                </div>
              </div>
              <div className="lr-row"><span>Patient ID</span><b>{form.patientId}</b></div>
            </div>

            <div className="lr-box">
              <h4>Sample</h4>
              <div className="lr-row"><span>Referred By</span><b>{form.referredBy}</b></div>
              <div className="lr-row"><span>Collected</span><b>{formatNiceDate(form.collectedDate)}, {format12h(form.collectedTime)}</b></div>
              <div className="lr-bc">
                <svg viewBox="0 0 170 46" preserveAspectRatio="none" aria-hidden="true">
                  {barcodeBars.map((b, i) => (
                    <rect key={i} x={b.x} y={0} width={b.w} height={46} fill="#0B1B36" />
                  ))}
                </svg>
                <div><small>Sample ID</small><b>{form.sampleId}</b></div>
              </div>
            </div>
          </div>

          <div className="lr-box lr-rt">
            <table>
              <thead>
                <tr><th>Test</th><th>Result</th><th>Flag</th><th>Unit</th><th>Reference Range</th></tr>
              </thead>
              <tbody>
                {computedSections.map((sec) => (
                  <React.Fragment key={sec.title}>
                    <tr className="sec"><td colSpan={5}>{sec.title}</td></tr>
                    {sec.rows.map((r) => (
                      <tr key={r.idx}>
                        <td>{r.name}</td>
                        <td className={`v ${r.fl}`}>{r.v === null || Number.isNaN(r.v) ? '-' : fmtNum(r.v)}</td>
                        <td>{r.fl ? <span className={`lr-fl ${r.fl}`}>{r.fl}</span> : null}</td>
                        <td className="u">{r.unit}</td>
                        <td className="r">{refText(r.range)}</td>
                      </tr>
                    ))}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>

          <div className="lr-sumb">
            <span><b>{outsideCount}</b> of {totalChecked} results are outside the reference range ({form.gender.toLowerCase()}).</span>
            <span className="lr-lg2">
              <span><span className="lr-fl H">H</span> High</span>
              <span><span className="lr-fl L">L</span> Low</span>
            </span>
          </div>

          <div className="lr-sigs">
            <div><b>{form.technologist}</b>Medical Technologist</div>
            <div><b>{form.pathologist}</b><span>{form.qualification}</span><br />Consultant Pathologist</div>
          </div>

          <div className="lr-note">
            <b>Note:</b> Results must be read together with the patient&apos;s symptoms and the doctor&apos;s examination. Reference ranges are for adults and may differ between laboratories.
          </div>
          <div className="lr-bar">This is a computer generated report &middot; {form.hospitalName}</div>
        </div>
      </article>
    </div>
  );
};
