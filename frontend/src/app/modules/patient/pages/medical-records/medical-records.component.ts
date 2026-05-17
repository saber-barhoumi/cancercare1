import { CommonModule } from '@angular/common';
import { Component, OnInit, signal, computed, inject, effect } from '@angular/core';
import { 
  FolderHeart, FileText, Download, Eye, 
  Search, Filter, Calendar, User, 
  ShieldCheck, ArrowRight, Share2, MoreVertical,
  ChevronLeft, ChevronRight, Trash2
} from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { ApiService } from '../../../../core/http/api.service';
import { ThemeService } from '../../../../core/theme/theme.service';
import { environment } from '../../../../../environments/environment';
import { MedicalDocument, MedicalAnalysis } from '../../../../data/models';
import { SafePipe } from '../../../../shared/pipes/safe.pipe';

@Component({
  selector: 'cc-patient-medical-records',
  standalone: true,
  imports: [CommonModule, LucideAngularModule, SafePipe],
  templateUrl: './medical-records.component.html',
  styleUrls: ['./medical-records.component.css']
})
export class PatientMedicalRecordsComponent implements OnInit {
  private api = inject(ApiService);
  private theme = inject(ThemeService);

  readonly iconFolder = FolderHeart;
  readonly iconFileText = FileText;
  readonly iconDownload = Download;
  readonly iconEye = Eye;
  readonly iconSearch = Search;
  readonly iconFilter = Filter;
  readonly iconShield = ShieldCheck;
  readonly iconArrowRight = ArrowRight;
  readonly iconChevronLeft = ChevronLeft;
  readonly iconChevronRight = ChevronRight;
  readonly iconTrash = Trash2;

  documents = signal<(MedicalDocument | MedicalAnalysis)[]>([]);
  searchQuery = signal('');
  readonly page = signal(1);
  readonly pageSize = 10;
  
  previewDoc = signal<any | null>(null);

  filteredDocs = computed(() => {
    const q = this.searchQuery().toLowerCase().trim();
    if (!q) return this.documents();
    return this.documents().filter(d => 
      (d.originalName || d.title || d.name || '').toLowerCase().includes(q) || 
      (d.typeLabel || d.documentType || '').toLowerCase().includes(q)
    );
  });

  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.filteredDocs().length / this.pageSize)));

  readonly pagedDocs = computed(() => {
    const p = Math.min(this.page(), this.totalPages());
    const start = (p - 1) * this.pageSize;
    return this.filteredDocs().slice(start, start + this.pageSize);
  });

  private readonly syncDocPage = effect(() => {
    const tp = this.totalPages();
    const pg = this.page();
    if (pg > tp) this.page.set(tp);
  });

  ngOnInit() {
    this.loadDocuments();
  }

  loadDocuments() {
    this.api.get<any>('/patients/medical-record').subscribe({
      next: (res) => {
        const docs = res.documents || [];
        const analyses = (res.record?.analyses || []).map((a: any) => ({
          ...a,
          documentType: 'Analyse Médicale',
          typeLabel: 'Analyse Médicale',
          isAnalysis: true,
          originalName: a.title,
          createdAt: a.date
        }));
        this.documents.set([...docs, ...analyses].sort((a, b) => 
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        ));
      },
      error: (err) => console.error('Erreur de chargement des documents', err)
    });
  }

  onSearch(event: Event) {
    this.searchQuery.set((event.target as HTMLInputElement).value);
    this.page.set(1);
  }

  prevPage() {
    this.page.update((p) => Math.max(1, p - 1));
  }

  nextPage() {
    this.page.update((p) => Math.min(this.totalPages(), p + 1));
  }

  viewDoc(doc: any) {
    this.previewDoc.set(doc);
  }

  closePreview() {
    this.previewDoc.set(null);
  }

  isPreviewable(doc: any): boolean {
    const m = doc.mimeType || '';
    return m.startsWith('image/') || m === 'application/pdf';
  }

  docUrl(doc: any): string {
    if (!doc.fileUrl) return '';
    if (doc.fileUrl.startsWith('/')) {
      return `${environment.apiUrl.replace('/api', '')}${doc.fileUrl}`;
    }
    return doc.fileUrl;
  }

  downloadDoc(doc: any) {
    if (!doc._id) return;
    
    this.api.getBlob(`/documents/${doc._id}/download-pdf`).subscribe({
      next: (blob) => {
        const bUrl = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = bUrl;
        const cleanName = (doc.originalName || doc.title || 'document').replace(/\.[^/.]+$/, "");
        link.download = `Rapport_${cleanName}.pdf`;
        link.click();
        window.URL.revokeObjectURL(bUrl);
      },
      error: (err) => console.error('Erreur lors de la génération du PDF', err)
    });
  }

  deleteDoc(id: string) {
    if (!confirm('Voulez-vous vraiment supprimer ce document de votre dossier ?')) return;
    this.api.delete(`/documents/${id}`).subscribe({
      next: () => {
        this.loadDocuments();
      },
      error: (err) => console.error('Erreur lors de la suppression', err)
    });
  }
}
