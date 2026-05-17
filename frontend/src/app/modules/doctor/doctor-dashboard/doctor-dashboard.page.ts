import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Activity, AlertCircle, Calendar, ChevronRight, Clock, Pill, Plus, Sparkles, UserCheck, Users } from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { ApiService } from '../../../core/api.service';

@Component({
  selector: 'cc-doctor-dashboard-page',
  standalone: true,
  imports: [CommonModule, DatePipe, LucideAngularModule, RouterLink],
  templateUrl: './doctor-dashboard.page.html',
  styleUrls: ['./doctor-dashboard.page.css']
})
export class DoctorDashboardPage implements OnInit {
  private api = inject(ApiService);

  readonly loading = signal(true);
  readonly error = signal('');
  readonly dashboard = signal<any>(null);

  readonly Users = Users;
  readonly Calendar = Calendar;
  readonly AlertCircle = AlertCircle;
  readonly Clock = Clock;
  readonly Activity = Activity;
  readonly UserCheck = UserCheck;
  readonly ChevronRight = ChevronRight;
  readonly Sparkles = Sparkles;
  readonly Plus = Plus;
  readonly Pill = Pill;

  ngOnInit(): void {
    this.api.get<any>('/doctors/dashboard').subscribe({
      next: (data) => this.dashboard.set(data),
      error: (err) => this.error.set(err.error?.message || 'Erreur chargement dashboard'),
      complete: () => this.loading.set(false)
    });
  }
}
