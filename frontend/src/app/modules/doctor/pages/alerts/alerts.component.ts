import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, signal, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { 
  AlertTriangle, CheckCircle2, Clock, 
  Search, Filter, Send, ChevronRight, 
  BellRing, Info, ShieldAlert
} from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { ApiService } from '../../../../core/http/api.service';
import { ToastService } from '../../../../shared/toast/toast.service';

@Component({
  selector: 'cc-alerts',
  standalone: true,
  imports: [CommonModule, FormsModule, DatePipe, LucideAngularModule, RouterLink],
  template: `
    <div class="alerts-container fade-in">
      <header class="page-header">
        <div>
          <span class="eyebrow">Sécurité & Suivi</span>
          <h1>Alertes de Santé</h1>
          <p class="muted">Surveillez les symptômes critiques et intervenez rapidement.</p>
        </div>
        <button class="primary-btn" (click)="showSendAlert.set(true)">
          <lucide-icon [img]="BellRing" size="18"></lucide-icon> Envoyer une alerte
        </button>
      </header>

      <div class="alerts-grid">
        <!-- ALERTS LIST -->
        <main class="main-content">
          <div class="filter-bar glass">
            <div class="search">
              <lucide-icon [img]="Search" size="18"></lucide-icon>
              <input type="text" [(ngModel)]="searchQuery" placeholder="Rechercher un patient..." />
            </div>
            <div class="tabs">
              <button *ngFor="let t of tabs" 
                      [class.active]="activeTab() === t.id"
                      (click)="activeTab.set(t.id)">
                {{ t.label }}
              </button>
            </div>
          </div>

          <div class="list-container mt-4">
            <div class="alert-card glass fade-in" 
                 *ngFor="let a of filteredAlerts()" 
                 [class.urgent]="a.riskLevel === 'urgent'"
                 [class.warning]="a.riskLevel === 'warning'">
              <div class="alert-icon">
                <lucide-icon [img]="a.riskLevel === 'urgent' ? ShieldAlert : AlertTriangle" size="24"></lucide-icon>
              </div>
              <div class="alert-info">
                <div class="patient-row">
                  <strong>{{ a.patient?.firstName }} {{ a.patient?.lastName }}</strong>
                  <span class="time">{{ a.createdAt | date:'short' }}</span>
                </div>
                <h3>{{ a.title || a.originalName }}</h3>
                <p class="small muted">{{ a.description || 'Niveaux de marqueurs tumoraux hors norme détectés.' }}</p>
              </div>
              <div class="alert-actions">
                @if (a.doctorAlertStatus === 'handled') {
                  <span class="handled-badge"><lucide-icon [img]="CheckCircle2" size="14"></lucide-icon> Traité</span>
                } @else {
                  <button class="action-btn" (click)="markStatus(a._id, 'in_progress')" *ngIf="a.doctorAlertStatus !== 'in_progress'">En cours</button>
                  <button class="action-btn primary" (click)="markStatus(a._id, 'handled')">Marquer Traité</button>
                }
              </div>
            </div>

            <div class="empty-state" *ngIf="filteredAlerts().length === 0">
              <lucide-icon [img]="CheckCircle2" size="48" style="color: #10b981; opacity: 0.3;"></lucide-icon>
              <p>Toutes les alertes ont été traitées. Excellent travail !</p>
            </div>
          </div>
        </main>

        <!-- SIDEBAR: SEND ALERT -->
        <aside class="sidebar" *ngIf="showSendAlert()">
          <section class="panel glass fade-in">
             <div class="panel-head">
               <h3><lucide-icon [img]="Send" size="18"></lucide-icon> Notifier un Patient</h3>
               <button class="close-btn" (click)="showSendAlert.set(false)"><lucide-icon [img]="iconInfo" size="18"></lucide-icon></button>
             </div>
             <form (ngSubmit)="sendManualAlert()">
               <label>Patient
                 <select [(ngModel)]="manualAlert.patientId" name="patientId">
                   <option value="">Choisir un patient...</option>
                   <option *ngFor="let p of patients()" [value]="p.patient?._id">{{ p.patient?.firstName }} {{ p.patient?.lastName }}</option>
                 </select>
               </label>
               <label class="mt-3">Gravité
                 <select [(ngModel)]="manualAlert.gravity" name="gravity">
                   <option value="info">Information (Bleu)</option>
                   <option value="warning">Attention (Orange)</option>
                   <option value="urgent">Urgent (Rouge)</option>
                 </select>
               </label>
               <label class="mt-3">Message
                 <textarea [(ngModel)]="manualAlert.message" name="message" rows="4" placeholder="Instruction ou alerte..."></textarea>
               </label>
               <button type="submit" class="primary-btn w-full mt-4" [disabled]="!manualAlert.patientId || !manualAlert.message">
                 Envoyer la notification
               </button>
             </form>
          </section>
        </aside>
      </div>
    </div>
  `,
  styles: [`
    .alerts-container { max-width: 1200px; margin: 0 auto; padding: 40px; }
    .page-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 40px; }
    .eyebrow { color: #2563eb; font-weight: 700; text-transform: uppercase; font-size: 0.8rem; letter-spacing: 1px; }
    h1 { font-size: 2.5rem; color: #1e293b; margin: 8px 0; }
    .muted { color: #64748b; }

    .primary-btn { background: #2563eb; color: white; border: none; padding: 12px 24px; border-radius: 12px; font-weight: 600; cursor: pointer; display: flex; align-items: center; gap: 8px; }
    
    .alerts-grid { display: grid; grid-template-columns: 1fr 350px; gap: 30px; }
    .main-content { grid-column: 1 / span 1; }
    /* If sidebar is hidden, main content takes full width */
    .alerts-grid:has(.sidebar) .main-content { grid-column: 1 / 1; }
    .alerts-grid:not(:has(.sidebar)) .main-content { grid-column: 1 / span 2; }

    .glass { background: rgba(255, 255, 255, 0.75); backdrop-filter: blur(14px); border: 1px solid rgba(255,255,255,0.4); box-shadow: 0 12px 40px rgba(0,0,0,0.06); border-radius: 24px; }
    
    .filter-bar { display: flex; justify-content: space-between; align-items: center; padding: 10px 20px; }
    .search { display: flex; align-items: center; gap: 10px; flex: 1; }
    .search input { background: none; border: none; outline: none; padding: 10px; width: 100%; font-size: 0.95rem; }
    .tabs { display: flex; gap: 5px; }
    .tabs button { background: none; border: none; padding: 8px 15px; border-radius: 10px; font-weight: 600; color: #64748b; cursor: pointer; }
    .tabs button.active { background: white; color: #2563eb; box-shadow: 0 4px 10px rgba(0,0,0,0.05); }

    .list-container { display: flex; flex-direction: column; gap: 15px; }
    .alert-card { display: flex; gap: 20px; padding: 25px; border-left: 6px solid #94a3b8; transition: 0.2s; }
    .alert-card.urgent { border-left-color: #ef4444; background: rgba(239, 68, 68, 0.02); }
    .alert-card.warning { border-left-color: #f59e0b; background: rgba(245, 158, 11, 0.02); }
    .alert-card:hover { transform: translateX(5px); }

    .alert-icon { width: 50px; height: 50px; border-radius: 15px; background: #f1f5f9; display: flex; align-items: center; justify-content: center; color: #64748b; }
    .urgent .alert-icon { background: #fee2e2; color: #ef4444; }
    .warning .alert-icon { background: #fef3c7; color: #d97706; }

    .alert-info { flex: 1; }
    .patient-row { display: flex; justify-content: space-between; margin-bottom: 5px; }
    .patient-row strong { font-size: 1.05rem; color: #1e293b; }
    .time { font-size: 0.8rem; color: #94a3b8; }
    .alert-info h3 { margin: 0 0 5px; font-size: 1.1rem; }

    .alert-actions { display: flex; align-items: center; gap: 10px; }
    .action-btn { background: #f1f5f9; border: none; padding: 8px 15px; border-radius: 10px; font-weight: 600; color: #475569; cursor: pointer; font-size: 0.85rem; }
    .action-btn.primary { background: #2563eb; color: white; }
    .handled-badge { color: #10b981; font-weight: 700; display: flex; align-items: center; gap: 5px; font-size: 0.9rem; }

    .sidebar .panel { padding: 30px; }
    .panel-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 25px; }
    .panel-head h3 { margin: 0; font-size: 1.2rem; display: flex; align-items: center; gap: 10px; }
    .close-btn { background: none; border: none; color: #94a3b8; cursor: pointer; }

    form label { display: block; font-weight: 600; color: #475569; font-size: 0.9rem; margin-bottom: 5px; }
    form select, form textarea { width: 100%; padding: 12px; border: 1px solid #e2e8f0; border-radius: 12px; outline: none; margin-top: 5px; }

    .w-full { width: 100%; }
    .mt-3 { margin-top: 0.75rem; }
    .mt-4 { margin-top: 1.5rem; }
    .fade-in { animation: fadeIn 0.4s ease-out; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
    .empty-state { text-align: center; padding: 60px; color: #94a3b8; }
  `]
})
export class AlertsComponent implements OnInit {
  searchQuery = '';
  activeTab = signal<'all' | 'in_progress' | 'handled'>('all');
  showSendAlert = signal(false);
  
  alerts = signal<any[]>([]);
  patientsList = signal<any[]>([]);

  tabs = [
    { id: 'all' as const, label: 'Toutes' },
    { id: 'in_progress' as const, label: 'En cours' },
    { id: 'handled' as const, label: 'Traitées' }
  ];

  manualAlert = {
    patientId: '',
    gravity: 'info',
    message: ''
  };

  readonly Search = Search;
  readonly BellRing = BellRing;
  readonly ShieldAlert = ShieldAlert;
  readonly AlertTriangle = AlertTriangle;
  readonly CheckCircle2 = CheckCircle2;
  readonly Send = Send;
  readonly iconInfo = Info;

  filteredAlerts = computed(() => {
    let list = this.alerts();
    const tab = this.activeTab();
    const q = this.searchQuery.toLowerCase();

    if (tab !== 'all') {
      list = list.filter(a => a.doctorAlertStatus === tab);
    }
    if (q) {
      list = list.filter(a => 
        a.patient?.firstName?.toLowerCase().includes(q) || 
        a.patient?.lastName?.toLowerCase().includes(q)
      );
    }
    // Sort by riskLevel (urgent first)
    return list.sort((a, b) => (a.riskLevel === 'urgent' ? -1 : 1));
  });

  constructor(
    private api: ApiService,
    private toast: ToastService
  ) {}

  ngOnInit() {
    this.load();
    this.loadPatients();
  }

  load() {
    this.api.get<any>('/doctors/alerts').subscribe(res => this.alerts.set(res.alerts || []));
  }

  loadPatients() {
    this.api.get<any>('/doctors/patients').subscribe(res => this.patientsList.set(res.patients || []));
  }

  patients() {
     return this.patientsList();
  }

  markStatus(id: string, status: string) {
    this.api.patch(`/doctors/alerts/${id}`, { status }).subscribe(() => {
      this.toast.success('Statut mis à jour');
      this.load();
    });
  }

  sendManualAlert() {
    this.api.post('/doctors/alerts', this.manualAlert).subscribe({
      next: () => {
        this.toast.success('Alerte envoyée au patient');
        this.showSendAlert.set(false);
        this.manualAlert = { patientId: '', gravity: 'info', message: '' };
        this.load();
      },
      error: (err: any) => this.toast.error(err.error?.message || "Erreur d'envoi")
    });
  }
}
