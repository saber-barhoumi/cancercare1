import { CommonModule, DatePipe } from '@angular/common';
import { Component, computed, signal, OnInit, inject, effect } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators, FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { 
  Search, Filter, Plus, Edit2, 
  FileText, Trash2, X, Eye, 
  Phone, Mail, Clock, ChevronRight, User, Pill,
  MoreHorizontal, Download, History, CheckCircle2, ChevronLeft
} from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { ApiService } from '../../../core/api.service';
import { ToastService } from '../../../shared/toast/toast.service';

type PatientStatus = 'all' | 'active' | 'remission' | 'deceased';

@Component({
  selector: 'cc-doctor-patients-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, DatePipe, RouterLink, LucideAngularModule],
  templateUrl: './patients.page.html',
  styleUrls: ['./patients.page.css']
})
export class PatientsPage implements OnInit {
  private api = inject(ApiService);
  private toast = inject(ToastService);
  private fb = inject(FormBuilder);

  readonly Plus = Plus;
  readonly iconPlus = Plus;
  readonly iconSearch = Search;
  readonly iconEdit2 = Edit2;
  readonly iconFileText = FileText;
  readonly iconTrash2 = Trash2;
  readonly iconX = X;
  readonly iconEye = Eye;
  readonly iconMail = Mail;
  readonly iconUser = User;
  readonly iconPill = Pill;
  readonly iconDownload = Download;
  readonly iconChevronLeft = ChevronLeft;
  readonly iconChevronRight = ChevronRight;

  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly showAssignForm = signal(false);

  readonly records = signal<any[]>([]);
  readonly query = signal('');
  readonly status = signal<PatientStatus>('all');

  readonly page = signal(1);
  readonly pageSize = 10;

  readonly filtered = computed(() => {
    const q = this.query().toLowerCase().trim();
    const st = this.status();
    return this.records()
      .filter((r) => (st === 'all' ? true : r.status === st))
      .filter((r) => {
        if (!q) return true;
        const p = r.patient || {};
        const hay = `${p.firstName || ''} ${p.lastName || ''} ${p.email || ''} ${p.phone || ''} ${r.cancerType || ''} ${r.diagnosis || ''}`.toLowerCase();
        return hay.includes(q);
      });
  });

  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.filtered().length / this.pageSize)));
  readonly paged = computed(() => {
    const p = Math.min(this.page(), this.totalPages());
    const start = (p - 1) * this.pageSize;
    return this.filtered().slice(start, start + this.pageSize);
  });

  /** Garde le numéro de page valide quand les filtres réduisent la liste */
  private readonly syncPatientListPage = effect(() => {
    const tp = this.totalPages();
    const p = this.page();
    if (p > tp) this.page.set(tp);
  });

  readonly statusTabs = [
    { id: 'all' as const, label: 'Tous', count: computed(() => this.records().length) },
    { id: 'active' as const, label: 'Actifs', count: computed(() => this.records().filter((r) => r.status === 'active').length) },
    { id: 'remission' as const, label: 'Rémission', count: computed(() => this.records().filter((r) => r.status === 'remission').length) },
    { id: 'deceased' as const, label: 'Décédés', count: computed(() => this.records().filter((r) => r.status === 'deceased').length) }
  ];

  readonly assignForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    diagnosis: [''],
    cancerType: [''],
    status: ['active', Validators.required]
  });

  readonly editing = signal<any | null>(null);
  readonly editForm = this.fb.group({
    status: ['active', Validators.required],
    diagnosis: [''],
    cancerType: ['']
  });

  ngOnInit(): void {
    this.refresh();
  }

  onQueryChange(ev: Event) {
    const v = (ev.target as HTMLInputElement).value;
    this.query.set(v);
    this.page.set(1);
  }

  setStatus(status: PatientStatus) {
    this.status.set(status);
    this.page.set(1);
  }

  refresh() {
    this.loading.set(true);
    this.api.get<any>('/doctors/patients').subscribe({
      next: (data) => this.records.set(data.patients || []),
      error: (err) => this.toast.error(err.error?.message || 'Erreur de chargement'),
      complete: () => this.loading.set(false)
    });
  }

  assignPatient() {
    if (this.assignForm.invalid) return;
    this.saving.set(true);
    const payload = this.assignForm.getRawValue();
    this.api.post<any>('/doctors/patients', { 
      email: (payload.email || '').trim(), 
      diagnosis: payload.diagnosis || undefined, 
      cancerType: payload.cancerType || undefined 
    }).subscribe({
      next: async (res) => {
        this.toast.success('Patient ajouté et assigné');
        if (payload.status !== 'active') {
          await this.api.patch(`/doctors/patients/${res.record.patient}/record`, { status: payload.status }).toPromise();
        }
        this.showAssignForm.set(false);
        this.assignForm.reset({ status: 'active' });
        this.refresh();
      },
      error: (err) => this.toast.error(err.error?.message || 'Ajout impossible'),
      complete: () => this.saving.set(false)
    });
  }

  openEdit(row: any) {
    this.editing.set(row);
    this.editForm.reset({ status: row.status, diagnosis: row.diagnosis || '', cancerType: row.cancerType || '' });
  }

  closeEdit() {
    this.editing.set(null);
  }

  saveEdit() {
    const row = this.editing();
    if (!row?.patient?._id || this.editForm.invalid) return;
    this.saving.set(true);
    this.api.patch<any>(`/doctors/patients/${row.patient._id}/record`, this.editForm.getRawValue()).subscribe({
      next: () => {
        this.toast.success('Dossier mis à jour');
        this.closeEdit();
        this.refresh();
      },
      error: (err) => this.toast.error(err.error?.message || 'Erreur de sauvegarde'),
      complete: () => this.saving.set(false)
    });
  }

  unassign(row: any) {
    if (!confirm('Voulez-vous vraiment retirer ce patient de votre liste ?')) return;
    this.api.delete<any>(`/doctors/patients/${row.patient._id}`).subscribe({
      next: () => {
        this.toast.success('Patient retiré');
        this.refresh();
      },
      error: (err) => this.toast.error(err.error?.message || 'Erreur lors du retrait')
    });
  }

  exportList() {
    this.toast.info("Préparation de l'export CSV...");
  }

  prev() { this.page.update((p) => Math.max(1, p - 1)); }
  next() { this.page.update((p) => Math.min(this.totalPages(), p + 1)); }
}
