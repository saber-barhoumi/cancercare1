import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { 
  FileText, Video, BookOpen, Plus, 
  Search, Filter, MoreVertical, Trash2, 
  Eye, EyeOff, Download, ExternalLink,
  ChevronRight, ArrowUpDown, FileDown
} from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { ApiService } from '../../../../core/http/api.service';
import { ToastService } from '../../../../shared/toast/toast.service';

@Component({
  selector: 'cc-admin-resources',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  templateUrl: './resources.component.html',
  styleUrls: ['./resources.component.css']
})
export class AdminResourcesComponent implements OnInit {
  private api = inject(ApiService);
  private toast = inject(ToastService);

  readonly iconFile = FileText;
  readonly iconVideo = Video;
  readonly iconBook = BookOpen;
  readonly iconPlus = Plus;
  readonly iconSearch = Search;
  readonly iconFilter = Filter;
  readonly iconMore = MoreVertical;
  readonly iconTrash = Trash2;
  readonly iconEye = Eye;
  readonly iconEyeOff = EyeOff;
  readonly iconDownload = Download;
  readonly iconLink = ExternalLink;
  readonly iconChevron = ChevronRight;
  readonly iconSort = ArrowUpDown;
  readonly iconFileDown = FileDown;

  loading = signal(true);
  searchQuery = signal('');
  typeFilter = signal('all');
  resources = signal<any[]>([]);

  showCreateModal = signal(false);
  newResource = signal({ title: '', category: 'prevention' as string, type: 'article' as string, summary: '', content: '' });

  filteredResources = computed(() => {
    const query = this.searchQuery().toLowerCase();
    const type = this.typeFilter();
    
    return this.resources().filter(r => {
      const matchesSearch = !query || 
        r.title?.toLowerCase().includes(query) || 
        r.summary?.toLowerCase().includes(query);
      
      const matchesType = type === 'all' || r.type === type;
      
      return matchesSearch && matchesType;
    });
  });

  ngOnInit() {
    this.loadResources();
  }

  loadResources() {
    this.loading.set(true);
    this.api.get<any>('/resources').subscribe({
      next: (res) => {
        this.resources.set(res.resources || []);
        this.loading.set(false);
      },
      error: () => {
        this.toast.error('Erreur lors du chargement des ressources');
        this.loading.set(false);
      }
    });
  }

  deleteResource(id: string) {
    if (confirm('Voulez-vous vraiment supprimer cette ressource ?')) {
      this.api.delete(`/resources/${id}`).subscribe({
        next: () => {
          this.toast.success('Ressource supprimée');
          this.loadResources();
        },
        error: () => this.toast.error('Suppression impossible')
      });
    }
  }

  onSearch(query: string) {
    this.searchQuery.set(query);
  }

  onTypeFilter(type: string) {
    this.typeFilter.set(type);
  }

  resetFilters() {
    this.searchQuery.set('');
    this.typeFilter.set('all');
  }

  openCreateModal() {
    this.showCreateModal.set(true);
  }

  closeCreateModal() {
    this.showCreateModal.set(false);
    this.newResource.set({ title: '', category: 'prevention', type: 'article', summary: '', content: '' });
  }

  updateNewResource(field: string, value: string) {
    this.newResource.update(r => ({ ...r, [field]: value }));
  }

  publishResource() {
    const r = this.newResource();
    if (!r.title) {
      this.toast.error('Le titre est obligatoire');
      return;
    }
    this.api.post<any>('/resources', r).subscribe({
      next: () => {
        this.toast.success('Ressource publiée avec succès');
        this.closeCreateModal();
        this.loadResources();
      },
      error: (err) => this.toast.error(err.error?.message || 'Erreur lors de la publication')
    });
  }
}
