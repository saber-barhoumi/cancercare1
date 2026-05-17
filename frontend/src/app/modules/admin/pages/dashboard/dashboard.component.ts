import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { 
  Users, UserCheck, UserPlus, AlertTriangle, 
  Activity, Shield, Server, Database, 
  TrendingUp, TrendingDown, Clock, Search,
  ChevronRight, ArrowUpRight, ArrowDownRight,
  ShieldCheck, RefreshCcw
} from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { ApiService } from '../../../../core/http/api.service';
import { ToastService } from '../../../../shared/toast/toast.service';

@Component({
  selector: 'cc-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, LucideAngularModule],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class AdminDashboardComponent implements OnInit {
  private api = inject(ApiService);
  private toast = inject(ToastService);

  readonly Users = Users;
  readonly UserCheck = UserCheck;
  readonly UserPlus = UserPlus;
  readonly AlertTriangle = AlertTriangle;
  readonly Activity = Activity;
  readonly Shield = Shield;
  readonly Server = Server;
  readonly Database = Database;
  readonly TrendingUp = TrendingUp;
  readonly TrendingDown = TrendingDown;
  readonly Clock = Clock;
  readonly Search = Search;
  readonly ChevronRight = ChevronRight;
  readonly ArrowUpRight = ArrowUpRight;
  readonly ArrowDownRight = ArrowDownRight;
  readonly ShieldCheck = ShieldCheck;
  readonly RefreshCcw = RefreshCcw;

  loading = signal(true);
  stats = signal<any>({
    totalUsers: 0,
    activeDoctors: 0,
    activePatients: 0,
    pendingVerifications: 0,
    systemHealth: 100,
    uptime: '99.9%'
  });

  recentLogs = signal<any[]>([]);

  showCreateModal = signal(false);
  newUser = signal({ firstName: '', lastName: '', email: '', role: 'patient' as string });

  ngOnInit() {
    this.loadStats();
    this.loadRecentLogs();
  }

  loadStats() {
    this.loading.set(true);
    this.api.get<any>('/admin/dashboard').subscribe({
      next: (res) => {
        this.stats.set({
          totalUsers: res.stats.users || 0,
          activeDoctors: res.stats.activeDoctors || 0,
          activePatients: res.stats.patients || 0,
          pendingVerifications: res.stats.pendingDoctors || 0,
          systemHealth: 98,
          uptime: '99.98%'
        });
        this.loading.set(false);
        this.toast.success('Données actualisées');
      },
      error: () => {
        this.toast.error('Erreur lors du chargement des statistiques');
        this.loading.set(false);
      }
    });
  }

  loadRecentLogs() {
    this.api.get<any>('/admin/logs').subscribe({
      next: (res) => {
        const logs = (res.logs || []).slice(0, 5).map((l: any, i: number) => ({
          id: l._id || i,
          action: l.action || 'Action',
          user: l.actor?.firstName ? `${l.actor.firstName} ${l.actor.lastName}` : 'Système',
          time: this.timeAgo(l.createdAt),
          type: l.level === 'error' ? 'warning' : (l.level === 'warn' ? 'warning' : 'info')
        }));
        this.recentLogs.set(logs.length ? logs : [
          { id: 1, action: 'Connexion Admin', user: 'Admin', time: 'maintenant', type: 'info' }
        ]);
      },
      error: () => {
        this.recentLogs.set([
          { id: 1, action: 'Connexion Admin', user: 'Admin', time: 'maintenant', type: 'info' }
        ]);
      }
    });
  }

  openCreateModal() {
    this.showCreateModal.set(true);
  }

  closeCreateModal() {
    this.showCreateModal.set(false);
    this.newUser.set({ firstName: '', lastName: '', email: '', role: 'patient' });
  }

  createUser() {
    const u = this.newUser();
    if (!u.firstName || !u.lastName || !u.email) {
      this.toast.error('Veuillez remplir tous les champs');
      return;
    }
    this.api.post<any>('/admin/users', u).subscribe({
      next: (res) => {
        this.toast.success(`Utilisateur ${res.user.firstName} créé avec succès (mot de passe: CancerCare@2026)`);
        this.closeCreateModal();
        this.loadStats();
      },
      error: (err) => {
        this.toast.error(err.error?.message || 'Erreur lors de la création');
      }
    });
  }

  updateNewUser(field: string, value: string) {
    this.newUser.update(u => ({ ...u, [field]: value }));
  }

  private timeAgo(date: string): string {
    if (!date) return 'inconnu';
    const diff = Date.now() - new Date(date).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'à l\'instant';
    if (mins < 60) return `il y a ${mins} min`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `il y a ${hours}h`;
    return `il y a ${Math.floor(hours / 24)}j`;
  }
}
