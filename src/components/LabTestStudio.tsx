import React, { useEffect, useMemo, useState } from 'react';
import logoImg from '../assets/logo1.png';
import { ReportItem, StaffRole, staffApi } from '../services/api';

interface TestRow {
  name: string;
  price: number;
}

interface LabTestStudioProps {
  token: string;
  role: StaffRole;
  initialReport?: ReportItem | null;
  onReportSaved?: () => void;
}

const DEFAULT_TESTS: TestRow[] = [
  { name: 'CBC (Complete Blood Count)', price: 500 },
  { name: 'Blood Sugar (Fasting)', price: 150 },
  { name: 'Lipid Profile', price: 1200 },
  { name: 'S. Creatinine', price: 350 },
  { name: 'Urine R/E', price: 200 }
];

const getIso = (offsetDays = 0) => {
  const d = new Date(Date.now() + offsetDays * 86400000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const formatNiceDate = (iso: string) => {
  const p = iso.split('-');
  if (p.length !== 3) return iso;
  const m = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${p[2]} ${m[parseInt(p[1], 10) - 1] || p[1]} ${p[0]}`;
};

const format12h = (t: string) => {
  if (!t || !t.includes(':')) return t;
  const [hStr, mStr] = t.split(':');
  const h = parseInt(hStr, 10);
  if (Number.isNaN(h)) return t;
  const ap = h >= 12 ? 'PM' : 'AM';
  return `${h % 12 || 12}:${mStr} ${ap}`;
};

const tk = (n: number) => `৳ ${(Number(n) || 0).toLocaleString('en-US')}`;

const createInitialState = () => ({
  hospitalName: 'Abraham Healthcare',
  tagline: 'Diagnostic & Pathology Centre',
  address: 'Plot 14, Block C, Gulshan-2, Dhaka 1212  |  +880 999 123 456',
  invoiceNo: `LT-${Math.floor(100000 + Math.random() * 900000)}`,
  sampleId: `S-${Math.floor(10000 + Math.random() * 90000)}`,
  date: getIso(0),
  time: '09:15',
  patientName: 'Mohammad Rahim',
  age: '34',
  gender: 'Male' as 'Male' | 'Female',
  phone: '01712345678',
  referredBy: 'Dr. Farhan Ahmed',
  deliveryDate: getIso(1),
  deliveryTime: '17:00',
  discount: 100,
  paidAmount: 1500,
  paymentMethod: 'Cash'
});

export const LabTestStudio: React.FC<LabTestStudioProps> = ({ token, role, initialReport, onReportSaved }) => {
  const [form, setForm] = useState(createInitialState);
  const [tests, setTests] = useState<TestRow[]>(() => DEFAULT_TESTS.map((t) => ({ ...t })));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (initialReport) {
      setForm((prev) => ({
        ...prev,
        invoiceNo: initialReport.invoiceNo,
        sampleId: initialReport.id,
        date: initialReport.date || getIso(0),
        patientName: initialReport.patientName,
        age: (initialReport.patientAge || '30').replace(/[^\d]/g, '') || '30',
        gender: initialReport.patientGender === 'Female' ? 'Female' : 'Male',
        phone: initialReport.phone,
        referredBy: initialReport.doctor || 'Consultant Physician'
      }));
      if (initialReport.testName) {
        setTests([{ name: initialReport.testName, price: 1200 }]);
      }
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

  const subtotal = tests.reduce((sum, t) => sum + (Number(t.price) || 0), 0);
  const discount = Math.min(Number(form.discount) || 0, subtotal);
  const total = subtotal - discount;
  const paid = Math.min(Number(form.paidAmount) || 0, total);
  const due = total - paid;

  const handleSaveToDb = async () => {
    if (!form.patientName.trim() || !form.phone.trim() || !form.invoiceNo.trim()) {
      alert('Patient name, phone, and invoice number are required.');
      return;
    }
    setSaving(true);
    const testNames = tests.map((t) => t.name.trim()).filter(Boolean).join(', ') || 'Diagnostic Panel';
    const created = await staffApi.createReport(token, {
      invoiceNo: form.invoiceNo.trim(),
      patientName: form.patientName.trim(),
      patientAge: `${form.age || '30'} Yrs`,
      patientGender: form.gender,
      phone: form.phone.trim(),
      doctor: form.referredBy.trim(),
      department: 'Pathology & Diagnostics',
      testName: testNames,
      date: form.date,
      status: 'Processing',
      summary: `Sample ${form.sampleId} collected on ${formatNiceDate(form.date)}. Delivery: ${formatNiceDate(form.deliveryDate)} ${format12h(form.deliveryTime)}.`,
      results: tests
        .filter((t) => t.name.trim())
        .map((t) => ({
          parameter: t.name.trim(),
          value: 'Pending',
          unit: '—',
          range: 'Ref. Lab',
          status: 'Normal' as const
        }))
    });
    setSaving(false);
    if (created) {
      alert(`Lab test invoice ${created.invoiceNo} saved to Neon PostgreSQL!`);
      onReportSaved?.();
    } else {
      alert('Could not save invoice. Please ensure Invoice No is unique.');
    }
  };

  return (
    <div className="lt-app">
      <style>{`
        .lt-app { display: grid; grid-template-columns: 330px 1fr; gap: 24px; align-items: start; }
        .lt-panel {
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
        .lt-panel h3 {
          margin: 14px 0 8px;
          font-size: 0.72rem;
          letter-spacing: 1.2px;
          text-transform: uppercase;
          color: var(--navy-900);
          border-bottom: 1px solid var(--line);
          padding-bottom: 4px;
        }
        .lt-panel label { display: block; font-size: 0.76rem; font-weight: 600; margin: 7px 0 3px; color: var(--ink); }
        .lt-two { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
        .lt-trow { display: grid; grid-template-columns: 1fr 86px 32px; gap: 6px; margin-bottom: 6px; }
        .lt-trow button { border: 0; border-radius: 8px; background: rgba(220, 38, 38, 0.1); color: #DC2626; font-weight: 800; cursor: pointer; }
        .lt-addt {
          width: 100%;
          margin-top: 4px;
          border: 1.5px dashed var(--navy-900);
          background: transparent;
          color: var(--navy-900);
          font: inherit;
          font-size: 0.85rem;
          font-weight: 700;
          border-radius: 9px;
          padding: 8px;
          cursor: pointer;
        }

        .lt-receipt {
          position: relative;
          background: #ffffff;
          width: 100%;
          max-width: 680px;
          aspect-ratio: 4 / 5;
          display: flex;
          flex-direction: column;
          margin: 0 auto;
          border-radius: 12px;
          box-shadow: 0 14px 36px rgba(11, 27, 54, 0.12);
          overflow: hidden;
          padding-bottom: 14px;
        }
        .lt-in { position: relative; z-index: 1; padding: 6px 28px 4px; flex: 1; display: flex; flex-direction: column; gap: 12px; }
        .lt-rh { display: flex; align-items: center; gap: 14px; padding: 12px 0 10px; border-bottom: 2px solid #0B1B36; }
        .lt-rh img { height: 46px; background: #0B1B36; padding: 6px 8px; border-radius: 10px; }
        .lt-rh h1 { margin: 0; font-size: 1.35rem; color: #0B1B36; }
        .lt-rh .tag { font-size: 0.74rem; color: #C5A000; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; }
        .lt-rh .ct { margin-top: 2px; font-size: 0.74rem; color: #475569; }
        .lt-title { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; }
        .lt-title h2 { margin: 0; font-size: 0.92rem; letter-spacing: 2px; background: #0B1B36; color: #F2CB05; padding: 6px 14px; border-radius: 6px; }
        .lt-meta { display: flex; gap: 18px; font-size: 0.82rem; }
        .lt-meta div { text-align: right; }
        .lt-meta small { display: block; font-size: 0.62rem; letter-spacing: 1px; color: #64748B; text-transform: uppercase; font-weight: 700; }
        .lt-cols { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
        .lt-box { border: 1px solid #E2E8F0; border-radius: 10px; padding: 10px 12px; background: #ffffff; }
        .lt-box h4 { margin: 0 0 6px; font-size: 0.66rem; letter-spacing: 1.2px; text-transform: uppercase; color: #0B1B36; display: flex; align-items: center; gap: 6px; }
        .lt-box h4::after { content: ""; flex: 1; height: 1px; background: #E2E8F0; }
        .lt-row { display: flex; justify-content: space-between; gap: 8px; padding: 3.5px 0; font-size: 0.84rem; border-bottom: 1px dashed #E2E8F0; }
        .lt-row:last-child { border-bottom: 0; }
        .lt-row span { color: #64748B; }
        .lt-gender { display: flex; gap: 12px; justify-content: flex-end; }
        .lt-gender i { font-style: normal; display: inline-flex; align-items: center; gap: 5px; font-weight: 600; }
        .lt-gender i::before { content: ""; width: 13px; height: 13px; border: 1.5px solid #0B1B36; border-radius: 3px; display: inline-block; }
        .lt-gender i.on::before { background: #0B1B36 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M3.5 8.5l3 3 6-7' fill='none' stroke='%23F2CB05' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center/11px no-repeat; }
        .lt-bc { display: flex; align-items: center; gap: 12px; margin-top: 8px; }
        .lt-bc svg { height: 42px; width: 150px; }
        .lt-bc small { display: block; font-size: 0.62rem; letter-spacing: 1px; color: #64748B; font-weight: 700; text-transform: uppercase; }
        .lt-bc b { font-size: 0.9rem; letter-spacing: 0.5px; color: #0B1B36; }

        .lt-tests table { width: 100%; border-collapse: collapse; font-size: 0.84rem; }
        .lt-tests th { text-align: left; font-size: 0.64rem; letter-spacing: 1px; text-transform: uppercase; color: #64748B; padding: 0 0 4px; background: transparent; border: none; }
        .lt-tests th:first-child, .lt-tests td:first-child { width: 38px; color: #64748B; }
        .lt-tests th:last-child, .lt-tests td:last-child { text-align: right; }
        .lt-tests td { padding: 4.5px 0; border-top: 1px dashed #E2E8F0; border-bottom: none; }
        .lt-tests td.n { font-weight: 600; color: #0F172A; }
        .lt-tests tr.sub td { border-top: 1.5px solid #0B1B36; font-weight: 600; padding-top: 6px; }
        .lt-tests tr.sub2 td { border-top: 0; font-weight: 600; padding: 2px 0; }
        .lt-tests tr.tot td { border-top: 1.5px solid #0B1B36; font-weight: 800; font-size: 0.94rem; padding-top: 6px; color: #0B1B36; }
        .lt-tests td.lbl { text-align: right; color: #64748B; padding-right: 12px; }

        .lt-info { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 10px; }
        .lt-info div { background: #F4F6FA; border-radius: 8px; padding: 8px 10px; }
        .lt-info small { display: block; font-size: 0.6rem; letter-spacing: 1px; color: #64748B; font-weight: 700; text-transform: uppercase; }
        .lt-info b { font-size: 0.84rem; color: #0B1B36; }

        .lt-pay2 { display: grid; grid-template-columns: 1fr 230px; gap: 12px; align-items: stretch; }
        .lt-note { font-size: 0.72rem; color: #64748B; align-self: center; }
        .lt-note b { color: #0B1B36; }
        .lt-sum { border-radius: 10px; padding: 12px 14px; display: flex; flex-direction: column; justify-content: center; gap: 5px; background: linear-gradient(150deg, #0B1B36, #061124); color: #fff; }
        .lt-sum div { display: flex; justify-content: space-between; font-size: 0.86rem; }
        .lt-sum .due { border-top: 1px solid rgba(255,255,255,0.28); padding-top: 6px; font-size: 1.02rem; font-weight: 800; color: #F2CB05; }
        .lt-sum .due.bad b { color: #FCA5A5; }

        .lt-ft { display: flex; justify-content: space-between; align-items: flex-end; margin-top: auto; padding-top: 8px; }
        .lt-sig { text-align: center; font-size: 0.74rem; color: #64748B; min-width: 155px; }
        .lt-sig div { border-top: 1.5px solid #0B1B36; padding-top: 4px; }
        .lt-bar { border-top: 1px solid #E2E8F0; padding-top: 7px; text-align: center; font-size: 0.7rem; color: #64748B; }
        .lt-stamp { display: inline-block; border: 2px solid #16A34A; color: #16A34A; font-weight: 800; letter-spacing: 2px; font-size: 0.76rem; padding: 1px 10px; border-radius: 6px; margin-left: 8px; }
        .lt-stamp.due { border-color: #DC2626; color: #DC2626; }

        @media (max-width: 1050px) { .lt-app { grid-template-columns: 1fr; } .lt-panel { position: static; max-height: none; } }
        @media (max-width: 640px) { .lt-cols, .lt-info, .lt-pay2 { grid-template-columns: 1fr; } .lt-in { padding: 0 18px; } }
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
          .lt-receipt, .lt-receipt * { visibility: visible !important; }
          .lt-receipt {
            position: fixed !important;
            left: 50% !important;
            top: 0 !important;
            transform: translateX(-50%) !important;
            width: 680px !important;
            max-width: 100% !important;
            max-height: 270mm !important;
            aspect-ratio: 4 / 5 !important;
            margin: 0 !important;
            padding-bottom: 10px !important;
            box-shadow: none !important;
            border: none !important;
            border-radius: 0 !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
            page-break-after: avoid !important;
            break-after: avoid !important;
          }
          * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
        }
      `}</style>

      {/* LEFT TEST FORM PANEL */}
      <aside className="lt-panel">
        <h2 style={{ fontSize: '1.05rem', color: 'var(--navy-900)' }}>Test Receipt Details</h2>
        <p style={{ fontSize: '0.82rem', color: 'var(--ink-soft)', margin: '4px 0 8px' }}>
          Edit fields below to update the Lab Test Receipt live.
        </p>

        <h3>Hospital / Diagnostic Centre</h3>
        <label>Name</label>
        <input className="input" value={form.hospitalName} onChange={(e) => setForm({ ...form, hospitalName: e.target.value })} />
        <label>Tagline</label>
        <input className="input" value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} />
        <label>Address &amp; Phone</label>
        <input className="input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />

        <h3>Invoice</h3>
        <div className="lt-two">
          <div><label>Invoice No.</label><input className="input" value={form.invoiceNo} onChange={(e) => setForm({ ...form, invoiceNo: e.target.value })} /></div>
          <div><label>Sample ID</label><input className="input" value={form.sampleId} onChange={(e) => setForm({ ...form, sampleId: e.target.value })} /></div>
        </div>
        <div className="lt-two">
          <div><label>Date</label><input className="input" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
          <div><label>Time</label><input className="input" type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} /></div>
        </div>

        <h3>Patient</h3>
        <label>Patient Name</label>
        <input className="input" value={form.patientName} onChange={(e) => setForm({ ...form, patientName: e.target.value })} />
        <div className="lt-two">
          <div><label>Age</label><input className="input" type="number" min={0} value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} /></div>
          <div>
            <label>Gender</label>
            <select className="input" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value as 'Male' | 'Female' })}>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
            </select>
          </div>
        </div>
        <label>Phone</label>
        <input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        <label>Referred By (Doctor)</label>
        <input className="input" value={form.referredBy} onChange={(e) => setForm({ ...form, referredBy: e.target.value })} />

        <h3>Tests (Name &amp; Price ৳)</h3>
        {tests.map((t, idx) => (
          <div key={idx} className="lt-trow">
            <input
              className="input"
              placeholder="Test name"
              value={t.name}
              onChange={(e) => {
                const next = [...tests];
                next[idx].name = e.target.value;
                setTests(next);
              }}
            />
            <input
              className="input"
              type="number"
              min={0}
              value={t.price}
              onChange={(e) => {
                const next = [...tests];
                next[idx].price = Number(e.target.value) || 0;
                setTests(next);
              }}
            />
            <button
              type="button"
              aria-label="Remove test"
              onClick={() => setTests(tests.filter((_, i) => i !== idx))}
            >
              ×
            </button>
          </div>
        ))}
        <button type="button" className="lt-addt" onClick={() => setTests([...tests, { name: '', price: 0 }])}>
          + Add Test
        </button>

        <h3>Report Delivery</h3>
        <div className="lt-two">
          <div><label>Date</label><input className="input" type="date" value={form.deliveryDate} onChange={(e) => setForm({ ...form, deliveryDate: e.target.value })} /></div>
          <div><label>Time</label><input className="input" type="time" value={form.deliveryTime} onChange={(e) => setForm({ ...form, deliveryTime: e.target.value })} /></div>
        </div>

        <h3>Payment (৳)</h3>
        <div className="lt-two">
          <div><label>Discount</label><input className="input" type="number" min={0} value={form.discount} onChange={(e) => setForm({ ...form, discount: Number(e.target.value) })} /></div>
          <div><label>Paid Amount</label><input className="input" type="number" min={0} value={form.paidAmount} onChange={(e) => setForm({ ...form, paidAmount: Number(e.target.value) })} /></div>
        </div>
        <label>Payment Method</label>
        <select className="input" value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}>
          <option value="Cash">Cash</option>
          <option value="bKash">bKash</option>
          <option value="Nagad">Nagad</option>
          <option value="Card">Card</option>
        </select>

        <div style={{ display: 'grid', gap: '8px', marginTop: '16px' }}>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button type="button" onClick={() => window.print()} className="btn btn-primary" style={{ flex: 1 }}>Print / Save PDF</button>
            <button type="button" onClick={() => { setForm(createInitialState()); setTests(DEFAULT_TESTS.map((t) => ({ ...t }))); }} className="btn btn-ghost">Reset</button>
          </div>
          {(role === 'admin' || role === 'staff') && (
            <button type="button" onClick={handleSaveToDb} disabled={saving} className="btn btn-gold" style={{ width: '100%' }}>
              {saving ? 'Saving Invoice...' : 'Save Lab Invoice to Database'}
            </button>
          )}
        </div>
      </aside>

      {/* RIGHT LIVE LAB TEST RECEIPT */}
      <article className="lt-receipt">
        <div className="lt-in">
          <header className="lt-rh">
            <img src={logoImg} alt="Abraham Healthcare Logo" />
            <div>
              <h1>{form.hospitalName}</h1>
              <div className="tag">{form.tagline}</div>
              <div className="ct">{form.address}</div>
            </div>
          </header>

          <div className="lt-title">
            <h2>LAB TEST RECEIPT</h2>
            <div className="lt-meta">
              <div><small>Invoice No.</small><b>{form.invoiceNo}</b></div>
              <div><small>Date</small><b>{formatNiceDate(form.date)}</b></div>
              <div><small>Time</small><b>{format12h(form.time)}</b></div>
            </div>
          </div>

          <div className="lt-cols">
            <div className="lt-box">
              <h4>Patient</h4>
              <div className="lt-row"><span>Name</span><b>{form.patientName}</b></div>
              <div className="lt-row"><span>Age</span><b>{form.age} years</b></div>
              <div className="lt-row">
                <span>Gender</span>
                <div className="lt-gender">
                  <i className={form.gender === 'Male' ? 'on' : ''}>Male</i>
                  <i className={form.gender === 'Female' ? 'on' : ''}>Female</i>
                </div>
              </div>
              <div className="lt-row"><span>Phone</span><b>{form.phone}</b></div>
            </div>

            <div className="lt-box">
              <h4>Sample</h4>
              <div className="lt-row"><span>Referred By</span><b>{form.referredBy}</b></div>
              <div className="lt-bc">
                <svg viewBox="0 0 170 46" preserveAspectRatio="none" aria-hidden="true">
                  {barcodeBars.map((b, idx) => (
                    <rect key={idx} x={b.x} y={0} width={b.w} height={46} fill="#0B1B36" />
                  ))}
                </svg>
                <div><small>Sample ID</small><b>{form.sampleId}</b></div>
              </div>
            </div>
          </div>

          <div className="lt-box lt-tests">
            <h4>Tests Ordered</h4>
            <table>
              <thead><tr><th>SL</th><th>Test Name</th><th>Amount</th></tr></thead>
              <tbody>
                {tests.map((t, i) => (
                  <tr key={i}>
                    <td>{i + 1}</td>
                    <td className="n">{t.name || '—'}</td>
                    <td>{tk(t.price)}</td>
                  </tr>
                ))}
                <tr className="sub"><td /><td className="lbl">Subtotal</td><td>{tk(subtotal)}</td></tr>
                <tr className="sub2"><td /><td className="lbl">Discount</td><td>- {tk(discount)}</td></tr>
                <tr className="tot"><td /><td className="lbl">Total Amount</td><td>{tk(total)}</td></tr>
              </tbody>
            </table>
          </div>

          <div className="lt-info">
            <div><small>Sample Collected</small><b>{formatNiceDate(form.date)}, {format12h(form.time)}</b></div>
            <div><small>Report Delivery</small><b>{formatNiceDate(form.deliveryDate)}, {format12h(form.deliveryTime)}</b></div>
            <div><small>Payment Method</small><b>{form.paymentMethod}</b></div>
          </div>

          <div className="lt-pay2">
            <div className="lt-note">
              <b>Please note:</b> Bring this receipt to collect your report. For fasting tests, do not eat for 8 to 10 hours before sample collection. Fees paid are not refundable after sample collection.
            </div>
            <div className="lt-sum">
              <div><span>Total Amount</span><b>{tk(total)}</b></div>
              <div><span>Paid Amount</span><b>{tk(paid)}</b></div>
              <div className={`due ${due > 0 ? 'bad' : ''}`}><span>Due Amount</span><b>{tk(due)}</b></div>
            </div>
          </div>

          <div className="lt-ft">
            <div />
            <div className="lt-sig"><div>Authorised Signature</div></div>
          </div>

          <div className="lt-bar">
            This is a computer generated receipt &middot; {form.hospitalName}
            <span className={`lt-stamp ${due > 0 ? 'due' : ''}`}>{due > 0 ? 'DUE' : 'PAID'}</span>
          </div>
        </div>
      </article>
    </div>
  );
};
