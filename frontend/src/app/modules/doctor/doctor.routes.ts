import { Routes } from '@angular/router';
import { DoctorShellComponent } from './doctor-shell/doctor-shell.component';

export const DOCTOR_ROUTES: Routes = [
  {
    path: '',
    component: DoctorShellComponent,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        loadComponent: () => import('./pages/dashboard/dashboard.component').then(m => m.DoctorDashboardComponent)
      },
      {
        path: 'appointments',
        loadComponent: () => import('./pages/appointments/appointments.component').then(m => m.AppointmentsComponent)
      },
      {
        path: 'patients',
        loadComponent: () => import('./pages/patients/patients.component').then(m => m.PatientsComponent)
      },
      {
        path: 'patients/:id',
        loadComponent: () => import('./pages/patient-detail/patient-detail.component').then(m => m.PatientDetailComponent)
      },
      {
        path: 'patients/:id/medical-record',
        loadComponent: () => import('./pages/medical-record/medical-record.component').then(m => m.MedicalRecordComponent)
      },
      {
        path: 'patients/:id/documents',
        loadComponent: () => import('./pages/patient-documents/patient-documents.component').then(m => m.DoctorPatientDocumentsComponent)
      },
      {
        path: 'prescriptions',
        loadComponent: () => import('./pages/prescriptions/prescriptions.component').then(m => m.PrescriptionsComponent)
      },
      {
        path: 'medical-records',
        loadComponent: () => import('./pages/medical-records/medical-records.component').then(m => m.DoctorMedicalRecordsComponent)
      },
      {
        path: 'messages',
        loadComponent: () => import('./pages/messages/messages.component').then(m => m.MessagesComponent)
      },
      {
        path: 'alerts',
        loadComponent: () => import('./pages/alerts/alerts.component').then(m => m.AlertsComponent)
      },
      {
        path: 'planning',
        loadComponent: () => import('./pages/planning/planning.component').then(m => m.PlanningComponent)
      },
      {
        path: 'profile',
        loadComponent: () => import('./pages/profile/profile.component').then(m => m.DoctorProfileComponent)
      },
      {
        path: 'notifications',
        loadComponent: () => import('./pages/notifications/notifications.component').then(m => m.DoctorNotificationsComponent)
      }
    ]
  }
];
