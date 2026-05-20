import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators, FormArray } from '@angular/forms';
import { 
  Pill, Plus, Trash2, Save, Printer, 
  Search, FileText, ChevronRight, User,
  AlertCircle, CheckCircle2, History,
  Clock, Calendar, Sparkles, Send
} from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { ApiService } from '../../../../core/http/api.service';
import { ToastService } from '../../../../shared/toast/toast.service';
import { environment } from '../../../../../environments/environment';

@Component({
  selector: 'cc-doctor-prescriptions',
  standalone: true,
  imports: [CommonModule, DatePipe, FormsModule, ReactiveFormsModule, LucideAngularModule, RouterLink],
  templateUrl: './prescriptions.component.html',
  styleUrls: ['./prescriptions.component.css']
})
export class PrescriptionsComponent implements OnInit {
  private api = inject(ApiService);
  private fb = inject(FormBuilder);
  private toast = inject(ToastService);

  readonly iconPlus = Plus;
  readonly iconTrash = Trash2;
  readonly iconSend = Send;
  readonly Pill = Pill;
  readonly History = History;
  readonly Search = Search;
  readonly Printer = Printer;
  readonly ChevronRight = ChevronRight;
  readonly Sparkles = Sparkles;
  readonly Trash2 = Trash2;
  readonly Plus = Plus;

  searchQuery = '';
  loading = signal(false);
  showModal = signal(false);
  showHistory = signal(false);
  showDeleteConfirm = signal(false);
  prescriptionToDelete = signal<string | null>(null);

  prescriptions = signal<any[]>([]);
  patients = signal<any[]>([]);

  presForm = this.fb.group({
    patientId: ['', Validators.required],
    instructions: [''],
    medications: this.fb.array([])
  });

  get medications() {
    return this.presForm.get('medications') as FormArray;
  }

  filteredPrescriptions = computed(() => {
    const q = this.searchQuery.toLowerCase().trim();
    if (!q) return this.prescriptions();
    return this.prescriptions().filter(p => 
      p.patient?.firstName?.toLowerCase().includes(q) || 
      p.patient?.lastName?.toLowerCase().includes(q)
    );
  });

  ngOnInit() {
    this.load();
    this.loadPatients();
  }

  load() {
    this.api.get<any>('/doctors/prescriptions').subscribe({
      next: (res) => {
        this.prescriptions.set(res.prescriptions || []);
      },
      error: () => this.toast.error('Erreur lors du chargement des ordonnances')
    });
  }

  loadPatients() {
    this.api.get<any>('/doctors/patients').subscribe({
      next: (res) => {
        this.patients.set(res.patients || []);
      },
      error: () => this.toast.error('Erreur lors du chargement des patients')
    });
  }

  openNewModal() {
    this.presForm.reset({
      patientId: '',
      instructions: '',
      medications: []
    });
    this.medications.clear();
    this.addMedication();
    this.showModal.set(true);
  }

  addMedication() {
    const med = this.fb.group({
      name: ['', Validators.required],
      dosage: ['', Validators.required],
      frequency: ['', Validators.required]
    });
    this.medications.push(med);
  }

  removeMedication(index: number) {
    if (this.medications.length > 1) {
      this.medications.removeAt(index);
    }
  }

  getFileUrl(path: string): string {
    if (!path) return '';
    if (path.startsWith('http')) return path;
    return `http://${window.location.hostname}:5000${path}`;
  }

  submitPres() {
    this.presForm.markAllAsTouched();
    if (this.presForm.invalid) {
      this.toast.error('Veuillez remplir correctement tous les champs requis');
      return;
    }
    this.loading.set(true);
    
    this.api.post('/doctors/prescriptions', this.presForm.value).subscribe({
      next: () => {
        this.toast.success('Ordonnance générée avec succès');
        this.showModal.set(false);
        this.load();
      },
      error: (err) => this.toast.error(err.error?.message || 'Erreur lors de la création de l\'ordonnance'),
      complete: () => this.loading.set(false)
    });
  }

  deletePres(id: string) {
    this.prescriptionToDelete.set(id);
    this.showDeleteConfirm.set(true);
  }

  executeDelete() {
    const id = this.prescriptionToDelete();
    if (!id) return;

    this.api.delete(`/doctors/prescriptions/${id}`).subscribe({
      next: () => {
        this.toast.info('Ordonnance supprimée');
        this.load();
        this.showDeleteConfirm.set(false);
        this.prescriptionToDelete.set(null);
      },
      error: () => {
        this.toast.error('Erreur lors de la suppression');
        this.showDeleteConfirm.set(false);
        this.prescriptionToDelete.set(null);
      }
    });
  }

  printPres(pres: any) {
    if (pres.fileUrl) {
      window.open(this.getFileUrl(pres.fileUrl), '_blank');
    } else {
      this.toast.error('Fichier PDF indisponible');
    }
  }
}
