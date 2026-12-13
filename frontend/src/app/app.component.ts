import { Component, OnInit } from '@angular/core';
import { Router, RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ToastService } from './core/services/toast.service';
import { AuthService } from './core/services/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent implements OnInit {
  title = 'Project & Release Control System';
  showUserMenu = false;

  constructor(
    public toastService: ToastService,
    public authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    if (this.authService.isAuthenticated()) {
      this.authService.refreshMe().subscribe();
    }
  }

  get showHeader(): boolean {
    return this.authService.isAuthenticated() && !this.authService.mustChangePassword();
  }

  get userInitial(): string {
    const name = this.authService.currentUser?.name || '?';
    return name.trim().charAt(0).toUpperCase();
  }

  toggleUserMenu(): void {
    this.showUserMenu = !this.showUserMenu;
  }

  goToChangePassword(): void {
    this.showUserMenu = false;
    this.router.navigate(['/change-password']);
  }

  signOut(): void {
    this.showUserMenu = false;
    this.authService.logout();
  }
}
