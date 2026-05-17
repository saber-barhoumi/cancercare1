export interface User {
  _id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'patient' | 'doctor' | 'admin';
  avatarUrl?: string;
  phone?: string;
  address?: string;
}

export interface Availability {
  dayOfWeek: number;
  start: string;
  end: string;
}

export interface LeaveBlock {
  _id: string;
  startsAt: string | Date;
  endsAt: string | Date;
  reason?: string;
}

export interface Treatment {
  _id: string;
  name: string;
  dosage: string;
  frequency: string;
  startsAt: string | Date;
  endsAt?: string | Date;
  duration?: string;
  instructions?: string;
  status: 'active' | 'stopped' | 'completed';
  adherence?: any[];
}

export interface MedicalAnalysis {
  _id: string;
  title: string;
  result: string;
  date?: string | Date;
  bloodPressure?: string;
  heartRate?: string;
  temperature?: string;
  bloodSugar?: string;
  weight?: string;
  fileUrl?: string;
  isAnalysis?: boolean;
  typeLabel?: string;
  documentType?: string;
  originalName?: string;
  createdAt?: string | Date;
  size?: number;
  uploadedBy?: string;
  patient?: string;
  name?: string;
}

export interface MedicalDocument {
  _id: string;
  title?: string;
  label?: string;
  documentType: string;
  fileUrl: string;
  createdAt: string | Date;
  originalName?: string;
  mimeType?: string;
  size?: number;
  uploadedBy?: string;
  patient?: string;
  isAnalysis?: boolean;
  typeLabel?: string;
  name?: string;
  date?: string | Date;
  result?: string;
}

export interface Appointment {
  _id: string;
  patient?: any;
  doctor?: any;
  startsAt: string | Date;
  endsAt?: string | Date;
  status: 'requested' | 'confirmed' | 'cancelled' | 'completed';
  type: 'first' | 'follow_up' | 'urgent';
  location: 'cabinet' | 'teleconsultation';
  reason?: string;
  notes?: string;
  attachments?: string[];
  createdAt?: string | Date;
}

export interface Notification {
  _id: string;
  userId: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  read: boolean;
  createdAt: string | Date;
  link?: string;
}

export interface Message {
  _id: string;
  senderId: string;
  receiverId: string;
  content: string;
  attachments?: string[];
  read: boolean;
  createdAt: string | Date;
}

export interface AuditLog {
  _id: string;
  userId: string;
  action: string;
  resource: string;
  resourceId: string;
  changes?: Record<string, any>;
  ipAddress?: string;
  createdAt: string | Date;
}
