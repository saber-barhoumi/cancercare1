import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { 
  BarChart3, TrendingUp, Users, Activity, 
  Download, Calendar, ChevronDown, Filter,
  PieChart, LineChart, Target, Zap
} from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { ApiService } from '../../../../core/http/api.service';
import { ToastService } from '../../../../shared/toast/toast.service';

@Component({
  selector: 'cc-admin-stats',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  templateUrl: './stats.component.html',
  styleUrls: ['./stats.component.css']
})
export class AdminStatsComponent implements OnInit {
  private api = inject(ApiService);
  private toast = inject(ToastService);

  readonly iconChart = BarChart3;
  readonly iconTrend = TrendingUp;
  readonly iconUsers = Users;
  readonly iconActivity = Activity;
  readonly iconDownload = Download;
  readonly iconCalendar = Calendar;
  readonly iconChevron = ChevronDown;
  readonly iconFilter = Filter;
  readonly iconPie = PieChart;
  readonly iconLine = LineChart;
  readonly iconTarget = Target;
  readonly iconZap = Zap;

  loading = signal(true);
  timeRange = signal('7d');

  stats = signal<any>({ users: 0, patients: 0, doctors: 0, appointments: 0, messages: 0, resources: 0 });

  metrics = signal<any[]>([]);

  ngOnInit() {
    this.loadStats();
  }

  loadStats() {
    this.loading.set(true);
    this.api.get<any>('/admin/dashboard').subscribe({
      next: (res) => {
        const s = res.stats;
        this.stats.set(s);
        this.metrics.set([
          { label: 'Utilisateurs', value: s.users || 0, icon: Users },
          { label: 'Patients', value: s.patients || 0, icon: Target },
          { label: 'Médecins', value: s.doctors || 0, icon: Zap },
          { label: 'Rendez-vous', value: s.appointments || 0, icon: Activity }
        ]);
        this.loading.set(false);
      },
      error: () => {
        this.toast.error('Erreur lors du chargement des statistiques');
        this.loading.set(false);
      }
    });
  }

  onTimeRangeChange(value: string) {
    this.timeRange.set(value);
    this.loadStats();
  }

  exportData() {
    this.api.getBlob('/admin/exports/users.xlsx').subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'cancercare-users.xlsx';
        a.click();
        URL.revokeObjectURL(url);
        this.toast.success('Fichier Excel téléchargé');
      },
      error: () => this.toast.error('Erreur lors de l\'export')
    });
  }

  filterChart() {
    this.toast.info('Filtrage appliqué');
  }

  patientPercent(): number {
    const s = this.stats();
    return s.users ? Math.round((s.patients / s.users) * 100) : 0;
  }

  doctorPercent(): number {
    const s = this.stats();
    return s.users ? Math.round((s.doctors / s.users) * 100) : 0;
  }
}
