import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthSession, User } from '../models';

const TOKEN_KEY = 'sc_auth_token';
const USER_KEY = 'sc_user';
const AUTH_FLAG_KEY = 'sc_auth';
const PENDING_TOKEN_KEY = 'sc_pending_auth_token';
const PENDING_USER_KEY = 'sc_pending_user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly baseUrl = environment.apiUrl;

  constructor(private readonly http: HttpClient) {}

  async login(email: string, password: string): Promise<AuthSession> {
    const session = await firstValueFrom(
      this.http.post<AuthSession>(`${this.baseUrl}/auth/login`, { email, password })
    );
    this.persistSession(session);
    return session;
  }

  async signup(fullName: string, email: string, password: string): Promise<AuthSession> {
    const session = await firstValueFrom(
      this.http.post<AuthSession>(`${this.baseUrl}/auth/signup`, { fullName, email, password })
    );
    this.persistPendingSession(session);
    return session;
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(AUTH_FLAG_KEY);
    localStorage.removeItem(PENDING_TOKEN_KEY);
    localStorage.removeItem(PENDING_USER_KEY);
    localStorage.removeItem('sc_profile');
    localStorage.removeItem('sc_signup_seed');
    localStorage.removeItem('sc_joined_groups');
  }

  isAuthenticated(): boolean {
    return !!this.getToken() && localStorage.getItem(AUTH_FLAG_KEY) === 'true';
  }

  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  getCurrentUser(): User | null {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  }

  getUserId(): string | null {
    return this.getCurrentUser()?.id ?? null;
  }

  isPendingOnboarding(): boolean {
    return !!this.getPendingToken() && !!this.getPendingUser();
  }

  getPendingToken(): string | null {
    return localStorage.getItem(PENDING_TOKEN_KEY);
  }

  getPendingUser(): User | null {
    const raw = localStorage.getItem(PENDING_USER_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  }

  getActiveUser(): User | null {
    return this.getCurrentUser() ?? this.getPendingUser();
  }

  getActiveUserId(): string | null {
    return this.getActiveUser()?.id ?? null;
  }

  completePendingOnboarding(): void {
    const token = this.getPendingToken();
    const user = this.getPendingUser();

    if (!token || !user) {
      return;
    }

    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    localStorage.setItem(AUTH_FLAG_KEY, 'true');
    localStorage.removeItem(PENDING_TOKEN_KEY);
    localStorage.removeItem(PENDING_USER_KEY);
  }

  updateStoredUser(user: User): void {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  private persistSession(session: AuthSession): void {
    localStorage.removeItem(PENDING_TOKEN_KEY);
    localStorage.removeItem(PENDING_USER_KEY);
    localStorage.setItem(TOKEN_KEY, session.token);
    localStorage.setItem(USER_KEY, JSON.stringify(session.user));
    localStorage.setItem(AUTH_FLAG_KEY, 'true');
  }

  private persistPendingSession(session: AuthSession): void {
    localStorage.setItem(PENDING_TOKEN_KEY, session.token);
    localStorage.setItem(PENDING_USER_KEY, JSON.stringify(session.user));
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(AUTH_FLAG_KEY);
  }
}
