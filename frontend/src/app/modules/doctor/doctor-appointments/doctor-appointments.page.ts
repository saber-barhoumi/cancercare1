import { CommonModule } from '@angular/common';
import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { 
  Calendar, Clock, CheckCircle2, XCircle, Trash2, 
  Plus, Search, Filter, ChevronRight, User, 
  AlertCircle, MoreVertical, CalendarCheck, CalendarX, 
  History, CalendarRange, MapPin, Video
} from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { ApiService } from '../../../core/api.service';
import { ToastService } from '../../../shared/toast/toast.service';

@Component({
  selector: 'cc-doctor-appointments',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, LucideAngularModule],
  templateUrl: './doctor-appointments.page.html',
  styleUrls: ['./doctor-appointments.page.css']
})
export class DoctorAppointmentsPage implements OnInit {
  private api = inject(ApiService);
  private fb = inject(FormBuilder);
  private toast = inject(ToastService);

  readonly iconPlus = Plus;
  readonly iconSearch = Search;
  readonly iconClock = Clock;
  readonly iconCheck = CheckCircle2;
  readonly iconX = XCircle;
  readonly iconTrash = Trash2;
  readonly iconCalendar = Calendar;
  readonly iconMapPin = MapPin;
  readonly iconVideo = Video;

  appointments = signal<any[]>([]);
  patients = signal<any[]>([]);
  activeTab = signal<'requested' | 'confirmed' | 'past'>('requested');
  searchQuery = '';
  loading = signal(false);
  showModal = signal(false);

  tabs = [
    { id: 'requested' as const, label: 'Nouveaux', count: computed(() => this.appointments().filter(a => a.status === 'requested').length) },
    { id: 'confirmed' as const, label: 'Confirmés', count: computed(() => this.appointments().filter(a => a.status === 'confirmed').length) },
    { id: 'past' as const, label: 'Historique', count: computed(() => 0) } // We filter this dynamically
  ];

  addForm = this.fb.group({
    patientId: ['', Validators.required],
    date: ['', Validators.required],
    time: ['', Validators.required],
    type: ['consultation', Validators.required],
    location: ['cabinet', Validators.required],
    notes: ['']
  });

  filteredAppointments = computed(() => {
    let list = this.appointments();
    const tab = this.activeTab();
    const q = this.searchQuery.toLowerCase().trim();

    if (tab === 'requested') list = list.filter(a => a.status === 'requested');
    else if (tab === 'confirmed') list = list.filter(a => a.status === 'confirmed');
    else if (tab === 'past') list = list.filter(a => a.status === 'done' || a.status === 'cancelled' || a.status === 'refused' || new Date(a.startsAt) < new Date());

    if (q) {
      list = list.filter(a => 
        `${a.patient?.firstName} ${a.patient?.lastName}`.toLowerCase().includes(q) ||
        a.patient?.email?.toLowerCase().includes(q)
      );
    }

    return list.sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());
  });

  ngOnInit() {
    this.load();
    this.loadPatients();
  }

  load() {
    this.api.get<any>('/doctors/appointments').subscribe(res => {
      this.appointments.set(res.appointments || []);
    });
  }

  loadPatients() {
    this.api.get<any>('/doctors/patients').subscribe(res => {
      this.patients.set(res.patients || []);
    });
  }

  statusLabel(status: string) {
    const map: any = {
      requested: 'En attente',
      confirmed: 'Confirmé',
      done: 'Terminé',
      cancelled: 'Annulé',
      refused: 'Refusé'
    };
    return map[status] || status;
  }

  updateStatus(id: string, status: string) {
    this.api.patch<any>(`/doctors/appointments/${id}/status`, { status }).subscribe(() => {
      this.toast.success(`Statut mis à jour : ${this.statusLabel(status)}`);
      this.load();
    });
  }

  deleteAppointment(id: string) {
    if (confirm('Supprimer définitivement ce rendez-vous ?')) {
      this.api.delete<any>(`/doctors/appointments/${id}`).subscribe(() => {
        this.toast.info('Rendez-vous supprimé');
        this.load();
      });
    }
  }

  openAddModal() {
    this.addForm.reset({ type: 'consultation', location: 'cabinet' });
    this.showModal.set(true);
  }

  submitAdd() {
    if (this.addForm.invalid) return;
    this.loading.set(true);
    const { patientId, date, time, type, location, notes } = this.addForm.value;
    const startsAt = new Date(`${date}T${time}`).toISOString();

    this.api.post<any>('/doctors/appointments', { patientId, startsAt, type, location, notes }).subscribe({
      next: () => {
        this.toast.success('Rendez-vous ajouté');
        this.showModal.set(false);
        this.load();
      },
      error: (err) => this.toast.error(err.error?.message || 'Erreur'),
      complete: () => this.loading.set(false)
    });
  }
}
