import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../../application/services/auth.service';

/** Solo deja pasar si hay un token guardado en el dispositivo. */
export const sessionActiveGuard: CanActivateFn = async () => {
  const authService = inject(AuthService);
  const router = inject(Router);
  return (await authService.isLoggedIn()) ? true : router.createUrlTree(['/login']);
};
