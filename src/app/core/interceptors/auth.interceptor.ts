import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { UserIdentityService } from '../services/user-identity.service';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith(environment.apiUrl) || request.headers.has('Authorization')) {
    return next(request);
  }

  const identity = inject(UserIdentityService);

  let token = '';
  try {
    const profile = JSON.parse(localStorage.getItem('profile') ?? '{}') as Record<string, unknown>;
    token = typeof profile['accessToken'] === 'string' ? profile['accessToken'] : '';
  } catch {
    token = '';
  }

  return next(token
    ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : request).pipe(
      catchError((error: unknown) => {
        if (error instanceof HttpErrorResponse && error.status === 401) {
          identity.logout();
        }
        return throwError(() => error);
      })
    );
};

