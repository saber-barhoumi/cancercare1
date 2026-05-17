import { CommonModule, DatePipe } from '@angular/common';
import { Component, computed, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { ApiService } from '../../../core/api.service';
import { ToastService } from '../../../shared/toast/toast.service';

type PatientLite = { _id: string; firstName: string; lastName: string; email: string };
type MedicalRecord = any;
type MedicalDocument = any;

@Component({
  selector: 'cc-doctor-medical-records-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, DatePipe],
  templateUrl: './medical-records.page.html'
})
export class MedicalRecordsPage {
  readonly loadingPatients = signal(true);
  readonly loadingRecord = signal(false);
  readonly loadingDocs = signal(false);
  readonly saving = signal(false);
  readonly error = signal('');

  readonly patients = signal<PatientLite[]>([]);
  readonly selectedPatientId = signal('');

  readonly record = signal<any>(null);
  readonly documents = signal<MedicalDocument[]>([]);
  readonly result = signal('');

  readonly file = signal<File | null>(null);
  readonly documentType = signal('analysis');

  readonly timelineForm = this.fb.group({
    title: ['', [Validators.required, Validators.minLength(2)]],
    description: ['', [Validators.required, Validators.minLength(2)]],
    date: ['', Validators.required],
    type: ['analysis', Validators.required]
  });

  readonly timeline = computed(() => (this.record()?.record?.timeline || []) as any[]);

  constructor(
    private api: ApiService,
    private toast: ToastService,
    private fb: FormBuilder,
    route: ActivatedRoute
  ) {
    this.loadPatients();
    route.queryParamMap.subscribe((params) => {
      const patientId = params.get('patientId');
      if (patientId) this.selectPatient(patientId);
    });
  }

  loadPatients() {
    this.loadingPatients.set(true);
    this.api.get<any>('/doctors/patients').subscribe({
      next: (data) => {
        const records = data.patients || [];
        this.patients.set(
          records
            .map((r: any) => r.patient)
            .filter(Boolean)
            .map((p: any) => ({ _id: p._id, firstName: p.firstName, lastName: p.lastName, email: p.email }))
        );
      },
      error: () => undefined,
      complete: () => this.loadingPatients.set(false)
    });
  }

  selectPatient(patientId: string) {
    this.selectedPatientId.set(patientId);
    this.loadRecord();
    this.loadDocuments();
  }

  loadRecord() {
    if (!this.selectedPatientId()) return;
    this.loadingRecord.set(true);
    this.error.set('');
    this.api.get<any>(`/doctors/patients/${this.selectedPatientId()}/record`).subscribe({
      next: (data) => this.record.set(data),
      error: (err) => this.error.set(err.error?.message || 'Chargement dossier impossible'),
      complete: () => this.loadingRecord.set(false)
    });
  }

  loadDocuments() {
    if (!this.selectedPatientId()) return;
    this.loadingDocs.set(true);
    this.error.set('');
    this.api.get<any>(`/documents?patientId=${this.selectedPatientId()}`).subscribe({
      next: (data) => this.documents.set(data.documents || []),
      error: (err) => this.error.set(err.error?.message || 'Chargement documents impossible'),
      complete: () => this.loadingDocs.set(false)
    });
  }

  addTimeline() {
    if (this.timelineForm.invalid || !this.selectedPatientId()) return;
    this.saving.set(true);
    this.error.set('');
    const payload = this.timelineForm.getRawValue();
    this.api.post<any>(`/doctors/patients/${this.selectedPatientId()}/timeline`, payload).subscribe({
      next: () => {
        this.toast.success('Timeline mise à jour');
        this.timelineForm.reset({ title: '', description: '', date: '', type: 'analysis' });
        this.loadRecord();
      },
      error: (err) => this.error.set(err.error?.message || 'Ajout timeline impossible'),
      complete: () => this.saving.set(false)
    });
  }

  pickFile(event: Event) {
    this.file.set((event.target as HTMLInputElement).files?.[0] || null);
  }

  upload() {
    if (!this.file() || !this.selectedPatientId()) return;
    this.saving.set(true);
    this.error.set('');
    const form = new FormData();
    form.append('document', this.file() as File);
    form.append('documentType', this.documentType());
    form.append('patientId', this.selectedPatientId());
    this.api.post<any>('/documents/upload', form).subscribe({
      next: () => {
        this.toast.success('Document uploadé');
        this.file.set(null);
        this.loadDocuments();
      },
      error: (err) => this.error.set(err.error?.message || 'Upload impossible'),
      complete: () => this.saving.set(false)
    });
  }

  ocr(id: string) {
    this.saving.set(true);
    this.error.set('');
    this.api.post<any>(`/documents/${id}/ocr`, {}).subscribe({
      next: (data) => {
        this.toast.success('OCR terminé');
        this.result.set(data.extractedText || '');
        this.loadDocuments();
      },
      error: (err) => this.error.set(err.error?.message || 'OCR impossible'),
      complete: () => this.saving.set(false)
    });
  }

  analyze(id: string) {
    this.saving.set(true);
    this.error.set('');
    this.api.post<any>(`/documents/${id}/analyze`, { question: 'Synthèse clinique courte (médecin).' }).subscribe({
      next: (data) => {
        this.toast.success('Analyse terminée');
        this.result.set(data.analysis || '');
        this.loadDocuments();
      },
      error: (err) => this.error.set(err.error?.message || 'Analyse impossible'),
      complete: () => this.saving.set(false)
    });
  }
}

