import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { from, switchMap } from 'rxjs';
import { AuthService } from '../../application/services/auth.service';

const PUBLIC_URLS = [
  '/auth/login',
  '/auth/register',
  '/auth/verify-email',
  '/auth/resend-verification-code',
];

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.includes('ceutec-wallet-api') || PUBLIC_URLS.some(url => req.url.includes(url))) {
    return next(req);
  }

  const auth = inject(AuthService);

  return from(auth.getToken()).pipe(
    switchMap(token =>
      next(
        token
          ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
          : req
      )
    )
  );
};
