import React, { useEffect, useState } from 'react';
import { AccountsSummary, AccountTransaction, StaffRole, staffApi } from '../services/api';

interface AccountsSectionProps {
  token: string;
  role: StaffRole;
}

type AccountSubTab = 'overview' | 'bills' | 'claims' | 'payables' | 'ledger';

interface PatientBill {
  id: string;
  patient: string;
  department: string;
  total: number;
  paid: number;
}

interface InsuranceClaim {
  ref: string;
  insurer: string;
  patient: string;
  amount: number;
  submitted: string;
  status: 'Submitted' | 'Approved' | 'Rejected' | 'Settled';
}

interface VendorPayable {
  id: string;
  vendor: string;
  category: string;
  amount: number;
  due: string;
  paid: boolean;
  overdue?: boolean;
}

const INITIAL_BILLS: PatientBill[] = [
  { id: 'INV-24081', patient: 'Md. Abdul Karim', department: 'IPD – Medicine', total: 68500, paid: 30000 },
  { id: 'INV-24082', patient: 'Nasrin Akter', department: 'Diagnostics', total: 4200, paid: 4200 },
  { id: 'INV-24083', patient: 'Rahim Uddin', department: 'Emergency', total: 12800, paid: 0 },
  { id: 'INV-24084', patient: 'Sumaiya Islam', department: 'OPD – Gynae', total: 1500, paid: 1500 },
  { id: 'INV-24085', patient: 'Tanvir Hasan', department: 'OT – Orthopedics', total: 215000, paid: 100000 },
  { id: 'INV-24086', patient: 'Farida Begum', department: 'Pharmacy', total: 3650, paid: 0 },
  { id: 'INV-24087', patient: 'Jahid Hossain', department: 'Diagnostics', total: 9800, paid: 9800 },
  { id: 'INV-24088', patient: 'Shirin Sultana', department: 'IPD – Cabin', total: 46200, paid: 20000 }
];

const INITIAL_CLAIMS: InsuranceClaim[] = [
  { ref: 'CLM-5521', insurer: 'Green Delta Insurance', patient: 'Tanvir Hasan', amount: 115000, submitted: '11 Dec', status: 'Submitted' },
  { ref: 'CLM-5518', insurer: 'Pragati Life', patient: 'Md. Abdul Karim', amount: 38500, submitted: '09 Dec', status: 'Approved' },
  { ref: 'CLM-5509', insurer: 'MetLife Bangladesh', patient: 'Shirin Sultana', amount: 26200, submitted: '06 Dec', status: 'Rejected' },
  { ref: 'CLM-5497', insurer: 'Delta Life', patient: 'Anwar Hossain', amount: 54000, submitted: '01 Dec', status: 'Settled' },
  { ref: 'CLM-5530', insurer: 'Green Delta Insurance', patient: 'Rahim Uddin', amount: 12800, submitted: '12 Dec', status: 'Submitted' }
];

const INITIAL_PAYABLES: VendorPayable[] = [
  { id: 'VP-01', vendor: 'MedSupply BD Ltd.', category: 'Medical consumables', amount: 385000, due: '15 Dec', paid: false },
  { id: 'VP-02', vendor: 'Square Pharma Distributors', category: 'Medicines', amount: 620000, due: '18 Dec', paid: false },
  { id: 'VP-03', vendor: 'Dhaka Oxygen Co.', category: 'Medical gas', amount: 48000, due: '10 Dec', paid: false, overdue: true },
  { id: 'VP-04', vendor: 'CleanCare Services', category: 'Housekeeping', amount: 92000, due: '20 Dec', paid: false },
  { id: 'VP-05', vendor: 'Bashundhara Power', category: 'Utilities', amount: 210000, due: '05 Dec', paid: true }
];

const DEPT_REVENUE: [string, number][] = [
  ['OPD', 420000],
  ['IPD', 1280000],
  ['Pharmacy', 760000],
  ['Diagnostics', 540000],
  ['OT', 930000],
  ['Emergency', 310000]
];

const INCOME_CATEGORIES = ['Doctor Consultation', 'Lab & Diagnostics', 'Pharmacy & Medicine', 'Emergency & IPD', 'Other Income'];
const EXPENSE_CATEGORIES = ['Staff & Doctor Payout', 'Lab Reagents & Supplies', 'Medical Equipment', 'Utilities & Maintenance', 'Vendor Payment', 'Other Expense'];
const PAYMENT_METHODS = ['Cash', 'bKash', 'Nagad', 'Card', 'Bank Transfer'];

const taka = (n: number) => `৳ ${(Number(n) || 0).toLocaleString('en-IN')}`;

export const AccountsSection: React.FC<AccountsSectionProps> = ({ token, role }) => {
  const isAdmin = role === 'admin';
  const [subTab, setSubTab] = useState<AccountSubTab>('overview');
  const [summary, setSummary] = useState<AccountsSummary | null>(null);
  const [transactions, setTransactions] = useState<AccountTransaction[]>([]);
  const [bills, setBills] = useState<PatientBill[]>(INITIAL_BILLS);
  const [claims] = useState<InsuranceClaim[]>(INITIAL_CLAIMS);
  const [payables, setPayables] = useState<VendorPayable[]>(INITIAL_PAYABLES);

  const [billSearch, setBillSearch] = useState('');
  const [billStatusFilter, setBillStatusFilter] = useState('');
  const [claimFilter, setClaimFilter] = useState('');
  const [ledgerFilter, setLedgerFilter] = useState<'all' | 'income' | 'expense'>('all');
  const [ledgerSearch, setLedgerSearch] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [modalType, setModalType] = useState<'income' | 'expense' | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    category: INCOME_CATEGORIES[0],
    title: '',
    amount: '',
    paymentMethod: 'Cash',
    referenceNo: '',
    date: new Date().toISOString().split('T')[0],
    notes: ''
  });

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2400);
  };

  const loadAccounts = async () => {
    try {
      const [sum, txns] = await Promise.all([
        staffApi.getAccountsSummary(token),
        staffApi.getTransactions(token)
      ]);
      setSummary(sum);
      setTransactions(txns);
    } catch {
      // keep existing UI state if offline
    }
  };

  useEffect(() => {
    loadAccounts();
  }, [token]);

  const billStatus = (b: PatientBill): 'Paid' | 'Partial' | 'Unpaid' =>
    b.paid >= b.total ? 'Paid' : b.paid > 0 ? 'Partial' : 'Unpaid';

  const handleCollectPayment = async (bill: PatientBill) => {
    const due = bill.total - bill.paid;
    if (due <= 0) return;

    setBills((prev) => prev.map((b) => (b.id === bill.id ? { ...b, paid: b.total } : b)));
    showToast(`Payment ${taka(due)} collected for ${bill.patient}`);

    await staffApi.createTransaction(token, {
      type: 'income',
      category: bill.department.includes('Diagnostics') ? 'Lab & Diagnostics' : bill.department.includes('Pharmacy') ? 'Pharmacy & Medicine' : 'Emergency & IPD',
      title: `Patient Bill Settlement - ${bill.patient}`,
      amount: due,
      paymentMethod: 'Cash',
      referenceNo: bill.id,
      date: new Date().toISOString().split('T')[0],
      notes: `Collected full due for ${bill.department}`
    });
    loadAccounts();
  };

  const handleMarkVendorPaid = async (payable: VendorPayable) => {
    if (payable.paid) return;
    setPayables((prev) => prev.map((p) => (p.id === payable.id ? { ...p, paid: true } : p)));
    showToast(`Paid ${taka(payable.amount)} to ${payable.vendor}`);

    await staffApi.createTransaction(token, {
      type: 'expense',
      category: 'Vendor Payment',
      title: `Vendor Payable - ${payable.vendor}`,
      amount: payable.amount,
      paymentMethod: 'Bank Transfer',
      referenceNo: payable.id,
      date: new Date().toISOString().split('T')[0],
      notes: payable.category
    });
    loadAccounts();
  };

  const openModal = (type: 'income' | 'expense') => {
    setForm({
      category: type === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0],
      title: '',
      amount: '',
      paymentMethod: 'Cash',
      referenceNo: `${type === 'income' ? 'REC' : 'VCH'}-${Math.floor(1000 + Math.random() * 9000)}`,
      date: new Date().toISOString().split('T')[0],
      notes: ''
    });
    setModalType(type);
  };

  const handleCreateTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalType) return;
    setSubmitting(true);
    const res = await staffApi.createTransaction(token, {
      type: modalType,
      category: form.category,
      title: form.title,
      amount: Number(form.amount),
      paymentMethod: form.paymentMethod,
      referenceNo: form.referenceNo,
      date: form.date,
      notes: form.notes
    });
    setSubmitting(false);
    if (res.success) {
      setModalType(null);
      showToast(`${modalType === 'income' ? 'Income' : 'Expense'} recorded successfully`);
      loadAccounts();
    } else {
      alert(res.error || 'Could not record transaction.');
    }
  };

  const handleDeleteTxn = async (id: string) => {
    if (!confirm('Delete this ledger entry permanently?')) return;
    const ok = await staffApi.deleteTransaction(token, id);
    if (ok) {
      showToast('Ledger entry deleted');
      loadAccounts();
    }
  };

  const outstandingDues = bills.reduce((s, b) => s + (b.total - b.paid), 0);
  const pendingClaims = claims.filter((c) => c.status === 'Submitted').reduce((s, c) => s + c.amount, 0);
  const openPayables = payables.filter((p) => !p.paid).reduce((s, p) => s + p.amount, 0);
  const collectedToday = summary?.todayIncome || 184500;
  const maxDeptRev = Math.max(...DEPT_REVENUE.map((d) => d[1]));

  const filteredBills = bills.filter((b) => {
    const st = billStatus(b);
    const matchStatus = !billStatusFilter || st === billStatusFilter;
    const q = billSearch.toLowerCase();
    const matchQ = !q || b.patient.toLowerCase().includes(q) || b.id.toLowerCase().includes(q) || b.department.toLowerCase().includes(q);
    return matchStatus && matchQ;
  });

  const filteredClaims = claims.filter((c) => !claimFilter || c.status === claimFilter);

  const filteredTxns = transactions.filter((t) => {
    const matchType = ledgerFilter === 'all' || t.type === ledgerFilter;
    const q = ledgerSearch.toLowerCase();
    const matchQ = !q || t.title.toLowerCase().includes(q) || t.category.toLowerCase().includes(q) || t.referenceNo.toLowerCase().includes(q) || t.recordedBy.toLowerCase().includes(q);
    return matchType && matchQ;
  });

  const tagStyle = (status: string): React.CSSProperties => {
    const s = status.toLowerCase();
    if (s === 'paid' || s === 'approved' || s === 'income') return { background: '#dff1e6', color: '#1d7a45' };
    if (s === 'partial' || s === 'submitted') return { background: '#fbf1d9', color: '#b87a0a' };
    if (s === 'settled') return { background: '#e0ecf5', color: '#24577f' };
    return { background: '#f9e2df', color: '#a8281f' };
  };

  return (
    <div style={{ display: 'grid', gap: '20px' }}>
      {/* SUB-NAVIGATION BAR */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {(
            [
              ['overview', 'Overview'],
              ['bills', 'Patient Bills'],
              ['claims', 'Insurance Claims'],
              ['payables', 'Vendor Payables'],
              ['ledger', 'Cashflow Ledger (A–Z)']
            ] as [AccountSubTab, string][]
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
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button type="button" onClick={() => openModal('income')} className="btn" style={{ background: '#16A34A', color: '#fff', minHeight: '38px' }}>
            + Income (জমা)
          </button>
          <button type="button" onClick={() => openModal('expense')} className="btn" style={{ background: '#DC2626', color: '#fff', minHeight: '38px' }}>
            + Expense (খরচ)
          </button>
        </div>
      </div>

      {/* 4 KPI CARDS */}
      <div className="kpi-grid" style={{ marginBottom: 0 }}>
        <div className="card" style={{ padding: '16px 18px' }}>
          <span style={{ fontSize: '12px', color: 'var(--ink-soft)', fontWeight: 600 }}>Collected Today</span>
          <b style={{ display: 'block', fontSize: '24px', color: 'var(--navy-900)', marginTop: '4px' }}>{taka(collectedToday)}</b>
          <span style={{ fontSize: '11.5px', color: '#1d7a45', fontWeight: 600 }}>Total Income: {taka(summary?.totalIncome || 0)}</span>
        </div>

        <div className="card" style={{ padding: '16px 18px' }}>
          <span style={{ fontSize: '12px', color: 'var(--ink-soft)', fontWeight: 600 }}>Outstanding Patient Dues</span>
          <b style={{ display: 'block', fontSize: '24px', color: '#a8281f', marginTop: '4px' }}>{taka(outstandingDues)}</b>
          <span style={{ fontSize: '11.5px', color: 'var(--ink-soft)' }}>{bills.filter((b) => b.total > b.paid).length} pending invoices</span>
        </div>

        <div className="card" style={{ padding: '16px 18px' }}>
          <span style={{ fontSize: '12px', color: 'var(--ink-soft)', fontWeight: 600 }}>Claims Awaiting Insurer</span>
          <b style={{ display: 'block', fontSize: '24px', color: 'var(--navy-900)', marginTop: '4px' }}>{taka(pendingClaims)}</b>
          <span style={{ fontSize: '11.5px', color: '#b87a0a', fontWeight: 600 }}>{claims.filter((c) => c.status === 'Submitted').length} submitted claims</span>
        </div>

        <div className="card" style={{ padding: '16px 18px' }}>
          <span style={{ fontSize: '12px', color: 'var(--ink-soft)', fontWeight: 600 }}>Vendor Payables Open</span>
          <b style={{ display: 'block', fontSize: '24px', color: 'var(--navy-900)', marginTop: '4px' }}>{taka(openPayables)}</b>
          <span style={{ fontSize: '11.5px', color: 'var(--ink-soft)' }}>Net Ledger: {taka(summary?.netBalance || 0)}</span>
        </div>
      </div>

      {/* OVERVIEW TAB */}
      {subTab === 'overview' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '18px' }}>
          <div className="card">
            <h3 style={{ fontSize: '16px', color: 'var(--navy-900)', marginBottom: '16px' }}>Revenue by Department (This Month)</h3>
            <div style={{ display: 'grid', gap: '12px' }}>
              {DEPT_REVENUE.map(([dept, val]) => (
                <div key={dept} style={{ display: 'grid', gridTemplateColumns: '95px 1fr 95px', gap: '10px', alignItems: 'center', fontSize: '13.5px' }}>
                  <span style={{ fontWeight: 600, color: 'var(--navy-900)' }}>{dept}</span>
                  <div style={{ height: '14px', background: 'var(--paper-dim)', borderRadius: '4px', overflow: 'hidden' }}>
                    <div style={{ width: `${(val / maxDeptRev) * 100}%`, height: '100%', background: 'linear-gradient(90deg, var(--navy-900), #1e3a6e)', borderRadius: '4px' }} />
                  </div>
                  <b style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums', color: 'var(--navy-900)' }}>{taka(val)}</b>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h3 style={{ fontSize: '16px', color: 'var(--navy-900)' }}>Latest Transactions</h3>
              <button type="button" onClick={() => setSubTab('ledger')} className="btn btn-ghost" style={{ minHeight: '32px', padding: '4px 10px', fontSize: '12px' }}>
                Full Ledger →
              </button>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Description</th>
                    <th>Type</th>
                    <th style={{ textAlign: 'right' }}>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.slice(0, 6).map((t) => (
                    <tr key={t.id}>
                      <td style={{ whiteSpace: 'nowrap' }}>{t.date}</td>
                      <td>
                        <b>{t.title}</b>
                        <div style={{ fontSize: '11.5px', color: 'var(--ink-soft)' }}>{t.category} • {t.paymentMethod}</div>
                      </td>
                      <td>
                        <span className="badge" style={{ ...tagStyle(t.type), textTransform: 'uppercase' }}>{t.type}</span>
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: 700, color: t.type === 'income' ? '#1d7a45' : '#a8281f', whiteSpace: 'nowrap' }}>
                        {t.type === 'income' ? '+' : '-'} {taka(t.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* PATIENT BILLS TAB */}
      {subTab === 'bills' && (
        <div className="card">
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '16px' }}>
            <input
              type="search"
              className="input"
              style={{ maxWidth: '300px' }}
              placeholder="Search patient or invoice..."
              value={billSearch}
              onChange={(e) => setBillSearch(e.target.value)}
            />
            <select
              className="input"
              style={{ maxWidth: '180px' }}
              value={billStatusFilter}
              onChange={(e) => setBillStatusFilter(e.target.value)}
            >
              <option value="">All statuses</option>
              <option value="Unpaid">Unpaid</option>
              <option value="Partial">Partial</option>
              <option value="Paid">Paid</option>
            </select>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Patient</th>
                  <th>Department</th>
                  <th style={{ textAlign: 'right' }}>Total</th>
                  <th style={{ textAlign: 'right' }}>Paid</th>
                  <th style={{ textAlign: 'right' }}>Due</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {filteredBills.map((b) => {
                  const st = billStatus(b);
                  const due = b.total - b.paid;
                  return (
                    <tr key={b.id}>
                      <td><b>{b.id}</b></td>
                      <td>{b.patient}</td>
                      <td>{b.department}</td>
                      <td style={{ textAlign: 'right' }}>{taka(b.total)}</td>
                      <td style={{ textAlign: 'right' }}>{taka(b.paid)}</td>
                      <td style={{ textAlign: 'right', fontWeight: 700, color: due > 0 ? '#a8281f' : '#1d7a45' }}>{taka(due)}</td>
                      <td><span className="badge" style={tagStyle(st)}>{st}</span></td>
                      <td>
                        {due > 0 && (
                          <button type="button" onClick={() => handleCollectPayment(b)} className="btn btn-primary" style={{ minHeight: '32px', padding: '4px 12px', fontSize: '12px' }}>
                            Collect payment
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p style={{ fontSize: '12px', color: 'var(--ink-soft)', marginTop: '10px', marginBottom: 0 }}>
            Collect payment marks the full balance as received in cash and records it to the Neon PostgreSQL Accounts Ledger.
          </p>
        </div>
      )}

      {/* INSURANCE CLAIMS TAB */}
      {subTab === 'claims' && (
        <div className="card">
          <div style={{ marginBottom: '16px' }}>
            <select className="input" style={{ maxWidth: '200px' }} value={claimFilter} onChange={(e) => setClaimFilter(e.target.value)}>
              <option value="">All claims</option>
              <option value="Submitted">Submitted</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
              <option value="Settled">Settled</option>
            </select>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Insurer</th>
                  <th>Patient</th>
                  <th style={{ textAlign: 'right' }}>Amount</th>
                  <th>Submitted</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredClaims.map((c) => (
                  <tr key={c.ref}>
                    <td><b>{c.ref}</b></td>
                    <td>{c.insurer}</td>
                    <td>{c.patient}</td>
                    <td style={{ textAlign: 'right', fontWeight: 700 }}>{taka(c.amount)}</td>
                    <td>{c.submitted}</td>
                    <td><span className="badge" style={tagStyle(c.status)}>{c.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VENDOR PAYABLES TAB */}
      {subTab === 'payables' && (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Vendor</th>
                  <th>Category</th>
                  <th style={{ textAlign: 'right' }}>Amount</th>
                  <th>Due</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {payables.map((p) => {
                  const st = p.paid ? 'Paid' : p.overdue ? 'Overdue' : 'Unpaid';
                  return (
                    <tr key={p.id}>
                      <td><b>{p.vendor}</b></td>
                      <td>{p.category}</td>
                      <td style={{ textAlign: 'right', fontWeight: 700 }}>{taka(p.amount)}</td>
                      <td>{p.due}</td>
                      <td><span className="badge" style={tagStyle(st)}>{st}</span></td>
                      <td>
                        {!p.paid && (
                          <button type="button" onClick={() => handleMarkVendorPaid(p)} className="btn btn-primary" style={{ minHeight: '32px', padding: '4px 12px', fontSize: '12px' }}>
                            Mark paid
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CASHFLOW LEDGER (A-TO-Z) TAB */}
      {subTab === 'ledger' && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
            <div style={{ display: 'flex', gap: '8px' }}>
              {(['all', 'income', 'expense'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setLedgerFilter(t)}
                  className={`btn ${ledgerFilter === t ? 'btn-primary' : 'btn-ghost'}`}
                  style={{ minHeight: '34px', padding: '5px 12px', textTransform: 'capitalize' }}
                >
                  {t === 'all' ? `All (${transactions.length})` : t === 'income' ? 'Income (+)' : 'Expense (-)'}
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <input
                type="search"
                className="input"
                style={{ maxWidth: '260px' }}
                placeholder="Search ledger..."
                value={ledgerSearch}
                onChange={(e) => setLedgerSearch(e.target.value)}
              />
              <button type="button" onClick={() => window.print()} className="btn btn-ghost">Print</button>
            </div>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date / ID</th>
                  <th>Type</th>
                  <th>Category</th>
                  <th>Details</th>
                  <th>Method / Ref</th>
                  <th>Recorded By</th>
                  <th style={{ textAlign: 'right' }}>Amount</th>
                  {isAdmin && <th />}
                </tr>
              </thead>
              <tbody>
                {filteredTxns.map((txn) => (
                  <tr key={txn.id}>
                    <td><b>{txn.date}</b><div style={{ fontSize: '11px', color: 'var(--ink-soft)' }}>{txn.id}</div></td>
                    <td><span className="badge" style={{ ...tagStyle(txn.type), textTransform: 'uppercase' }}>{txn.type}</span></td>
                    <td><b>{txn.category}</b></td>
                    <td><b>{txn.title}</b>{txn.notes && <div style={{ fontSize: '12px', color: 'var(--ink-soft)' }}>{txn.notes}</div>}</td>
                    <td>{txn.paymentMethod}{txn.referenceNo && <div style={{ fontSize: '11.5px', color: 'var(--ink-soft)' }}>Ref: {txn.referenceNo}</div>}</td>
                    <td>{txn.recordedBy}</td>
                    <td style={{ textAlign: 'right', fontWeight: 800, color: txn.type === 'income' ? '#1d7a45' : '#a8281f', whiteSpace: 'nowrap' }}>
                      {txn.type === 'income' ? '+' : '-'} {taka(txn.amount)}
                    </td>
                    {isAdmin && (
                      <td>
                        <button type="button" onClick={() => handleDeleteTxn(txn.id)} className="btn btn-danger" style={{ padding: '4px 10px', minHeight: '30px', fontSize: '12px' }}>
                          Delete
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ADD INCOME / EXPENSE MODAL */}
      {modalType && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(6,17,36,0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 999, padding: '20px' }}>
          <div className="card" style={{ maxWidth: '500px', width: '100%' }}>
            <h3 style={{ marginBottom: '14px', color: modalType === 'income' ? '#1d7a45' : '#a8281f' }}>
              {modalType === 'income' ? 'Record Hospital Income (জমা)' : 'Record Hospital Expense (খরচ)'}
            </h3>
            <form onSubmit={handleCreateTransaction} style={{ display: 'grid', gap: '12px' }}>
              <select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {(modalType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <input className="input" required placeholder="Description / Title *" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <input className="input" type="number" min={1} step="any" required placeholder="Amount (৳) *" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
                <select className="input" value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}>
                  {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <input className="input" type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
                <input className="input" placeholder="Voucher / Ref No." value={form.referenceNo} onChange={(e) => setForm({ ...form, referenceNo: e.target.value })} />
              </div>
              <textarea className="input" rows={2} placeholder="Notes (Optional)" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                <button type="button" onClick={() => setModalType(null)} className="btn btn-ghost">Cancel</button>
                <button type="submit" disabled={submitting} className="btn" style={{ background: modalType === 'income' ? '#16A34A' : '#DC2626', color: '#fff' }}>
                  {submitting ? 'Saving...' : 'Save Entry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TOAST */}
      {toastMsg && (
        <div style={{ position: 'fixed', bottom: '20px', right: '20px', background: 'var(--navy-950)', color: '#fff', padding: '10px 18px', borderRadius: '10px', boxShadow: '0 10px 30px rgba(0,0,0,0.25)', zIndex: 1000, fontWeight: 600, fontSize: '13.5px' }}>
          {toastMsg}
        </div>
      )}
    </div>
  );
};
