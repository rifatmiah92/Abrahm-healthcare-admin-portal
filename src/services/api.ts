export type StaffRole = 'admin' | 'doctor' | 'staff';

export interface StaffUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: StaffRole | 'patient';
  department?: string | null;
  plainPassword?: string | null;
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
  image?: string;
  chamber: string;
  fee: string;
  rating: string;
  timeSlot?: string;
}

export function resizeImageToDataUrl(file: File, maxSize = 400): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(String(reader.result));
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = reject;
      img.src = String(reader.result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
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

const DEMO_STAFF_ACCOUNTS: { user: StaffUser; password: string }[] = [
  {
    user: { id: 'USR-ADMIN-01', name: 'Hospital Administrator', email: 'admin@abraham.com', phone: '01700000000', role: 'admin', department: 'Administration' },
    password: 'admin123'
  },
  {
    user: { id: 'USR-DOCTOR-01', name: 'Dr. Farhan Ahmed', email: 'farhan@abraham.com', phone: '01722334455', role: 'doctor', department: 'Cardiology' },
    password: 'doctor123'
  },
  {
    user: { id: 'USR-STAFF-01', name: 'Rezaul Islam', email: 'staff@abraham.com', phone: '01733445566', role: 'staff', department: 'Reception & Diagnostics' },
    password: 'staff123'
  }
];

const CUSTOM_USERS_KEY = 'ah_demo_staff_accounts';
const DELETED_USERS_KEY = 'ah_deleted_demo_accounts';

function getDemoAccountsList(): { user: StaffUser; password: string }[] {
  try {
    const customRaw = localStorage.getItem(CUSTOM_USERS_KEY);
    const deletedRaw = localStorage.getItem(DELETED_USERS_KEY);
    const custom: { user: StaffUser; password: string }[] = customRaw ? JSON.parse(customRaw) : [];
    const deletedIds: string[] = deletedRaw ? JSON.parse(deletedRaw) : [];
    const base = DEMO_STAFF_ACCOUNTS.filter((a) => !deletedIds.includes(a.user.id));
    return [...custom, ...base];
  } catch {
    return DEMO_STAFF_ACCOUNTS;
  }
}

async function safeJson(res: Response): Promise<any | null> {
  const ct = res.headers.get('content-type') || '';
  if (!ct.includes('application/json')) return null;
  try {
    return await res.json();
  } catch {
    return null;
  }
}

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
      const data = await safeJson(res);
      if (data) return data;
    } catch {
      // Fall through to demo fallback when backend is not connected
    }

    const demoMatch = getDemoAccountsList().find(
      (a) => a.user.email.toLowerCase() === email.trim().toLowerCase() && a.password === password
    );
    if (demoMatch) {
      return {
        success: true,
        token: `demo-staff-${demoMatch.user.id}`,
        user: demoMatch.user
      };
    }
    return { success: false, error: 'Invalid email or password, or backend API is offline.' };
  },

  async getMe(token: string): Promise<AuthResponse> {
    if (token.startsWith('demo-staff-')) {
      const id = token.replace('demo-staff-', '');
      const found = getDemoAccountsList().find((a) => a.user.id === id);
      if (found) return { success: true, user: found.user };
    }
    try {
      const res = await fetch(`${API_BASE}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await safeJson(res);
      if (data) return data;
      return { success: false, error: 'Session verification failed.' };
    } catch {
      return { success: false, error: 'Session verification failed.' };
    }
  },

  async getStats(token: string): Promise<PortalStats | null> {
    try {
      const res = await fetch(`${API_BASE}/stats`, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) return null;
      const data = await safeJson(res);
      return data?.stats || null;
    } catch {
      return null;
    }
  },

  async getAppointments(token: string): Promise<Appointment[]> {
    try {
      const res = await fetch(`${API_BASE}/appointments`, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) return [];
      const data = await safeJson(res);
      return data?.appointments || [];
    } catch {
      return [];
    }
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
    try {
      const res = await fetch(`${API_BASE}/reports`, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) return [];
      const data = await safeJson(res);
      return data?.reports || [];
    } catch {
      return [];
    }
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

  async publishReportResults(
    token: string,
    id: string,
    payload: {
      status?: ReportItem['status'];
      results: ReportItem['results'];
      summary: string;
      pathologist?: string;
      testName?: string;
    }
  ): Promise<ReportItem | null> {
    try {
      const res = await fetch(`${API_BASE}/reports/${id}`, {
        method: 'PATCH',
        headers: authHeaders(token),
        body: JSON.stringify({ status: 'Completed', ...payload })
      });
      if (!res.ok) return null;
      const data = await res.json();
      return data.report || null;
    } catch {
      return null;
    }
  },

  async getDoctors(): Promise<Doctor[]> {
    try {
      const res = await fetch(`${API_BASE}/doctors`);
      if (!res.ok) return [];
      const data = await safeJson(res);
      return data?.doctors || [];
    } catch {
      return [];
    }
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

  async syncDoctorProfilePhoto(token: string, payload: { name: string; dept?: string; image: string }): Promise<Doctor | null> {
    try {
      const res = await fetch(`${API_BASE}/doctors/sync-profile`, {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify(payload)
      });
      if (!res.ok) return null;
      const data = await res.json();
      return data.doctor || null;
    } catch {
      return null;
    }
  },

  async getMessages(token: string): Promise<ContactMessage[]> {
    try {
      const res = await fetch(`${API_BASE}/contact`, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) return [];
      const data = await safeJson(res);
      return data?.messages || [];
    } catch {
      return [];
    }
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
    if (!token.startsWith('demo-staff-')) {
      try {
        const res = await fetch(`${API_BASE}/users`, { headers: { Authorization: `Bearer ${token}` } });
        if (res.ok) {
          const data = await safeJson(res);
          if (data?.users) return data.users;
        }
      } catch {
        // Fall back to demo list when offline
      }
    }
    return getDemoAccountsList().map((a) => ({ ...a.user, plainPassword: a.password }));
  },

  async createUser(token: string, payload: { name: string; email: string; phone: string; password: string; role: StaffRole; department?: string }): Promise<{ success: boolean; user?: StaffUser; error?: string }> {
    if (!token.startsWith('demo-staff-')) {
      try {
        const res = await fetch(`${API_BASE}/users`, {
          method: 'POST',
          headers: authHeaders(token),
          body: JSON.stringify(payload)
        });
        const data = await safeJson(res);
        if (data) return data;
      } catch {
        // Fall through to demo storage if offline
      }
    }

    const cleanEmail = payload.email.trim().toLowerCase();
    const existing = getDemoAccountsList().find((a) => a.user.email.toLowerCase() === cleanEmail);
    if (existing) {
      return { success: false, error: 'An account with this email already exists.' };
    }
    const newUser: StaffUser = {
      id: `USR-${payload.role.toUpperCase().slice(0, 3)}-${Date.now().toString().slice(-5)}`,
      name: payload.name.trim(),
      email: cleanEmail,
      phone: payload.phone.trim(),
      role: payload.role,
      department: payload.department?.trim() || null,
      plainPassword: payload.password
    };
    const customRaw = localStorage.getItem(CUSTOM_USERS_KEY);
    const custom: { user: StaffUser; password: string }[] = customRaw ? JSON.parse(customRaw) : [];
    custom.unshift({ user: newUser, password: payload.password });
    localStorage.setItem(CUSTOM_USERS_KEY, JSON.stringify(custom));
    return { success: true, user: newUser };
  },

  async deleteUser(token: string, id: string): Promise<{ success: boolean; error?: string }> {
    if (!token.startsWith('demo-staff-')) {
      try {
        const res = await fetch(`${API_BASE}/users/${id}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = await safeJson(res);
        if (data) return data;
      } catch {
        // Fall through to demo storage if offline
      }
    }

    const customRaw = localStorage.getItem(CUSTOM_USERS_KEY);
    const custom: { user: StaffUser; password: string }[] = customRaw ? JSON.parse(customRaw) : [];
    const nextCustom = custom.filter((a) => a.user.id !== id);
    localStorage.setItem(CUSTOM_USERS_KEY, JSON.stringify(nextCustom));

    if (DEMO_STAFF_ACCOUNTS.some((a) => a.user.id === id)) {
      const deletedRaw = localStorage.getItem(DELETED_USERS_KEY);
      const deletedIds: string[] = deletedRaw ? JSON.parse(deletedRaw) : [];
      if (!deletedIds.includes(id)) {
        deletedIds.push(id);
        localStorage.setItem(DELETED_USERS_KEY, JSON.stringify(deletedIds));
      }
    }
    return { success: true };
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
