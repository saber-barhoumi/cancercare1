import { DatePipe } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';

@Component({
  selector: 'cc-admin-dashboard',
  standalone: true,
  imports: [DatePipe, FormsModule],
  templateUrl: './admin-dashboard.component.html',
  styleUrls: ['./admin-dashboard.component.css']
})
export class AdminDashboardComponent implements OnInit {

  stats = signal<any>(null);
  users = signal<any[]>([]);
  pendingDoctors = signal<any[]>([]);
  message = signal('');
  error = signal('');

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.api.get<any>('/admin/dashboard')
      .subscribe(data => this.stats.set(data.stats));

    this.api.get<any>('/users')
      .subscribe(data => this.users.set(data.users || []));

    this.api.get<any>('/users?role=doctor&status=pending_admin')
      .subscribe(data => this.pendingDoctors.set(data.users || []));
  }

  validateDoctor(id: string): void {
    this.api.patch(`/admin/doctors/${id}/validate`, {}).subscribe({
      next: () => {
        this.message.set('Médecin validé avec succès.');
        this.error.set('');
        this.load();
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Erreur validation');
      }
    });
  }

  setStatus(id: string, status: 'active' | 'suspended'): void {
    this.api.patch(`/admin/users/${id}/status`, { status }).subscribe({
      next: () => {
        this.message.set('Statut mis à jour.');
        this.error.set('');
        this.load();
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Erreur modification');
      }
    });
  }
}