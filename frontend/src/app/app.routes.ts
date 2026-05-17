import { Routes } from '@angular/router';
import { AuthGuardService } from '@core/auth/auth.guard';
import { RoleGuardService } from '@core/auth/role.guard';

export const routes: Routes = [
  // Public routes
  {
    path: '',
    loadChildren: () => import('./features/features.routes').then(m => m.FEATURES_ROUTES)
  },

  // Patient routes (protected)
  {
    path: 'patient',
    canActivate: [AuthGuardService],
    loadChildren: () => import('./modules/patient/patient.routes').then(m => m.PATIENT_ROUTES)
  },

  // Doctor routes (protected)
  {
    path: 'doctor',
    canActivate: [AuthGuardService],
    loadChildren: () => import('./modules/doctor/doctor.routes').then(m => m.DOCTOR_ROUTES)
  },

  // Admin routes (protected)
  {
    path: 'admin',
    canActivate: [AuthGuardService],
    loadChildren: () => import('./modules/admin/admin.routes').then(m => m.ADMIN_ROUTES)
  },

  // Fallback
  { path: '**', redirectTo: '' }
];
