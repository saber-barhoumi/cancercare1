import { Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { tap } from 'rxjs';
import { ApiService } from '../http/api.service';

export type Role = 'patient' | 'doctor' | 'admin';

export interface CurrentUser {
  _id: string;
  id?: string;
  role: Role;
  email: string;
  firstName: string;
  lastName: string;
  status: string;
  doctorProfile?: any;
  patientProfile?: any;
  phone?: string;
}

interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  user: CurrentUser;
  redirectTo: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly currentUser = signal<CurrentUser | null>(this.readUser());

  constructor(private api: ApiService, private router: Router) {}

  get token(): string | null {
    return localStorage.getItem('cc_access_token');
  }

  login(payload: { email: string; password: string; rememberMe: boolean }) {
    return this.api.post<LoginResponse>('/auth/login', payload).pipe(
      tap((response) => {
        localStorage.setItem('cc_access_token', response.accessToken);
        localStorage.setItem('cc_refresh_token', response.refreshToken);
        localStorage.setItem('cc_user', JSON.stringify(response.user));
        this.currentUser.set(response.user);
      })
    );
  }

  register(payload: Record<string, unknown>) {
    return this.api.post('/auth/register', payload);
  }

  forgotPassword(email: string) {
    return this.api.post<{ message: string; resetCode?: string }>('/auth/forgot-password', { email });
  }

  verifyResetCode(email: string, code: string) {
    return this.api.post<{ message: string }>('/auth/verify-reset-code', { email, code });
  }

  resetPassword(email: string, code: string, newPassword: string) {
    return this.api.post<{ message: string }>('/auth/reset-password', { email, code, newPassword });
  }

  logout(): void {
    this.api.post('/auth/logout', {}).subscribe({ error: () => undefined });
    localStorage.removeItem('cc_access_token');
    localStorage.removeItem('cc_refresh_token');
    localStorage.removeItem('cc_user');
    this.currentUser.set(null);
    this.router.navigateByUrl('/');
  }

  updateUser(user: CurrentUser): void {
    localStorage.setItem('cc_user', JSON.stringify(user));
    this.currentUser.set(user);
  }

  private readUser(): CurrentUser | null {
    const raw = localStorage.getItem('cc_user');
    return raw ? (JSON.parse(raw) as CurrentUser) : null;
  }
}
