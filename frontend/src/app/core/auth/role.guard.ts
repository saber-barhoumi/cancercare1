import { Injectable } from '@angular/core';
import { CanActivateFn, Router, ActivatedRouteSnapshot } from '@angular/router';
import { AuthService, Role } from './auth.service';

export const roleGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  const currentUser = authService.currentUser();
  if (!currentUser) {
    router.navigate(['/auth/login']);
    return false;
  }

  const requiredRoles: Role[] = route.data['roles'] || [];
  if (requiredRoles.includes(currentUser.role)) {
    return true;
  }

  router.navigate(['/']);
  return false;
};

import { inject } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class RoleGuardService {
  constructor(private authService: AuthService, private router: Router) {}

  canActivate(roles: Role[]): boolean {
    const currentUser = this.authService.currentUser();
    if (!currentUser) {
      this.router.navigate(['/auth/login']);
      return false;
    }

    if (roles.includes(currentUser.role)) {
      return true;
    }

    this.router.navigate(['/']);
    return false;
  }
}
