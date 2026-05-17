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
  _id: string; // Required for existing blocks
  startsAt: string | Date;
  endsAt: string | Date;
  reason?: string;
}

export interface Treatment {
  _id: string; // Required for existing treatments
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
  // Shared properties for union compatibility in templates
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
  // Shared properties for union compatibility in templates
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
