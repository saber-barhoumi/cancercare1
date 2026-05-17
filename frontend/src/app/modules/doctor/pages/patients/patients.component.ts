import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { 
  Users, Search, Filter, Plus, ChevronRight, 
  MoreVertical, Phone, Mail, MapPin, Activity,
  AlertCircle, CheckCircle2, Clock, UserCheck, X,
  Check, UserPlus
} from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { ApiService } from '../../../../core/http/api.service';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { ToastService } from '../../../../shared/toast/toast.service';

@Component({
  selector: 'cc-doctor-patients-list',
  standalone: true,
  imports: [CommonModule, DatePipe, RouterLink, LucideAngularModule, FormsModule, ReactiveFormsModule],
  templateUrl: './patients.component.html',
  styleUrls: ['./patients.component.css']
})
export class PatientsComponent implements OnInit {
  private api = inject(ApiService);
  private fb = inject(FormBuilder);
  private toast = inject(ToastService);

  readonly Users = Users;
  readonly Search = Search;
  readonly Plus = Plus;
  readonly Mail = Mail;
  readonly Phone = Phone;
  readonly ChevronRight = ChevronRight;
  readonly MoreVertical = MoreVertical;
  readonly UserCheck = UserCheck;
  readonly X = X;
  readonly Check = Check;
  readonly UserPlus = UserPlus;

  searchQuery = '';
  loading = signal(true);
  patients = signal<any[]>([]);

  // Add Patient Modal State
  showModal = signal(false);
  patientSearchQuery = signal('');
  searchResults = signal<any[]>([]);
  selectedPatientForAssignment = signal<any>(null);
  loadingAssignment = signal(false);

  assignForm = this.fb.group({
    cancerType: ['', Validators.required],
    diagnosis: ['', Validators.required]
  });

  urgentCount = computed(() => this.patients().filter(p => p.status === 'urgent').length);

  filteredPatients = computed(() => {
    const q = this.searchQuery.toLowerCase().trim();
    if (!q) return this.patients();
    return this.patients().filter(p => 
      p.patient?.firstName?.toLowerCase().includes(q) || 
      p.patient?.lastName?.toLowerCase().includes(q) ||
      p.cancerType?.toLowerCase().includes(q)
    );
  });

  ngOnInit() {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.api.get<any>('/doctors/patients').subscribe({
      next: (res) => {
        this.patients.set(res.patients || []);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  openAddModal() {
    this.showModal.set(true);
    this.patientSearchQuery.set('');
    this.searchResults.set([]);
    this.selectedPatientForAssignment.set(null);
    this.assignForm.reset();
  }

  searchPatients() {
    const q = this.patientSearchQuery().trim();
    if (q.length < 3) {
      this.searchResults.set([]);
      return;
    }
    this.api.get<any>(`/doctors/patients/search?query=${q}`).subscribe(res => {
      this.searchResults.set(res.patients || []);
    });
  }

  selectForAssignment(patient: any) {
    this.selectedPatientForAssignment.set(patient);
  }

  submitAssignment() {
    if (this.assignForm.invalid || !this.selectedPatientForAssignment()) return;
    
    this.loadingAssignment.set(true);
    const payload = {
      email: this.selectedPatientForAssignment().email,
      ...this.assignForm.value
    };

    this.api.post<any>('/doctors/patients', payload).subscribe({
      next: () => {
        this.toast.success('Patient ajouté à votre liste avec succès');
        this.showModal.set(false);
        this.load();
      },
      error: (err) => {
        this.toast.error(err.error?.message || "Erreur lors de l'ajout du patient");
        this.loadingAssignment.set(false);
      },
      complete: () => this.loadingAssignment.set(false)
    });
  }
}
