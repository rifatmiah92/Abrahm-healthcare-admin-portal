import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import logoImg from '../assets/logo1.png';

export const StaffLoginPage: React.FC = () => {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [activeRole, setActiveRole] = useState<'admin' | 'doctor' | 'staff' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const res = await login(email, password);
    if (!res.success) {
      setError(res.error || 'Authentication failed.');
    }
    setSubmitting(false);
  };

  const quickFill = (role: 'admin' | 'doctor' | 'staff', demoEmail: string, demoPass: string) => {
    setActiveRole(role);
    setEmail(demoEmail);
    setPassword(demoPass);
    setError(null);
  };

  return (
    <main style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, var(--navy-950) 0%, var(--navy-900) 100%)', padding: '24px' }}>
      <div style={{ width: '100%', maxWidth: '460px', background: '#fff', borderRadius: '24px', padding: '36px', boxShadow: '0 24px 60px rgba(0,0,0,0.35)' }}>
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <img src={logoImg} alt="Abraham Healthcare" style={{ height: '48px', marginBottom: '12px' }} />
          <div style={{ fontSize: '11.5px', fontWeight: 800, letterSpacing: '0.1em', color: 'var(--gold-deep)', textTransform: 'uppercase' }}>
            Hospital Operations &amp; Clinical Portal
          </div>
          <h1 style={{ fontSize: '26px', color: 'var(--navy-900)', marginTop: '6px' }}>Doctors, Staff &amp; Admin</h1>
          <p style={{ fontSize: '13.5px', color: 'var(--ink-soft)', marginTop: '6px' }}>
            Sign in with your authorized hospital credentials to access clinical &amp; administrative tools.
          </p>
        </div>

        <div style={{ background: 'rgba(242, 203, 5, 0.12)', border: '1px solid rgba(242, 203, 5, 0.35)', borderRadius: '14px', padding: '14px', marginBottom: '22px' }}>
          <div style={{ fontSize: '11px', fontWeight: 800, color: 'var(--gold-deep)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '8px', textAlign: 'center' }}>
            1-Click Role Demo Credentials
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
            <button
              type="button"
              onClick={() => quickFill('admin', 'admin@abraham.com', 'admin123')}
              className={`btn ${activeRole === 'admin' ? 'btn-primary' : 'btn-ghost'}`}
              style={{ padding: '8px', fontSize: '12px' }}
            >
              Admin
            </button>
            <button
              type="button"
              onClick={() => quickFill('doctor', 'farhan@abraham.com', 'doctor123')}
              className={`btn ${activeRole === 'doctor' ? 'btn-primary' : 'btn-ghost'}`}
              style={{ padding: '8px', fontSize: '12px' }}
            >
              Doctor
            </button>
            <button
              type="button"
              onClick={() => quickFill('staff', 'staff@abraham.com', 'staff123')}
              className={`btn ${activeRole === 'staff' ? 'btn-primary' : 'btn-ghost'}`}
              style={{ padding: '8px', fontSize: '12px' }}
            >
              Staff
            </button>
          </div>
        </div>

        {error && (
          <div style={{ background: 'rgba(220,38,38,0.08)', border: '1px solid var(--danger)', color: 'var(--danger)', padding: '10px 14px', borderRadius: '10px', fontSize: '13px', marginBottom: '16px' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: 'var(--navy-900)', marginBottom: '6px' }}>Staff / Doctor Email</label>
            <input type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@abraham.com" required />
          </div>
          <div style={{ marginBottom: '22px' }}>
            <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: 'var(--navy-900)', marginBottom: '6px' }}>Password</label>
            <input type="password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required />
          </div>
          <button type="submit" disabled={submitting} className="btn btn-gold" style={{ width: '100%', minHeight: '46px', fontSize: '15px' }}>
            {submitting ? 'Authenticating...' : 'Sign In to Command Portal'}
          </button>
        </form>
      </div>
    </main>
  );
};
