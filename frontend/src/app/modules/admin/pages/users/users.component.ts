import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { 
  Users, Search, Filter, MoreVertical, 
  UserCheck, UserX, Shield, Mail, 
  Phone, Calendar, ChevronRight, 
  ArrowUpDown, CheckCircle2, XCircle,
  Clock, Plus
} from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { ApiService } from '../../../../core/http/api.service';
import { ToastService } from '../../../../shared/toast/toast.service';

@Component({
  selector: 'cc-admin-users',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  templateUrl: './users.component.html',
  styleUrls: ['./users.component.css']
})
export class AdminUsersComponent implements OnInit {
  private api = inject(ApiService);
  private toast = inject(ToastService);

  readonly iconSearch = Search;
  readonly iconFilter = Filter;
  readonly iconMore = MoreVertical;
  readonly iconCheck = UserCheck;
  readonly iconX = UserX;
  readonly iconShield = Shield;
  readonly iconMail = Mail;
  readonly iconPhone = Phone;
  readonly iconCalendar = Calendar;
  readonly iconChevron = ChevronRight;
  readonly iconSort = ArrowUpDown;
  readonly iconPlus = Plus;

  loading = signal(true);
  searchQuery = signal('');
  roleFilter = signal('all');
  users = signal<any[]>([]);

  showCreateModal = signal(false);
  newUser = signal({ firstName: '', lastName: '', email: '', role: 'patient' as string });

  filteredUsers = computed(() => {
    const query = this.searchQuery().toLowerCase();
    const role = this.roleFilter();
    
    return this.users().filter(u => {
      const matchesSearch = !query || 
        u.firstName?.toLowerCase().includes(query) || 
        u.lastName?.toLowerCase().includes(query) || 
        u.email?.toLowerCase().includes(query);
      
      const matchesRole = role === 'all' || u.role === role;
      
      return matchesSearch && matchesRole;
    });
  });

  ngOnInit() {
    this.loadUsers();
  }

  loadUsers() {
    this.loading.set(true);
    this.api.get<any>('/users').subscribe({
      next: (res) => {
        this.users.set(res.users || []);
        this.loading.set(false);
      },
      error: () => {
        this.toast.error('Erreur lors du chargement des utilisateurs');
        this.loading.set(false);
      }
    });
  }

  onSearch(query: string) {
    this.searchQuery.set(query);
  }

  onRoleFilter(role: string) {
    this.roleFilter.set(role);
  }

  toggleUserStatus(user: any) {
    const newStatus = user.status === 'active' ? 'suspended' : 'active';
    this.api.patch(`/admin/users/${user._id}/status`, { status: newStatus }).subscribe({
      next: () => {
        this.toast.success(`Utilisateur ${newStatus === 'active' ? 'activé' : 'suspendu'} avec succès`);
        this.loadUsers();
      },
      error: (err) => this.toast.error(err.error?.message || 'Action échouée')
    });
  }

  validateDoctor(user: any) {
    this.api.patch(`/admin/doctors/${user._id}/validate`, {}).subscribe({
      next: () => {
        this.toast.success(`Dr. ${user.lastName} validé avec succès`);
        this.loadUsers();
      },
      error: (err) => this.toast.error(err.error?.message || 'Validation échouée')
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
        this.toast.success(`Utilisateur ${res.user.firstName} créé (mot de passe: CancerCare@2026)`);
        this.closeCreateModal();
        this.loadUsers();
      },
      error: (err) => this.toast.error(err.error?.message || 'Erreur lors de la création')
    });
  }

  updateNewUser(field: string, value: string) {
    this.newUser.update(u => ({ ...u, [field]: value }));
  }

  timeAgo(date: string): string {
    if (!date) return '-';
    const diff = Date.now() - new Date(date).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'à l\'instant';
    if (mins < 60) return `il y a ${mins} min`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `il y a ${hours}h`;
    return `il y a ${Math.floor(hours / 24)}j`;
  }
}
