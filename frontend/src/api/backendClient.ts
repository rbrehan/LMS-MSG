import type {
  AttendanceRow,
  BatchShift,
  ClassItem,
  ExpenseItem,
  Parent,
  PendingFeeItem,
  ResourceTable,
  Student,
  StudentDocument,
  SubjectItem,
  TeacherAssignment,
  TimetableEntry,
  FeeStructureItem,
  FeeReceipt,
  TimetablePeriodConfig,
  TimetablePeriodSlot,
  UserAccount,
  InstitutionConfig,
  SystemFeatureToggle,
  RolePermissionMatrix,
  AuditLogEntry,
  NotificationItem,
  ActivityItem,
  StudentHistoryEvent,
  UserRole,
} from '../types';
import type { AuthSession, AuthUser } from '../types/auth';
import type { ApiErrorBody, BackendRow, DashboardSummary, HealthResponse, SignInResponse } from '../types/api';
import {
  mapBackendAttendance,
  mapBackendBatch,
  mapBackendClass,
  mapBackendDocument,
  mapBackendExpense,
  mapBackendFee,
  mapBackendFeePayment,
  mapBackendFeeStructure,
  mapBackendParent,
  mapBackendStudent,
  mapBackendSubject,
  mapBackendTeacherAssignment,
  mapBackendTimetable,
  mapBackendTimetablePeriodConfig,
  mapBackendAccountSettings,
  mapBackendStaffUser,
  mapBackendAuditLog,
  mapBackendNotification,
  mapBackendActivity,
  mapBackendStudentHistoryEvent,
  toBackendStudentPayload,
} from './mappers';
import type { AccountSettingsRecord } from './mappers';

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') || '/api';
const TOKEN_KEY = 'smartlearning_auth_token';
const USER_KEY = 'smartlearning_current_user';

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(options.body && !(options.body instanceof FormData)
      ? { 'Content-Type': 'application/json' }
      : {}),
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new Error('Cannot reach backend. Make sure the API is running on port 3000.');
  }

  if (res.status === 204) {
    return undefined as T;
  }

  const text = await res.text();
  let data: unknown = {};
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { error: text };
    }
  }

  if (!res.ok) {
    if (res.status === 401) {
      clearAuthToken();
      try {
        window.dispatchEvent(new CustomEvent('cms:auth-expired'));
      } catch {
        // ignore
      }
      throw new Error('Session expired. Please sign in again.');
    }
    const err = data as ApiErrorBody;
    throw new Error(err.error || err.message || `Request failed (${res.status})`);
  }

  return data as T;
}

export function getAuthToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearAuthToken(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

function mapAuthProfile(data: SignInResponse): AuthUser | null {
  if (data.profile) {
    return {
      id: data.profile.id,
      name: data.profile.name,
      email: data.profile.email,
      role: normalizeUserRole(data.profile.role),
      designation: data.profile.designation,
    };
  }

  if (data.user?.id) {
    return {
      id: data.user.id,
      name: data.user.user_metadata?.name || data.user.email || 'Administrator',
      email: data.user.email || '',
      role: normalizeUserRole(data.user.user_metadata?.role || 'admin'),
      designation: data.user.user_metadata?.designation,
      phone: data.user.user_metadata?.phone,
    };
  }

  return null;
}

function normalizeUserRole(value: unknown): UserRole {
  if (typeof value !== 'string' || !value.trim()) return 'admin';

  const normalized = value.trim().toLowerCase().replace(/[\s-]+/g, '_');
  const aliases: Record<string, UserRole> = {
    super_admin: 'superadmin',
    school_admin: 'admin',
    administrator: 'admin',
  };
  const resolved = aliases[normalized] || normalized;
  const roles: UserRole[] = [
    'superadmin',
    'admin',
    'principal',
    'accountant',
    'teacher',
    'parent',
    'student',
  ];

  // Unknown backend roles must not silently receive administrator privileges.
  return roles.includes(resolved as UserRole) ? (resolved as UserRole) : 'teacher';
}

async function listResource<T>(
  table: ResourceTable,
  mapper: (row: BackendRow) => T,
): Promise<T[]> {
  const rows = await request<BackendRow[]>(`/${table}`);
  return Array.isArray(rows) ? rows.map(mapper) : [];
}

async function createResource<T>(
  table: ResourceTable,
  payload: BackendRow,
  mapper: (row: BackendRow) => T,
): Promise<T> {
  const row = await request<BackendRow>(`/${table}`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return mapper(row);
}

async function updateResource<T>(
  table: ResourceTable,
  id: string,
  payload: BackendRow,
  mapper: (row: BackendRow) => T,
): Promise<T> {
  const row = await request<BackendRow>(`/${table}/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return mapper(row);
}

async function deleteResource(table: ResourceTable, id: string): Promise<void> {
  await request(`/${table}/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export const backendClient = {
  async getHealth(): Promise<HealthResponse> {
    return request<HealthResponse>('/health');
  },

  async signin(credentials: { email: string; password: string }): Promise<AuthSession & SignInResponse> {
    const data = await request<SignInResponse>('/auth/signin', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
    const token = data.session?.access_token || data.access_token;
    if (!token) {
      throw new Error('Sign-in succeeded but no access token was returned.');
    }
    setAuthToken(token);

    let profile = mapAuthProfile(data);
    try {
      const me = await this.getMe();
      if (me) profile = me;
    } catch {
      // keep mapped profile if /me fails
    }

    if (profile) {
      localStorage.setItem(USER_KEY, JSON.stringify(profile));
    }
    return { ...data, access_token: token, profile: profile ?? undefined };
  },

  async signout(): Promise<void> {
    try {
      await request('/auth/signout', { method: 'POST' });
    } catch {
      // ignore network errors on logout
    }
    clearAuthToken();
  },

  async getMe(): Promise<AuthUser | null> {
    try {
      const profile = await this.getMyProfile();

      return {
        id: profile.id,
        name: profile.name,
        email: profile.email,
        role: normalizeUserRole(profile.role),
        designation: profile.designation || undefined,
        phone: profile.phone || undefined,
      };
    } catch {
      return null;
    }
  },

  async getMyProfile() {
    const response = await request<{
      success: boolean;
      data: {
        id: string;
        account_id: string;
        name: string;
        email: string;
        phone: string;
        role: string;
        department: string;
        assigned_branch: string;
        designation: string;
        avatar: string | null;
        staff_id: string | null;
      };
    }>("/profile/me");

    return response.data;
  },

  async saveMyProfile(payload: {
    name?: string;
    phone?: string;
    department?: string;
    assigned_branch?: string;
    designation?: string;
  }) {
    const response = await request<{
      success: boolean;
      data: {
        id: string;
        account_id: string;
        name: string;
        email: string;
        phone: string;
        role: string;
        department: string;
        assigned_branch: string;
        designation: string;
        avatar: string | null;
        staff_id: string | null;
      };
    }>("/profile/me", {
      method: "PUT",
      body: JSON.stringify(payload),
    });

    return response.data;
  },

  async getDashboardSummary(): Promise<DashboardSummary> {
    const response = await request<{
      success: boolean;
      data: Partial<DashboardSummary> & {
        staff?: {
          total?: number;
          admin?: number;
          principal?: number;
          accountant?: number;
          teacher?: number;
        };
        totalStaff?: number;
      };
    }>("/dashboard/summary");

    const data = response.data ?? {};
    const staffTotal = data.totalStaff ?? data.staff?.total ?? 0;

    return {
      ...data,
      teachers: data.teachers ?? data.staff?.teacher ?? 0,
      students: data.students ?? 0,
      batches: data.batches ?? 0,
      staff: data.staff
        ? {
          total: data.staff.total ?? staffTotal,
          admin: data.staff.admin ?? 0,
          principal: data.staff.principal ?? 0,
          accountant: data.staff.accountant ?? 0,
          teacher: data.staff.teacher ?? 0,
        }
        : undefined,
      totalStaff: staffTotal,
    } as DashboardSummary;
  },

  async getStudents(): Promise<Student[]> {
    const rows = await request<BackendRow[]>('/students');
    return Array.isArray(rows) ? rows.map(mapBackendStudent) : [];
  },

  async createStudent(student: Omit<Student, 'id'> | Partial<Student>): Promise<Student> {
    const row = await request<BackendRow>('/students', {
      method: 'POST',
      body: JSON.stringify(toBackendStudentPayload(student)),
    });
    return mapBackendStudent(row);
  },

  async updateStudent(id: string, updated: Partial<Student>): Promise<Student> {
    const row = await request<BackendRow>(`/students/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(toBackendStudentPayload(updated)),
    });
    return mapBackendStudent(row);
  },

  async deleteStudent(id: string): Promise<void> {
    await request(`/students/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  async uploadStudentPhoto(
    studentId: string,
    file: File
  ): Promise<{
    success: boolean;
    path: string;
    profile_photo_url: string;
    avatar: string;
  }> {
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp"
    ];

    if (!allowedTypes.includes(file.type)) {
      throw new Error("Only JPG, PNG and WEBP images are allowed.");
    }

    if (file.size > 5 * 1024 * 1024) {
      throw new Error("Photo must be smaller than 5 MB.");
    }

    const buffer = await file.arrayBuffer();
    const bytes = new Uint8Array(buffer);

    let binary = "";
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      const chunk = bytes.subarray(i, i + chunkSize);
      binary += String.fromCharCode(...chunk);
    }

    const imageBase64 = btoa(binary);

    return request(
      `/students/${encodeURIComponent(studentId)}/photo`,
      {
        method: "POST",
        body: JSON.stringify({
          imageBase64,
          contentType: file.type
        })
      }
    );
  },

  async getTeachers(): Promise<BackendRow[]> {
    return request<BackendRow[]>('/teachers');
  },

  getParents(): Promise<Parent[]> {
    return listResource('parents', mapBackendParent);
  },

  createParent(payload: BackendRow): Promise<Parent> {
    return createResource('parents', payload, mapBackendParent);
  },


  getClasses(): Promise<ClassItem[]> {
    return listResource('classes', mapBackendClass);
  },

  createClass(payload: BackendRow): Promise<ClassItem> {
    return createResource('classes', payload, mapBackendClass);
  },

  updateClass(id: string, payload: BackendRow): Promise<ClassItem> {
    return updateResource('classes', id, payload, mapBackendClass);
  },

  getExpenses(): Promise<ExpenseItem[]> {
    return listResource('expenses', mapBackendExpense);
  },

  createExpense(payload: BackendRow): Promise<ExpenseItem> {
    return createResource('expenses', payload, mapBackendExpense);
  },

  updateExpense(id: string, payload: BackendRow): Promise<ExpenseItem> {
    return updateResource('expenses', id, payload, mapBackendExpense);
  },

  deleteExpense(id: string): Promise<void> {
    return deleteResource('expenses', id);
  },

  getBatches(): Promise<BatchShift[]> {
    return listResource('batches', mapBackendBatch);
  },

  createBatch(payload: BackendRow): Promise<BatchShift> {
    return createResource('batches', payload, mapBackendBatch);
  },

  deleteBatch(id: string): Promise<void> {
    return deleteResource('batches', id);
  },

  getSubjects(): Promise<SubjectItem[]> {
    return listResource('subjects', mapBackendSubject);
  },

  createSubject(payload: BackendRow): Promise<SubjectItem> {
    return createResource('subjects', payload, mapBackendSubject);
  },

  updateSubject(id: string, payload: BackendRow): Promise<SubjectItem> {
    return updateResource('subjects', id, payload, mapBackendSubject);
  },

  deleteSubject(id: string): Promise<void> {
    return deleteResource('subjects', id);
  },

  getTeacherAssignments(): Promise<TeacherAssignment[]> {
    return listResource('teacher_assignments', mapBackendTeacherAssignment);
  },

  createTeacherAssignment(payload: BackendRow): Promise<TeacherAssignment> {
    return createResource('teacher_assignments', payload, mapBackendTeacherAssignment);
  },

  updateTeacherAssignment(id: string, payload: BackendRow): Promise<TeacherAssignment> {
    return updateResource('teacher_assignments', id, payload, mapBackendTeacherAssignment);
  },

  deleteTeacherAssignment(id: string): Promise<void> {
    return deleteResource('teacher_assignments', id);
  },

  async getTimetable(classes: ClassItem[] = [], subjects: SubjectItem[] = []): Promise<TimetableEntry[]> {
    const rows = await request<BackendRow[]>('/timetable');
    return Array.isArray(rows) ? rows.map((row) => mapBackendTimetable(row, classes, subjects)) : [];
  },

  async createTimetableEntry(
    payload: BackendRow,
    classes: ClassItem[] = [],
    subjects: SubjectItem[] = [],
  ): Promise<TimetableEntry> {
    const row = await request<BackendRow>('/timetable', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return mapBackendTimetable(row, classes, subjects);
  },

  async updateTimetableEntry(
    id: string,
    payload: BackendRow,
    classes: ClassItem[] = [],
    subjects: SubjectItem[] = [],
  ): Promise<TimetableEntry> {
    const row = await request<BackendRow>(`/timetable/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return mapBackendTimetable(row, classes, subjects);
  },

  deleteTimetableEntry(id: string): Promise<void> {
    return deleteResource('timetable', id);
  },

  getTimetablePeriodConfigs(): Promise<TimetablePeriodConfig[]> {
    return listResource('timetable_periods', mapBackendTimetablePeriodConfig);
  },

  createTimetablePeriodConfig(payload: {
    class_name: string;
    class_id?: string;
    periods: TimetablePeriodSlot[];
  }): Promise<TimetablePeriodConfig> {
    return createResource('timetable_periods', payload, mapBackendTimetablePeriodConfig);
  },

  updateTimetablePeriodConfig(
    id: string,
    payload: {
      class_name?: string;
      class_id?: string;
      periods: TimetablePeriodSlot[];
    },
  ): Promise<TimetablePeriodConfig> {
    return updateResource('timetable_periods', id, payload, mapBackendTimetablePeriodConfig);
  },

  getAccountSettings(): Promise<AccountSettingsRecord[]> {
    return listResource('account_settings', mapBackendAccountSettings);
  },

  createAccountSettings(payload: BackendRow): Promise<AccountSettingsRecord> {
    return createResource('account_settings', payload, mapBackendAccountSettings);
  },

  updateAccountSettings(id: string, payload: BackendRow): Promise<AccountSettingsRecord> {
    return updateResource('account_settings', id, payload, mapBackendAccountSettings);
  },

  getStaffUsers(): Promise<UserAccount[]> {
    return listResource('staff_users', mapBackendStaffUser);
  },

  createStaffUser(payload: BackendRow): Promise<UserAccount> {
    return createResource('staff_users', payload, mapBackendStaffUser);
  },

  updateStaffUser(id: string, payload: BackendRow): Promise<UserAccount> {
    return updateResource('staff_users', id, payload, mapBackendStaffUser);
  },

  deleteStaffUser(id: string): Promise<void> {
    return deleteResource('staff_users', id);
  },

  async inviteStaff(details: {
    name: string;
    email: string;
    password?: string;
    phone?: string;
    role?: string;
    designation?: string;
    department?: string;
    assigned_branch?: string;
  }): Promise<{ staff?: UserAccount; temporaryPassword?: string }> {
    const data = await request<{
      staff: BackendRow;
      temporaryPassword?: string;
    }>('/auth/invite', {
      method: 'POST',
      body: JSON.stringify(details),
    });

    if (!data.staff) {
      throw new Error('Staff account was not returned by the server.');
    }

    return {
      staff: mapBackendStaffUser(data.staff),
      temporaryPassword: data.temporaryPassword,
    };
  },

  async resetStaffPassword(
    email: string,
  ): Promise<{ ok: true; recoveryLink?: string | null }> {
    return request('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  async createManagedStaff(payload: BackendRow): Promise<{
    staff: UserAccount;
    temporaryPassword?: string;
  }> {
    const data = await request<{
      staff: BackendRow;
      temporaryPassword?: string;
    }>('/staff_users', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    return {
      staff: mapBackendStaffUser(data.staff),
      temporaryPassword: data.temporaryPassword,
    };
  },

  async updateManagedStaff(
    id: string,
    payload: BackendRow
  ): Promise<UserAccount> {
    const data = await request<BackendRow>(
      `/staff_users/${encodeURIComponent(id)}`,
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      }
    );

    return mapBackendStaffUser(data);
  },

  async deleteManagedStaff(id: string): Promise<void> {
    await request(
      `/staff_users/${encodeURIComponent(id)}`,
      { method: 'DELETE' }
    );
  },

  getAuditLogs(): Promise<AuditLogEntry[]> {
    return listResource('audit_logs', mapBackendAuditLog);
  },

  createAuditLog(payload: BackendRow): Promise<AuditLogEntry> {
    return createResource('audit_logs', payload, mapBackendAuditLog);
  },

  getNotifications(): Promise<NotificationItem[]> {
    return request<BackendRow[]>('/notifications').then(rows =>
      Array.isArray(rows)
        ? rows.map(mapBackendNotification)
        : []
    );
  },

  createNotification(
    payload: BackendRow
  ): Promise<NotificationItem> {
    return request<BackendRow>('/notifications', {
      method: 'POST',
      body: JSON.stringify(payload)
    }).then(mapBackendNotification);
  },

  updateNotification(
    id: string,
    _payload: BackendRow
  ): Promise<NotificationItem> {
    return request<void>(
      `/notifications/${encodeURIComponent(id)}/read`,
      { method: 'POST' }
    ).then(() => ({
      id,
      title: '',
      timestamp: '',
      type: 'general',
      read: true
    }));
  },

  async markAllNotificationsAsRead(): Promise<void> {
    await request('/notifications/read-all', {
      method: 'POST'
    });
  },

  getActivities(): Promise<ActivityItem[]> {
    return listResource('activities', mapBackendActivity);
  },

  createActivity(payload: BackendRow): Promise<ActivityItem> {
    return createResource('activities', payload, mapBackendActivity);
  },

  getStudentHistoryEvents(): Promise<StudentHistoryEvent[]> {
    return listResource('student_history_events', mapBackendStudentHistoryEvent);
  },

  createStudentHistoryEvent(payload: BackendRow): Promise<StudentHistoryEvent> {
    return createResource('student_history_events', payload, mapBackendStudentHistoryEvent);
  },

  getFees(): Promise<PendingFeeItem[]> {
    return listResource('fees', mapBackendFee);
  },

  getFeeStructures(): Promise<FeeStructureItem[]> {
    return listResource('fee_structures', mapBackendFeeStructure);
  },

  createFeeStructure(payload: BackendRow): Promise<FeeStructureItem> {
    return createResource('fee_structures', payload, mapBackendFeeStructure);
  },

  deleteFeeStructure(id: string): Promise<void> {
    return deleteResource('fee_structures', id);
  },

  getFeePayments(): Promise<FeeReceipt[]> {
    return listResource('fee_payments', mapBackendFeePayment);
  },

  createFeePayment(payload: BackendRow): Promise<FeeReceipt> {
    return createResource('fee_payments', payload, mapBackendFeePayment);
  },

  async getFeeInstallmentOptions() {
    return request<{
      success: boolean;
      data: {
        id: string;
        name: string;
        email?: string;
        class_id?: string;
        fee_assignments: {
          id: string;
          student_id: string;
          student_name: string;
          class_name: string;
          total_due: number;
          paid_amount: number;
          balance: number;
          due_date: string | null;
          has_installments: boolean;
        }[];
      }[];
    }>("/fees/installment-options");
  },

  // =======================================================
  // FEE INSTALLMENTS
  // =======================================================

  async getFeeInstallments() {
    return request<{
      success: boolean;
      data: any[];
    }>("/fees/installments");
  },

  async createFeeInstallmentPlan(payload: {
    fee_id: string;
    installments: {
      installment_name: string;
      amount: number;
      due_date: string;
    }[];
  }) {
    return request<{
      success: boolean;
      message: string;
      data: any[];
    }>("/fees/installments", {
      method: "POST",
      body: JSON.stringify(payload)
    });
  },

  async recordInstallmentPayment(
    installmentId: string,
    payload: {
      amount: number;
      mode: string;
      date: string;
      notes?: string;
    }
  ) {
    return request<{
      success: boolean;
      message: string;
      data: any;
    }>(
      `/fees/installments/${encodeURIComponent(installmentId)}/payments`,
      {
        method: "POST",
        body: JSON.stringify(payload)
      }
    );
  },


  async updateFeeInstallment(
    id: string,
    payload: {
      installment_name: string;
      amount: number;
      due_date: string;
    }
  ) {
    return request<{
      success: boolean;
      message: string;
      data: any;
    }>(`/fees/installments/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload)
    });
  },

  async deleteFeeInstallment(id: string) {
    return request<{
      success: boolean;
      message: string;
      data: { id: string };
    }>(`/fees/installments/${id}`, {
      method: "DELETE"
    });
  },

  async updateFeeInstallmentPlan(
    feeId: string,
    installments: {
      id: string;
      installment_name: string;
      amount: number;
      due_date: string;
    }[]
  ) {
    return request<{
      success: boolean;
      message: string;
      data: any[];
    }>(`/fees/installments/plan/${feeId}`, {
      method: "PUT",
      body: JSON.stringify({ installments })
    });
  },

  getDocuments(): Promise<StudentDocument[]> {
    return listResource('documents', mapBackendDocument);
  },

  createDocument(payload: BackendRow): Promise<StudentDocument> {
    return createResource('documents', payload, mapBackendDocument);
  },

  updateDocument(id: string, payload: BackendRow): Promise<StudentDocument> {
    return updateResource('documents', id, payload, mapBackendDocument);
  },

  deleteDocument(id: string): Promise<void> {
    return deleteResource('documents', id);
  },

  getAttendance(): Promise<AttendanceRow[]> {
    return listResource('attendance', mapBackendAttendance);
  },

  createAttendance(payload: BackendRow): Promise<AttendanceRow> {
    return createResource('attendance', payload, mapBackendAttendance);
  },

  updateAttendance(id: string, payload: BackendRow): Promise<AttendanceRow> {
    return updateResource('attendance', id, payload, mapBackendAttendance);
  },

  deleteAttendance(id: string): Promise<void> {
    return deleteResource('attendance', id);
  },

  async updateProfile(
    _id: string,
    payload: BackendRow
  ): Promise<AuthUser> {
    const profile = await this.saveMyProfile({
      name:
        typeof payload.name === "string"
          ? payload.name
          : undefined,

      phone:
        typeof payload.phone === "string"
          ? payload.phone
          : undefined,

      department:
        typeof payload.department === "string"
          ? payload.department
          : undefined,

      assigned_branch:
        typeof payload.assigned_branch === "string"
          ? payload.assigned_branch
          : undefined,

      designation:
        typeof payload.designation === "string"
          ? payload.designation
          : undefined,
    });

    const user: AuthUser = {
      id: profile.id,
      name: profile.name,
      email: profile.email,
      role: normalizeUserRole(profile.role),
      designation: profile.designation || undefined,
      phone: profile.phone || undefined,
    };

    localStorage.setItem(USER_KEY, JSON.stringify(user));

    window.dispatchEvent(
      new CustomEvent("cms:profile-updated", {
        detail: profile,
      })
    );

    return user;
  },

  async createBulkFeeAssignments(payload: {
    class_id: string;
    total_due: number;
    due_date?: string;
  }) {
    return request<{
      success: boolean;
      assignedCount: number;
      data: any[];
    }>("/fees/bulk", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  // TEST 6: STUDENT AUTHENTICATION

  async provisionStudentLogin(studentId: string): Promise<{
    success: boolean;
    studentId: string;
    email: string;
    temporaryPassword: string;
  }> {
    return request(
      `/auth/students/${encodeURIComponent(studentId)}/provision-login`,
      { method: 'POST' },
    );
  },

  async revokeStudentLogin(studentId: string) {
    return request<{ success: boolean }>(
      `/student-auth/${encodeURIComponent(studentId)}/revoke`,
      { method: 'POST' },
    );
  },

  async reactivateStudentLogin(studentId: string) {
    return request<{ success: boolean }>(
      `/student-auth/${encodeURIComponent(studentId)}/reactivate`,
      { method: 'POST' },
    );
  },

  // ========================================
  // TEST 6: STUDENT PORTAL
  // ========================================

  async getStudentDashboard() {
    return request<{
      success: boolean;
      data: {
        student: {
          id: string;
          name: string;
          email: string;
          student_id: string;
          roll_no: string | null;
          profile_photo_url: string | null;
        };
        summary: {
          attendanceRecords: number;
          present: number;
          absent: number;
          attendancePercentage: number;
          publishedResults: number;
          submissions: number;
        };
        attendance: BackendRow[];
        results: BackendRow[];
        submissions: BackendRow[];
      };
    }>('/student-portal/dashboard');
  },

  async getStudentProfile() {
    return request<{
      success: boolean;
      data: BackendRow;
    }>('/student-portal/profile');
  },

  async getStudentPortalAttendance() {
    return request<{
      success: boolean;
      data: BackendRow[];
    }>('/student-portal/attendance');
  },

  async getStudentPortalResults() {
    return request<{
      success: boolean;
      data: BackendRow[];
    }>('/student-portal/results');
  },

  async getStudentSubmissions() {
    return request<{
      success: boolean;
      data: BackendRow[];
    }>('/student-portal/submissions');
  },

  async getStudentAssignments() {
    return request<{
      success: boolean;
      data: any[];
    }>('/student-portal/assignments');
  },

  async submitStudentAssignment(
    examId: string,
    fileName: string,
    base64: string,
  ) {
    return request<{
      success: boolean;
      data: any;
    }>(`/student-portal/assignments/${encodeURIComponent(examId)}/submit`, {
      method: 'POST',
      body: JSON.stringify({ fileName, base64 }),
    });
  },

  async getStudentQuizzes() {
    return request<{
      success: boolean;
      data: any[];
    }>('/student-portal/quizzes');
  },

  async getStudentQuizQuestions(quizId: string) {
    return request<{
      success: boolean;
      data: {
        quiz: any;
        questions: any[];
      };
    }>(`/student-portal/quizzes/${encodeURIComponent(quizId)}/questions`);
  },

  async submitStudentQuiz(
    quizId: string,
    answers: Record<string, number>,
  ) {
    return request<{
      success: boolean;
      data: any;
    }>(`/student-portal/quizzes/${encodeURIComponent(quizId)}/submit`, {
      method: 'POST',
      body: JSON.stringify({ answers }),
    });
  },

  async getStudentFees() {
    return request<{
      success: boolean;
      data: {
        student: {
          id: string;
          name: string;
          class_id: string;
        };
        fees: any[];
        installments: any[];
        payments: any[];
        summary: {
          totalDue: number;
          paid: number;
          pending: number;
          overpayment: number;
          collectionPercentage: number;
        };
      };
    }>("/student-portal/fees");
  },

  // ========================================
  // PERFORMANCE (ASSIGNMENTS & QUIZZES)
  // ========================================

  async getStaffPerformance() {
    return request<{
      success: boolean;
      data: {
        assignments: any[];
        quizzes: any[];
        students: any[];
      };
    }>('/performance/staff');
  },

  async createPerformanceAssignment(payload: {
    title: string;
    description: string;
    class_id: string;
    subject_id?: string;
    section: string;
    audience: 'class' | 'students';
    target_student_ids: string[];
    due_date: string;
    total_marks: number;
    file?: File | null;
  }) {
    const form = new FormData();
    form.append('title', payload.title);
    form.append('description', payload.description);
    form.append('class_id', payload.class_id);
    form.append('subject_id', payload.subject_id || '');
    form.append('section', payload.section);
    form.append('audience', payload.audience);
    form.append('target_student_ids', JSON.stringify(payload.target_student_ids));
    form.append('due_date', payload.due_date);
    form.append('total_marks', String(payload.total_marks));
    if (payload.file) form.append('file', payload.file);

    return request<{ success: boolean; data: any }>('/performance/assignments', {
      method: 'POST',
      body: form,
    });
  },

  async deletePerformanceAssignment(id: string) {
    return request<void>(`/performance/assignments/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  async gradePerformanceSubmission(id: string, marks: number, feedback: string) {
    return request<{ success: boolean; data: any }>(
      `/performance/assignments/${encodeURIComponent(id)}/grade`,
      {
        method: 'POST',
        body: JSON.stringify({ marks, feedback }),
      },
    );
  },

  async createPerformanceQuiz(payload: {
    title: string;
    class_id: string;
    subject_id: string;
    instructions?: string;
    start_time: string;
    end_time: string;
    duration_minutes: number;
    positive_marks: number;
    negative_marks: number;
    is_published: boolean;
    questions: Array<{
      question_text: string;
      options: string[];
      correct_option_index: number;
      marks: number;
    }>;
  }) {
    return request<{ success: boolean; data: any }>('/performance/quizzes', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async deletePerformanceQuiz(id: string) {
    return request<void>(`/performance/quizzes/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },


  async publishPerformanceQuizAttempt(id: string, feedback: string) {
    return request<{
      success: boolean;
      data: {
        id: string;
        quiz_id: string;
        student_id: string;
        published: boolean;
        feedback: string | null;
        graded_at: string | null;
        graded_by: string | null;
      };
    }>(
      `/performance/quiz-attempts/${encodeURIComponent(id)}/publish`,
      {
        method: 'POST',
        body: JSON.stringify({ feedback }),
      }
    );
  },


  async getStudentPerformance() {
    return request<{ success: boolean; data: any }>('/performance/student');
  },

  async submitPerformanceAssignment(assignmentId: string, file: File) {
    const form = new FormData();
    form.append('file', file);
    return request<{ success: boolean; data: any }>(
      `/performance/student/assignments/${encodeURIComponent(assignmentId)}/submit`,
      {
        method: 'POST',
        body: form,
      },
    );
  },

  async startPerformanceQuiz(quizId: string) {
    return request<{ success: boolean; data: any }>(
      `/performance/student/quizzes/${encodeURIComponent(quizId)}/start`,
      {
        method: 'POST',
        body: JSON.stringify({}),
      },
    );
  },

  async submitPerformanceQuiz(quizId: string, answers: Record<string, number>) {
    return request<{ success: boolean; data: any }>(
      `/performance/student/quizzes/${encodeURIComponent(quizId)}/submit`,
      {
        method: 'POST',
        body: JSON.stringify({ answers }),
      },
    );
  },

  async getFeeOverview() {
    return request<{
      success: boolean;
      data: {
        fees: any[];
        payments: any[];
        summary: {
          totalStudents: number;
          totalDue: number;
          totalCollected: number;
          totalPending: number;
          collectionPercentage: number;
        };
      };
    }>('/fees/overview');
  },

  async createFeeAssignment(payload: {
    student_id: string;
    total_due: number;
    due_date?: string;
    class_name?: string;
    contact?: string;
  }) {
    return request<any>('/fees', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateFeeAssignment(
    id: string,
    payload: {
      total_due?: number;
      due_date?: string | null;
      class_name?: string;
      contact?: string;
    },
  ) {
    return request<any>(`/fees/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async deleteFeeAssignment(id: string) {
    return request<{ success: boolean }>(
      `/fees/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
    );
  },
};