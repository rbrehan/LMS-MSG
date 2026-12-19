import type { UserRole } from '../types';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole | 'admin';
  designation?: string;
  phone?: string;
  studentId?: string;
  mustChangePassword?: boolean;
  department?: string;
  assigned_branch?: string;
  avatar?: string;
}

export interface AuthSession {
  access_token: string;
  profile?: AuthUser | null;
}
