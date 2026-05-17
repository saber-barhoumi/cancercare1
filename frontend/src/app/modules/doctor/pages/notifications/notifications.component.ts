import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { 
  Bell, BellRing, CheckCircle2, Trash2, 
  Search, Filter, ChevronRight, Info,
  ShieldAlert, Clock, Calendar, CheckCheck
} from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { ApiService } from '../../../../core/http/api.service';
import { ToastService } from '../../../../shared/toast/toast.service';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'cc-doctor-notifications',
  standalone: true,
  imports: [CommonModule, DatePipe, LucideAngularModule, FormsModule],
  template: `
    <div class="notifications-page fade-in">
      <header class="page-header">
        <div>
          <span class="eyebrow">Centre de Communication</span>
          <h1>Notifications & Alertes</h1>
          <p class="muted">Restez informé des mises à jour patient et des rappels cliniques.</p>
        </div>
        <div class="h-actions">
           <button class="btn btn-ghost" (click)="markAllAsRead()">
             <lucide-icon [img]="CheckCheck" size="18"></lucide-icon> Tout marquer comme lu
           </button>
        </div>
      </header>

      <div class="notif-layout">
        <!-- TABS -->
        <div class="notif-tabs glass mb-4">
           @for (tab of tabs; track tab.id) {
             <button 
               class="tab-btn" 
               [class.active]="activeTab() === tab.id"
               (click)="activeTab.set(tab.id)"
             >
               {{ tab.label }}
               @if (tab.count() > 0) {
                 <span class="badge">{{ tab.count() }}</span>
               }
             </button>
           }
        </div>

        <!-- LIST -->
        <div class="notif-list">
          @if (loading()) {
            <div class="loader">Chargement de vos notifications...</div>
          } @else {
            @for (n of filteredNotifications(); track n._id) {
              <div class="notif-card glass" [class.unread]="!n.readAt">
                <div class="notif-icon" [class]="n.type">
                   @switch (n.type) {
                     @case ('urgent') { <lucide-icon [img]="ShieldAlert" size="20"></lucide-icon> }
                     @case ('info') { <lucide-icon [img]="Info" size="20"></lucide-icon> }
                     @default { <lucide-icon [img]="Bell" size="20"></lucide-icon> }
                   }
                </div>
                <div class="notif-content">
                  <div class="notif-head">
                    <h3>{{ n.title }}</h3>
                    <span class="time">{{ n.createdAt | date:'short' }}</span>
                  </div>
                  <p>{{ n.message }}</p>
                </div>
                <div class="notif-actions">
                  @if (!n.readAt) {
                    <button class="act-btn" (click)="markRead(n._id)"><lucide-icon [img]="CheckCircle2" size="18"></lucide-icon></button>
                  }
                  <button class="act-btn delete" (click)="deleteNotif(n._id)"><lucide-icon [img]="Trash2" size="18"></lucide-icon></button>
                </div>
              </div>
            } @empty {
              <div class="empty-state glass">
                 <lucide-icon [img]="BellRing" size="48"></lucide-icon>
                 <p>Vous n'avez aucune notification pour le moment.</p>
              </div>
            }
          }
        </div>
      </div>
    </div>
  `,
  styles: [`
    .notifications-page { padding: 40px; max-width: 1000px; margin: 0 auto; }
    .page-header { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 40px; }
    .eyebrow { color: var(--primary); font-weight: 800; text-transform: uppercase; font-size: 0.75rem; letter-spacing: 1px; }
    h1 { font-size: 2.2rem; color: var(--text); margin: 5px 0; }
    
    .glass { background: var(--surface); border: 1px solid var(--line); border-radius: 24px; box-shadow: var(--shadow-sm); }
    .mb-4 { margin-bottom: 24px; }
    
    .notif-tabs { display: flex; gap: 8px; padding: 10px; }
    .tab-btn { padding: 10px 20px; border: none; background: transparent; color: var(--muted); font-weight: 700; cursor: pointer; border-radius: 12px; display: flex; align-items: center; gap: 8px; transition: 0.2s; }
    .tab-btn.active { background: white; color: var(--primary); box-shadow: var(--shadow-sm); }
    .badge { font-size: 0.7rem; background: #fee2e2; color: #ef4444; padding: 2px 8px; border-radius: 6px; }
    
    .notif-list { display: flex; flex-direction: column; gap: 16px; }
    .notif-card { padding: 20px; display: flex; gap: 20px; align-items: flex-start; transition: 0.3s; position: relative; }
    .notif-card.unread { background: rgba(var(--primary-rgb), 0.02); border-left: 4px solid var(--primary); }
    
    .notif-icon { width: 44px; height: 44px; border-radius: 12px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
    .notif-icon.urgent { background: #fff1f2; color: #e11d48; }
    .notif-icon.info { background: #eff6ff; color: #2563eb; }
    .notif-icon.success { background: #ecfdf5; color: #059669; }
    
    .notif-content { flex: 1; min-width: 0; }
    .notif-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; }
    .notif-head h3 { font-size: 1rem; margin: 0; font-weight: 700; color: var(--text); }
    .time { font-size: 0.75rem; color: var(--muted); font-weight: 600; }
    .notif-content p { font-size: 0.9rem; color: var(--muted); margin: 0; line-height: 1.5; }
    
    .notif-actions { display: flex; gap: 8px; }
    .act-btn { width: 36px; height: 36px; border: none; background: var(--bg); border-radius: 10px; color: var(--muted); cursor: pointer; display: flex; align-items: center; justify-content: center; transition: 0.2s; }
    .act-btn:hover { color: var(--primary); background: white; box-shadow: var(--shadow-sm); }
    .act-btn.delete:hover { color: #ef4444; }
    
    .empty-state { padding: 80px; text-align: center; display: flex; flex-direction: column; align-items: center; gap: 16px; color: var(--muted); }
    .btn-ghost { background: transparent; color: var(--primary); font-weight: 700; border: 1px solid var(--line); padding: 10px 20px; border-radius: 12px; cursor: pointer; display: flex; align-items: center; gap: 8px; }
    
    .fade-in { animation: fadeIn 0.4s ease-out; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
  `]
})
export class DoctorNotificationsComponent implements OnInit {
  private api = inject(ApiService);
  private toast = inject(ToastService);

  readonly Bell = Bell;
  readonly BellRing = BellRing;
  readonly CheckCircle2 = CheckCircle2;
  readonly Trash2 = Trash2;
  readonly CheckCheck = CheckCheck;
  readonly Info = Info;
  readonly ShieldAlert = ShieldAlert;

  loading = signal(true);
  notifications = signal<any[]>([]);
  activeTab = signal<'all' | 'unread'>('all');

  tabs = [
    { id: 'all' as const, label: 'Toutes', count: computed(() => this.notifications().length) },
    { id: 'unread' as const, label: 'Non lues', count: computed(() => this.notifications().filter(n => !n.readAt).length) }
  ];

  filteredNotifications = computed(() => {
    if (this.activeTab() === 'unread') return this.notifications().filter(n => !n.readAt);
    return this.notifications();
  });

  ngOnInit() {
    this.load();
  }

  load() {
    this.api.get<any>('/notifications').subscribe({
      next: (res) => {
        this.notifications.set(res.notifications || []);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  markRead(id: string) {
    this.api.patch(`/notifications/${id}/read`, {}).subscribe(() => {
      this.notifications.update(prev => prev.map(n => n._id === id ? { ...n, readAt: new Date() } : n));
    });
  }

  markAllAsRead() {
    this.api.patch('/notifications/read-all', {}).subscribe(() => {
       this.notifications.update(prev => prev.map(n => ({ ...n, readAt: new Date() })));
       this.toast.success('Toutes les notifications sont lues');
    });
  }

  deleteNotif(id: string) {
    this.api.delete(`/notifications/${id}`).subscribe(() => {
      this.notifications.update(prev => prev.filter(n => n._id !== id));
      this.toast.info('Notification supprimée');
    });
  }
}
