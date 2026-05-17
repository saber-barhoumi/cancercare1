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
  template: `
    <div class="docs-page fade-in">
      <header class="page-header">
        <div class="h-left">
          <a [routerLink]="['/doctor/patients', patientId]" class="back-link">
            <lucide-icon [img]="ChevronLeft" size="18"></lucide-icon> Profil Patient
          </a>
          <h1>Gestion Documentaire</h1>
          <p class="muted">Analyses, imageries et rapports cliniques.</p>
        </div>
        <div class="h-actions">
           <button class="btn btn-upload" (click)="fileInput.click()">
             <lucide-icon [img]="FilePlus" size="18"></lucide-icon> Téléverser un document
           </button>
           <input type="file" #fileInput (change)="onUpload($event)" hidden />
        </div>
      </header>

      <!-- FILTER BOX -->
      <div class="filter-bar glass mb-4">
        <div class="search-wrap">
          <lucide-icon [img]="Search" size="18"></lucide-icon>
          <input type="text" [(ngModel)]="searchQuery" placeholder="Filtrer les documents...">
        </div>
        <div class="type-filters">
           <button class="t-btn active">Tous</button>
           <button class="t-btn">Analyses</button>
           <button class="t-btn">Imagerie</button>
        </div>
      </div>

      <!-- DOCS LIST -->
      <div class="docs-list">
        @if (loading()) {
          <div class="loader-state">Synchronisation des documents sécurisés...</div>
        } @else {
          <div class="docs-grid">
            @for (doc of filteredDocs(); track doc._id) {
              <article class="doc-card glass">
                <div class="doc-icon-wrap" [class]="doc.documentType">
                   <lucide-icon [img]="FileText" size="28"></lucide-icon>
                </div>
                <div class="doc-meta">
                  <h3>{{ doc.originalName || doc.title }}</h3>
                  <div class="tags">
                    <span class="tag-type">{{ doc.documentType }}</span>
                    <span class="tag-date">{{ doc.createdAt | date:'dd/MM/yyyy' }}</span>
                  </div>
                </div>
                <div class="doc-actions">
                   <a [href]="doc.fileUrl" target="_blank" class="act-btn" title="Visualiser"><lucide-icon [img]="Eye" size="18"></lucide-icon></a>
                   <button class="act-btn delete" (click)="deleteDoc(doc._id)" title="Supprimer"><lucide-icon [img]="Trash2" size="18"></lucide-icon></button>
                </div>
              </article>
            } @empty {
              <div class="empty-state glass">
                 <lucide-icon [img]="AlertCircle" size="48"></lucide-icon>
                 <p>Aucun document trouvé pour ce patient.</p>
              </div>
            }
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    .docs-page { padding: 40px; max-width: 1200px; margin: 0 auto; }
    .page-header { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 40px; }
    .back-link { display: flex; align-items: center; gap: 8px; color: var(--muted); text-decoration: none; font-weight: 700; margin-bottom: 8px; }
    h1 { margin: 0; font-size: 2rem; color: var(--text); }
    
    .glass { background: var(--surface); border: 1px solid var(--line); border-radius: 24px; box-shadow: var(--shadow-sm); }
    .mb-4 { margin-bottom: 24px; }
    
    .filter-bar { display: flex; justify-content: space-between; padding: 12px 24px; align-items: center; }
    .search-wrap { display: flex; align-items: center; gap: 12px; flex: 1; }
    .search-wrap input { border: none; background: transparent; color: var(--text); outline: none; width: 100%; font-size: 0.95rem; }
    .type-filters { display: flex; gap: 10px; }
    .t-btn { padding: 8px 16px; border-radius: 12px; border: 1px solid var(--line); background: var(--bg); color: var(--muted); font-weight: 600; cursor: pointer; transition: 0.2s; }
    .t-btn.active { background: var(--primary); color: white; border-color: var(--primary); }
    
    .docs-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 20px; }
    .doc-card { padding: 20px; display: flex; align-items: center; gap: 16px; transition: 0.3s; }
    .doc-card:hover { transform: translateY(-4px); box-shadow: var(--shadow-md); }
    
    .doc-icon-wrap { width: 56px; height: 56px; border-radius: 16px; display: flex; align-items: center; justify-content: center; background: #eff6ff; color: #2563eb; }
    .doc-icon-wrap.analysis { background: #fdf2f8; color: #db2777; }
    .doc-icon-wrap.imaging { background: #f0fdf4; color: #16a34a; }
    
    .doc-meta { flex: 1; min-width: 0; }
    .doc-meta h3 { font-size: 1rem; margin: 0 0 6px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .tags { display: flex; gap: 10px; align-items: center; }
    .tag-type { font-size: 0.7rem; font-weight: 800; text-transform: uppercase; color: var(--muted); background: var(--bg); padding: 2px 8px; border-radius: 6px; }
    .tag-date { font-size: 0.75rem; color: var(--muted); font-weight: 600; }
    
    .doc-actions { display: flex; gap: 8px; }
    .act-btn { width: 36px; height: 36px; border-radius: 10px; border: 1px solid var(--line); background: var(--bg); color: var(--muted); display: flex; align-items: center; justify-content: center; cursor: pointer; transition: 0.2s; }
    .act-btn:hover { color: var(--primary); border-color: var(--primary); }
    .act-btn.delete:hover { color: #ef4444; border-color: #ef4444; }
    
    .btn-upload { background: var(--primary); color: white; border: none; padding: 12px 24px; border-radius: 12px; font-weight: 700; cursor: pointer; display: flex; align-items: center; gap: 10px; }
    .empty-state { grid-column: 1 / -1; padding: 80px; text-align: center; display: flex; flex-direction: column; align-items: center; gap: 16px; color: var(--muted); }
    
    .fade-in { animation: fadeIn 0.4s ease-out; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
  `]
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
    formData.append('patientId', this.patientId);
    formData.append('documentType', 'analysis'); // default

    this.api.post('/doctors/documents', formData).subscribe({
      next: () => {
        this.toast.success('Document téléversé');
        this.load();
      },
      error: () => this.toast.error('Erreur lors du téléversement')
    });
  }

  deleteDoc(id: string) {
    if (confirm('Supprimer ce document ?')) {
       this.api.delete(`/doctors/documents/${id}`).subscribe(() => {
         this.toast.info('Document supprimé');
         this.load();
       });
    }
  }
}
