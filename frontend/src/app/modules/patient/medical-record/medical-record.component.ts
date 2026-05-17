import { DatePipe } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { ApiService } from '../../../core/api.service';
import { FileText, Download, Calendar, Pill, Activity } from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';

@Component({
  selector: 'cc-medical-record',
  standalone: true,
  imports: [DatePipe, LucideAngularModule],
  templateUrl: './medical-record.component.html',
  styleUrls: ['./medical-record.component.css']
})
export class MedicalRecordComponent implements OnInit {
  record = signal<any>(null);
  treatments = signal<any[]>([]);
  documents = signal<any[]>([]);
  loading = signal(true);
  error = signal('');
  
  readonly FileText = FileText;
  readonly Download = Download;
  readonly Calendar = Calendar;
  readonly Pill = Pill;
  readonly Activity = Activity;

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.loadMedicalRecord();
  }

  loadMedicalRecord(): void {
    this.loading.set(true);
    this.api.get<any>('/patients/medical-record').subscribe({
      next: (data) => {
        this.record.set(data.record);
        this.treatments.set(data.treatments || []);
        this.documents.set(data.documents || []);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Impossible de charger le dossier médical');
        this.loading.set(false);
      }
    });
  }

  activeTreatments() {
    return this.treatments().filter(t => t.status === 'active');
  }

  pastTreatments() {
    return this.treatments().filter(t => t.status !== 'active');
  }

  prescriptions() {
    return this.documents().filter(d => d.documentType === 'prescription');
  }

  getDocTypeLabel(type: string): string {
    const labels: Record<string, string> = {
      mri: 'IRM',
      ct_scan: 'Scanner CT',
      analysis: 'Analyse',
      prescription: 'Ordonnance',
      other: 'Autre'
    };
    return labels[type] || type;
  }

  downloadPDF(): void {
    window.open('/api/patients/medical-record/pdf', '_blank');
  }
}
