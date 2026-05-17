export const API_ENDPOINTS = {
  BASE: 'http://localhost:3000/api',
  
  // Auth endpoints
  AUTH: {
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    LOGOUT: '/auth/logout',
    FORGOT_PASSWORD: '/auth/forgot-password',
    VERIFY_RESET_CODE: '/auth/verify-reset-code',
    RESET_PASSWORD: '/auth/reset-password'
  },

  // Patient endpoints
  PATIENT: {
    PROFILE: '/patient/profile',
    APPOINTMENTS: '/patient/appointments',
    MEDICAL_RECORDS: '/patient/medical-records',
    MEDICATIONS: '/patient/medications',
    MESSAGES: '/patient/messages',
    AI_ANALYSIS: '/patient/ai-analysis'
  },

  // Doctor endpoints
  DOCTOR: {
    PROFILE: '/doctor/profile',
    PATIENTS: '/doctor/patients',
    APPOINTMENTS: '/doctor/appointments',
    PRESCRIPTIONS: '/doctor/prescriptions',
    MEDICAL_RECORDS: '/doctor/medical-records',
    REPORTS: '/doctor/reports',
    ALERTS: '/doctor/alerts'
  },

  // Admin endpoints
  ADMIN: {
    USERS: '/admin/users',
    STATISTICS: '/admin/statistics',
    RESOURCES: '/admin/resources',
    AUDIT_LOGS: '/admin/audit-logs'
  },

  // Common endpoints
  COMMON: {
    NOTIFICATIONS: '/notifications',
    MESSAGES: '/messages',
    RESOURCES: '/resources'
  }
};
