import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="auth-page">
      <div class="auth-card glass-card">
        <div class="auth-brand">
          <div class="brand-icon">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
            </svg>
          </div>
          <div>
            <h1 class="auth-title">ReleaseControl</h1>
            <p class="auth-subtitle">Project &amp; Release Governance Portal</p>
          </div>
        </div>

        <form (ngSubmit)="onSubmit()" class="auth-form" novalidate>
          <div class="error-banner" *ngIf="errorMessage">{{ errorMessage }}</div>

          <div class="form-group">
            <label for="email">Corporate Email</label>
            <input
              id="email"
              name="email"
              type="email"
              class="form-control"
              [(ngModel)]="email"
              (keydown.enter)="onSubmit()"
              placeholder="name@paymentevolution.com"
              autocomplete="username"
              required
            >
          </div>

          <div class="form-group">
            <label for="password">Password</label>
            <div class="password-wrapper">
              <input
                id="password"
                name="password"
                [type]="showPassword ? 'text' : 'password'"
                class="form-control"
                [(ngModel)]="password"
                (keydown.enter)="onSubmit()"
                placeholder="Enter your password"
                autocomplete="current-password"
                required
              >
              <button type="button" class="toggle-pwd-btn" (click)="showPassword = !showPassword">
                {{ showPassword ? 'Hide' : 'Show' }}
              </button>
            </div>
          </div>

          <button type="button" class="btn btn-primary btn-submit" [disabled]="loading" (click)="onSubmit()">
            {{ loading ? 'Signing in...' : 'Sign In' }}
          </button>
        </form>

        <p class="auth-footer">Access is managed by your administrator. Contact your admin if you need an account or password reset.</p>
      </div>
    </div>
  `,
  styles: [`
    .auth-page {
      min-height: calc(100vh - 4rem);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 1.5rem;
    }
    .auth-card {
      width: 100%;
      max-width: 420px;
      padding: 2.25rem;
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
    }
    .auth-brand {
      display: flex;
      align-items: center;
      gap: 0.9rem;
    }
    .brand-icon {
      width: 44px;
      height: 44px;
      border-radius: 10px;
      background: linear-gradient(135deg, #6366F1 0%, #4F46E5 100%);
      display: flex;
      align-items: center;
      justify-content: center;
      color: #FFF;
      box-shadow: 0 6px 16px rgba(99, 102, 241, 0.35);
      flex-shrink: 0;
    }
    .auth-title {
      font-size: 1.45rem;
      font-weight: 700;
      color: #FFF;
      margin: 0;
    }
    .auth-subtitle {
      font-size: 0.85rem;
      color: var(--text-muted);
      margin: 0.15rem 0 0 0;
    }
    .auth-form {
      display: flex;
      flex-direction: column;
      gap: 1.1rem;
    }
    .form-group {
      display: flex;
      flex-direction: column;
      gap: 0.4rem;
    }
    .form-group label {
      font-size: 0.82rem;
      font-weight: 600;
      color: var(--text-main);
    }
    .form-control {
      width: 100%;
      padding: 0.65rem 0.85rem;
      border-radius: 8px;
      background: rgba(15, 23, 42, 0.7);
      border: 1px solid var(--bg-surface-border);
      color: #FFF;
      font-size: 0.9rem;
    }
    .form-control:focus {
      outline: none;
      border-color: #6366F1;
    }
    .password-wrapper {
      position: relative;
      display: flex;
      align-items: center;
    }
    .password-wrapper .form-control {
      padding-right: 4rem;
    }
    .toggle-pwd-btn {
      position: absolute;
      right: 0.65rem;
      background: none;
      border: none;
      color: #A5B4FC;
      font-size: 0.78rem;
      font-weight: 600;
      cursor: pointer;
    }
    .btn-submit {
      width: 100%;
      padding: 0.75rem;
      font-weight: 600;
      font-size: 0.95rem;
      margin-top: 0.25rem;
    }
    .error-banner {
      padding: 0.7rem 0.9rem;
      border-radius: 8px;
      background: rgba(239, 68, 68, 0.15);
      border: 1px solid rgba(239, 68, 68, 0.4);
      color: #FCA5A5;
      font-size: 0.84rem;
    }
    .auth-footer {
      text-align: center;
      font-size: 0.78rem;
      color: var(--text-muted);
      margin: 0;
      line-height: 1.45;
    }
  `]
})
export class LoginComponent {
  email = '';
  password = '';
  showPassword = false;
  loading = false;
  errorMessage = '';

  constructor(
    private authService: AuthService,
    private router: Router,
    private toastService: ToastService
  ) {}

  onSubmit(): void {
    if (this.loading) return;
    this.errorMessage = '';
    if (!this.email.trim() || !this.password) {
      this.errorMessage = 'Please enter both your email and password.';
      return;
    }

    this.loading = true;
    this.authService.login(this.email.trim(), this.password).subscribe({
      next: (res) => {
        this.loading = false;
        if (res.user.must_change_password) {
          this.toastService.info('Please set a new permanent password to continue.', 'Password Change Required');
          this.router.navigate(['/change-password']);
        } else {
          this.toastService.success(`Welcome back, ${res.user.name}!`);
          this.router.navigate(['/dashboard']);
        }
      },
      error: (err) => {
        this.loading = false;
        console.error('Login error:', err);
        if (err.status === 0) {
          this.errorMessage = 'Cannot reach the backend server at 127.0.0.1:8001. Verify that the API is running and not blocked.';
        } else if (err.status === 429) {
          this.errorMessage = 'Too many login attempts. Please wait a minute and try again.';
        } else {
          this.errorMessage = err.error?.message || `Unable to sign in (HTTP ${err.status || 'error'}).`;
        }
      }
    });
  }
}
