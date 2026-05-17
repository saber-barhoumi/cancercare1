import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators, FormsModule } from '@angular/forms';
import { 
  HeartPulse, Activity, Pill, AlertTriangle, 
  ChevronLeft, Save, Plus, Trash2, History,
  FileText, Upload
} from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { ApiService } from '../../../core/api.service';
import { ToastService } from '../../../shared/toast/toast.service';

@Component({
  selector: 'cc-doctor-medical-record-page',
  standalone: true,
  imports: [CommonModule, DatePipe, RouterLink, ReactiveFormsModule, FormsModule, LucideAngularModule],
  templateUrl: './doctor-medical-record.page.html',
  styleUrls: ['./doctor-medical-record.page.css']
})
export class DoctorMedicalRecordPage implements OnInit {
  readonly ChevronLeft = ChevronLeft;
  readonly HeartPulse = HeartPulse;
  readonly Save = Save;
  readonly Pill = Pill;
  readonly Plus = Plus;
  readonly Trash2 = Trash2;
  readonly History = History;
  readonly AlertTriangle = AlertTriangle;
  readonly FileText = FileText;
  readonly Upload = Upload;
  
  id: string = '';
  loading = signal(true);
  saving = signal(false);
  showTreatmentForm = signal(false);
  selectedFile = signal<File | null>(null);

  treatments = signal<any[]>([]);
  timeline = signal<any[]>([]);
  alerts = signal<any[]>([]);

  recordForm = this.fb.group({
    diagnosis: ['', Validators.required],
    cancerType: [''],
    status: ['active', Validators.required],
    allergies: [''],
    observations: ['']
  });

  treatmentForm = this.fb.group({
    name: ['', Validators.required],
    dosage: ['', Validators.required],
    frequency: ['', Validators.required],
    endsAt: ['']
  });

  documentForm = this.fb.group({
    label: [''],
    documentType: ['prescription', Validators.required]
  });

  constructor(
    private route: ActivatedRoute,
    private api: ApiService,
    private fb: FormBuilder,
    private toast: ToastService
  ) {}

  ngOnInit() {
    this.id = this.route.snapshot.paramMap.get('id') || '';
    if (this.id) this.load();
  }

  load() {
    this.loading.set(true);
    this.api.get<any>(`/doctors/patients/${this.id}/record`).subscribe({
      next: (res) => {
        const r = res.record;
        this.recordForm.patchValue({
          diagnosis: r.diagnosis || '',
          cancerType: r.cancerType || '',
          status: r.status || 'active',
          allergies: (r.patient?.patientProfile?.allergies || []).join(', '),
          observations: r.observations || ''
        });
        this.treatments.set(res.treatments || []);
        this.timeline.set(r.timeline || []);
        this.loading.set(false);
      },
      error: (err) => this.toast.error(err.error?.message || 'Erreur de chargement')
    });
    
    // Load specific alerts for this patient if possible
    this.api.get<any>('/doctors/alerts').subscribe((data) => {
      this.alerts.set((data.alerts || []).filter((a: any) => a.patient?._id === this.id));
    });
  }

  saveRecord() {
    if (this.recordForm.invalid) return;
    this.saving.set(true);
    const val: any = this.recordForm.getRawValue();
    // Convert allergies back to array
    val.allergies = val.allergies.split(',').map((s: string) => s.trim()).filter((s: string) => s);

    this.api.patch(`/doctors/patients/${this.id}/record`, val).subscribe({
      next: () => {
        this.toast.success('Dossier mis à jour');
        this.load();
      },
      error: (err) => this.toast.error(err.error?.message || 'Erreur de sauvegarde'),
      complete: () => this.saving.set(false)
    });
  }

  addTreatment() {
    if (this.treatmentForm.invalid) return;
    this.saving.set(true);
    this.api.post(`/doctors/patients/${this.id}/treatments`, this.treatmentForm.getRawValue()).subscribe({
      next: () => {
        this.toast.success('Traitement prescrit');
        this.showTreatmentForm.set(false);
        this.treatmentForm.reset();
        this.load();
      },
      error: (err) => this.toast.error(err.error?.message || 'Erreur de prescription'),
      complete: () => this.saving.set(false)
    });
  }

  deleteTreatment(tId: string) {
    if (confirm('Supprimer ce traitement ?')) {
      this.api.delete(`/doctors/patients/${this.id}/treatments/${tId}`).subscribe(() => {
        this.toast.success('Traitement supprimé');
        this.load();
      });
    }
  }

  onFileSelected(event: any) {
    const file = event.target.files[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        this.toast.error("Le fichier dépasse la limite de 10 Mo");
        this.selectedFile.set(null);
        return;
      }
      this.selectedFile.set(file);
    }
  }

  uploadDocument() {
    if (this.documentForm.invalid || !this.selectedFile() || !this.id) {
      this.toast.error('Veuillez remplir tous les champs obligatoires et sélectionner un fichier');
      return;
    }
    this.saving.set(true);

    const formData = new FormData();
    formData.append('file', this.selectedFile()!);
    formData.append('label', this.documentForm.value.label || '');
    formData.append('documentType', this.documentForm.value.documentType || 'other');

    this.api.post<any>(`/doctors/patients/${this.id}/record/attachments`, formData).subscribe({
      next: () => {
        this.toast.success('Document partagé avec le patient et notification envoyée');
        this.resetDocumentForm();
        this.load();
      },
      error: (err) => {
        this.toast.error(err.error?.message || 'Erreur lors du partage du document');
        this.saving.set(false);
      }
    });
  }

  resetDocumentForm() {
    this.documentForm.reset({ documentType: 'prescription' });
    this.selectedFile.set(null);
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    if (fileInput) fileInput.value = '';
  }

  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  }
}
