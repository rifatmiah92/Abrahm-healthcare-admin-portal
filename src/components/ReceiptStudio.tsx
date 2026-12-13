import React, { useEffect, useState } from 'react';
import logoImg from '../assets/logo1.png';
import { Appointment } from '../services/api';

interface ReceiptStudioProps {
  initialAppointment?: Appointment | null;
}

interface ReceiptFormState {
  hospitalName: string;
  tagline: string;
  address: string;
  receiptNo: string;
  serialNo: string;
  date: string;
  time: string;
  doctorName: string;
  department: string;
  patientName: string;
  age: string;
  gender: 'Male' | 'Female';
  phone: string;
  symptoms: string;
  consultationFee: number;
  registrationFee: number;
  paidAmount: number;
}

const getTodayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const defaultState = (): ReceiptFormState => ({
  hospitalName: 'Abraham Healthcare',
  tagline: 'Smart Hospital & Diagnostic Center',
  address: 'Plot 14, Block C, Gulshan-2, Dhaka 1212  |  +880 999 123 456',
  receiptNo: `AR-${Math.floor(100000 + Math.random() * 900000)}`,
  serialNo: '07',
  date: getTodayIso(),
  time: '10:30',
  doctorName: 'Dr. Farhan Ahmed',
  department: 'Cardiology Specialist',
  patientName: 'Mohammad Rahim',
  age: '34',
  gender: 'Male',
  phone: '01712345678',
  symptoms: 'Chest discomfort, Routine checkup',
  consultationFee: 1500,
  registrationFee: 200,
  paidAmount: 1700
});

const formatNiceDate = (iso: string) => {
  const p = iso.split('-');
  if (p.length !== 3) return iso;
  const m = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${p[2]} ${m[parseInt(p[1], 10) - 1] || p[1]} ${p[0]}`;
};

const format12hTime = (t: string) => {
  if (!t || !t.includes(':')) return t;
  const [hStr, mStr] = t.split(':');
  const hNum = parseInt(hStr, 10);
  if (Number.isNaN(hNum)) return t;
  const ap = hNum >= 12 ? 'PM' : 'AM';
  const h12 = hNum % 12 || 12;
  return `${h12}:${mStr} ${ap}`;
};

const tk = (n: number) => `৳ ${(Number(n) || 0).toLocaleString('en-US')}`;

export const ReceiptStudio: React.FC<ReceiptStudioProps> = ({ initialAppointment }) => {
  const [form, setForm] = useState<ReceiptFormState>(defaultState);

  useEffect(() => {
    if (initialAppointment) {
      setForm((prev) => ({
        ...prev,
        receiptNo: initialAppointment.id,
        serialNo: String(initialAppointment.serialNo).padStart(2, '0'),
        date: initialAppointment.date || getTodayIso(),
        time: initialAppointment.time || '10:30',
        doctorName: initialAppointment.doctorName,
        department: initialAppointment.department,
        patientName: initialAppointment.patientName,
        age: initialAppointment.patientAge || prev.age,
        gender: initialAppointment.patientGender === 'Female' ? 'Female' : 'Male',
        phone: initialAppointment.phone,
        symptoms: initialAppointment.notes || 'General Consultation'
      }));
    }
  }, [initialAppointment]);

  const totalAmount = (Number(form.consultationFee) || 0) + (Number(form.registrationFee) || 0);
  const paidAmount = Math.min(Number(form.paidAmount) || 0, totalAmount);
  const dueAmount = totalAmount - paidAmount;
  const symptomChips = form.symptoms
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <div className="rs-app">
      <style>{`
        .rs-app { display: grid; grid-template-columns: 320px 1fr; gap: 24px; align-items: start; }
        .rs-panel {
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
        .rs-panel h3 {
          margin: 16px 0 8px;
          font-size: 0.72rem;
          letter-spacing: 1.2px;
          text-transform: uppercase;
          color: var(--navy-900);
          border-bottom: 1px solid var(--line);
          padding-bottom: 4px;
        }
        .rs-panel label { display: block; font-size: 0.76rem; font-weight: 600; margin: 8px 0 3px; color: var(--ink); }
        .rs-two { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
        .rs-receipt {
          position: relative;
          background: #ffffff;
          width: 100%;
          max-width: 680px;
          aspect-ratio: 4 / 5;
          display: flex;
          flex-direction: column;
          margin: 0 auto;
          border-radius: 10px;
          box-shadow: 0 14px 36px rgba(11, 27, 54, 0.12);
          border: none;
          overflow: hidden;
          padding-bottom: 16px;
        }
        .rs-in { position: relative; z-index: 1; padding: 6px 30px 4px; flex: 1; display: flex; flex-direction: column; gap: 16px; }
        .rs-rh { display: flex; align-items: center; gap: 14px; padding: 14px 0 12px; border-bottom: 2px solid #0B1B36; }
        .rs-rh img { height: 44px; background: #0B1B36; padding: 5px 7px; border-radius: 8px; }
        .rs-rh h1 { margin: 0; font-size: 1.3rem; color: #0B1B36; }
        .rs-rh .tag { font-size: 0.72rem; color: #C5A000; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; }
        .rs-rh .ct { margin-top: 2px; font-size: 0.72rem; color: #475569; }
        .rs-title { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; margin: 4px 0 2px; }
        .rs-title h2 { margin: 0; font-size: 0.9rem; letter-spacing: 1.8px; background: #0B1B36; color: #F2CB05; padding: 6px 14px; border-radius: 6px; }
        .rs-meta { display: flex; gap: 16px; font-size: 0.82rem; }
        .rs-meta div { text-align: right; }
        .rs-meta small { display: block; font-size: 0.62rem; letter-spacing: 1px; color: #64748B; text-transform: uppercase; font-weight: 700; }
        .rs-cols { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
        .rs-box { border: 1px solid #E2E8F0; border-radius: 10px; padding: 13px 15px; background: #ffffff; }
        .rs-box h4 { margin: 0 0 8px; font-size: 0.68rem; letter-spacing: 1.2px; text-transform: uppercase; color: #0B1B36; display: flex; align-items: center; gap: 6px; }
        .rs-box h4::after { content: ""; flex: 1; height: 1px; background: #E2E8F0; }
        .rs-row { display: flex; justify-content: space-between; gap: 10px; padding: 5px 0; font-size: 0.86rem; border-bottom: 1px dashed #E2E8F0; }
        .rs-row:last-child { border-bottom: 0; }
        .rs-row span { color: #64748B; }
        .rs-gender { display: flex; gap: 12px; justify-content: flex-end; }
        .rs-gender i { font-style: normal; display: inline-flex; align-items: center; gap: 5px; font-weight: 600; }
        .rs-gender i::before { content: ""; width: 13px; height: 13px; border: 1.5px solid #0B1B36; border-radius: 3px; display: inline-block; }
        .rs-gender i.on::before { background: #0B1B36 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M3.5 8.5l3 3 6-7' fill='none' stroke='%23F2CB05' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center/11px no-repeat; }
        .rs-dr { font-size: 1rem; font-weight: 800; color: #0B1B36; }
        .rs-dr small { display: block; font-size: 0.78rem; font-weight: 600; color: #C5A000; }
        .rs-when { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 10px; }
        .rs-when div { background: #F4F6FA; border-radius: 8px; padding: 7px 10px; }
        .rs-when small { display: block; font-size: 0.62rem; letter-spacing: 1px; color: #64748B; font-weight: 700; text-transform: uppercase; }
        .rs-sym { margin-top: 0; }
        .rs-chips { display: flex; flex-wrap: wrap; gap: 7px; }
        .rs-chips span { background: rgba(242, 203, 5, 0.14); color: #0B1B36; font-weight: 600; font-size: 0.82rem; border-radius: 999px; padding: 4px 12px; }
        .rs-pay { margin-top: 0; display: grid; grid-template-columns: 1fr 235px; gap: 14px; align-items: stretch; }
        .rs-pay table { width: 100%; border-collapse: collapse; font-size: 0.86rem; }
        .rs-pay th { text-align: left; font-size: 0.66rem; letter-spacing: 1px; text-transform: uppercase; color: #64748B; padding: 0 0 5px; background: transparent; border: none; }
        .rs-pay th:last-child, .rs-pay td:last-child { text-align: right; }
        .rs-pay td { padding: 6px 0; border-top: 1px dashed #E2E8F0; border-bottom: none; }
        .rs-pay tr.tot td { border-top: 1.5px solid #0B1B36; font-weight: 800; font-size: 0.94rem; padding-top: 8px; color: #0B1B36; }
        .rs-sum { border-radius: 10px; padding: 14px 16px; display: flex; flex-direction: column; justify-content: center; gap: 7px; background: linear-gradient(150deg, #0B1B36, #061124); color: #fff; }
        .rs-sum div { display: flex; justify-content: space-between; font-size: 0.85rem; }
        .rs-sum .due { border-top: 1px solid rgba(255,255,255,0.28); padding-top: 5px; font-size: 1rem; font-weight: 800; color: #F2CB05; }
        .rs-sum .due.bad b { color: #FCA5A5; }
        .rs-ft { display: flex; justify-content: space-between; align-items: flex-end; gap: 14px; margin-top: auto; padding-top: 14px; }
        .rs-note { font-size: 0.72rem; color: #64748B; max-width: 420px; }
        .rs-sig { text-align: center; font-size: 0.72rem; color: #64748B; min-width: 150px; }
        .rs-sig div { border-top: 1.5px solid #0B1B36; padding-top: 3px; }
        .rs-bar { margin-top: 4px; border-top: 1px solid #E2E8F0; padding-top: 8px; text-align: center; font-size: 0.7rem; color: #64748B; }
        .rs-stamp { display: inline-block; border: 2px solid #16A34A; color: #16A34A; font-weight: 800; letter-spacing: 2px; font-size: 0.78rem; padding: 1px 10px; border-radius: 6px; margin-left: 8px; }
        .rs-stamp.due { border-color: #DC2626; color: #DC2626; }
        @media (max-width: 1050px) { .rs-app { grid-template-columns: 1fr; } .rs-panel { position: static; max-height: none; } }
        @media (max-width: 640px) { .rs-cols, .rs-pay { grid-template-columns: 1fr; } .rs-in { padding: 0 18px; } }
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
          .rs-receipt, .rs-receipt * { visibility: visible !important; }
          .rs-receipt {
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

      {/* LEFT LIVE EDITOR PANEL */}
      <aside className="rs-panel">
        <h2 style={{ fontSize: '1.05rem', color: 'var(--navy-900)' }}>Receipt Details</h2>
        <p style={{ fontSize: '0.82rem', color: 'var(--ink-soft)', margin: '4px 0 10px' }}>
          Edit fields below to update the receipt live. Click Print to save as PDF.
        </p>

        <h3>Hospital</h3>
        <label>Hospital Name</label>
        <input className="input" value={form.hospitalName} onChange={(e) => setForm({ ...form, hospitalName: e.target.value })} />
        <label>Tagline</label>
        <input className="input" value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} />
        <label>Address &amp; Phone</label>
        <input className="input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />

        <h3>Appointment</h3>
        <div className="rs-two">
          <div><label>Receipt No.</label><input className="input" value={form.receiptNo} onChange={(e) => setForm({ ...form, receiptNo: e.target.value })} /></div>
          <div><label>Serial No.</label><input className="input" value={form.serialNo} onChange={(e) => setForm({ ...form, serialNo: e.target.value })} /></div>
        </div>
        <div className="rs-two">
          <div><label>Date</label><input className="input" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
          <div><label>Time</label><input className="input" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} /></div>
        </div>
        <label>Doctor Name</label>
        <input className="input" value={form.doctorName} onChange={(e) => setForm({ ...form, doctorName: e.target.value })} />
        <label>Department</label>
        <input className="input" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} />

        <h3>Patient</h3>
        <label>Patient Name</label>
        <input className="input" value={form.patientName} onChange={(e) => setForm({ ...form, patientName: e.target.value })} />
        <div className="rs-two">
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
        <label>Symptoms (comma separated)</label>
        <textarea className="input" rows={2} value={form.symptoms} onChange={(e) => setForm({ ...form, symptoms: e.target.value })} />

        <h3>Payment (৳)</h3>
        <div className="rs-two">
          <div><label>Consultation Fee</label><input className="input" type="number" min={0} value={form.consultationFee} onChange={(e) => setForm({ ...form, consultationFee: Number(e.target.value) })} /></div>
          <div><label>Registration Fee</label><input className="input" type="number" min={0} value={form.registrationFee} onChange={(e) => setForm({ ...form, registrationFee: Number(e.target.value) })} /></div>
        </div>
        <label>Paid Amount</label>
        <input className="input" type="number" min={0} value={form.paidAmount} onChange={(e) => setForm({ ...form, paidAmount: Number(e.target.value) })} />

        <div style={{ display: 'flex', gap: '10px', marginTop: '16px' }}>
          <button type="button" onClick={() => window.print()} className="btn btn-primary" style={{ flex: 1 }}>Print / Save PDF</button>
          <button type="button" onClick={() => setForm(defaultState())} className="btn btn-ghost" style={{ flex: 1 }}>Reset</button>
        </div>
      </aside>

      {/* RIGHT LIVE A4 RECEIPT PREVIEW */}
      <article className="rs-receipt">
        <div className="rs-in">
          <header className="rs-rh">
            <img src={logoImg} alt="Abraham Healthcare Logo" />
            <div>
              <h1>{form.hospitalName}</h1>
              <div className="tag">{form.tagline}</div>
              <div className="ct">{form.address}</div>
            </div>
          </header>

          <div className="rs-title">
            <h2>APPOINTMENT RECEIPT</h2>
            <div className="rs-meta">
              <div><small>Receipt No.</small><b>{form.receiptNo}</b></div>
              <div><small>Serial</small><b>#{form.serialNo}</b></div>
              <div><small>Date</small><b>{formatNiceDate(form.date)}</b></div>
            </div>
          </div>

          <section className="rs-cols">
            <div className="rs-box">
              <h4>Patient</h4>
              <div className="rs-row"><span>Name</span><b>{form.patientName}</b></div>
              <div className="rs-row"><span>Age</span><b>{form.age} years</b></div>
              <div className="rs-row">
                <span>Gender</span>
                <div className="rs-gender">
                  <i className={form.gender === 'Male' ? 'on' : ''}>Male</i>
                  <i className={form.gender === 'Female' ? 'on' : ''}>Female</i>
                </div>
              </div>
              <div className="rs-row"><span>Phone</span><b>{form.phone}</b></div>
            </div>

            <div className="rs-box">
              <h4>Doctor</h4>
              <div className="rs-dr">
                <span>{form.doctorName}</span>
                <small>{form.department}</small>
              </div>
              <div className="rs-when">
                <div><small>Date</small><b>{formatNiceDate(form.date)}</b></div>
                <div><small>Time</small><b>{format12hTime(form.time)}</b></div>
              </div>
            </div>
          </section>

          <section className="rs-box rs-sym">
            <h4>Symptoms</h4>
            <div className="rs-chips">
              {(symptomChips.length ? symptomChips : ['None noted']).map((s, i) => (
                <span key={i}>{s}</span>
              ))}
            </div>
          </section>

          <section className="rs-pay">
            <div className="rs-box">
              <h4>Payment Details</h4>
              <table>
                <thead><tr><th>Description</th><th>Amount</th></tr></thead>
                <tbody>
                  <tr><td>Consultation Fee</td><td>{tk(form.consultationFee)}</td></tr>
                  <tr><td>Registration Fee</td><td>{tk(form.registrationFee)}</td></tr>
                  <tr className="tot"><td>Total Amount</td><td>{tk(totalAmount)}</td></tr>
                </tbody>
              </table>
            </div>

            <div className="rs-sum">
              <div><span>Total Amount</span><b>{tk(totalAmount)}</b></div>
              <div><span>Paid Amount</span><b>{tk(paidAmount)}</b></div>
              <div className={`due ${dueAmount > 0 ? 'bad' : ''}`}><span>Due Amount</span><b>{tk(dueAmount)}</b></div>
            </div>
          </section>

          <div className="rs-ft">
            <div className="rs-note">
              <b>Please note:</b> Bring this receipt on the day of your appointment. Arrive 15 minutes early. Fees paid are not refundable after consultation.
            </div>
            <div className="rs-sig"><div>Authorised Signature</div></div>
          </div>

          <div className="rs-bar">
            This is a computer generated receipt &middot; {form.hospitalName}
            <span className={`rs-stamp ${dueAmount > 0 ? 'due' : ''}`}>{dueAmount > 0 ? 'DUE' : 'PAID'}</span>
          </div>
        </div>
      </article>
    </div>
  );
};
