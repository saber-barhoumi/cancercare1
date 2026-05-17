import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService, Role } from './auth.service';

export const roleGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const roles = route.data['roles'] as Role[];
  const user = auth.currentUser();
  if (!user) return router.createUrlTree(['/login']);
  return roles.includes(user.role) ? true : router.createUrlTree(['/']);
};

