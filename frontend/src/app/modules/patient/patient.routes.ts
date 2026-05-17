import { Routes } from '@angular/router';
import { PatientShellComponent } from './patient-shell/patient-shell.component';

export const PATIENT_ROUTES: Routes = [
  {
    path: '',
    component: PatientShellComponent,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        loadComponent: () => import('./pages/dashboard/dashboard.component').then(m => m.PatientDashboardComponent)
      },
      {
        path: 'appointments',
        loadComponent: () => import('./pages/appointments/appointments.component').then(m => m.PatientAppointmentsComponent)
      },
      {
        path: 'medical-records',
        loadComponent: () => import('./pages/medical-records/medical-records.component').then(m => m.PatientMedicalRecordsComponent)
      },
      {
        path: 'medications',
        loadComponent: () => import('./pages/medications/medications.component').then(m => m.PatientMedicationsComponent)
      },
      {
        path: 'messages',
        loadComponent: () => import('./pages/messages/messages.component').then(m => m.PatientMessagesComponent)
      },
      {
        path: 'ai-analysis',
        loadComponent: () => import('./pages/ai-analysis/ai-analysis.component').then(m => m.PatientAiAnalysisComponent)
      },
      {
        path: 'profile',
        loadComponent: () => import('./pages/profile/profile.component').then(m => m.PatientProfileComponent)
      },
      {
        path: 'resources',
        loadComponent: () => import('./pages/resources/resources.component').then(m => m.PatientResourcesComponent)
      },
      {
        path: 'notifications',
        loadComponent: () => import('./pages/notifications/notifications.component').then(m => m.PatientNotificationsComponent)
      }
    ]
  }
];
