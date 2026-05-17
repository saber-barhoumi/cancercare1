import { CommonModule, DatePipe } from '@angular/common';
import { Component, signal, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { FileText, Pill, Plus, UploadCloud, X, CheckCircle, Loader } from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { ApiService } from '../../../core/api.service';
import { ToastService } from '../../../shared/toast/toast.service';

@Component({
  selector: 'cc-doctor-prescriptions-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, DatePipe, LucideAngularModule],
  templateUrl: './prescriptions.page.html',
  styleUrls: ['./prescriptions.page.css']
})
export class PrescriptionsPage implements OnInit {
  readonly Pill = Pill;
  readonly Plus = Plus;
  readonly UploadCloud = UploadCloud;
  readonly FileText = FileText;
  readonly X = X;
  readonly CheckCircle = CheckCircle;
  readonly Loader = Loader;

  readonly patientId = signal('');
  readonly mode = signal<'manual' | 'upload'>('manual');
  readonly saving = signal(false);
  
  file: File | null = null;

  readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    dosage: [''],
    frequency: [''],
    startsAt: [new Date().toISOString().slice(0, 10)],
    duration: [''],
    reminderHoursCsv: [''],
    instructions: ['']
  });

  constructor(
    private api: ApiService, 
    private toast: ToastService, 
    private fb: FormBuilder, 
    private route: ActivatedRoute
  ) {}

  ngOnInit() {
    const pid = this.route.snapshot.queryParamMap.get('patientId');
    if (pid) this.patientId.set(pid);
  }

  saveManual() {
    if (this.form.invalid || !this.patientId()) return;
    this.saving.set(true);
    
    const val = this.form.getRawValue();
    const payload = {
      patientId: this.patientId(),
      name: val.name,
      dosage: val.dosage || undefined,
      frequency: val.frequency || undefined,
      startsAt: val.startsAt || undefined,
      duration: val.duration || undefined,
      instructions: val.instructions || undefined,
      reminderHours: val.reminderHoursCsv ? val.reminderHoursCsv.split(',').map(h => h.trim()).filter(Boolean) : []
    };

    this.api.post('/treatments', payload).subscribe({
      next: () => {
        this.toast.success('Traitement enregistré avec succès');
        this.form.reset({ startsAt: new Date().toISOString().slice(0, 10) });
      },
      error: (err) => this.toast.error(err.error?.message || "Erreur lors de l'enregistrement"),
      complete: () => this.saving.set(false)
    });
  }

  selectFile(event: Event) {
    const target = event.target as HTMLInputElement;
    if (target.files?.length) {
      this.file = target.files[0];
    }
  }

  onDragOver(event: DragEvent) {
    event.preventDefault();
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    if (event.dataTransfer?.files?.length) {
      this.file = event.dataTransfer.files[0];
    }
  }

  uploadFile() {
    if (!this.file || !this.patientId()) return;
    this.saving.set(true);

    const formData = new FormData();
    formData.append('document', this.file);
    formData.append('documentType', 'prescription');
    formData.append('patientId', this.patientId());

    this.api.post<any>('/documents/upload', formData).subscribe({
      next: () => {
        this.toast.success('Ordonnance téléchargée avec succès');
        this.file = null;
      },
      error: (err) => this.toast.error(err.error?.message || 'Erreur lors du téléchargement'),
      complete: () => this.saving.set(false)
    });
  }
}
