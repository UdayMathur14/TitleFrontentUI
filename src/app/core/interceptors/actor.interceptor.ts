import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { environment } from '../../../environments/environment';
import { UserIdentityService } from '../services/user-identity.service';

export const actorInterceptor: HttpInterceptorFn = (request, next) => {
  const method = request.method.toUpperCase();
  const isMutation = !['GET', 'HEAD', 'OPTIONS'].includes(method);
  if (!isMutation || !request.url.startsWith(environment.apiUrl)) return next(request);

  // No write action is allowed without an identifiable signed-in user.
  // requireUserName clears the stale session and redirects to UMS when absent.
  const userName = inject(UserIdentityService).requireUserName();
  return next(request.clone({ setHeaders: { 'X-User-Name': userName } }));
};
