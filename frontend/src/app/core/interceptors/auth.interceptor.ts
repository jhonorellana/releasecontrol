import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject, Injector } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';

const TOKEN_KEY = 'rc_auth_token';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const injector = inject(Injector);
  const router = inject(Router);
  const toastService = inject(ToastService);

  const token = localStorage.getItem(TOKEN_KEY);
  const isLoginRequest = req.url.includes('/auth/login');

  const authReq = token && !isLoginRequest
    ? req.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json'
        }
      })
    : req.clone({
        setHeaders: {
          Accept: 'application/json'
        }
      });

  return next(authReq).pipe(
    catchError((err: HttpErrorResponse) => {
      if (err.status === 401 && !isLoginRequest) {
        injector.get(AuthService).clearSession();
        if (router.url !== '/login') {
          toastService.info('Your session has expired. Please sign in again.', 'Session Expired');
          router.navigate(['/login']);
        }
      } else if (err.status === 403) {
        const code = err.error?.code;
        if (code === 'PASSWORD_CHANGE_REQUIRED') {
          if (router.url !== '/change-password') {
            router.navigate(['/change-password']);
          }
        } else if (code === 'ACCOUNT_DISABLED') {
          injector.get(AuthService).clearSession();
          toastService.error(err.error?.message || 'Your account has been deactivated.');
          router.navigate(['/login']);
        }
      }
      return throwError(() => err);
    })
  );
};
