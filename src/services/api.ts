export type StaffRole = 'admin' | 'doctor' | 'staff';

export interface StaffUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: StaffRole | 'patient';
  department?: string | null;
}

export interface AuthResponse {
  success: boolean;
  token?: string;
  user?: StaffUser;
  error?: string;
}

export interface Doctor {
  id: string;
  name: string;
  spec: string;
  dept: string;
  degrees: string;
  exp: string;
  chamber: string;
  fee: string;
  rating: string;
  timeSlot?: string;
}

export interface Appointment {
  id: string;
  serialNo: number;
  patientName: string;
  patientAge?: string;
  patientGender?: string;
  phone: string;
  email: string;
  department: string;
  doctorName: string;
  date: string;
  time: string;
  notes: string;
  status: 'Confirmed' | 'Pending' | 'Completed' | 'Cancelled';
  createdAt: string;
}

export interface ReportItem {
  id: string;
  invoiceNo: string;
  patientName: string;
  patientAge: string;
  patientGender: string;
  phone: string;
  doctor: string;
  department: string;
  testName: string;
  date: string;
  status: 'Completed' | 'Processing';
  results: { parameter: string; value: string; unit: string; range: string; status: 'Normal' | 'High' | 'Low' }[];
  summary: string;
  pathologist: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  phone: string;
  email: string;
  subject: string;
  message: string;
  date: string;
  status: 'Unread' | 'Responded';
}

export interface PortalStats {
  totalDoctors: number;
  totalAppointments: number;
  activeAppointments: number;
  totalReports: number;
  completedReports: number;
  unreadMessages: number;
}

export interface AccountTransaction {
  id: string;
  type: 'income' | 'expense';
  category: string;
  title: string;
  amount: number;
  paymentMethod: string;
  referenceNo: string;
  recordedBy: string;
  date: string;
  notes: string;
  createdAt: string;
}

export interface AccountsSummary {
  totalIncome: number;
  totalExpense: number;
  netBalance: number;
  todayIncome: number;
  todayExpense: number;
  transactionCount: number;
  incomeByCategory: Record<string, number>;
  expenseByCategory: Record<string, number>;
  byPaymentMethod: Record<string, { income: number; expense: number }>;
}

const API_BASE = (import.meta as any).env?.VITE_API_URL || '/api';

const authHeaders = (token: string) => ({
  'Content-Type': 'application/json',
  Authorization: `Bearer ${token}`
});

export const staffApi = {
  async login(email: string, password: string): Promise<AuthResponse> {
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      return await res.json();
    } catch {
      return { success: false, error: 'Unable to reach backend API server.' };
    }
  },

  async getMe(token: string): Promise<AuthResponse> {
    try {
      const res = await fetch(`${API_BASE}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return await res.json();
    } catch {
      return { success: false, error: 'Session verification failed.' };
    }
  },

  async getStats(token: string): Promise<PortalStats | null> {
    const res = await fetch(`${API_BASE}/stats`, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) return null;
    const data = await res.json();
    return data.stats;
  },

  async getAppointments(token: string): Promise<Appointment[]> {
    const res = await fetch(`${API_BASE}/appointments`, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) return [];
    const data = await res.json();
    return data.appointments || [];
  },

  async updateAppointmentStatus(token: string, id: string, status: Appointment['status']): Promise<boolean> {
    const res = await fetch(`${API_BASE}/appointments/${id}`, {
      method: 'PATCH',
      headers: authHeaders(token),
      body: JSON.stringify({ status })
    });
    return res.ok;
  },

  async getReports(token: string): Promise<ReportItem[]> {
    const res = await fetch(`${API_BASE}/reports`, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) return [];
    const data = await res.json();
    return data.reports || [];
  },

  async createReport(token: string, report: Partial<ReportItem>): Promise<ReportItem | null> {
    const res = await fetch(`${API_BASE}/reports`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(report)
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.report;
  },

  async updateReportStatus(token: string, id: string, status: ReportItem['status']): Promise<boolean> {
    const res = await fetch(`${API_BASE}/reports/${id}`, {
      method: 'PATCH',
      headers: authHeaders(token),
      body: JSON.stringify({ status })
    });
    return res.ok;
  },

  async getDoctors(): Promise<Doctor[]> {
    const res = await fetch(`${API_BASE}/doctors`);
    if (!res.ok) return [];
    const data = await res.json();
    return data.doctors || [];
  },

  async createDoctor(token: string, doctor: Partial<Doctor>): Promise<Doctor | null> {
    const res = await fetch(`${API_BASE}/doctors`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(doctor)
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.doctor;
  },

  async updateDoctor(token: string, id: string, doctor: Partial<Doctor>): Promise<Doctor | null> {
    const res = await fetch(`${API_BASE}/doctors/${id}`, {
      method: 'PATCH',
      headers: authHeaders(token),
      body: JSON.stringify(doctor)
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.doctor;
  },

  async deleteDoctor(token: string, id: string): Promise<boolean> {
    const res = await fetch(`${API_BASE}/doctors/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    });
    return res.ok;
  },

  async getMessages(token: string): Promise<ContactMessage[]> {
    const res = await fetch(`${API_BASE}/contact`, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) return [];
    const data = await res.json();
    return data.messages || [];
  },

  async markMessageResponded(token: string, id: string): Promise<boolean> {
    const res = await fetch(`${API_BASE}/contact/${id}`, {
      method: 'PATCH',
      headers: authHeaders(token),
      body: JSON.stringify({ status: 'Responded' })
    });
    return res.ok;
  },

  async getUsers(token: string): Promise<StaffUser[]> {
    const res = await fetch(`${API_BASE}/users`, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) return [];
    const data = await res.json();
    return data.users || [];
  },

  async createUser(token: string, payload: { name: string; email: string; phone: string; password: string; role: StaffRole; department?: string }): Promise<{ success: boolean; error?: string }> {
    const res = await fetch(`${API_BASE}/users`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(payload)
    });
    return await res.json();
  },

  async getSettings(): Promise<{ profile?: any; rules?: any } | null> {
    try {
      const res = await fetch(`${API_BASE}/settings`);
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  },

  async updateSettings(token: string, payload: { profile?: any; rules?: any }): Promise<boolean> {
    const res = await fetch(`${API_BASE}/settings`, {
      method: 'PATCH',
      headers: authHeaders(token),
      body: JSON.stringify(payload)
    });
    return res.ok;
  },

  async getWards(): Promise<any[]> {
    try {
      const res = await fetch(`${API_BASE}/wards`);
      if (!res.ok) return [];
      const data = await res.json();
      return data.wards || [];
    } catch {
      return [];
    }
  },

  async updateWard(token: string, id: string, occupied: number): Promise<boolean> {
    const res = await fetch(`${API_BASE}/wards/${id}`, {
      method: 'PATCH',
      headers: authHeaders(token),
      body: JSON.stringify({ occupied })
    });
    return res.ok;
  },

  async getAccountsSummary(token: string): Promise<AccountsSummary | null> {
    const res = await fetch(`${API_BASE}/accounts/summary`, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) return null;
    const data = await res.json();
    return data.summary;
  },

  async getTransactions(token: string): Promise<AccountTransaction[]> {
    const res = await fetch(`${API_BASE}/accounts/transactions`, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) return [];
    const data = await res.json();
    return data.transactions || [];
  },

  async createTransaction(
    token: string,
    payload: {
      type: 'income' | 'expense';
      category: string;
      title: string;
      amount: number;
      paymentMethod: string;
      referenceNo?: string;
      date: string;
      notes?: string;
    }
  ): Promise<{ success: boolean; transaction?: AccountTransaction; error?: string }> {
    const res = await fetch(`${API_BASE}/accounts/transactions`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(payload)
    });
    return await res.json();
  },

  async deleteTransaction(token: string, id: string): Promise<boolean> {
    const res = await fetch(`${API_BASE}/accounts/transactions/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    });
    return res.ok;
  },

  async createPrescription(token: string, payload: any): Promise<boolean> {
    try {
      const res = await fetch(`${API_BASE}/prescriptions`, {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify(payload)
      });
      return res.ok;
    } catch {
      return false;
    }
  }
};
