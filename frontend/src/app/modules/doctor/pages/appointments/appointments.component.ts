import { CommonModule } from '@angular/common';
import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { 
  Calendar, Clock, CheckCircle2, XCircle, Trash2, 
  Plus, Search, Filter, ChevronRight, User, 
  AlertCircle, MoreVertical, CalendarCheck, CalendarX, 
  History, CalendarRange, MapPin, Video, X
} from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { ApiService } from '../../../../core/http/api.service';
import { ToastService } from '../../../../shared/toast/toast.service';

@Component({
  selector: 'cc-appointments',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, LucideAngularModule],
  template: `
    <div class="appointments-container fade-in">
      <header class="page-header">
        <div class="h-left">
          <span class="eyebrow">Gestion Patient</span>
          <h1>Gestion des Rendez-vous</h1>
          <p class="muted">Gérez les demandes, suivez l'historique et planifiez de nouvelles consultations.</p>
        </div>
        <div class="h-actions">
          <button class="btn btn-primary-pro" (click)="openAddModal()">
            <lucide-icon [img]="iconPlus" size="18"></lucide-icon> Fixer un Rendez-vous
          </button>
        </div>
      </header>

      <!-- TABS & FILTERS -->
      <div class="control-bar glass mb-4">
        <div class="tabs-pro">
          @for (tab of tabs; track tab.id) {
            <button 
              class="tab-btn" 
              [class.active]="activeTab() === tab.id"
              (click)="activeTab.set(tab.id)"
            >
              {{ tab.label }}
              @if (tab.count() > 0) {
                <span class="tab-badge">{{ tab.count() }}</span>
              }
            </button>
          }
        </div>
        <div class="search-wrap">
          <lucide-icon [img]="iconSearch" size="18"></lucide-icon>
          <input type="text" [(ngModel)]="searchQuery" placeholder="Rechercher un patient...">
        </div>
      </div>

      <!-- APPOINTMENTS LIST -->
      <div class="appointments-list-pro">
        @for (apt of filteredAppointments(); track apt._id) {
          <div class="apt-card glass" [class.urgent]="apt.type === 'urgent'">
            <div class="apt-date-badge">
              <span class="day">{{ apt.startsAt | date:'dd' }}</span>
              <span class="month">{{ apt.startsAt | date:'MMM' }}</span>
              <span class="year">{{ apt.startsAt | date:'yyyy' }}</span>
            </div>

            <div class="apt-main-info">
              <div class="patient-info-mini">
                <div class="avatar-mini">{{ apt.patient?.lastName?.[0] }}</div>
                <div>
                  <h3>{{ apt.patient?.firstName }} {{ apt.patient?.lastName }}</h3>
                  <span class="tag-type">{{ apt.type || 'Consultation' }}</span>
                </div>
              </div>
              <div class="apt-meta">
                <span class="meta-item"><lucide-icon [img]="iconClock" size="14"></lucide-icon> {{ apt.startsAt | date:'HH:mm' }}</span>
                <span class="meta-item"><lucide-icon [img]="apt.location === 'teleconsultation' ? iconVideo : iconMapPin" size="14"></lucide-icon> {{ apt.location || 'Cabinet' }}</span>
              </div>
            </div>

            <div class="apt-status-side">
              <div class="status-wrap" [class]="apt.status">
                {{ statusLabel(apt.status) }}
              </div>
              @if (apt.reason) {
                <p class="apt-reason" [title]="apt.reason">"{{ apt.reason | slice:0:40 }}{{ apt.reason.length > 40 ? '...' : '' }}"</p>
              }
            </div>

            <div class="apt-actions">
              @if (apt.status === 'requested') {
                <button class="btn-icon confirm" title="Confirmer" (click)="updateStatus(apt._id, 'confirmed')">
                  <lucide-icon [img]="iconCheck" size="18"></lucide-icon>
                </button>
                <button class="btn-icon refuse" title="Refuser" (click)="updateStatus(apt._id, 'refused')">
                  <lucide-icon [img]="iconX" size="18"></lucide-icon>
                </button>
              } @else if (apt.status === 'confirmed') {
                <button class="btn-icon done" title="Marquer comme Terminé" (click)="updateStatus(apt._id, 'done')">
                  <lucide-icon [img]="iconCheck" size="18"></lucide-icon>
                </button>
                <button class="btn-icon cancel" title="Annuler" (click)="updateStatus(apt._id, 'cancelled')">
                  <lucide-icon [img]="iconX" size="18"></lucide-icon>
                </button>
              }
              <button class="btn-icon delete" title="Supprimer" (click)="deleteAppointment(apt._id)">
                <lucide-icon [img]="iconTrash" size="18"></lucide-icon>
              </button>
            </div>
          </div>
        } @empty {
          <div class="empty-state-pro glass">
            <lucide-icon [img]="iconCalendar" size="48"></lucide-icon>
            <p>Aucun rendez-vous trouvé dans cette catégorie.</p>
          </div>
        }
      </div>
    </div>

    <!-- ADD APPOINTMENT MODAL -->
    @if (showModal()) {
      <div class="modal-overlay" (click)="showModal.set(false)">
        <div class="modal-card glass-heavy fade-in" (click)="$event.stopPropagation()">
          <header class="modal-header">
            <h2>Nouveau Rendez-vous Manuel</h2>
            <button class="btn-close" (click)="showModal.set(false)"><lucide-icon [img]="iconX" size="20"></lucide-icon></button>
          </header>

          <form [formGroup]="addForm" (ngSubmit)="submitAdd()">
            <div class="modal-body">
              <div class="form-group">
                <label>Sélectionner un patient</label>
                <select formControlName="patientId">
                  <option value="">-- Choisir un patient --</option>
                  @for (p of patients(); track p.patient?._id) {
                    <option [value]="p.patient?._id">{{ p.patient?.firstName }} {{ p.patient?.lastName }}</option>
                  }
                </select>
              </div>

              <div class="form-row">
                <div class="form-group">
                  <label>Date</label>
                  <input type="date" formControlName="date">
                </div>
                <div class="form-group">
                  <label>Heure</label>
                  <input type="time" formControlName="time">
                </div>
              </div>

              <div class="form-row">
                <div class="form-group">
                  <label>Type</label>
                  <select formControlName="type">
                    <option value="consultation">Consultation</option>
                    <option value="follow_up">Suivi</option>
                    <option value="emergency">Urgence</option>
                  </select>
                </div>
                <div class="form-group">
                  <label>Lieu</label>
                  <select formControlName="location">
                    <option value="cabinet">Cabinet</option>
                    <option value="teleconsultation">Vidéoconsultation</option>
                  </select>
                </div>
              </div>

              <div class="form-group">
                <label>Notes internes / Motif</label>
                <textarea formControlName="notes" placeholder="Notes pour ce rendez-vous..."></textarea>
              </div>
            </div>

            <footer class="modal-footer">
              <button type="button" class="btn btn-ghost" (click)="showModal.set(false)">Annuler</button>
              <button type="submit" class="btn btn-primary" [disabled]="addForm.invalid || loading()">
                {{ loading() ? 'Création...' : 'Créer le Rendez-vous' }}
              </button>
            </footer>
          </form>
        </div>
      </div>
    }
  `,
  styles: [`
    .appointments-container { padding: 40px; max-width: 1200px; margin: 0 auto; }
    .page-header { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 40px; }
    .eyebrow { color: #6366f1; font-weight: 800; text-transform: uppercase; font-size: 0.75rem; letter-spacing: 1px; }
    h1 { font-size: 2.2rem; color: #1e293b; margin: 5px 0; }
    
    .glass { background: rgba(255, 255, 255, 0.8); backdrop-filter: blur(20px); border: 1px solid rgba(255,255,255,0.5); box-shadow: 0 10px 40px rgba(0,0,0,0.04); border-radius: 24px; }
    .glass-heavy { background: white; border-radius: 32px; box-shadow: 0 50px 100px rgba(0,0,0,0.2); }

    .control-bar { display: flex; justify-content: space-between; align-items: center; padding: 12px 30px; }
    .tabs-pro { display: flex; gap: 10px; }
    .tab-btn { padding: 10px 20px; border-radius: 12px; border: none; background: transparent; color: #64748b; font-weight: 700; cursor: pointer; display: flex; align-items: center; gap: 8px; transition: 0.3s; }
    .tab-btn.active { background: white; color: #6366f1; box-shadow: 0 4px 12px rgba(0,0,0,0.05); }
    .tab-badge { background: #fee2e2; color: #ef4444; font-size: 0.7rem; padding: 2px 6px; border-radius: 6px; }
    
    .search-wrap { position: relative; display: flex; align-items: center; }
    .search-wrap lucide-icon { position: absolute; left: 14px; color: #94a3b8; }
    .search-wrap input { padding: 10px 16px 10px 45px; border: 1px solid #e2e8f0; border-radius: 12px; outline: none; width: 250px; font-size: 0.9rem; }

    .appointments-list-pro { display: flex; flex-direction: column; gap: 15px; }
    .apt-card { display: flex; align-items: center; padding: 20px 30px; gap: 30px; transition: 0.3s; }
    .apt-card:hover { transform: translateX(5px); box-shadow: 0 15px 40px rgba(0,0,0,0.08); }
    .apt-card.urgent { border-left: 6px solid #ef4444; }

    .apt-date-badge { width: 70px; display: flex; flex-direction: column; align-items: center; border-right: 1px solid #f1f5f9; padding-right: 20px; }
    .apt-date-badge .day { font-size: 1.6rem; font-weight: 800; color: #1e293b; }
    .apt-date-badge .month { font-size: 0.75rem; font-weight: 800; color: #6366f1; text-transform: uppercase; }
    .apt-date-badge .year { font-size: 0.65rem; color: #94a3b8; }

    .apt-main-info { flex: 1; }
    .patient-info-mini { display: flex; align-items: center; gap: 15px; margin-bottom: 8px; }
    .avatar-mini { width: 36px; height: 36px; border-radius: 50%; background: #6366f1; color: white; display: flex; align-items: center; justify-content: center; font-weight: 800; }
    .patient-info-mini h3 { margin: 0; font-size: 1rem; color: #1e293b; }
    .tag-type { font-size: 0.7rem; font-weight: 800; background: #f1f5f9; padding: 2px 8px; border-radius: 6px; color: #475569; text-transform: uppercase; }

    .apt-meta { display: flex; gap: 20px; }
    .meta-item { font-size: 0.85rem; color: #64748b; display: flex; align-items: center; gap: 6px; font-weight: 600; }

    .apt-status-side { width: 180px; display: flex; flex-direction: column; align-items: flex-end; }
    .status-wrap { font-size: 0.75rem; font-weight: 800; text-transform: uppercase; padding: 4px 12px; border-radius: 100px; }
    .status-wrap.requested { background: #fef3c7; color: #d97706; }
    .status-wrap.confirmed { background: #ecfdf5; color: #10b981; }
    .status-wrap.done { background: #f1f5f9; color: #64748b; }
    .status-wrap.cancelled { background: #fee2e2; color: #ef4444; }
    .apt-reason { font-size: 0.75rem; color: #94a3b8; font-style: italic; margin: 5px 0 0; text-align: right; }

    .apt-actions { display: flex; gap: 8px; }
    .btn-icon { width: 38px; height: 38px; border-radius: 10px; border: none; background: white; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: 0.2s; box-shadow: 0 2px 8px rgba(0,0,0,0.05); }
    .btn-icon:hover { transform: scale(1.1); }
    .btn-icon.confirm { color: #10b981; }
    .btn-icon.refuse, .btn-icon.cancel, .btn-icon.delete { color: #ef4444; }
    .btn-icon.done { color: #6366f1; }

    /* MODAL */
    .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.4); backdrop-filter: blur(10px); z-index: 2000; display: flex; align-items: flex-start; justify-content: center; padding: 40px 20px; overflow-y: auto; }
    .modal-card { width: 100%; max-width: 600px; border-radius: 32px; overflow: hidden; margin: auto 0; }
    .modal-header { padding: 30px 40px; border-bottom: 1px solid #f1f5f9; display: flex; justify-content: space-between; align-items: center; }
    .btn-close { background: none; border: none; color: #94a3b8; cursor: pointer; }
    .modal-body { padding: 40px; display: flex; flex-direction: column; gap: 25px; }
    
    .form-group { display: flex; flex-direction: column; gap: 8px; }
    .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
    label { font-size: 0.85rem; font-weight: 700; color: #475569; }
    select, input, textarea { padding: 12px 16px; border: 2px solid #f1f5f9; border-radius: 12px; outline: none; font-size: 1rem; transition: 0.3s; }
    select:focus, input:focus, textarea:focus { border-color: #6366f1; }
    textarea { height: 100px; resize: none; }

    .modal-footer { padding: 30px 40px; background: #fafafa; border-top: 1px solid #f1f5f9; display: flex; justify-content: flex-end; gap: 15px; }
    .btn-primary-pro { background: #6366f1; color: white; border: none; padding: 12px 24px; border-radius: 12px; font-weight: 700; cursor: pointer; display: flex; align-items: center; gap: 10px; box-shadow: 0 10px 20px rgba(99,102,241,0.2); }
    .btn-ghost { background: transparent; color: #64748b; border: 1px solid #e2e8f0; }

    .fade-in { animation: fadeIn 0.4s ease-out; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
  `]
})
export class AppointmentsComponent implements OnInit {
  private api = inject(ApiService);
  private fb = inject(FormBuilder);
  private toast = inject(ToastService);

  readonly iconPlus = Plus;
  readonly iconSearch = Search;
  readonly iconClock = Clock;
  readonly iconCheck = CheckCircle2;
  readonly iconX = X;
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
    { id: 'past' as const, label: 'Historique', count: computed(() => 0) } 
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
    this.api.patch<any>(`/doctors/appointments/${id}`, { status }).subscribe(() => {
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
