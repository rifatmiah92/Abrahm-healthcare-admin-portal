import React from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { StaffLoginPage } from './pages/StaffLoginPage';
import { DashboardPage } from './pages/DashboardPage';

const PortalRouter: React.FC = () => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--navy-950)', color: '#fff', fontFamily: 'Outfit, sans-serif' }}>
        Verifying Hospital Portal Session...
      </div>
    );
  }

  return isAuthenticated ? <DashboardPage /> : <StaffLoginPage />;
};

export const App: React.FC = () => (
  <AuthProvider>
    <PortalRouter />
  </AuthProvider>
);

export default App;
