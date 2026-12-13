import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-change-password',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="auth-page">
      <div class="auth-card glass-card">
        <div class="card-header">
          <h1 class="auth-title">{{ isMandatory ? 'Set Your New Password' : 'Change Password' }}</h1>
          <p class="auth-subtitle" *ngIf="isMandatory">
            For security, you must replace your temporary password before accessing ReleaseControl.
          </p>
          <p class="auth-subtitle" *ngIf="!isMandatory">
            Update the password for <strong>{{ authService.currentUser?.email }}</strong>.
          </p>
        </div>

        <form (ngSubmit)="onSubmit()" class="auth-form">
          <div class="error-banner" *ngIf="errorMessage">{{ errorMessage }}</div>

          <div class="form-group">
            <label for="current_password">{{ isMandatory ? 'Temporary Password' : 'Current Password' }}</label>
            <input
              id="current_password"
              name="current_password"
              type="password"
              class="form-control"
              [(ngModel)]="currentPassword"
              autocomplete="current-password"
              required
            >
          </div>

          <div class="form-group">
            <label for="new_password">New Password (minimum 8 characters)</label>
            <input
              id="new_password"
              name="new_password"
              type="password"
              class="form-control"
              [(ngModel)]="newPassword"
              autocomplete="new-password"
              required
            >
          </div>

          <div class="form-group">
            <label for="confirm_password">Confirm New Password</label>
            <input
              id="confirm_password"
              name="confirm_password"
              type="password"
              class="form-control"
              [(ngModel)]="confirmPassword"
              autocomplete="new-password"
              required
            >
          </div>

          <button type="button" class="btn btn-primary btn-submit" [disabled]="loading" (click)="onSubmit()">
            {{ loading ? 'Updating Password...' : 'Update Password' }}
          </button>

          <div class="secondary-actions">
            <button *ngIf="!isMandatory" type="button" class="link-btn" (click)="goBack()">Back to Dashboard</button>
            <button type="button" class="link-btn danger-link" (click)="authService.logout()">Sign Out</button>
          </div>
        </form>
      </div>
    </div>
  `,
  styles: [`
    .auth-page {
      min-height: calc(100vh - 6rem);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 1.5rem;
    }
    .auth-card {
      width: 100%;
      max-width: 440px;
      padding: 2.25rem;
      display: flex;
      flex-direction: column;
      gap: 1.4rem;
    }
    .auth-title {
      font-size: 1.4rem;
      font-weight: 700;
      color: #FFF;
      margin: 0;
    }
    .auth-subtitle {
      font-size: 0.86rem;
      color: var(--text-muted);
      margin: 0.35rem 0 0 0;
      line-height: 1.45;
    }
    .auth-form {
      display: flex;
      flex-direction: column;
      gap: 1rem;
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
    .btn-submit {
      width: 100%;
      padding: 0.75rem;
      font-weight: 600;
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
    .secondary-actions {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-top: 0.25rem;
    }
    .link-btn {
      background: none;
      border: none;
      color: #A5B4FC;
      font-size: 0.82rem;
      font-weight: 600;
      cursor: pointer;
    }
    .danger-link {
      color: #FCA5A5;
    }
  `]
})
export class ChangePasswordComponent {
  currentPassword = '';
  newPassword = '';
  confirmPassword = '';
  loading = false;
  errorMessage = '';

  constructor(
    public authService: AuthService,
    private router: Router,
    private toastService: ToastService
  ) {}

  get isMandatory(): boolean {
    return this.authService.mustChangePassword();
  }

  onSubmit(): void {
    if (this.loading) return;
    this.errorMessage = '';

    if (!this.currentPassword || !this.newPassword || !this.confirmPassword) {
      this.errorMessage = 'All fields are required.';
      return;
    }
    if (this.newPassword.length < 8) {
      this.errorMessage = 'New password must be at least 8 characters long.';
      return;
    }
    if (this.newPassword !== this.confirmPassword) {
      this.errorMessage = 'New password and confirmation do not match.';
      return;
    }
    if (this.newPassword === this.currentPassword) {
      this.errorMessage = 'New password must be different from your current password.';
      return;
    }

    this.loading = true;
    this.authService.changePassword(this.currentPassword, this.newPassword, this.confirmPassword).subscribe({
      next: () => {
        this.loading = false;
        this.toastService.success('Password updated successfully!');
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.loading = false;
        const firstFieldError = err.error?.errors ? Object.values(err.error.errors)[0] : null;
        this.errorMessage = Array.isArray(firstFieldError) ? String(firstFieldError[0]) : (err.error?.message || 'Failed to update password.');
      }
    });
  }

  goBack(): void {
    this.router.navigate(['/dashboard']);
  }
}
