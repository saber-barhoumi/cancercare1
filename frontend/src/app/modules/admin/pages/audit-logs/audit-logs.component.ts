import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { 
  Activity, Search, Filter, Clock, 
  User, Shield, ShieldAlert, Key,
  ChevronRight, ArrowUpDown, FileText,
  AlertCircle, CheckCircle2, Download
} from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { ApiService } from '../../../../core/http/api.service';
import { ToastService } from '../../../../shared/toast/toast.service';

@Component({
  selector: 'cc-admin-audit-logs',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  templateUrl: './audit-logs.component.html',
  styleUrls: ['./audit-logs.component.css']
})
export class AdminAuditLogsComponent implements OnInit {
  private api = inject(ApiService);
  private toast = inject(ToastService);

  readonly iconActivity = Activity;
  readonly iconSearch = Search;
  readonly iconFilter = Filter;
  readonly iconClock = Clock;
  readonly iconUser = User;
  readonly iconShield = Shield;
  readonly iconAlert = ShieldAlert;
  readonly iconKey = Key;
  readonly iconChevron = ChevronRight;
  readonly iconSort = ArrowUpDown;
  readonly iconFile = FileText;
  readonly iconInfo = AlertCircle;
  readonly iconCheck = CheckCircle2;
  readonly iconDownload = Download;

  loading = signal(true);
  searchQuery = signal('');
  typeFilter = signal('all');
  logs = signal<any[]>([]);

  filteredLogs = computed(() => {
    const query = this.searchQuery().toLowerCase();
    const type = this.typeFilter();
    
    return this.logs().filter(l => {
      const matchesSearch = !query || 
        l.action?.toLowerCase().includes(query) || 
        l.actorEmail?.toLowerCase().includes(query);
      
      const matchesType = type === 'all' || l.type === type;
      
      return matchesSearch && matchesType;
    });
  });

  ngOnInit() {
    this.loadLogs();
  }

  onSearch(query: string) {
    this.searchQuery.set(query);
  }

  onTypeFilter(type: string) {
    this.typeFilter.set(type);
  }

  loadLogs() {
    this.loading.set(true);
    this.api.get<any>('/admin/logs').subscribe({
      next: (res) => {
        const mapped = (res.logs || []).map((l: any) => ({
          _id: l._id,
          type: l.category || l.type || 'system',
          action: l.action || 'Action',
          actorEmail: l.actor?.email || 'système',
          ip: l.ip || '-',
          status: l.level === 'error' ? 'warning' : 'success',
          createdAt: l.createdAt
        }));
        this.logs.set(mapped);
        this.loading.set(false);
      },
      error: () => {
        this.toast.error('Erreur lors du chargement des logs');
        this.loading.set(false);
      }
    });
  }

  exportLogs() {
    this.api.getBlob('/admin/exports/users.xlsx').subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'cancercare-users.xlsx';
        a.click();
        URL.revokeObjectURL(url);
        this.toast.success('Export téléchargé avec succès');
      },
      error: () => this.toast.error('Erreur lors de l\'export')
    });
  }
}
