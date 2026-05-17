import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { 
  AlertTriangle, CheckCircle2, Clock, 
  Search, Filter, Send, ChevronRight, 
  BellRing, Info, ShieldAlert
} from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { ApiService } from '../../../core/api.service';
import { ToastService } from '../../../shared/toast/toast.service';

@Component({
  selector: 'cc-doctor-alerts-page',
  standalone: true,
  imports: [CommonModule, FormsModule, DatePipe, LucideAngularModule],
  templateUrl: './alerts.page.html',
  styleUrls: ['./alerts.page.css']
})
export class AlertsPage implements OnInit {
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
  readonly Info = Info;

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
    this.api.patch(`/doctors/alerts/${id}/status`, { status }).subscribe(() => {
      this.toast.success('Statut mis à jour');
      this.load();
    });
  }

  sendManualAlert() {
    this.api.post('/doctors/alerts/manual', this.manualAlert).subscribe({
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
