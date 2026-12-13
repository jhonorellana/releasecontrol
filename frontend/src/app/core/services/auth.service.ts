import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { BehaviorSubject, Observable, tap, catchError, of } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Person } from './api.service';

export interface AuthUser {
  id: number;
  person_id: number | null;
  name: string;
  email: string;
  role: 'admin' | 'lead' | 'viewer';
  must_change_password: boolean;
  is_active: boolean;
  last_login_at?: string | null;
  person?: Person | null;
  editable_project_ids: number[];
}

export interface LoginResponse {
  token: string;
  user: AuthUser;
}

const TOKEN_KEY = 'rc_auth_token';
const USER_KEY = 'rc_auth_user';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = environment.apiUrl;
  private currentUserSubject = new BehaviorSubject<AuthUser | null>(this.loadStoredUser());
  public currentUser$ = this.currentUserSubject.asObservable();

  constructor(private http: HttpClient, private router: Router) {}

  private loadStoredUser(): AuthUser | null {
    try {
      const raw = localStorage.getItem(USER_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as AuthUser;
    } catch {
      return null;
    }
  }

  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  get currentUser(): AuthUser | null {
    return this.currentUserSubject.value;
  }

  isAuthenticated(): boolean {
    return !!this.getToken() && !!this.currentUser;
  }

  mustChangePassword(): boolean {
    return !!this.currentUser?.must_change_password;
  }

  isAdmin(): boolean {
    return this.currentUser?.role === 'admin';
  }

  isLead(): boolean {
    return this.currentUser?.role === 'lead';
  }

  getRoleLabel(role?: string): string {
    const r = role || this.currentUser?.role;
    if (r === 'admin') return 'Admin';
    if (r === 'lead') return 'Project Lead';
    return 'Viewer';
  }

  canEditProjectId(projectId?: number | null): boolean {
    if (!this.currentUser) return false;
    if (this.isAdmin()) return true;
    if (!projectId) return false;
    return this.currentUser.editable_project_ids.includes(Number(projectId));
  }

  canEditProject(project?: { id?: number; owner_person_id?: number | null; editors?: { id: number }[] } | null): boolean {
    if (!this.currentUser || !project) return false;
    if (this.isAdmin()) return true;
    if (project.id && this.currentUser.editable_project_ids.includes(Number(project.id))) {
      return true;
    }
    if (!this.isLead() || this.currentUser.person_id === null) {
      return false;
    }
    const personId = Number(this.currentUser.person_id);
    if (project.owner_person_id !== null && project.owner_person_id !== undefined && Number(project.owner_person_id) === personId) {
      return true;
    }
    return !!project.editors?.some(e => Number(e.id) === personId);
  }

  canEditAnyProject(): boolean {
    if (!this.currentUser) return false;
    return this.isAdmin() || (this.currentUser.editable_project_ids?.length || 0) > 0;
  }

  login(email: string, password: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.apiUrl}/auth/login`, { email, password }).pipe(
      tap(res => {
        localStorage.setItem(TOKEN_KEY, res.token);
        this.setUser(res.user);
      })
    );
  }

  refreshMe(): Observable<{ user: AuthUser } | null> {
    if (!this.getToken()) return of(null);
    return this.http.get<{ user: AuthUser }>(`${this.apiUrl}/auth/me`).pipe(
      tap(res => {
        if (res?.user) {
          this.setUser(res.user);
        }
      }),
      catchError(() => of(null))
    );
  }

  changePassword(currentPassword: string, newPassword: string, newPasswordConfirmation: string): Observable<{ message: string; user: AuthUser }> {
    return this.http.post<{ message: string; user: AuthUser }>(`${this.apiUrl}/auth/change-password`, {
      current_password: currentPassword,
      new_password: newPassword,
      new_password_confirmation: newPasswordConfirmation
    }).pipe(
      tap(res => {
        if (res?.user) {
          this.setUser(res.user);
        }
      })
    );
  }

  logout(): void {
    const token = this.getToken();
    if (token) {
      this.http.post(`${this.apiUrl}/auth/logout`, {}).pipe(catchError(() => of(null))).subscribe();
    }
    this.clearSession();
    this.router.navigate(['/login']);
  }

  clearSession(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    this.currentUserSubject.next(null);
  }

  setUser(user: AuthUser): void {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    this.currentUserSubject.next(user);
  }
}
