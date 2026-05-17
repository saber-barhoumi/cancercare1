import { DatePipe, CommonModule } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { 
  Users, Activity, Bell, Calendar, ChevronRight, 
  UserCheck, MessageSquare, AlertTriangle, TrendingUp, 
  Clock, CheckCircle2, MoreHorizontal
} from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';

@Component({
  selector: 'cc-doctor-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, DatePipe, LucideAngularModule, RouterLink],
  templateUrl: './doctor-dashboard.component.html',
  styleUrls: ['./doctor-dashboard.component.css']
})
export class DoctorDashboardComponent implements OnInit {
  today = new Date();
  stats = signal<any>(null);
  appointments = signal<any[]>([]);
  alerts = signal<any[]>([]);

  weekStats = [
    { label: 'Lun', value: 65, count: 12 },
    { label: 'Mar', value: 85, count: 18 },
    { label: 'Mer', value: 45, count: 8 },
    { label: 'Jeu', value: 75, count: 15 },
    { label: 'Ven', value: 90, count: 20 },
    { label: 'Sam', value: 30, count: 5 },
    { label: 'Dim', value: 10, count: 1 }
  ];

  calendarDays = Array.from({ length: 31 }, (_, i) => ({
    num: i + 1,
    isToday: i + 1 === new Date().getDate(),
    events: [3, 8, 15, 22].includes(i + 1)
  }));

  readonly Users = Users;
  readonly Calendar = Calendar;
  readonly TrendingUp = TrendingUp;
  readonly Clock = Clock;
  readonly AlertTriangle = AlertTriangle;
  readonly Activity = Activity;
  readonly MoreHorizontal = MoreHorizontal;
  readonly CheckCircle2 = CheckCircle2;
  readonly ChevronRight = ChevronRight;

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.api.get<any>('/doctors/dashboard').subscribe({
      next: (data) => {
        this.stats.set(data.stats);
        this.appointments.set(data.todayAppointments || []);
        this.alerts.set(data.urgentAlerts || []);
      }
    });
  }
}
