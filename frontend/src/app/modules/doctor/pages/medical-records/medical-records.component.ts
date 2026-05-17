import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { 
  Search, Filter, FileText, ChevronRight, 
  Activity, AlertCircle, Clock, ShieldCheck,
  CalendarDays, User, ExternalLink
} from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { ApiService } from '../../../../core/http/api.service';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'cc-doctor-medical-records-list',
  standalone: true,
  imports: [CommonModule, DatePipe, RouterLink, LucideAngularModule, FormsModule],
  templateUrl: './medical-records.component.html',
  styleUrls: ['./medical-records.component.css']
})
export class DoctorMedicalRecordsComponent implements OnInit {
  private api = inject(ApiService);

  readonly Search = Search;
  readonly Filter = Filter;
  readonly FileText = FileText;
  readonly Clock = Clock;
  readonly ShieldCheck = ShieldCheck;

  searchQuery = '';
  loading = signal(true);
  records = signal<any[]>([]);

  filteredRecords = computed(() => {
    const q = this.searchQuery.toLowerCase().trim();
    if (!q) return this.records();
    return this.records().filter(r => 
      r.patient?.firstName?.toLowerCase().includes(q) ||
      r.patient?.lastName?.toLowerCase().includes(q) ||
      r.cancerType?.toLowerCase().includes(q)
    );
  });

  ngOnInit() {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.api.get<any>('/doctors/medical-records').subscribe({
      next: (res) => {
        this.records.set(res.records || []);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }
}
