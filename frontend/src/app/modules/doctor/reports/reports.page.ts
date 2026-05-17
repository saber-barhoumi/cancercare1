import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { 
  FileSpreadsheet, FileText, BarChart3, Download, 
  Users, Calendar, ChevronRight, Activity, Printer
} from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { ApiService } from '../../../core/api.service';
import { ToastService } from '../../../shared/toast/toast.service';

@Component({
  selector: 'cc-doctor-reports-page',
  standalone: true,
  imports: [CommonModule, DatePipe, LucideAngularModule],
  templateUrl: './reports.page.html',
  styleUrls: ['./reports.page.css']
})
export class ReportsPage implements OnInit {
  patients = signal<any[]>([]);
  stats = signal<any>(null);
  selectedPatientId: string = '';

  readonly Users = Users;
  readonly FileSpreadsheet = FileSpreadsheet;
  readonly FileText = FileText;
  readonly BarChart3 = BarChart3;
  readonly Download = Download;
  readonly Activity = Activity;
  readonly Printer = Printer;
  readonly Calendar = Calendar;

  constructor(
    private api: ApiService,
    private toast: ToastService
  ) {}

  ngOnInit() {
    this.load();
  }

  load() {
    this.api.get<any>('/doctors/patients').subscribe((data) => this.patients.set(data.patients || []));
    this.api.get<any>('/doctor/dashboard').subscribe((data) => this.stats.set(data.stats));
  }

  exportExcel() {
    this.toast.info("Génération de l'Excel...");
    window.open('/api/doctors/exports/patients.xlsx', '_blank');
  }

  exportPDF() {
    this.toast.info('Génération du PDF...');
    window.open('/api/doctors/exports/patients.pdf', '_blank');
  }

  generateActivityReport() {
    this.toast.info("Préparation du rapport mensuel...");
    window.open('/api/doctors/exports/activity.pdf', '_blank');
  }

  exportPatientDossier() {
    if (!this.selectedPatientId) return;
    this.toast.info('Compilation du dossier patient...');
    // This endpoint should be implemented in backend
    window.open(`/api/doctors/exports/patient-${this.selectedPatientId}.pdf`, '_blank');
  }
}
