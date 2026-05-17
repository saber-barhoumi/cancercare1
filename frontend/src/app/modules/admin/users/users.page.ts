import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import {
  AlertTriangle, CheckCircle2, Download, Edit2, Filter, 
  Search, Shield, Trash2, UserCheck, UserPlus, UserX, Users, X
} from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { ApiService } from '../../../core/api.service';
import { ToastService } from '../../../shared/toast/toast.service';

@Component({
  selector: 'cc-admin-users',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, LucideAngularModule],
  templateUrl: './users.page.html',
  styleUrls: ['./users.page.css']
})
export class AdminUsersPage implements OnInit {
  private api = inject(ApiService);
  private fb = inject(FormBuilder);
  private toast = inject(ToastService);
  private route = inject(ActivatedRoute);

  readonly iconUsers = Users;
  readonly iconUserPlus = UserPlus;
  readonly iconSearch = Search;
  readonly iconEdit2 = Edit2;
  readonly iconShield = Shield;
  readonly iconUserX = UserX;
  readonly iconUserCheck = UserCheck;
  readonly iconX = X;
  readonly iconDownload = Download;
  readonly iconAlertTriangle = AlertTriangle;

  readonly users = signal<any[]>([]);
  readonly searchQuery = signal('');
  readonly roleFilter = signal('all');
  readonly statusFilter = signal('all');
  readonly showModal = signal(false);
  readonly selectedUser = signal<any>(null);
  readonly loading = signal(false);

  readonly userForm = this.fb.group({
    firstName: ['', Validators.required],
    lastName: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    role: ['patient', Validators.required]
  });

  readonly isEdit = computed(() => !!this.selectedUser());
  readonly doctorsCount = computed(() => this.users().filter((u) => u.role === 'doctor' && u.status === 'active').length);
  readonly pendingDoctorsCount = computed(() => this.users().filter((u) => u.role === 'doctor' && u.status === 'pending_admin').length);

  readonly filteredUsers = computed(() => {
    const query = this.searchQuery().toLowerCase().trim();
    return this.users().filter((user) => {
      const fullName = `${user.firstName || ''} ${user.lastName || ''}`.toLowerCase();
      const matchesSearch = !query || fullName.includes(query) || String(user.email || '').toLowerCase().includes(query);
      const matchesRole = this.roleFilter() === 'all' || user.role === this.roleFilter();
      const matchesStatus = this.statusFilter() === 'all' || (user.status || 'active') === this.statusFilter();
      return matchesSearch && matchesRole && matchesStatus;
    });
  });

  ngOnInit() {
    this.loadUsers();
  }

  loadUsers() {
    this.api.get<any>('/users').subscribe({
      next: (res) => this.users.set(res.users || []),
      error: () => this.toast.error('Erreur de chargement')
    });
  }

  onSearch(event: any) {
    this.searchQuery.set(event.target.value);
  }

  onFilterRole(event: any) {
    this.roleFilter.set(event.target.value);
  }

  togglePendingDoctors() {
    this.statusFilter.set(this.statusFilter() === 'pending_admin' ? 'all' : 'pending_admin');
  }

  openUserModal(user?: any) {
    this.selectedUser.set(user || null);
    if (user) this.userForm.patchValue(user);
    else this.userForm.reset({ role: 'patient' });
    this.showModal.set(true);
  }

  saveUser() {
    if (this.userForm.invalid) return;
    this.loading.set(true);
    const obs = this.isEdit()
      ? this.api.patch<any>(`/admin/users/${this.selectedUser()._id}`, this.userForm.value)
      : this.api.post<any>('/admin/users', this.userForm.value);

    obs.subscribe({
      next: () => {
        this.toast.success(this.isEdit() ? 'Mis à jour' : 'Créé');
        this.showModal.set(false);
        this.loadUsers();
      },
      complete: () => this.loading.set(false)
    });
  }

  toggleStatus(user: any) {
    const newStatus = user.status === 'suspended' ? 'active' : 'suspended';
    this.api.patch<any>(`/admin/users/${user._id}/status`, { status: newStatus }).subscribe(() => {
      this.toast.info('Statut mis à jour');
      this.loadUsers();
    });
  }

  approveDoctor(user: any) {
    this.api.patch<any>(`/admin/doctors/${user._id}/validate`, {}).subscribe(() => {
      this.toast.success('Médecin approuvé');
      this.loadUsers();
    });
  }

  exportUsers() {
    this.toast.info('Exportation...');
  }

  roleLabel(role: string) {
    return ({ admin: 'Admin', doctor: 'Médecin', patient: 'Patient' } as Record<string, string>)[role] || role;
  }

  statusLabel(status: string) {
    return ({
      active: 'Actif',
      suspended: 'Suspendu',
      pending_admin: 'À Valider',
      pending_email: 'Email'
    } as Record<string, string>)[status] || status;
  }
}
