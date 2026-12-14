import React, { useState } from 'react';
import logoImg from '../assets/logo1.png';
import { StaffRole, staffApi } from '../services/api';

interface LabWorkflowPortalProps {
  token: string;
  role: StaffRole;
  onReportPublished?: () => void;
}

type LabSubTab = 'dash' | 'orders' | 'enter' | 'reports' | 'catalog';
type OrderStage = 'Ordered' | 'Collected' | 'Processing' | 'Ready';

interface ParamSpec {
  name: string;
  unit: string;
  low: number;
  high: number;
  critLow?: number;
  critHigh?: number;
}

interface TestCatalogItem {
  code: string;
  name: string;
  sample: string;
  tat: string;
  price: number;
  params: ParamSpec[];
}

interface LabOrder {
  id: string;
  patient: string;
  age: number;
  sex: 'Male' | 'Female';
  tests: string[];
  doctor: string;
  priority: 'Routine' | 'Urgent';
  stage: OrderStage;
  collectedAt: string;
  reportedAt?: string;
  informed?: boolean;
  results?: Record<string, number>;
}

const TEST_CATALOG: Record<string, TestCatalogItem> = {
  CBC: {
    code: 'CBC',
    name: 'Complete blood count (CBC)',
    sample: 'EDTA blood',
    tat: '4 hrs',
    price: 600,
    params: [
      { name: 'Haemoglobin', unit: 'g/dL', low: 12, high: 16, critLow: 7, critHigh: 20 },
      { name: 'Total WBC count', unit: '/µL', low: 4000, high: 11000, critLow: 2000, critHigh: 30000 },
      { name: 'Platelet count', unit: '/µL', low: 150000, high: 450000, critLow: 50000, critHigh: 1000000 },
      { name: 'Haematocrit', unit: '%', low: 36, high: 48 }
    ]
  },
  HBA: {
    code: 'HBA',
    name: 'HbA1c',
    sample: 'EDTA blood',
    tat: '6 hrs',
    price: 900,
    params: [{ name: 'HbA1c', unit: '%', low: 4, high: 5.6, critHigh: 14 }]
  },
  LIP: {
    code: 'LIP',
    name: 'Lipid profile',
    sample: 'Serum (fasting)',
    tat: '6 hrs',
    price: 1200,
    params: [
      { name: 'Total cholesterol', unit: 'mg/dL', low: 0, high: 200 },
      { name: 'HDL cholesterol', unit: 'mg/dL', low: 40, high: 100 },
      { name: 'LDL cholesterol', unit: 'mg/dL', low: 0, high: 100 },
      { name: 'Triglycerides', unit: 'mg/dL', low: 0, high: 150, critHigh: 1000 }
    ]
  },
  FBS: {
    code: 'FBS',
    name: 'Fasting blood glucose',
    sample: 'Fluoride plasma',
    tat: '2 hrs',
    price: 150,
    params: [{ name: 'Fasting glucose', unit: 'mg/dL', low: 70, high: 100, critLow: 50, critHigh: 400 }]
  },
  CRE: {
    code: 'CRE',
    name: 'Serum creatinine',
    sample: 'Serum',
    tat: '3 hrs',
    price: 350,
    params: [{ name: 'Creatinine', unit: 'mg/dL', low: 0.6, high: 1.2, critHigh: 6 }]
  },
  TSH: {
    code: 'TSH',
    name: 'Thyroid stimulating hormone (TSH)',
    sample: 'Serum',
    tat: '1 day',
    price: 800,
    params: [{ name: 'TSH', unit: 'mIU/L', low: 0.4, high: 4 }]
  },
  LFT: {
    code: 'LFT',
    name: 'Liver function test (LFT)',
    sample: 'Serum',
    tat: '6 hrs',
    price: 1100,
    params: [
      { name: 'ALT (SGPT)', unit: 'U/L', low: 7, high: 56 },
      { name: 'AST (SGOT)', unit: 'U/L', low: 10, high: 40 },
      { name: 'Total bilirubin', unit: 'mg/dL', low: 0.1, high: 1.2 }
    ]
  }
};

const INITIAL_ORDERS: LabOrder[] = [
  { id: 'LAB-2612-101', patient: 'Md. Abdul Karim', age: 58, sex: 'Male', tests: ['HBA', 'LIP'], doctor: 'Dr. Farhan Ahmed', priority: 'Routine', stage: 'Processing', collectedAt: '08:40' },
  { id: 'LAB-2612-102', patient: 'Nasrin Akter', age: 34, sex: 'Female', tests: ['CBC'], doctor: 'Dr. Farhan Ahmed', priority: 'Routine', stage: 'Collected', collectedAt: '09:05' },
  { id: 'LAB-2612-103', patient: 'Rahim Uddin', age: 46, sex: 'Male', tests: ['FBS', 'CRE'], doctor: 'Dr. Farhan Ahmed', priority: 'Urgent', stage: 'Ordered', collectedAt: '' },
  {
    id: 'LAB-2612-104',
    patient: 'Shirin Sultana',
    age: 62,
    sex: 'Female',
    tests: ['CBC', 'CRE'],
    doctor: 'Dr. Kamal Hasan',
    priority: 'Routine',
    stage: 'Ready',
    collectedAt: '07:50',
    reportedAt: '10:20',
    results: { 'CBC|0': 10.8, 'CBC|1': 7200, 'CBC|2': 260000, 'CBC|3': 33, 'CRE|0': 0.9 }
  },
  { id: 'LAB-2612-105', patient: 'Farida Begum', age: 51, sex: 'Female', tests: ['TSH'], doctor: 'Dr. Farhan Ahmed', priority: 'Routine', stage: 'Collected', collectedAt: '09:30' },
  { id: 'LAB-2612-106', patient: 'Jahid Hossain', age: 29, sex: 'Male', tests: ['CBC'], doctor: 'Dr. Farhan Ahmed', priority: 'Urgent', stage: 'Processing', collectedAt: '09:45' },
  {
    id: 'LAB-2612-107',
    patient: 'Md. Anwar Hossain',
    age: 54,
    sex: 'Male',
    tests: ['FBS', 'CRE'],
    doctor: 'Dr. Kamal Hasan',
    priority: 'Urgent',
    stage: 'Ready',
    collectedAt: '07:30',
    reportedAt: '09:10',
    informed: false,
    results: { 'FBS|0': 412, 'CRE|0': 1.9 }
  }
];

const getFlag = (v: number, p: ParamSpec) => {
  if (p.critLow !== undefined && v < p.critLow) return 'Critical low';
  if (p.critHigh !== undefined && v > p.critHigh) return 'Critical high';
  if (v < p.low) return 'Low';
  if (v > p.high) return 'High';
  return 'Normal';
};

const rngText = (p: ParamSpec) => (p.low === 0 ? `< ${p.high}` : p.high >= 1000000 ? `> ${p.low}` : `${p.low} – ${p.high}`);
const taka = (n: number) => `৳ ${n.toLocaleString('en-IN')}`;
const nowTime = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

export const LabWorkflowPortal: React.FC<LabWorkflowPortalProps> = ({ token, role, onReportPublished }) => {
  const [subTab, setSubTab] = useState<LabSubTab>('dash');
  const [orders, setOrders] = useState<LabOrder[]>(INITIAL_ORDERS);
  const [orderSearch, setOrderSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<string>('');
  const [selectedOrderId, setSelectedOrderId] = useState<string>(() => INITIAL_ORDERS.find((o) => o.stage === 'Processing')?.id || '');
  const [inputValues, setInputValues] = useState<Record<string, string>>({});
  const [viewingOrderId, setViewingOrderId] = useState<string>('LAB-2612-104');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2000);
  };

  const getOrderParams = (o: LabOrder) =>
    o.tests.flatMap((c) => TEST_CATALOG[c].params.map((p, i) => ({ code: c, idx: i, param: p, key: `${c}|${i}` })));

  const criticalItems = orders
    .filter((o) => o.results)
    .flatMap((o) =>
      getOrderParams(o)
        .filter((x) => {
          const val = o.results?.[x.key];
          return val !== undefined && getFlag(val, x.param).startsWith('Critical');
        })
        .map((x) => ({ order: o, item: x, val: o.results![x.key] }))
    );

  const abnormalCount = (o: LabOrder) =>
    o.results ? getOrderParams(o).filter((x) => getFlag(o.results![x.key], x.param) !== 'Normal').length : 0;

  const testsLabel = (o: LabOrder) => o.tests.map((c) => TEST_CATALOG[c].name).join(', ');

  const handleAdvanceOrder = (o: LabOrder) => {
    if (o.stage === 'Ordered') {
      setOrders((prev) => prev.map((x) => (x.id === o.id ? { ...x, stage: 'Collected', collectedAt: nowTime() } : x)));
      showToast(`Sample collected from ${o.patient}`);
    } else if (o.stage === 'Collected') {
      setOrders((prev) => prev.map((x) => (x.id === o.id ? { ...x, stage: 'Processing' } : x)));
      setSelectedOrderId(o.id);
      showToast('Processing started');
    } else if (o.stage === 'Processing') {
      setSelectedOrderId(o.id);
      setInputValues({});
      setSubTab('enter');
    } else {
      setViewingOrderId(o.id);
      setSubTab('reports');
    }
  };

  const handleMarkInformed = (orderId: string) => {
    setOrders((prev) => prev.map((x) => (x.id === orderId ? { ...x, informed: true } : x)));
    showToast('Marked as doctor informed');
  };

  const processingOrders = orders.filter((o) => o.stage === 'Processing');
  const activeEnterOrder = processingOrders.find((o) => o.id === selectedOrderId) || processingOrders[0] || null;

  const handlePublishResults = async () => {
    if (!activeEnterOrder) return;
    const allParams = getOrderParams(activeEnterOrder);
    const parsedResults: Record<string, number> = {};
    for (const item of allParams) {
      const raw = inputValues[item.key];
      if (raw === undefined || raw === '') {
        showToast('Enter every result before publishing');
        return;
      }
      parsedResults[item.key] = parseFloat(raw);
    }

    const repTime = nowTime();
    setOrders((prev) =>
      prev.map((x) =>
        x.id === activeEnterOrder.id
          ? { ...x, stage: 'Ready', reportedAt: repTime, informed: false, results: parsedResults }
          : x
      )
    );
    setViewingOrderId(activeEnterOrder.id);
    setSelectedOrderId('');
    setSubTab('orders');
    showToast(`Report published for ${activeEnterOrder.patient} & sent to Patient Portal!`);

    const invoiceNo = activeEnterOrder.id.replace('LAB', 'RPT');
    const reportPayload = {
      invoiceNo,
      patientName: activeEnterOrder.patient,
      patientAge: `${activeEnterOrder.age} Yrs`,
      patientGender: activeEnterOrder.sex,
      phone: '01700000000',
      doctor: activeEnterOrder.doctor,
      department: 'Pathology & Laboratory',
      testName: testsLabel(activeEnterOrder),
      date: new Date().toISOString().split('T')[0],
      status: 'Completed' as const,
      results: allParams.map((item) => {
        const val = parsedResults[item.key];
        const fl = getFlag(val, item.param);
        return {
          parameter: item.param.name,
          value: String(val),
          unit: item.param.unit,
          range: rngText(item.param),
          status: (fl.includes('High') || fl.includes('high') ? 'High' : fl.includes('Low') || fl.includes('low') ? 'Low' : 'Normal') as 'Normal' | 'High' | 'Low'
        };
      }),
      summary: 'Published via Laboratory Workflow Portal.',
      pathologist: 'Dr. Shabnam Rahman'
    };

    try {
      const raw = localStorage.getItem('ah_booked_reports');
      const existing = raw ? JSON.parse(raw) : [];
      existing.unshift({ id: activeEnterOrder.id, ...reportPayload });
      localStorage.setItem('ah_booked_reports', JSON.stringify(existing));
    } catch {
      // ignore storage error
    }

    if (role === 'admin' || role === 'staff') {
      await staffApi.createReport(token, reportPayload);
      onReportPublished?.();
    }
  };

  const countStage = (s: OrderStage) => orders.filter((o) => o.stage === s).length;
  const filteredOrders = orders.filter((o) => (!stageFilter || o.stage === stageFilter) && (o.patient + o.id).toLowerCase().includes(orderSearch.toLowerCase()));
  const readyOrders = orders.filter((o) => o.stage === 'Ready');
  const viewingOrder = readyOrders.find((o) => o.id === viewingOrderId) || readyOrders[0] || null;

  const tagStyle = (status: string): React.CSSProperties => {
    const s = status.toLowerCase();
    if (s === 'ready' || s === 'normal') return { background: '#dff1e6', color: '#1d7a45' };
    if (s === 'collected') return { background: '#e0ecf5', color: '#24577f' };
    if (s === 'processing') return { background: '#ece3f4', color: '#59338a' };
    if (s === 'urgent' || s.startsWith('critical')) return { background: '#f9e2df', color: '#a8281f' };
    if (s === 'routine') return { background: '#f1f5f9', color: '#475569' };
    return { background: '#fbf1d9', color: '#b87a0a' };
  };

  return (
    <div style={{ display: 'grid', gap: '18px' }}>
      <style>{`
        .lw-res { display: grid; grid-template-columns: 1.6fr 1fr 70px 1.1fr 120px; gap: 8px 10px; align-items: center; margin-bottom: 6px; }
        .lw-report { background: #ffffff; border: 2px solid #0B1B36; border-radius: 8px; padding: 22px 26px; }
        .lw-rh { display: flex; justify-content: space-between; gap: 16px; border-bottom: 4px solid #0B1B36; padding-bottom: 10px; margin-bottom: 12px; flex-wrap: wrap; }
        .lw-rp { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 6px 14px; background: #f4f6fa; padding: 10px 12px; border-radius: 8px; margin-bottom: 10px; }
        .lw-rp small { display: block; color: #64748B; font-size: 11px; }
        @media (max-width: 780px) { .lw-res { grid-template-columns: 1fr 1fr; } }
        @page { size: A4; margin: 8mm; }
        @media print {
          html, body, #root { height: 277mm !important; max-height: 277mm !important; overflow: hidden !important; background: #fff !important; margin: 0 !important; padding: 0 !important; }
          body * { visibility: hidden !important; }
          .lw-report, .lw-report * { visibility: visible !important; }
          .lw-report { position: fixed !important; left: 0 !important; top: 0 !important; width: 100% !important; max-width: none !important; border: none !important; margin: 0 !important; padding: 10px 18px !important; }
          * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
        }
      `}</style>

      {/* SUB-TABS */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        {(
          [
            ['dash', 'Lab Dashboard'],
            ['orders', 'Test Orders'],
            ['enter', 'Enter Results'],
            ['reports', 'Ready Reports'],
            ['catalog', 'Test Catalog']
          ] as [LabSubTab, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setSubTab(key)}
            className={`btn ${subTab === key ? 'btn-primary' : 'btn-ghost'}`}
            style={{ minHeight: '38px', padding: '7px 15px' }}
          >
            {label}
          </button>
        ))}
      </div>

      {/* 5 KPI CARDS */}
      <div className="kpi-grid" style={{ marginBottom: 0 }}>
        <div className="card" style={{ padding: '14px 16px' }}>
          <span style={{ fontSize: '12px', color: 'var(--ink-soft)', fontWeight: 600 }}>Orders Today</span>
          <b style={{ display: 'block', fontSize: '24px', color: 'var(--navy-900)', marginTop: '4px' }}>{orders.length}</b>
        </div>
        <div className="card" style={{ padding: '14px 16px' }}>
          <span style={{ fontSize: '12px', color: 'var(--ink-soft)', fontWeight: 600 }}>Awaiting Sample</span>
          <b style={{ display: 'block', fontSize: '24px', color: '#b87a0a', marginTop: '4px' }}>{countStage('Ordered')}</b>
        </div>
        <div className="card" style={{ padding: '14px 16px' }}>
          <span style={{ fontSize: '12px', color: 'var(--ink-soft)', fontWeight: 600 }}>In Progress</span>
          <b style={{ display: 'block', fontSize: '24px', color: '#24577f', marginTop: '4px' }}>{countStage('Collected') + countStage('Processing')}</b>
        </div>
        <div className="card" style={{ padding: '14px 16px' }}>
          <span style={{ fontSize: '12px', color: 'var(--ink-soft)', fontWeight: 600 }}>Reports Ready</span>
          <b style={{ display: 'block', fontSize: '24px', color: '#1d7a45', marginTop: '4px' }}>{countStage('Ready')}</b>
        </div>
        <div className="card" style={{ padding: '14px 16px' }}>
          <span style={{ fontSize: '12px', color: 'var(--ink-soft)', fontWeight: 600 }}>Critical Values</span>
          <b style={{ display: 'block', fontSize: '24px', color: '#a8281f', marginTop: '4px' }}>{criticalItems.length}</b>
        </div>
      </div>

      {/* DASHBOARD */}
      {subTab === 'dash' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: '18px' }}>
          <div className="card">
            <h3 style={{ fontSize: '16px', color: 'var(--navy-900)', marginBottom: '14px' }}>Orders by Stage</h3>
            <div style={{ display: 'grid', gap: '12px' }}>
              {(['Ordered', 'Collected', 'Processing', 'Ready'] as OrderStage[]).map((st) => {
                const n = countStage(st);
                return (
                  <div key={st} style={{ display: 'grid', gridTemplateColumns: '100px 1fr 30px', gap: '10px', alignItems: 'center', fontSize: '13.5px' }}>
                    <span style={{ fontWeight: 600 }}>{st}</span>
                    <div style={{ height: '14px', background: 'var(--paper-dim)', borderRadius: '4px', overflow: 'hidden' }}>
                      <div style={{ width: `${(n / orders.length) * 100}%`, height: '100%', background: 'var(--navy-900)', borderRadius: '4px' }} />
                    </div>
                    <b>{n}</b>
                  </div>
                );
              })}
            </div>
            <p style={{ fontSize: '12px', color: 'var(--ink-soft)', marginTop: '12px', marginBottom: 0 }}>Urgent orders are processed first.</p>
          </div>

          <div className="card">
            <h3 style={{ fontSize: '16px', color: 'var(--navy-900)', marginBottom: '14px' }}>Critical Values</h3>
            {criticalItems.length === 0 ? (
              <p style={{ color: 'var(--ink-soft)', margin: 0 }}>No critical values today.</p>
            ) : (
              <div style={{ display: 'grid', gap: '10px' }}>
                {criticalItems.map(({ order, item, val }) => (
                  <div
                    key={`${order.id}-${item.key}`}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '12px',
                      padding: '12px 14px',
                      borderRadius: '10px',
                      border: order.informed ? '1px solid #a9d6b9' : '1px solid #e9b9b3',
                      background: order.informed ? '#dff1e6' : '#f9e2df',
                      flexWrap: 'wrap'
                    }}
                  >
                    <div style={{ fontSize: '13px' }}>
                      <b>{order.patient}</b>
                      <div>{item.param.name}: <b>{val.toLocaleString('en-IN')} {item.param.unit}</b> ({getFlag(val, item.param).toLowerCase()})</div>
                      <small style={{ color: 'var(--ink-soft)' }}>Ordered by {order.doctor}</small>
                    </div>
                    {order.informed ? (
                      <span className="badge" style={tagStyle('normal')}>Doctor informed</span>
                    ) : (
                      <button type="button" onClick={() => handleMarkInformed(order.id)} className="btn btn-primary" style={{ minHeight: '32px', padding: '5px 12px', fontSize: '12px' }}>
                        Mark doctor informed
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TEST ORDERS */}
      {subTab === 'orders' && (
        <div className="card">
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '14px' }}>
            <input
              type="search"
              className="input"
              style={{ maxWidth: '280px' }}
              placeholder="Search patient or order ID..."
              value={orderSearch}
              onChange={(e) => setOrderSearch(e.target.value)}
            />
            <select className="input" style={{ maxWidth: '180px' }} value={stageFilter} onChange={(e) => setStageFilter(e.target.value)}>
              <option value="">All stages</option>
              <option value="Ordered">Ordered</option>
              <option value="Collected">Collected</option>
              <option value="Processing">Processing</option>
              <option value="Ready">Ready</option>
            </select>
          </div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Order</th><th>Patient</th><th>Tests</th><th>Priority</th><th>Stage</th><th /></tr></thead>
              <tbody>
                {filteredOrders.map((o) => {
                  const nextLabel: Record<OrderStage, string> = {
                    Ordered: 'Collect sample',
                    Collected: 'Start processing',
                    Processing: 'Enter results',
                    Ready: 'View report'
                  };
                  return (
                    <tr key={o.id}>
                      <td><b>{o.id}</b></td>
                      <td><b>{o.patient}</b><div style={{ fontSize: '12px', color: 'var(--ink-soft)' }}>{o.age} yrs · {o.sex}</div></td>
                      <td>{testsLabel(o)}</td>
                      <td><span className="badge" style={tagStyle(o.priority)}>{o.priority}</span></td>
                      <td><span className="badge" style={tagStyle(o.stage)}>{o.stage}</span></td>
                      <td>
                        <button
                          type="button"
                          onClick={() => handleAdvanceOrder(o)}
                          className={`btn ${o.stage === 'Ready' ? 'btn-ghost' : 'btn-primary'}`}
                          style={{ minHeight: '32px', padding: '4px 12px', fontSize: '12px' }}
                        >
                          {nextLabel[o.stage]}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ENTER RESULTS */}
      {subTab === 'enter' && (
        <div className="card">
          <div style={{ marginBottom: '14px' }}>
            <select
              className="input"
              style={{ maxWidth: '340px' }}
              value={activeEnterOrder?.id || ''}
              onChange={(e) => {
                setSelectedOrderId(e.target.value);
                setInputValues({});
              }}
            >
              {processingOrders.length === 0 ? (
                <option value="">No orders in processing</option>
              ) : (
                processingOrders.map((o) => <option key={o.id} value={o.id}>{o.id} · {o.patient}</option>)
              )}
            </select>
          </div>

          {!activeEnterOrder ? (
            <p style={{ color: 'var(--ink-soft)' }}>Start processing an order from Test Orders to enter its results here.</p>
          ) : (
            <div>
              <p style={{ color: 'var(--ink-soft)', fontSize: '13.5px', marginBottom: '12px' }}>
                <b>{activeEnterOrder.patient}</b> · {activeEnterOrder.age} yrs · {activeEnterOrder.sex} · Sample collected {activeEnterOrder.collectedAt}
              </p>
              <div className="lw-res" style={{ fontWeight: 700, fontSize: '12.5px', color: 'var(--ink-soft)', borderBottom: '2px solid var(--line)', paddingBottom: '6px' }}>
                <span>Parameter</span><span>Result</span><span>Unit</span><span>Reference</span><span>Flag</span>
              </div>

              {activeEnterOrder.tests.map((c) => (
                <div key={c}>
                  <div style={{ margin: '14px 0 6px', fontWeight: 700, color: 'var(--navy-900)' }}>{TEST_CATALOG[c].name}</div>
                  {TEST_CATALOG[c].params.map((p, idx) => {
                    const key = `${c}|${idx}`;
                    const valStr = inputValues[key] ?? '';
                    const flagVal = valStr !== '' ? getFlag(parseFloat(valStr), p) : '';
                    return (
                      <div key={key} className="lw-res">
                        <span style={{ fontSize: '13.5px' }}>{p.name}</span>
                        <input
                          type="number"
                          step="any"
                          min={0}
                          className="input"
                          style={{ padding: '6px 8px' }}
                          value={valStr}
                          onChange={(e) => setInputValues((prev) => ({ ...prev, [key]: e.target.value }))}
                        />
                        <span style={{ fontSize: '13px' }}>{p.unit}</span>
                        <span style={{ fontSize: '13px', color: 'var(--ink-soft)' }}>{rngText(p)}</span>
                        <span>{flagVal && <span className="badge" style={tagStyle(flagVal)}>{flagVal}</span>}</span>
                      </div>
                    );
                  })}
                </div>
              ))}

              <button type="button" onClick={handlePublishResults} className="btn btn-primary" style={{ marginTop: '16px' }}>
                Save and publish report
              </button>
            </div>
          )}
        </div>
      )}

      {/* READY REPORTS */}
      {subTab === 'reports' && (
        <div style={{ display: 'grid', gap: '18px' }}>
          <div className="card">
            <div className="table-wrap">
              <table>
                <thead><tr><th>Report</th><th>Patient</th><th>Tests</th><th>Reported</th><th>Abnormal</th><th /></tr></thead>
                <tbody>
                  {readyOrders.map((o) => {
                    const abn = abnormalCount(o);
                    return (
                      <tr key={o.id}>
                        <td><b>{o.id.replace('LAB', 'RPT')}</b></td>
                        <td>{o.patient}</td>
                        <td>{testsLabel(o)}</td>
                        <td>{o.reportedAt}</td>
                        <td>
                          <span className="badge" style={tagStyle(abn ? 'Ordered' : 'Ready')}>
                            {abn ? `${abn} flagged` : 'All normal'}
                          </span>
                        </td>
                        <td>
                          <button type="button" onClick={() => setViewingOrderId(o.id)} className="btn btn-ghost" style={{ minHeight: '32px', padding: '4px 12px', fontSize: '12px' }}>
                            View report
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {viewingOrder && viewingOrder.results && (
            <div className="card">
              <div style={{ marginBottom: '12px' }}>
                <button type="button" onClick={() => window.print()} className="btn btn-primary">Print report</button>
              </div>
              <div className="lw-report">
                <div className="lw-rh">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <img src={logoImg} alt="Logo" style={{ height: '42px', background: '#0B1B36', padding: '5px 8px', borderRadius: '8px' }} />
                    <div>
                      <h3 style={{ margin: 0, color: '#0B1B36', fontSize: '19px' }}>Abraham Healthcare</h3>
                      <div style={{ fontSize: '12px', color: '#64748B' }}>Department of Pathology &amp; Laboratory · Gulshan-2, Dhaka</div>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <b style={{ color: '#0B1B36' }}>LABORATORY REPORT</b>
                    <div style={{ fontSize: '12px', color: '#64748B' }}>{viewingOrder.id.replace('LAB', 'RPT')}</div>
                  </div>
                </div>

                <div className="lw-rp">
                  <div><small>Patient</small><b>{viewingOrder.patient}</b></div>
                  <div><small>Age / Sex</small>{viewingOrder.age} yrs / {viewingOrder.sex}</div>
                  <div><small>Referred by</small>{viewingOrder.doctor}</div>
                  <div><small>Sample collected</small>{viewingOrder.collectedAt}</div>
                  <div><small>Reported</small>{viewingOrder.reportedAt}</div>
                </div>

                {viewingOrder.tests.map((c) => (
                  <div key={c} style={{ marginTop: '14px' }}>
                    <div style={{ fontWeight: 700, color: '#0B1B36', marginBottom: '4px' }}>
                      {TEST_CATALOG[c].name} <span style={{ fontWeight: 400, fontSize: '12px', color: '#64748B' }}>· {TEST_CATALOG[c].sample}</span>
                    </div>
                    <div className="table-wrap">
                      <table>
                        <thead><tr><th>Parameter</th><th style={{ textAlign: 'right' }}>Result</th><th>Unit</th><th>Reference range</th><th>Flag</th></tr></thead>
                        <tbody>
                          {TEST_CATALOG[c].params.map((p, idx) => {
                            const v = viewingOrder.results![`${c}|${idx}`];
                            const fl = getFlag(v, p);
                            return (
                              <tr key={idx}>
                                <td>{p.name}</td>
                                <td style={{ textAlign: 'right', fontWeight: 700, color: fl === 'Normal' ? '#0F172A' : '#a8281f' }}>{v.toLocaleString('en-IN')}</td>
                                <td>{p.unit}</td>
                                <td>{rngText(p)}</td>
                                <td>{fl !== 'Normal' && <span className="badge" style={tagStyle(fl)}>{fl}</span>}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}

                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '30px', gap: '16px', flexWrap: 'wrap' }}>
                  <div style={{ borderTop: '1px solid #0B1B36', paddingTop: '4px', minWidth: '180px', textAlign: 'center', fontSize: '12px' }}>
                    Rubina Yasmin<br />Medical Technologist
                  </div>
                  <div style={{ borderTop: '1px solid #0B1B36', paddingTop: '4px', minWidth: '180px', textAlign: 'center', fontSize: '12px' }}>
                    Dr. Shabnam Rahman<br />MBBS, MD (Pathology)
                  </div>
                </div>
                <div style={{ marginTop: '12px', fontSize: '11px', color: '#64748B' }}>
                  Flagged values are outside the reference range. Results must be interpreted by a physician with the clinical picture.
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TEST CATALOG */}
      {subTab === 'catalog' && (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead><tr><th>Test</th><th>Sample</th><th>Parameters</th><th>Report Time</th><th style={{ textAlign: 'right' }}>Price</th></tr></thead>
              <tbody>
                {Object.values(TEST_CATALOG).map((t) => (
                  <tr key={t.code}>
                    <td><b>{t.name}</b></td>
                    <td>{t.sample}</td>
                    <td>{t.params.length}</td>
                    <td>{t.tat}</td>
                    <td style={{ textAlign: 'right', fontWeight: 700 }}>{taka(t.price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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
