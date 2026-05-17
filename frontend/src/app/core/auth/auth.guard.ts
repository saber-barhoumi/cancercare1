import { Injectable } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.currentUser() || authService.token) {
    return true;
  }

  router.navigate(['/auth/login']);
  return false;
};

import { inject } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class AuthGuardService {
  constructor(private authService: AuthService, private router: Router) {}

  canActivate(): boolean {
    if (this.authService.currentUser() || this.authService.token) {
      return true;
    }
    this.router.navigate(['/auth/login']);
    return false;
  }
}
