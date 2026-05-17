import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Activity, AlertTriangle, BarChart3, Clock, Database, RefreshCw, Server, ShieldCheck, UserPlus, Users, UserCheck } from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { ApiService } from '../../../core/api.service';

export interface AdminDashboardStats {
  users: number;
  patients: number;
  doctors: number;
  activeDoctors: number;
  appointments: number;
  messages: number;
  pendingDoctors: number;
  documents: number;
  mri: number;
  scans: number;
  prescriptions: number;
  ocrFailures: number;
  resources: number;
}

@Component({
  selector: 'cc-admin-dashboard',
  standalone: true,
  imports: [CommonModule, LucideAngularModule, RouterLink],
  templateUrl: './dashboard.page.html',
  styleUrls: ['./dashboard.page.css']
})
export class AdminDashboardPage implements OnInit {
  private api = inject(ApiService);

  readonly stats = signal<AdminDashboardStats | null>(null);
  readonly pendingDoctors = signal(0);

  readonly Users = Users;
  readonly UserPlus = UserPlus;
  readonly UserCheck = UserCheck;
  readonly Activity = Activity;
  readonly AlertTriangle = AlertTriangle;
  readonly Clock = Clock;
  readonly RefreshCw = RefreshCw;
  readonly Server = Server;
  readonly ShieldCheck = ShieldCheck;
  readonly Database = Database;
  readonly BarChart3 = BarChart3;

  ngOnInit() {
    this.loadStats();
  }

  loadStats() {
    this.api.get<any>('/admin/dashboard').subscribe({
      next: (res) => {
        const s = res.stats as AdminDashboardStats | undefined;
        this.stats.set(s ?? null);
        this.pendingDoctors.set(Number(s?.pendingDoctors) || 0);
      },
      error: () => {
        this.stats.set(null);
      }
    });
  }
}
