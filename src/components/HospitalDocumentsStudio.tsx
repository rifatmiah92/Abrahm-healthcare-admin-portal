import React, { useEffect, useState } from 'react';
import { Appointment, Doctor, ReportItem, staffApi } from '../services/api';
import logoImg from '../assets/logo1.png';

export type DocKey = 'rx' | 'apt' | 'lab' | 'inv' | 'dis' | 'med' | 'ref' | 'idc' | 'ph';

function seededRng(seed: string) {
  let s = 0;
  for (let i = 0; i < seed.length; i++) {
    s = (s * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function QrSvg({ seed, size }: { seed: string; size: number }) {
  const rnd = seededRng(seed);
  const cells: { x: number; y: number }[] = [];
  for (let y = 0; y < 21; y++) {
    for (let x = 0; x < 21; x++) {
      const inFinder = (x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12);
      if (!inFinder && rnd() > 0.52) cells.push({ x, y });
    }
  }
  const finder = (x: number, y: number) => (
    <g key={`f-${x}-${y}`}>
      <rect x={x} y={y} width={7} height={7} fill="#0B1B36" />
      <rect x={x + 1} y={y + 1} width={5} height={5} fill="#fff" />
      <rect x={x + 2} y={y + 2} width={3} height={3} fill="#0B1B36" />
    </g>
  );
  return (
    <svg viewBox="0 0 21 21" width={size} height={size} role="img" aria-label={`QR ${seed}`} shapeRendering="crispEdges">
      <rect width={21} height={21} fill="#fff" />
      {cells.map((c, i) => (
        <rect key={i} x={c.x} y={c.y} width={1} height={1} fill="#0B1B36" />
      ))}
      {finder(0, 0)}
      {finder(14, 0)}
      {finder(0, 14)}
    </svg>
  );
}

function BarcodeSvg({ seed, width, height }: { seed: string; width: number; height: number }) {
  const rnd = seededRng(seed);
  const bars: { x: number; w: number }[] = [];
  let x = 0;
  while (x < width - 4) {
    const b = 1 + Math.floor(rnd() * 3);
    if (rnd() > 0.4) bars.push({ x, w: b });
    x += b + 1;
  }
  return (
    <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} fill="#0B1B36" aria-hidden="true">
      {bars.map((b, i) => (
        <rect key={i} x={b.x} y={0} width={b.w} height={height} />
      ))}
    </svg>
  );
}

const DOC_META: { key: DocKey; label: string; desc: string; cls?: 'sm' | 'th' | 'id' }[] = [
  { key: 'rx', label: 'Prescription', desc: 'Doctor to patient · A4' },
  { key: 'apt', label: 'Appointment receipt', desc: 'Patient copy with token stub · compact', cls: 'sm' },
  { key: 'lab', label: 'Lab report', desc: 'Pathology and laboratory · A4' },
  { key: 'inv', label: 'Invoice', desc: 'Billing and accounts · A4' },
  { key: 'dis', label: 'Discharge summary', desc: 'Inpatient record · A4' },
  { key: 'med', label: 'Medical certificate', desc: 'Rest and fitness · A4' },
  { key: 'ref', label: 'Referral letter', desc: 'Doctor to specialist · A4' },
  { key: 'idc', label: 'Patient ID card', desc: 'Front and back · card size', cls: 'id' },
  { key: 'ph', label: 'Pharmacy bill', desc: 'Hospital pharmacy · receipt roll', cls: 'th' }
];

function taka(n: number) {
  return '৳ ' + n.toLocaleString('en-IN');
}

export const HospitalDocumentsStudio: React.FC<{
  appointments?: Appointment[];
  reports?: ReportItem[];
  doctors?: Doctor[];
}> = ({ appointments = [], reports = [], doctors = [] }) => {
  const [activeKey, setActiveKey] = useState<DocKey>('apt');
  const [selectedAptIdx, setSelectedAptIdx] = useState<number>(0);
  const [popupOpen, setPopupOpen] = useState(false);
  const [hospital, setHospital] = useState({
    name: 'Abraham Healthcare',
    address: 'House 24, Road 7, Dhanmondi, Dhaka-1209',
    phone: '+880 1700-000000',
    email: 'admin@abrahamhealthcare.com',
    emergencyPhone: '16000'
  });

  useEffect(() => {
    staffApi.getSettings().then((data) => {
      if (data?.profile) {
        setHospital((prev) => ({ ...prev, ...data.profile }));
      }
    });
  }, []);

  const current = DOC_META.find((d) => d.key === activeKey) || DOC_META[0];
  const activeApt = appointments[selectedAptIdx];
  const activeRep = reports[0];
  const activeDoc = doctors.find((d) => activeApt && d.name === activeApt.doctorName) || doctors[0];

  const P = {
    n: activeApt?.patientName || 'Md. Abdul Karim',
    id: activeApt?.id || 'P-1042',
    ag: activeApt?.patientAge ? `${activeApt.patientAge} yrs` : '58 yrs',
    sx: activeApt?.patientGender || 'Male',
    bg: 'B+',
    ph: activeApt?.phone || '01711-555123',
    al: 'Penicillin',
    dob: '04 Mar 1968'
  };

  const docName = activeApt?.doctorName || activeDoc?.name || 'Dr. Farhan Ahmed';
  const docDept = activeApt?.department || activeDoc?.dept || 'Medicine';
  const docDeg = activeDoc?.degrees || 'MBBS, FCPS (Medicine), MD (Cardiology)';
  const docChamber = activeDoc?.chamber || 'OPD Room 204, Ground floor';
  const docFee = activeDoc?.fee || '৳ 1,200';
  const serialNum = activeApt ? String(activeApt.serialNo).padStart(2, '0') : '03';
  const aptDate = activeApt?.date || 'Sun, 27 Dec 2026';
  const aptTime = activeApt?.time || '09:40 am';
  const aptId = activeApt?.id || 'APT-261227-0457';

  const Letterhead = ({ right }: { right: React.ReactNode }) => (
    <div className="hd-lh">
      <div className="hd-brand">
        <img src={logoImg} alt={hospital.name} style={{ height: '46px', background: '#0B1B36', padding: '6px 8px', borderRadius: '10px' }} />
        <div>
          <h2>{hospital.name}</h2>
          <small>
            {hospital.address}
            <br />
            Appointment: {hospital.phone} · {hospital.email}
          </small>
        </div>
      </div>
      <div className="hd-rt">{right}</div>
    </div>
  );

  const PatientBar = ({ extra }: { extra?: React.ReactNode }) => (
    <div className="hd-ig">
      <div><small>Patient</small><b>{P.n}</b></div>
      <div><small>Age / sex</small><b>{P.ag} / {P.sx}</b></div>
      <div><small>Patient ID</small><b>{P.id}</b></div>
      {extra || <div><small>Date</small><b>13 Dec 2026</b></div>}
    </div>
  );

  const SigBlock = ({
    a,
    b,
    leftNote
  }: {
    a: [string, string];
    b?: [string, string];
    leftNote?: string;
  }) => (
    <div className="hd-sg">
      <div style={{ fontSize: '12px', color: '#5f6f85' }}>{leftNote || ''}</div>
      <div style={{ display: 'flex', gap: '30px', flexWrap: 'wrap' }}>
        <div className="s">
          <i>{a[0]}</i>
          <span>{a[1]}</span>
        </div>
        {b && (
          <div className="s">
            <i>{b[0]}</i>
            <span>{b[1]}</span>
          </div>
        )}
      </div>
    </div>
  );

  const Footer = () => (
    <div className="hd-ft">
      <span>Computer-generated official document · {hospital.name}</span>
      <span>Emergency: {hospital.emergencyPhone}</span>
    </div>
  );

  return (
    <div>
      <style>{`
        .hd-pick { background: #fff; border: 1px solid #E2E8F0; border-radius: 16px; padding: 16px 18px; margin-bottom: 16px; }
        .hd-pick h2 { font-size: 12px; color: #64748B; text-transform: uppercase; letter-spacing: 0.06em; margin: 0 0 10px; }
        .hd-bs { display: flex; flex-wrap: wrap; gap: 8px; }
        .hd-bs button { font: inherit; font-weight: 600; font-size: 13px; padding: 8px 15px; border-radius: 999px; border: 1px solid #CBD5E1; background: #fff; color: #0B1B36; cursor: pointer; }
        .hd-bs button.on { background: #0B1B36; color: #F2CB05; border-color: #0B1B36; }
        .hd-info { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 14px; }
        .hd-paper { background: #fff; max-width: 794px; min-height: 980px; margin: 0 auto; box-shadow: 0 6px 28px rgba(11,27,54,0.16); display: flex; flex-direction: column; overflow: hidden; color: #0F172A; font-size: 13.5px; line-height: 1.48; border: 1px solid #D3DCE8; }
        .hd-paper.sm { max-width: 560px; min-height: 0; }
        .hd-paper.th { max-width: 330px; min-height: 0; font-family: "Courier New", monospace; font-size: 12.5px; padding: 18px 16px; line-height: 1.45; }
        .hd-paper.id { background: none; box-shadow: none; border: 0; min-height: 0; max-width: 760px; flex-direction: row; flex-wrap: wrap; gap: 22px; justify-content: center; padding: 20px 0; }
        .hd-lh { display: flex; justify-content: space-between; gap: 18px; padding: 20px 28px 14px; border-bottom: 4px solid #0B1B36; position: relative; }
        .hd-lh::after { content: ""; position: absolute; left: 0; right: 0; bottom: -7px; height: 3px; background: #F2CB05; }
        .hd-brand { display: flex; gap: 12px; align-items: center; }
        .hd-brand h2 { font-size: 20px; color: #0B1B36; margin: 0; line-height: 1.15; }
        .hd-brand small { display: block; color: #5f6f85; font-size: 11.5px; }
        .hd-rt { text-align: right; font-size: 12px; color: #5f6f85; }
        .hd-rt b { display: block; font-size: 15px; color: #0B1B36; }
        .hd-ttl { margin-top: 7px; background: #0B1B36; color: #F2CB05; padding: 6px 28px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; font-size: 12px; display: flex; justify-content: space-between; }
        .hd-ig { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px 14px; padding: 10px 28px; background: #F4F7FB; border-bottom: 1px solid #D3DCE8; }
        .hd-ig.c3 { grid-template-columns: repeat(3, 1fr); }
        .hd-ig small { display: block; color: #5f6f85; font-size: 10.5px; }
        .hd-ig b { font-size: 13.5px; color: #0B1B36; }
        .hd-bd { padding: 16px 28px; flex: 1; }
        .hd-bd h3 { font-size: 11.5px; color: #0B1B36; text-transform: uppercase; letter-spacing: 0.06em; margin: 14px 0 6px; }
        .hd-bd h3:first-child { margin-top: 0; }
        .hd-t { width: 100%; border-collapse: collapse; font-size: 13px; }
        .hd-t th { background: #0B1B36; color: #fff; text-align: left; padding: 7px 10px; font-weight: 600; font-size: 12px; }
        .hd-t td { padding: 7px 10px; border-bottom: 1px solid #D3DCE8; }
        .hd-t td.n, .hd-t th.n { text-align: right; font-variant-numeric: tabular-nums; }
        .hd-t tr.tot td { font-weight: 700; border-top: 2px solid #0B1B36; border-bottom: 0; }
        .hd-fl { display: inline-block; padding: 1px 9px; border-radius: 999px; font-size: 11.5px; font-weight: 700; }
        .hd-fl.h { background: #f9e2df; color: #a8281f; }
        .hd-fl.n { background: #dff1e6; color: #1d7a45; }
        .hd-sg { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; padding: 6px 28px 14px; margin-top: 8px; flex-wrap: wrap; }
        .hd-sg .s { min-width: 185px; text-align: center; font-size: 12px; }
        .hd-sg .s i { display: block; font-family: "Brush Script MT", "Segoe Script", cursive; font-style: normal; font-size: 25px; color: #0B1B36; margin-bottom: -4px; }
        .hd-sg .s span { display: block; border-top: 1px solid #0B1B36; padding-top: 3px; }
        .hd-ft { padding: 8px 28px; border-top: 1px solid #D3DCE8; background: #F4F7FB; font-size: 11px; color: #5f6f85; display: flex; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
        .hd-rxb { display: grid; grid-template-columns: 215px 1fr; flex: 1; }
        .hd-rxl { border-right: 1px solid #D3DCE8; padding: 14px 16px 14px 28px; font-size: 12.5px; }
        .hd-rxl h3 { font-size: 11.5px; color: #0B1B36; text-transform: uppercase; margin: 12px 0 4px; }
        .hd-rxl h3:first-child { margin-top: 0; }
        .hd-rxl ul { padding-left: 16px; margin: 0; }
        .hd-rxr { padding: 14px 28px 14px 20px; }
        .hd-idcard { width: 340px; height: 215px; border-radius: 16px; position: relative; overflow: hidden; box-shadow: 0 10px 26px rgba(11,27,54,0.28); flex: none; }
        .hd-idcard.f { background: linear-gradient(135deg, #071327, #0B1B36 60%, #17335E); color: #fff; padding: 16px 18px; }
        .hd-idcard.k { background: #fff; color: #0F172A; padding: 14px 18px; border: 1px solid #CBD5E1; font-size: 12px; }
        .hd-th-r { display: flex; justify-content: space-between; gap: 8px; }
        .hd-th-dl { border-top: 1px dashed #222; margin: 8px 0; }
        .hd-overlay { position: fixed; inset: 0; background: rgba(13,27,54,0.55); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; padding: 16px; z-index: 120; }
        .hd-modal { background: #fff; border-radius: 20px; width: 100%; max-width: 860px; max-height: 94vh; display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 24px 60px rgba(13,27,54,0.35); animation: hdPop 0.22s ease-out; }
        @keyframes hdPop { from { opacity: 0; transform: translateY(12px) scale(0.98); } to { opacity: 1; transform: none; } }
        .hd-mbar { display: flex; align-items: center; justify-content: space-between; padding: 14px 16px 14px 22px; border-bottom: 1px solid #e3e7ef; background: #fff; }
        .hd-mbar h3 { font-size: 15px; font-weight: 700; color: #0B1B36; margin: 0; }
        .hd-mbar p { font-size: 12px; color: #6b7690; margin: 2px 0 0; }
        .hd-mx { width: 34px; height: 34px; border-radius: 50%; background: #f1f3f8; color: #14213d; border: 0; display: grid; place-items: center; cursor: pointer; transition: background 0.15s; flex: none; }
        .hd-mx:hover { background: #e2e6ef; }
        .hd-scroll { overflow: auto; background: #f3f5f9; padding: 22px 16px; flex: 1; }
        .hd-actions { display: flex; justify-content: flex-end; align-items: center; gap: 8px; padding: 14px 18px; border-top: 1px solid #e3e7ef; background: #fff; }
        .hd-ghost { background: transparent; color: #6b7690; font-weight: 600; font-size: 13.5px; padding: 10px 16px; border-radius: 10px; border: 0; cursor: pointer; }
        .hd-ghost:hover { background: #f1f3f8; color: #14213d; }
        .hd-print { display: inline-flex; align-items: center; gap: 8px; background: #0d1b36; color: #fff; font-weight: 700; font-size: 13.5px; padding: 11px 20px; border-radius: 10px; border: 0; cursor: pointer; transition: transform 0.12s, background 0.15s; }
        .hd-print:hover { background: #16294f; }
        .hd-print:active { transform: scale(0.97); }
        @page { size: A4; margin: 5mm; }
        @media print {
          html, body { width: 100% !important; height: 99vh !important; max-height: 99vh !important; overflow: hidden !important; background: #fff !important; margin: 0 !important; padding: 0 !important; }
          body * { visibility: hidden !important; }
          .hd-overlay, .hd-modal, .hd-scroll { position: static !important; background: none !important; backdrop-filter: none !important; padding: 0 !important; box-shadow: none !important; max-height: none !important; overflow: visible !important; display: block !important; border-radius: 0 !important; }
          .hd-mbar, .hd-actions { display: none !important; }
          .hd-paper, .hd-paper * { visibility: visible !important; }
          .hd-paper {
            position: fixed !important; left: 0 !important; right: 0 !important; top: 0 !important;
            margin: 0 auto !important; box-shadow: none !important;
          }
          .hd-paper:not(.sm):not(.th):not(.id) {
            width: 100% !important; max-width: none !important;
            height: 98vh !important; min-height: 98vh !important; max-height: 98vh !important;
          }
          * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
        }
      `}</style>

      <div className="hd-pick">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '10px' }}>
          <h2 style={{ margin: 0 }}>Choose a Hospital Document</h2>
          {appointments.length > 0 && (
            <select
              className="input"
              style={{ width: 'auto', minWidth: '240px', padding: '5px 10px', fontSize: '13px' }}
              value={selectedAptIdx}
              onChange={(e) => setSelectedAptIdx(Number(e.target.value))}
              aria-label="Select patient record"
            >
              {appointments.slice(0, 10).map((a, idx) => (
                <option key={a.id} value={idx}>
                  {a.patientName} · #{a.serialNo} ({a.doctorName})
                </option>
              ))}
            </select>
          )}
        </div>
        <div className="hd-bs">
          {DOC_META.map((d) => (
            <button key={d.key} type="button" className={activeKey === d.key ? 'on' : ''} onClick={() => setActiveKey(d.key)}>
              {d.label}
            </button>
          ))}
        </div>
      </div>

      <div className="hd-info">
        <div>
          <strong style={{ fontSize: '17px', color: '#0B1B36' }}>{current.label}</strong>
          <div style={{ fontSize: '13px', color: '#64748B' }}>{current.desc}</div>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-outline" onClick={() => setPopupOpen(true)}>
            View Popup
          </button>
          <button type="button" className="btn btn-primary" onClick={() => window.print()}>
            Print or save as PDF
          </button>
        </div>
      </div>

      {(() => {
        const paperContent = (
          <div className={`hd-paper ${current.cls || ''}`}>
        {activeKey === 'rx' && (
          <>
            <Letterhead right={<><b>{docName}</b>{docDeg}<br />Consultant, Department of {docDept}<br />BMDC Reg. No. A-48213</>} />
            <PatientBar />
            <div className="hd-rxb">
              <div className="hd-rxl">
                <h3>Chief complaints</h3>
                <ul><li>Frequent urination, 2 weeks</li><li>Tingling in both feet</li><li>Fatigue</li></ul>
                <h3>On examination</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '2px 10px' }}>
                  <span>BP</span><b>138/88 mmHg</b><span>Pulse</span><b>76 /min</b><span>Temp</span><b>98.4 °F</b><span>Weight</span><b>72 kg</b><span>SpO₂</span><b>98 %</b>
                </div>
                <h3>Diagnosis</h3>
                <ul><li>Type 2 diabetes mellitus</li><li>Hypertension, stage 1</li></ul>
                <h3>Allergy</h3>
                <p style={{ margin: 0 }}><b style={{ color: '#a8281f' }}>{P.al}</b></p>
                <h3>Investigations</h3>
                <ul><li>HbA1c</li><li>Lipid profile</li><li>Serum creatinine</li><li>Urine R/E</li></ul>
              </div>
              <div className="hd-rxr">
                <div style={{ fontFamily: 'Georgia, serif', fontSize: '36px', fontWeight: 700, color: '#0B1B36', lineHeight: 1, marginBottom: '6px' }}>Rx</div>
                <ol style={{ paddingLeft: '20px', margin: 0 }}>
                  {[
                    ['Tab. Metformin 500 mg', '1 + 0 + 1', 'After meal', '30 days'],
                    ['Tab. Amlodipine 5 mg', '0 + 0 + 1', 'At night', '30 days'],
                    ['Tab. Atorvastatin 10 mg', '0 + 0 + 1', 'After dinner', '30 days'],
                    ['Cap. Omeprazole 20 mg', '1 + 0 + 0', '30 min before breakfast', '14 days'],
                    ['Tab. Vitamin B-complex', '0 + 1 + 0', 'After lunch', '30 days']
                  ].map(([m, f, w, d], i) => (
                    <li key={i} style={{ padding: '8px 0', borderBottom: '1px dashed #D3DCE8' }}>
                      <b style={{ display: 'block', color: '#0B1B36' }}>{m}</b>
                      <span style={{ fontSize: '12.5px', color: '#5f6f85' }}>
                        <em style={{ fontStyle: 'normal', color: '#0F172A', fontWeight: 600 }}>{f}</em> · {w} · <em style={{ fontStyle: 'normal', color: '#0F172A', fontWeight: 600 }}>{d}</em>
                      </span>
                    </li>
                  ))}
                </ol>
                <div className="hd-bd" style={{ padding: 0, marginTop: '14px', flex: 'none' }}>
                  <h3>Advice</h3>
                  <ul style={{ fontSize: '12.5px', paddingLeft: '18px' }}>
                    <li>Avoid sugar and sweets. Take small, frequent meals.</li>
                    <li>Walk for 30 minutes daily.</li>
                    <li>Check your feet daily. Do not walk barefoot.</li>
                    <li>Return at once for chest pain, severe thirst or confusion.</li>
                  </ul>
                </div>
                <div style={{ marginTop: '14px', padding: '10px 12px', border: '1px solid #D3DCE8', borderRadius: '10px', fontSize: '12.5px' }}>
                  <b>Follow-up:</b> After 2 weeks with all reports. Next visit <b>27 Dec 2026</b>.
                </div>
              </div>
            </div>
            <SigBlock a={[docName.replace(/^Dr\.\s*/i, ''), `${docName}<br/>BMDC Reg. A-48213`]} leftNote="Chamber: Sun–Wed, 9:00 am – 1:00 pm" />
            <Footer />
          </>
        )}

        {activeKey === 'apt' && (
          <>
            <Letterhead right={<><b>RECEIPT</b>{aptId}<br />Booked 13 Dec 2026, 11:20</>} />
            <div className="hd-ttl"><span>Appointment receipt</span><span>Follow-up visit</span></div>
            <div className="hd-bd">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '14px', flexWrap: 'wrap', marginBottom: '6px' }}>
                <div>
                  <small style={{ color: '#5f6f85' }}>Serial number</small>
                  <div style={{ fontFamily: 'Georgia, serif', fontSize: '44px', fontWeight: 700, color: '#0B1B36', lineHeight: 1 }}>{serialNum}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <small style={{ color: '#5f6f85' }}>Appointment</small>
                  <div style={{ fontSize: '19px', fontWeight: 700 }}>{aptDate}</div>
                  <div style={{ fontSize: '19px', fontWeight: 700, color: '#0B1B36' }}>{aptTime}</div>
                </div>
              </div>
              <table className="hd-t" style={{ marginTop: '12px' }}>
                <tbody>
                  <tr><td style={{ color: '#5f6f85' }}>Patient</td><td><b>{P.n}</b> ({P.id})</td></tr>
                  <tr><td style={{ color: '#5f6f85' }}>Doctor</td><td><b>{docName}</b>, {docDept}</td></tr>
                  <tr><td style={{ color: '#5f6f85' }}>Location</td><td>{docChamber}</td></tr>
                  <tr><td style={{ color: '#5f6f85' }}>Visit type</td><td>Follow-up (with prescription RX-0412)</td></tr>
                  <tr><td style={{ color: '#5f6f85' }}>Consultation fee</td><td><b>{docFee}</b> · Paid by bKash, Trx 8K3F92LQ</td></tr>
                </tbody>
              </table>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '14px' }}>
                <span style={{ border: '3px solid #1d7a45', color: '#1d7a45', fontWeight: 800, letterSpacing: '0.12em', padding: '2px 14px', borderRadius: '8px', transform: 'rotate(-8deg)', fontSize: '20px' }}>PAID</span>
                <div style={{ textAlign: 'center' }}><QrSvg seed={aptId} size={84} /><small style={{ display: 'block', color: '#5f6f85', fontSize: '11px' }}>Scan at reception</small></div>
              </div>
              <h3>Please remember</h3>
              <ul style={{ fontSize: '12.5px', paddingLeft: '18px' }}>
                <li>Arrive 10 minutes before your time and show this receipt.</li>
                <li>Bring your previous prescriptions and all test reports.</li>
                <li>To cancel or change, call {hospital.phone} at least 3 hours before.</li>
              </ul>
            </div>
            <div style={{ borderTop: '2px dashed #9aa8bb', margin: '6px 24px', position: 'relative' }} />
            <div style={{ display: 'flex', gap: '16px', alignItems: 'center', padding: '12px 28px 18px' }}>
              <QrSvg seed={`STUB-${aptId}`} size={64} />
              <div style={{ flex: 1 }}>
                <small style={{ color: '#5f6f85' }}>Token stub</small>
                <div style={{ fontWeight: 700 }}>Serial {serialNum} · {aptDate} · {aptTime}</div>
                <div style={{ fontSize: '13px' }}>{docName} · {docChamber}</div>
              </div>
              <div style={{ fontFamily: 'Georgia, serif', fontSize: '36px', fontWeight: 700, color: '#0B1B36' }}>{serialNum}</div>
            </div>
            <Footer />
          </>
        )}

        {activeKey === 'lab' && (
          <>
            <Letterhead right={<><b>LABORATORY REPORT</b>{activeRep?.invoiceNo || 'RPT-2612-101'}<br />Department of Pathology &amp; Laboratory</>} />
            <PatientBar extra={<div><small>Sample ID</small><b>S-261213-088</b></div>} />
            <div className="hd-ig c3">
              <div><small>Referred by</small><b>{activeRep?.doctor || docName}</b></div>
              <div><small>Sample collected</small><b>13 Dec 2026, 08:40</b></div>
              <div><small>Reported</small><b>{activeRep?.date || '13 Dec 2026, 12:10'}</b></div>
            </div>
            <div className="hd-bd">
              <h3>HbA1c · EDTA blood</h3>
              <table className="hd-t">
                <thead><tr><th>Parameter</th><th className="n">Result</th><th>Unit</th><th>Reference range</th><th>Flag</th></tr></thead>
                <tbody><tr><td>HbA1c</td><td className="n" style={{ color: '#a8281f', fontWeight: 700 }}>7.4</td><td>%</td><td>4.0 – 5.6</td><td><span className="hd-fl h">High</span></td></tr></tbody>
              </table>
              <h3>Lipid profile · Serum (fasting)</h3>
              <table className="hd-t">
                <thead><tr><th>Parameter</th><th className="n">Result</th><th>Unit</th><th>Reference range</th><th>Flag</th></tr></thead>
                <tbody>
                  <tr><td>Total cholesterol</td><td className="n" style={{ color: '#a8281f', fontWeight: 700 }}>214</td><td>mg/dL</td><td>&lt; 200</td><td><span className="hd-fl h">High</span></td></tr>
                  <tr><td>HDL cholesterol</td><td className="n" style={{ color: '#a8281f', fontWeight: 700 }}>38</td><td>mg/dL</td><td>40 – 100</td><td><span className="hd-fl h">Low</span></td></tr>
                  <tr><td>LDL cholesterol</td><td className="n" style={{ color: '#a8281f', fontWeight: 700 }}>132</td><td>mg/dL</td><td>&lt; 100</td><td><span className="hd-fl h">High</span></td></tr>
                  <tr><td>Triglycerides</td><td className="n" style={{ color: '#a8281f', fontWeight: 700 }}>178</td><td>mg/dL</td><td>&lt; 150</td><td><span className="hd-fl h">High</span></td></tr>
                </tbody>
              </table>
              <h3>Comment</h3>
              <p style={{ fontSize: '13px', margin: 0 }}>
                HbA1c indicates fair but incomplete glycaemic control over the last three months. Lipid values are above target. Please correlate clinically.
              </p>
              <div style={{ marginTop: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <BarcodeSvg seed="RPT-2612-101" width={180} height={38} />
                <small style={{ color: '#5f6f85' }}>Flagged values are outside the reference range.</small>
              </div>
            </div>
            <div className="hd-sg">
              <div style={{ fontSize: '12px', color: '#5f6f85' }} />
              <div style={{ display: 'flex', gap: '30px', flexWrap: 'wrap' }}>
                <div className="s"><i>R. Yasmin</i><span>Rubina Yasmin<br />Medical Technologist</span></div>
                <div className="s"><i>I. Chowdhury</i><span>Dr. Imran Chowdhury<br />MBBS, MD (Pathology)</span></div>
              </div>
            </div>
            <Footer />
          </>
        )}

        {activeKey === 'inv' && (
          <>
            <Letterhead right={<><b>TAX INVOICE</b>INV-24081<br />Date: 09 Dec 2026</>} />
            <PatientBar extra={<div><small>Status</small><b style={{ color: '#a86b00' }}>Part paid</b></div>} />
            <div className="hd-ig c3">
              <div><small>Admission</small><b>08 Dec 2026, 18:40</b></div>
              <div><small>Discharge</small><b>09 Dec 2026, 16:15</b></div>
              <div><small>Ward / bed</small><b>Medicine Ward, Bed 12</b></div>
            </div>
            <div className="hd-bd">
              <table className="hd-t">
                <thead><tr><th>#</th><th>Description</th><th className="n">Qty</th><th className="n">Rate</th><th className="n">Amount</th></tr></thead>
                <tbody>
                  <tr><td>1</td><td>Bed charge, Medicine ward</td><td className="n">2</td><td className="n">5,000</td><td className="n">10,000</td></tr>
                  <tr><td>2</td><td>Doctor visit, {docName}</td><td className="n">2</td><td className="n">1,500</td><td className="n">3,000</td></tr>
                  <tr><td>3</td><td>Investigations (laboratory, ECG)</td><td className="n">1</td><td className="n">21,500</td><td className="n">21,500</td></tr>
                  <tr><td>4</td><td>Medicines and consumables</td><td className="n">1</td><td className="n">24,000</td><td className="n">24,000</td></tr>
                  <tr><td>5</td><td>Nursing and procedure charges</td><td className="n">1</td><td className="n">10,000</td><td className="n">10,000</td></tr>
                  <tr className="tot"><td colSpan={4}>Total</td><td className="n">{taka(68500)}</td></tr>
                </tbody>
              </table>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '20px', flexWrap: 'wrap', marginTop: '14px' }}>
                <div style={{ flex: 1, minWidth: '230px' }}>
                  <h3 style={{ marginTop: 0 }}>Payments received</h3>
                  <table className="hd-t">
                    <thead><tr><th>Date</th><th>Method</th><th className="n">Amount</th></tr></thead>
                    <tbody><tr><td>08 Dec 2026</td><td>bKash</td><td className="n">30,000</td></tr></tbody>
                  </table>
                </div>
                <div style={{ border: '1px solid #D3DCE8', borderRadius: '10px', padding: '12px 14px', minWidth: '230px', alignSelf: 'flex-start' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Total</span><b>{taka(68500)}</b></div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Paid</span><b>{taka(30000)}</b></div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '2px solid #0B1B36', marginTop: '6px', paddingTop: '6px', fontSize: '16px' }}>
                    <span>Balance due</span><b style={{ color: '#a8281f' }}>{taka(38500)}</b>
                  </div>
                </div>
              </div>
              <p style={{ marginTop: '10px', fontSize: '13px' }}><b>Amount in words:</b> Sixty-eight thousand five hundred taka only.</p>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px' }}>
                <span style={{ border: '3px solid #a86b00', color: '#a86b00', fontWeight: 800, padding: '2px 14px', borderRadius: '8px', transform: 'rotate(-8deg)', fontSize: '18px' }}>PART PAID</span>
                <BarcodeSvg seed="INV-24081" width={170} height={34} />
              </div>
              <h3>Terms</h3>
              <p style={{ fontSize: '12px', color: '#5f6f85', margin: 0 }}>
                Balance is payable at the billing desk or by bKash, Nagad or card. Please keep this invoice for insurance claims.
              </p>
            </div>
            <SigBlock a={['T. Aziz', 'Tariq Aziz · Accounts Officer']} leftNote="Billing desk: 8:00 am – 8:00 pm" />
            <Footer />
          </>
        )}

        {activeKey === 'dis' && (
          <>
            <Letterhead right={<><b>DISCHARGE SUMMARY</b>IPD-2612-0183<br />Department of {docDept}</>} />
            <PatientBar extra={<div><small>Ward / bed</small><b>Medicine, Bed 12</b></div>} />
            <div className="hd-ig c3">
              <div><small>Admitted</small><b>08 Dec 2026, 18:40</b></div>
              <div><small>Discharged</small><b>09 Dec 2026, 16:15</b></div>
              <div><small>Consultant</small><b>{docName}</b></div>
            </div>
            <div className="hd-bd">
              <h3>Diagnosis</h3>
              <ul style={{ paddingLeft: '18px' }}><li>Type 2 diabetes mellitus with hyperglycaemia</li><li>Hypertension, stage 1</li></ul>
              <h3>Presenting complaints</h3>
              <p style={{ margin: 0 }}>Frequent urination, excessive thirst and fatigue for two weeks, with mild tingling in both feet.</p>
              <h3>Course in hospital</h3>
              <p style={{ margin: 0 }}>Kept under observation for 24 hours. Treated with IV fluids and insulin by sliding scale with 6-hourly blood sugar checks. Blood pressure controlled with Amlodipine. ECG showed normal sinus rhythm.</p>
              <h3>Key investigations</h3>
              <table className="hd-t">
                <thead><tr><th>Test</th><th>Result</th></tr></thead>
                <tbody>
                  <tr><td>Random blood sugar, on admission</td><td><b style={{ color: '#a8281f' }}>386 mg/dL</b></td></tr>
                  <tr><td>Random blood sugar, at discharge</td><td><b>168 mg/dL</b></td></tr>
                  <tr><td>Serum creatinine</td><td>1.0 mg/dL (normal)</td></tr>
                  <tr><td>ECG</td><td>Normal sinus rhythm</td></tr>
                </tbody>
              </table>
              <h3>Condition at discharge</h3>
              <p style={{ margin: 0 }}>Stable, afebrile. BP 134/86 mmHg, pulse 78 /min.</p>
              <h3>Discharge medicines</h3>
              <table className="hd-t">
                <thead><tr><th>Medicine</th><th>Dose</th><th>Duration</th></tr></thead>
                <tbody>
                  <tr><td>Tab. Metformin 500 mg</td><td>1 + 0 + 1, after meal</td><td>Continue</td></tr>
                  <tr><td>Tab. Amlodipine 5 mg</td><td>0 + 0 + 1, at night</td><td>Continue</td></tr>
                  <tr><td>Tab. Atorvastatin 10 mg</td><td>0 + 0 + 1, after dinner</td><td>Continue</td></tr>
                </tbody>
              </table>
              <h3>Advice and follow-up</h3>
              <ul style={{ paddingLeft: '18px', fontSize: '12.5px' }}>
                <li>Diabetic diet. Walk 30 minutes daily. Check feet daily.</li>
                <li>Return at once for vomiting, drowsiness, chest pain or very high sugar.</li>
                <li>Review in OPD with {docName} on <b>13 Dec 2026</b>, with HbA1c and lipid profile.</li>
              </ul>
            </div>
            <SigBlock a={[docName.replace(/^Dr\.\s*/i, ''), docName]} leftNote={`Allergy: ${P.al}`} />
            <Footer />
          </>
        )}

        {activeKey === 'med' && (
          <>
            <Letterhead right={<><b>MEDICAL CERTIFICATE</b>MC-261213-088<br />Date: 13 Dec 2026</>} />
            <div className="hd-ttl"><span>Certificate of illness and rest</span><span>Verified</span></div>
            <div className="hd-bd" style={{ padding: '28px 42px', fontSize: '15px', lineHeight: 1.85 }}>
              <p>This is to certify that <b>{P.n}</b>, aged {P.ag}, {P.sx.toLowerCase()} (Patient ID {P.id}), was examined by me on <b>13 December 2026</b> and is suffering from <b>uncontrolled blood sugar with weakness</b>.</p>
              <p style={{ marginTop: '14px' }}>He is advised <b>complete rest for 3 (three) days</b>, from <b>13 December 2026 to 15 December 2026</b>. He is expected to be fit to resume his normal duties from <b>16 December 2026</b>, subject to review.</p>
              <p style={{ marginTop: '14px', fontSize: '13.5px', color: '#5f6f85' }}>This certificate is issued at the request of the patient for leave purposes. It is not meant for medico-legal use.</p>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '40px', flexWrap: 'wrap', gap: '20px' }}>
                <div style={{ width: '110px', height: '110px', borderRadius: '50%', border: '3px double #0B1B36', color: '#0B1B36', display: 'grid', placeItems: 'center', textAlign: 'center', fontSize: '10px', fontWeight: 700, lineHeight: 1.25, transform: 'rotate(-10deg)', opacity: 0.85 }}>
                  ABRAHAM<br />HEALTHCARE<br />DHAKA
                </div>
                <QrSvg seed="MC-261213-088" size={74} />
              </div>
            </div>
            <SigBlock a={[docName.replace(/^Dr\.\s*/i, ''), `${docName} · BMDC A-48213`]} leftNote="Verify: scan the code at reception" />
            <Footer />
          </>
        )}

        {activeKey === 'ref' && (
          <>
            <Letterhead right={<><b>{docName}</b>Consultant, Department of {docDept}<br />BMDC Reg. No. A-48213</>} />
            <div className="hd-ttl"><span>Referral letter</span><span>Priority: Routine</span></div>
            <div className="hd-bd" style={{ padding: '26px 40px', fontSize: '14.5px', lineHeight: 1.75 }}>
              <p style={{ color: '#5f6f85' }}>13 December 2026</p>
              <p style={{ marginTop: '10px' }}><b>To,</b><br />Dr. Shamima Akter<br />Consultant Ophthalmologist<br />Department of Ophthalmology, {hospital.name}</p>
              <p style={{ marginTop: '12px' }}><b>Re: {P.n}, {P.ag}, {P.sx.toLowerCase()} ({P.id})</b></p>
              <p style={{ marginTop: '10px' }}>Dear Dr. Akter,</p>
              <p style={{ marginTop: '8px' }}>Thank you for seeing {P.n}, a known patient with type 2 diabetes mellitus and hypertension. Most recent HbA1c is 7.4 %, improved from 8.6 % in May. No retinal examination is on file.</p>
              <p style={{ marginTop: '8px' }}>I would be grateful for a dilated eye examination to screen for diabetic retinopathy, and for your advice on follow-up.</p>
              <div style={{ marginTop: '14px', padding: '12px 14px', border: '1px solid #D3DCE8', borderRadius: '10px', fontSize: '13.5px', lineHeight: 1.6 }}>
                <b>Current medicines:</b> Metformin 500 mg twice daily, Amlodipine 5 mg, Atorvastatin 10 mg.<br />
                <b>Allergy:</b> <span style={{ color: '#a8281f', fontWeight: 700 }}>{P.al}</span><br />
                <b>Latest BP:</b> 138/88 mmHg
              </div>
              <p style={{ marginTop: '14px' }}>Yours sincerely,</p>
            </div>
            <SigBlock a={[docName.replace(/^Dr\.\s*/i, ''), `${docName} · BMDC A-48213`]} leftNote="Please bring this letter to the appointment" />
            <Footer />
          </>
        )}

        {activeKey === 'idc' && (
          <>
            <div className="hd-idcard f">
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '10px' }}>
                <img src={logoImg} alt="Logo" style={{ height: '28px' }} />
                <div><b style={{ fontSize: '14px' }}>{hospital.name}</b><div style={{ fontSize: '10px', opacity: 0.8 }}>Patient card</div></div>
              </div>
              <div style={{ display: 'flex', gap: '14px' }}>
                <div style={{ width: '64px', height: '76px', borderRadius: '8px', background: 'rgba(242,203,5,0.16)', border: '1px solid #F2CB05', color: '#F2CB05', display: 'grid', placeItems: 'center', fontSize: '22px', fontWeight: 700, flex: 'none' }}>
                  {P.n.split(' ').filter(Boolean).slice(0, 2).map((s) => s[0]).join('')}
                </div>
                <dl style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '1px 10px', fontSize: '11.5px', margin: 0 }}>
                  <dt style={{ opacity: 0.7 }}>Name</dt><dd style={{ margin: 0, fontWeight: 600 }}>{P.n}</dd>
                  <dt style={{ opacity: 0.7 }}>Patient ID</dt><dd style={{ margin: 0, fontWeight: 600 }}>{P.id}</dd>
                  <dt style={{ opacity: 0.7 }}>Date of birth</dt><dd style={{ margin: 0, fontWeight: 600 }}>{P.dob}</dd>
                  <dt style={{ opacity: 0.7 }}>Blood group</dt><dd style={{ margin: 0, fontWeight: 600 }}>{P.bg}</dd>
                  <dt style={{ opacity: 0.7 }}>Mobile</dt><dd style={{ margin: 0, fontWeight: 600 }}>{P.ph}</dd>
                </dl>
              </div>
              <div style={{ position: 'absolute', right: '16px', bottom: '14px', borderRadius: '6px', overflow: 'hidden', lineHeight: 0 }}><QrSvg seed={P.id} size={54} /></div>
            </div>

            <div className="hd-idcard k">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <b style={{ color: '#0B1B36' }}>Important information</b>
                <BarcodeSvg seed={P.id} width={70} height={22} />
              </div>
              <dl style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '3px 10px', margin: 0 }}>
                <dt style={{ color: '#5f6f85' }}>Allergy</dt><dd style={{ margin: 0, color: '#a8281f', fontWeight: 700 }}>{P.al}</dd>
                <dt style={{ color: '#5f6f85' }}>Conditions</dt><dd style={{ margin: 0, fontWeight: 600 }}>Diabetes, hypertension</dd>
                <dt style={{ color: '#5f6f85' }}>Emergency</dt><dd style={{ margin: 0, fontWeight: 600 }}>Rahima Karim, 01711-555124</dd>
                <dt style={{ color: '#5f6f85' }}>Valid from</dt><dd style={{ margin: 0, fontWeight: 600 }}>13 Dec 2026</dd>
              </dl>
              <p style={{ marginTop: '8px', fontSize: '10.5px', color: '#5f6f85' }}>
                Please carry this card on every visit. If found, return to {hospital.name}, {hospital.address}, or call {hospital.phone}. Emergency {hospital.emergencyPhone}.
              </p>
            </div>
          </>
        )}

        {activeKey === 'ph' && (
          <>
            <div style={{ textAlign: 'center' }}>
              <b style={{ fontSize: '15px' }}>{hospital.name.toUpperCase()} PHARMACY</b>
              <br />
              {hospital.address}
              <br />
              Tel: {hospital.phone}
            </div>
            <div className="hd-th-dl" />
            <div className="hd-th-r"><span>Bill: PH-261213-0312</span></div>
            <div className="hd-th-r"><span>13 Dec 2026</span><span>11:42</span></div>
            <div>Patient: {P.n}<br />Rx: RX-0412 · {docName}</div>
            <div className="hd-th-dl" />
            <div className="hd-th-r"><b>ITEM</b><b>QTY &nbsp; AMOUNT</b></div>
            <div className="hd-th-dl" />
            <div className="hd-th-r"><span>Metformin 500 mg</span><span>60 &nbsp; 210.00</span></div>
            <div className="hd-th-r"><span>Amlodipine 5 mg</span><span>30 &nbsp; 120.00</span></div>
            <div className="hd-th-r"><span>Atorvastatin 10 mg</span><span>30 &nbsp; 270.00</span></div>
            <div className="hd-th-r"><span>Omeprazole 20 mg</span><span>14 &nbsp;&nbsp; 84.00</span></div>
            <div className="hd-th-r"><span>Vitamin B-complex</span><span>30 &nbsp;&nbsp; 90.00</span></div>
            <div className="hd-th-dl" />
            <div className="hd-th-r"><span>Subtotal</span><span>774.00</span></div>
            <div className="hd-th-r"><span>Discount 5%</span><span>-39.00</span></div>
            <div className="hd-th-r" style={{ fontSize: '15px' }}><b>NET PAYABLE</b><b>735.00</b></div>
            <div className="hd-th-dl" />
            <div className="hd-th-r"><span>Paid (Cash)</span><span>800.00</span></div>
            <div className="hd-th-r"><span>Change</span><span>65.00</span></div>
            <div className="hd-th-dl" />
            <div style={{ textAlign: 'center', marginTop: '6px' }}>
              <BarcodeSvg seed="PH-261213-0312" width={200} height={36} />
              <div>PH-261213-0312</div>
              <div style={{ marginTop: '6px' }}>Thank you. Get well soon.<br />Medicines once sold are not returnable.</div>
            </div>
          </>
        )}
          </div>
        );
        return (
          <>
            {!popupOpen && paperContent}
            {popupOpen && (
              <div className="hd-overlay" onClick={(e) => { if (e.target === e.currentTarget) setPopupOpen(false); }}>
                <div className="hd-modal" role="dialog" aria-modal="true" aria-label={current.label}>
                  <div className="hd-mbar">
                    <div>
                      <h3>{current.label}</h3>
                      <p>{P.n} · {current.desc}</p>
                    </div>
                    <button type="button" className="hd-mx" onClick={() => setPopupOpen(false)} aria-label="Close">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                        <path d="M18 6L6 18M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                  <div className="hd-scroll">
                    {paperContent}
                  </div>
                  <div className="hd-actions">
                    <button type="button" className="hd-ghost" onClick={() => setPopupOpen(false)}>Close</button>
                    <button type="button" className="hd-print" onClick={() => window.print()}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                        <rect x="6" y="14" width="12" height="8" />
                      </svg>
                      Print / Save as PDF
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        );
      })()}
    </div>
  );
};
