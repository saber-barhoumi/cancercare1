import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, signal, inject, computed } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { 
  FileText, Download, Eye, Trash2, Search, 
  Filter, Plus, ChevronLeft, AlertCircle, FilePlus
} from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { ApiService } from '../../../../core/http/api.service';
import { ToastService } from '../../../../shared/toast/toast.service';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'cc-doctor-patient-documents',
  standalone: true,
  imports: [CommonModule, DatePipe, RouterLink, LucideAngularModule, FormsModule],
  templateUrl: './patient-documents.component.html',
  styleUrls: ['./patient-documents.component.css']
})
export class DoctorPatientDocumentsComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private api = inject(ApiService);
  private toast = inject(ToastService);

  readonly Search = Search;
  readonly FilePlus = FilePlus;
  readonly Eye = Eye;
  readonly Trash2 = Trash2;
  readonly ChevronLeft = ChevronLeft;
  readonly FileText = FileText;
  readonly AlertCircle = AlertCircle;

  patientId: string = '';
  searchQuery = '';
  loading = signal(true);
  documents = signal<any[]>([]);

  getFileUrl(path: string): string {
    if (!path) return '';
    if (path.startsWith('http')) return path;
    return `http://${window.location.hostname}:5000${path}`;
  }

  filteredDocs = computed(() => {
    const q = this.searchQuery.toLowerCase().trim();
    if (!q) return this.documents();
    return this.documents().filter(d => 
      d.title?.toLowerCase().includes(q) || 
      d.originalName?.toLowerCase().includes(q) ||
      d.documentType?.toLowerCase().includes(q)
    );
  });

  ngOnInit() {
    this.patientId = this.route.snapshot.paramMap.get('id') || '';
    this.load();
  }

  load() {
    this.api.get<any>(`/doctors/patients/${this.patientId}/record`).subscribe({
      next: (res) => {
        this.documents.set(res.documents || []);
        this.loading.set(false);
      }
    });
  }

  onUpload(event: any) {
    const file = event.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);
    formData.append('documentType', 'analysis'); // default

    this.api.post(`/doctors/patients/${this.patientId}/record/attachments`, formData).subscribe({
      next: () => {
        this.toast.success('Document téléversé');
        this.load();
      },
      error: () => this.toast.error('Erreur lors du téléversement')
    });
  }

  deleteDoc(id: string) {
    if (confirm('Supprimer ce document ?')) {
       this.api.delete(`/documents/${id}`).subscribe(() => {
         this.toast.info('Document supprimé');
         this.load();
       });
    }
  }
}
