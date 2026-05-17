import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators, FormsModule } from '@angular/forms';
import { 
  FileText, Upload, Plus, Trash2, Edit2, 
  ChevronLeft, FileUp, ClipboardList, CheckCircle2, X, Pill
} from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { ApiService } from '../../../core/api.service';
import { ToastService } from '../../../shared/toast/toast.service';
import { MedicalDocument, MedicalAnalysis, Treatment } from '../../../core/models';

@Component({
  selector: 'cc-patient-documents-page',
  standalone: true,
  imports: [CommonModule, DatePipe, RouterLink, ReactiveFormsModule, FormsModule, LucideAngularModule],
  templateUrl: './patient-documents.page.html',
  styleUrls: ['./patient-documents.page.css']
})
export class PatientDocumentsPage implements OnInit {
  readonly iconChevronLeft = ChevronLeft;
  readonly iconPlus = Plus;
  readonly iconX = X;
  readonly iconFileText = FileText;
  readonly iconTrash = Trash2;
  readonly iconFileUp = FileUp;
  readonly iconClipboardList = ClipboardList;
  readonly iconUpload = Upload;
  readonly iconCheckCircle2 = CheckCircle2;
  readonly iconPill = Pill;

  id: string = '';
  mode = signal<'list' | 'create'>('list');
  subMode = signal<'upload' | 'form' | 'medication' | null>(null);
  documents = signal<MedicalDocument[]>([]);
  saving = signal(false);
  selectedFile: File | null = null;

  uploadForm = this.fb.group({
    documentType: ['prescription', Validators.required],
    label: ['']
  });

  analysisForm = this.fb.group({
    title: ['', Validators.required],
    bloodPressure: [''],
    heartRate: [''],
    temperature: [''],
    bloodSugar: [''],
    weight: [''],
    result: ['', Validators.required],
    date: [new Date().toISOString().slice(0, 10)]
  });

  treatmentForm = this.fb.group({
    name: ['', Validators.required],
    dosage: ['', Validators.required],
    frequency: ['', Validators.required],
    duration: [''],
    startsAt: [new Date().toISOString().slice(0, 10)],
    instructions: ['']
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
    this.api.get<any>(`/doctors/patients/${this.id}/record`).subscribe({
      next: (res) => this.documents.set(res.documents || []),
      error: (err) => this.toast.error(err.error?.message || 'Erreur de chargement')
    });
  }

  toggleUploadMode() {
    if (this.mode() === 'list') {
      this.mode.set('create');
    } else {
      this.mode.set('list');
      this.subMode.set(null);
    }
  }

  onFileSelected(event: any) {
    this.selectedFile = event.target.files[0];
  }

  uploadDocument() {
    if (!this.selectedFile) return;
    this.saving.set(true);
    const formData = new FormData();
    formData.append('file', this.selectedFile);
    formData.append('documentType', this.uploadForm.value.documentType || 'other');
    formData.append('label', this.uploadForm.value.label || '');

    this.api.post(`/doctors/patients/${this.id}/record/attachments`, formData).subscribe({
      next: () => {
        this.toast.success('Document uploadé et envoyé au patient');
        this.selectedFile = null;
        this.toggleUploadMode();
        this.load();
      },
      error: (err) => this.toast.error(err.error?.message || 'Échec de l’upload'),
      complete: () => this.saving.set(false)
    });
  }

  saveAnalysis() {
    if (this.analysisForm.invalid) return;
    this.saving.set(true);
    this.api.post(`/doctors/patients/${this.id}/record/analyses`, this.analysisForm.getRawValue()).subscribe({
      next: () => {
        this.toast.success('Analyse enregistrée et envoyée au patient');
        this.toggleUploadMode();
        this.load();
      },
      error: (err) => this.toast.error(err.error?.message || 'Erreur de sauvegarde'),
      complete: () => this.saving.set(false)
    });
  }

  saveTreatment() {
    if (this.treatmentForm.invalid) return;
    this.saving.set(true);
    this.api.post(`/doctors/patients/${this.id}/treatments`, this.treatmentForm.getRawValue()).subscribe({
      next: () => {
        this.toast.success('Traitement prescrit et ordonnance générée');
        this.toggleUploadMode();
        this.load();
      },
      error: (err) => this.toast.error(err.error?.message || 'Erreur de prescription'),
      complete: () => this.saving.set(false)
    });
  }

  deleteDoc(docId: string) {
    // This would require a specific endpoint to delete a document
    // For now we just show a toast as we don't have the DELETE /documents/:id endpoint in our simplified backend routes yet
    if (confirm('Voulez-vous vraiment supprimer ce document ?')) {
       this.toast.info('Fonctionnalité de suppression à implémenter côté serveur');
    }
  }
}
