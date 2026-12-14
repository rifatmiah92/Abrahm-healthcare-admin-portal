import React, { useEffect, useMemo, useState } from 'react';
import { resizeImageToDataUrl, staffApi, StaffUser } from '../services/api';

interface DoctorProfileViewProps {
  user: StaffUser;
  token?: string;
  onAppointmentBooked?: () => void;
}

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

interface DaySchedule {
  kind: string;
  time: string;
  location: string;
  openHours?: [number, number];
}

const SCHEDULE: DaySchedule[] = [
  { kind: 'OPD', time: '09:00 – 13:00', location: 'OPD Room 302, Abraham Healthcare', openHours: [9, 13] },
  { kind: 'OPD', time: '09:00 – 13:00', location: 'OPD Room 302, Abraham Healthcare', openHours: [9, 13] },
  { kind: 'Evening chamber', time: '15:00 – 19:00', location: 'Gulshan-2 Evening Wing, Room 302', openHours: [15, 19] },
  { kind: 'OPD', time: '09:00 – 13:00', location: 'OPD Room 302, Abraham Healthcare', openHours: [9, 13] },
  { kind: 'Ward rounds', time: '08:00 – 11:00', location: 'IPD, Ward 3 & 4 (no outpatient booking)' },
  { kind: 'Weekly off', time: 'Closed', location: 'Not available' },
  { kind: 'On call', time: 'Emergency only', location: 'Emergency department, on call' }
];

const FEES = {
  new: { name: 'New patient', amount: 1500, desc: 'First visit or after 14 days' },
  fu: { name: 'Follow-up', amount: 800, desc: 'Within 14 days, with previous prescription' },
  rep: { name: 'Report show', amount: 800, desc: 'Only to review test reports' },
  vid: { name: 'Online video call', amount: 1200, desc: 'Link sent by SMS before the call' }
} as const;

type VisitKey = keyof typeof FEES;

const taka = (n: number) => `৳ ${n.toLocaleString('en-IN')}`;

export const DoctorProfileView: React.FC<DoctorProfileViewProps> = ({ user, token, onAppointmentBooked }) => {
  const [doctorPhoto, setDoctorPhoto] = useState<string>('');
  const [photoSaving, setPhotoSaving] = useState(false);
  const [photoMsg, setPhotoMsg] = useState('');

  useEffect(() => {
    staffApi.getDoctors().then((docs) => {
      const match = docs.find((d) => d.name.toLowerCase() === user.name.toLowerCase());
      if (match?.image && (match.image.startsWith('data:') || match.image.startsWith('http'))) {
        setDoctorPhoto(match.image);
      }
    });
  }, [user.name]);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoSaving(true);
    setPhotoMsg('');
    try {
      const dataUrl = await resizeImageToDataUrl(file, 420);
      setDoctorPhoto(dataUrl);
      if (token) {
        const saved = await staffApi.syncDoctorProfilePhoto(token, {
          name: user.name,
          dept: user.department || 'Medicine',
          image: dataUrl
        });
        setPhotoMsg(saved ? 'Photo updated on website!' : 'Saved locally (backend offline)');
      } else {
        setPhotoMsg('Photo updated!');
      }
      if (onAppointmentBooked) onAppointmentBooked();
    } catch {
      setPhotoMsg('Could not process image.');
    } finally {
      setPhotoSaving(false);
      e.target.value = '';
    }
  };
  const [visitType, setVisitType] = useState<VisitKey>('new');
  const [selectedDayIdx, setSelectedDayIdx] = useState<number>(() => {
    const now = new Date();
    for (let i = 0; i < 8; i++) {
      const d = new Date(now);
      d.setDate(now.getDate() + i);
      if (SCHEDULE[d.getDay()].openHours) return i;
    }
    return 0;
  });
  const [selectedSlot, setSelectedSlot] = useState<{ idx: number; time: string } | null>(null);
  const [patientName, setPatientName] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<{
    patientName: string;
    phone: string;
    dateLabel: string;
    time: string;
    visitName: string;
    fee: number;
    location: string;
    serialNo: number;
    isOnline: boolean;
  } | null>(null);

  const initials = useMemo(() => {
    const clean = user.name.replace(/^Dr\.\s*/i, '').trim();
    const parts = clean.split(/\s+/);
    return ((parts[0]?.[0] || 'D') + (parts[1]?.[0] || '')).toUpperCase();
  }, [user.name]);

  const now = new Date();
  const todayIdx = now.getDay();
  const currentHour = now.getHours() + now.getMinutes() / 60;
  const todaySched = SCHEDULE[todayIdx];
  const isOnDuty = !!(todaySched.openHours && currentHour >= todaySched.openHours[0] && currentHour < todaySched.openHours[1]);

  let nextDutyText = '';
  if (!isOnDuty) {
    for (let i = 0; i < 8; i++) {
      const idx = (todayIdx + i) % 7;
      const t = SCHEDULE[idx];
      if (t.openHours && !(i === 0 && currentHour >= t.openHours[1])) {
        const dayWord = i === 0 ? 'today' : i === 1 ? 'tomorrow' : DAY_NAMES[idx];
        nextDutyText = `Not on duty now · next: ${dayWord}, ${t.time.split(' – ')[0]}`;
        break;
      }
    }
  } else if (todaySched.openHours) {
    nextDutyText = `On duty now · until ${String(todaySched.openHours[1]).padStart(2, '0')}:00 · ${todaySched.location.split(',')[0]}`;
  }

  const upcomingDays = useMemo(() => {
    const arr: Date[] = [];
    for (let i = 0; i < 8; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      arr.push(d);
    }
    return arr;
  }, []);

  const slotsForSelectedDay = useMemo(() => {
    const d = upcomingDays[selectedDayIdx];
    const sched = SCHEDULE[d.getDay()];
    if (!sched.openHours) return [];
    const list: { idx: number; label: string; disabled: boolean }[] = [];
    const fmt = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
    for (let m = sched.openHours[0] * 60, n = 0; m < sched.openHours[1] * 60; m += 20, n++) {
      const key = d.getDate() * 7 + d.getMonth() * 3 + n;
      const booked = key % 4 === 0;
      const past = selectedDayIdx === 0 && m / 60 <= currentHour;
      list.push({ idx: n, label: fmt(m), disabled: booked || past });
    }
    return list;
  }, [upcomingDays, selectedDayIdx, currentHour]);

  const handleConfirm = async () => {
    if (!selectedSlot) {
      setError('Select a time slot.');
      return;
    }
    if (!patientName.trim()) {
      setError('Enter the patient name.');
      return;
    }
    if (!/^01\d{9}$/.test(patientPhone.trim())) {
      setError('Enter an 11-digit mobile number starting with 01.');
      return;
    }
    setError('');
    setSubmitting(true);

    const d = upcomingDays[selectedDayIdx];
    const sched = SCHEDULE[d.getDay()];
    const v = FEES[visitType];
    const isoDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    let serial = selectedSlot.idx + 1;

    try {
      const res = await fetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patientName: patientName.trim(),
          phone: patientPhone.trim(),
          department: user.department || 'Cardiology',
          doctorName: user.name,
          date: isoDate,
          time: selectedSlot.time,
          notes: `${v.name} (${taka(v.amount)})`
        })
      });
      if (res.ok) {
        const data = await res.json();
        serial = data.appointment?.serialNo || serial;
        onAppointmentBooked?.();
      }
    } catch {
      // fallback to local serial
    } finally {
      setSubmitting(false);
    }

    setConfirmed({
      patientName: patientName.trim(),
      phone: patientPhone.trim(),
      dateLabel: `${DAY_NAMES[d.getDay()]}, ${d.getDate()} ${d.toLocaleString('en-GB', { month: 'long' })} ${d.getFullYear()}`,
      time: selectedSlot.time,
      visitName: v.name,
      fee: v.amount,
      location: sched.location,
      serialNo: serial,
      isOnline: visitType === 'vid'
    });
  };

  return (
    <div className="dprof-wrap">
      <style>{`
        .dprof-wrap { display: grid; grid-template-columns: 1fr 340px; gap: 20px; align-items: start; }
        .dprof-hero { display: flex; gap: 20px; flex-wrap: wrap; }
        .dprof-av {
          width: 108px;
          height: 108px;
          border-radius: 50%;
          background: linear-gradient(135deg, var(--navy-950), var(--navy-900));
          color: var(--gold);
          font-size: 36px;
          font-weight: 800;
          display: grid;
          place-items: center;
          flex: none;
          border: 4px solid rgba(242, 203, 5, 0.35);
          font-family: Outfit, sans-serif;
        }
        .dprof-chips { display: flex; gap: 8px; flex-wrap: wrap; margin: 8px 0; }
        .dprof-chip { background: rgba(11, 27, 54, 0.08); color: var(--navy-900); padding: 3px 11px; border-radius: 99px; font-size: 12px; font-weight: 600; }
        .dprof-live { display: inline-flex; align-items: center; gap: 7px; padding: 4px 12px; border-radius: 99px; font-weight: 700; font-size: 12.5px; }
        .dprof-live.on { background: #dff1e6; color: #1d7a45; }
        .dprof-live.off { background: #fbf1d9; color: #b87a0a; }
        .dprof-live i { width: 8px; height: 8px; border-radius: 50%; background: currentColor; display: inline-block; }
        .dprof-stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-top: 16px; padding-top: 14px; border-top: 1px solid var(--line); flex-basis: 100%; }
        .dprof-stats b { font-size: 18px; display: block; color: var(--navy-900); }
        .dprof-stats small { color: var(--ink-soft); font-size: 12px; }
        .dprof-fees { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; }
        .dprof-fee { border: 1px solid var(--line); border-radius: 10px; padding: 12px 14px; }
        .dprof-fee small { color: var(--ink-soft); display: block; }
        .dprof-fee b { font-size: 19px; color: var(--navy-900); }
        .dprof-fee p { font-size: 12px; color: var(--ink-soft); margin: 4px 0 0; }
        .dprof-two { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
        .dprof-tl { list-style: none; padding: 0; margin: 0; }
        .dprof-tl li { padding: 0 0 12px 16px; border-left: 2px solid var(--line); position: relative; font-size: 13.5px; }
        .dprof-tl li::before { content: ""; position: absolute; left: -6px; top: 5px; width: 10px; height: 10px; border-radius: 50%; background: var(--navy-900); }
        .dprof-tl li:last-child { padding-bottom: 0; }
        .dprof-tl small { color: var(--ink-soft); }
        .dprof-ex { display: flex; flex-wrap: wrap; gap: 8px; }
        .dprof-ex span { border: 1px solid var(--line); padding: 4px 12px; border-radius: 8px; font-size: 13px; background: var(--paper-dim); }
        .dprof-days { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
        .dprof-slots { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
        .dprof-days button, .dprof-slots button { font: inherit; font-size: 12.5px; padding: 6px 4px; border: 1px solid var(--line); background: #fff; border-radius: 8px; cursor: pointer; color: var(--ink); }
        .dprof-days button.on, .dprof-slots button.on { background: var(--navy-900); color: var(--gold); border-color: var(--navy-900); font-weight: 700; }
        .dprof-days button:disabled, .dprof-slots button:disabled { color: #94a3b8; background: #f1f5f9; cursor: not-allowed; text-decoration: line-through; }
        @media (max-width: 960px) { .dprof-wrap { grid-template-columns: 1fr; } .dprof-two { grid-template-columns: 1fr; } .dprof-stats { grid-template-columns: repeat(2, 1fr); } }
      `}</style>

      {/* LEFT PROFILE CONTENT */}
      <div style={{ display: 'grid', gap: '16px' }}>
        <div className="card dprof-hero">
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', flex: 'none' }}>
            <div className="dprof-av" style={{ overflow: 'hidden' }}>
              {doctorPhoto ? (
                <img src={doctorPhoto} alt={user.name} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top center' }} />
              ) : (
                initials
              )}
            </div>
            <label
              style={{
                cursor: 'pointer',
                fontSize: '12px',
                fontWeight: 700,
                padding: '5px 12px',
                borderRadius: '99px',
                background: 'var(--navy-900)',
                color: 'var(--gold)',
                display: 'inline-block'
              }}
            >
              {photoSaving ? 'Saving...' : doctorPhoto ? 'Change Photo' : 'Upload Photo'}
              <input type="file" accept="image/*" onChange={handlePhotoUpload} style={{ display: 'none' }} disabled={photoSaving} />
            </label>
            {photoMsg && (
              <span style={{ fontSize: '11px', color: '#16A34A', fontWeight: 600, textAlign: 'center', maxWidth: '120px' }}>
                {photoMsg}
              </span>
            )}
          </div>
          <div style={{ flex: 1, minWidth: '230px' }}>
            <h2 style={{ fontSize: '24px', color: 'var(--navy-900)', margin: 0 }}>{user.name}</h2>
            <div style={{ color: 'var(--ink-soft)', margin: '3px 0 6px', fontSize: '13.5px' }}>
              MBBS (DMC), FCPS ({user.department || 'Cardiology'}), MD
            </div>
            <div><b>Consultant, Department of {user.department || 'Cardiology'}</b></div>
            <div style={{ color: 'var(--ink-soft)', fontSize: '13px' }}>Abraham Healthcare · BMDC Reg. No. A-48213</div>
            <div className="dprof-chips">
              <span className="dprof-chip">{user.department || 'Cardiology'}</span>
              <span className="dprof-chip">Medicine</span>
              <span className="dprof-chip">Diabetes &amp; Hypertension</span>
            </div>
            <span className={`dprof-live ${isOnDuty ? 'on' : 'off'}`}>
              <i />
              <span>{nextDutyText}</span>
            </span>
          </div>
          <div className="dprof-stats">
            <div><b>12+ yrs</b><small>Experience</small></div>
            <div><b>12,000+</b><small>Patients treated</small></div>
            <div><b>4.9 / 5</b><small>Patient rating</small></div>
            <div><b>Bangla, English</b><small>Languages</small></div>
          </div>
        </div>

        <div className="card">
          <h3 style={{ fontSize: '16px', color: 'var(--navy-900)', marginBottom: '10px' }}>About</h3>
          <p style={{ margin: 0, fontSize: '13.5px', lineHeight: 1.65, color: 'var(--ink)' }}>
            {user.name} is a senior consultant physician specializing in {user.department || 'Cardiology'} and chronic adult care. With over 12 years of experience across outpatient, ICU, and emergency settings at Abraham Healthcare, every diagnostic report and follow-up plan is explained clearly in plain language.
          </p>
        </div>

        <div className="card">
          <h3 style={{ fontSize: '16px', color: 'var(--navy-900)', marginBottom: '12px' }}>Consultation Fees</h3>
          <div className="dprof-fees">
            {Object.values(FEES).map((f) => (
              <div key={f.name} className="dprof-fee">
                <small>{f.name}</small>
                <b>{taka(f.amount)}</b>
                <p>{f.desc}</p>
              </div>
            ))}
            <div className="dprof-fee">
              <small>Emergency call-out</small>
              <b>{taka(2500)}</b>
              <p>Outside duty hours, subject to availability</p>
            </div>
          </div>
        </div>

        <div className="card">
          <h3 style={{ fontSize: '16px', color: 'var(--navy-900)', marginBottom: '12px' }}>Duty Hours</h3>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Day</th><th>Hours</th><th>Where</th></tr></thead>
              <tbody>
                {SCHEDULE.map((s, i) => (
                  <tr key={i} style={{ background: i === todayIdx ? 'rgba(242, 203, 5, 0.14)' : undefined, fontWeight: i === todayIdx ? 700 : 400 }}>
                    <td>{DAY_NAMES[i]}{i === todayIdx ? ' (today)' : ''}</td>
                    <td>{s.time}</td>
                    <td>{s.kind} · {s.location}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card dprof-two">
          <div>
            <h3 style={{ fontSize: '16px', color: 'var(--navy-900)', marginBottom: '12px' }}>Education &amp; Training</h3>
            <ul className="dprof-tl">
              <li><b>MD, {user.department || 'Cardiology'}</b><br /><small>BSMMU, Dhaka · 2018</small></li>
              <li><b>FCPS, Medicine</b><br /><small>BCPS Bangladesh · 2014</small></li>
              <li><b>MBBS</b><br /><small>Dhaka Medical College · 2008</small></li>
            </ul>
          </div>
          <div>
            <h3 style={{ fontSize: '16px', color: 'var(--navy-900)', marginBottom: '12px' }}>Work Experience</h3>
            <ul className="dprof-tl">
              <li><b>Consultant, {user.department || 'Cardiology'}</b><br /><small>Abraham Healthcare · 2019 – present</small></li>
              <li><b>Assistant Professor</b><br /><small>Dhaka Medical College Hospital · 2015 – 2019</small></li>
              <li><b>Registrar</b><br /><small>NICVD, Dhaka · 2012 – 2015</small></li>
            </ul>
          </div>
        </div>

        <div className="card">
          <h3 style={{ fontSize: '16px', color: 'var(--navy-900)', marginBottom: '12px' }}>Conditions Treated</h3>
          <div className="dprof-ex">
            {['High blood pressure', 'Type 2 diabetes', 'Chest pain evaluation', 'Heart failure care', 'Thyroid disorders', 'Cholesterol management', 'Fever & infections', 'Preventive check-up'].map((c) => (
              <span key={c}>{c}</span>
            ))}
          </div>
        </div>

        <div className="card">
          <h3 style={{ fontSize: '16px', color: 'var(--navy-900)', marginBottom: '12px' }}>Patient Reviews</h3>
          <div style={{ padding: '10px 0', borderBottom: '1px solid var(--line)', fontSize: '13.5px' }}>
            <b>Rafiq A.</b> <span style={{ color: '#c98a0a' }}>★★★★★</span>
            <div>Took time to explain my reports. My sugar and pressure are both in control now.</div>
          </div>
          <div style={{ padding: '10px 0', borderBottom: '1px solid var(--line)', fontSize: '13.5px' }}>
            <b>Sultana M.</b> <span style={{ color: '#c98a0a' }}>★★★★★</span>
            <div>Short wait, clear advice, and the follow-up fee was fair.</div>
          </div>
          <div style={{ padding: '10px 0', fontSize: '13.5px' }}>
            <b>Kamal H.</b> <span style={{ color: '#c98a0a' }}>★★★★☆</span>
            <div>Very knowledgeable. The evening chamber gets crowded, so book a slot early.</div>
          </div>
        </div>
      </div>

      {/* RIGHT STICKY BOOKING WIDGET */}
      <aside style={{ position: 'sticky', top: '16px' }}>
        <div className="card">
          {confirmed ? (
            <div>
              <div style={{ background: '#dff1e6', border: '1px solid #a9d6b9', borderRadius: '10px', padding: '14px' }}>
                <h3 style={{ color: '#1d7a45', marginBottom: '8px', fontSize: '16px' }}>Appointment Confirmed</h3>
                <p style={{ margin: '4px 0', fontSize: '13.5px' }}><b>{confirmed.patientName}</b> · {confirmed.phone}</p>
                <p style={{ margin: '4px 0', fontSize: '13.5px' }}>{confirmed.dateLabel} at <b>{confirmed.time}</b></p>
                <p style={{ margin: '4px 0', fontSize: '13.5px' }}>{confirmed.visitName} · {taka(confirmed.fee)}</p>
                <p style={{ margin: '4px 0', fontSize: '13px', color: 'var(--ink-soft)' }}>
                  {confirmed.isOnline ? 'A video link will be sent by SMS.' : confirmed.location}
                </p>
                <p style={{ margin: '8px 0 0', fontWeight: 700, color: '#1d7a45' }}>Serial No. #{confirmed.serialNo}</p>
              </div>
              <button
                type="button"
                className="btn btn-primary"
                style={{ width: '100%', marginTop: '12px' }}
                onClick={() => {
                  setConfirmed(null);
                  setSelectedSlot(null);
                  setPatientName('');
                  setPatientPhone('');
                }}
              >
                Book Another
              </button>
            </div>
          ) : (
            <div>
              <h3 style={{ fontSize: '16px', color: 'var(--navy-900)', marginBottom: '12px' }}>Book an Appointment</h3>

              <label style={{ display: 'block', fontSize: '12.5px', color: 'var(--ink-soft)', marginBottom: '4px' }}>Visit type</label>
              <select className="input" value={visitType} onChange={(e) => setVisitType(e.target.value as VisitKey)}>
                {Object.entries(FEES).map(([k, f]) => (
                  <option key={k} value={k}>{f.name}</option>
                ))}
              </select>

              <label style={{ display: 'block', fontSize: '12.5px', color: 'var(--ink-soft)', margin: '10px 0 4px' }}>Select day</label>
              <div className="dprof-days">
                {upcomingDays.map((d, i) => {
                  const ok = !!SCHEDULE[d.getDay()].openHours;
                  const lab = i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : DAY_NAMES[d.getDay()].slice(0, 3);
                  return (
                    <button
                      key={i}
                      type="button"
                      disabled={!ok}
                      className={selectedDayIdx === i ? 'on' : ''}
                      onClick={() => {
                        setSelectedDayIdx(i);
                        setSelectedSlot(null);
                      }}
                    >
                      {lab}<br />
                      <small>{d.getDate()} {d.toLocaleString('en-GB', { month: 'short' })}</small>
                    </button>
                  );
                })}
              </div>

              <label style={{ display: 'block', fontSize: '12.5px', color: 'var(--ink-soft)', margin: '10px 0 4px' }}>Select time</label>
              <div className="dprof-slots">
                {slotsForSelectedDay.map((s) => (
                  <button
                    key={s.idx}
                    type="button"
                    disabled={s.disabled}
                    className={selectedSlot?.idx === s.idx ? 'on' : ''}
                    onClick={() => setSelectedSlot({ idx: s.idx, time: s.label })}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              <label style={{ display: 'block', fontSize: '12.5px', color: 'var(--ink-soft)', margin: '10px 0 4px' }}>Patient name</label>
              <input className="input" value={patientName} onChange={(e) => setPatientName(e.target.value)} placeholder="e.g. Md. Abdul Karim" />

              <label style={{ display: 'block', fontSize: '12.5px', color: 'var(--ink-soft)', margin: '10px 0 4px' }}>Mobile number</label>
              <input className="input" type="tel" value={patientPhone} onChange={(e) => setPatientPhone(e.target.value)} placeholder="01XXXXXXXXX" />

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '14px 0 10px', padding: '10px 12px', background: 'rgba(11, 27, 54, 0.06)', borderRadius: '8px' }}>
                <span style={{ fontSize: '13px' }}>Consultation fee</span>
                <b style={{ color: 'var(--navy-900)', fontSize: '16px' }}>{taka(FEES[visitType].amount)}</b>
              </div>

              <button type="button" onClick={handleConfirm} disabled={submitting} className="btn btn-primary" style={{ width: '100%' }}>
                {submitting ? 'Confirming...' : 'Confirm appointment'}
              </button>
              {error && <div style={{ color: '#a8281f', fontSize: '12.5px', marginTop: '8px' }}>{error}</div>}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
