import { CommonModule } from '@angular/common';
import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { 
  Plus, Search, Video, 
  FileText, Edit2, Trash2, 
  X, Filter, Play, 
  BookOpen, ChevronRight
} from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { ApiService } from '../../../core/api.service';
import { ToastService } from '../../../shared/toast/toast.service';

@Component({
  selector: 'cc-admin-resources',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, LucideAngularModule],
  templateUrl: './resources.page.html',
  styleUrls: ['./resources.page.css']
})
export class AdminResourcesPage implements OnInit {
  private api = inject(ApiService);
  private fb = inject(FormBuilder);
  private toast = inject(ToastService);

  readonly iconPlus = Plus;
  readonly iconSearch = Search;
  readonly iconVideo = Video;
  readonly iconFileText = FileText;
  readonly iconEdit2 = Edit2;
  readonly iconTrash2 = Trash2;
  readonly iconX = X;
  readonly iconFilter = Filter;
  readonly iconPlay = Play;
  readonly iconBookOpen = BookOpen;
  readonly iconChevronRight = ChevronRight;

  resources = signal<any[]>([]);
  searchQuery = signal('');
  showModal = signal(false);
  selectedRes = signal<any>(null);
  loading = signal(false);

  resForm = this.fb.group({
    title: ['', Validators.required],
    category: ['Traitement', Validators.required],
    type: ['article', Validators.required],
    link: ['', Validators.required],
    description: ['']
  });

  isEdit = computed(() => !!this.selectedRes());

  filteredResources = computed(() => {
    return this.resources().filter(r => 
      r.title.toLowerCase().includes(this.searchQuery().toLowerCase()) ||
      r.category.toLowerCase().includes(this.searchQuery().toLowerCase())
    );
  });

  ngOnInit() {
    this.loadResources();
  }

  loadResources() {
    this.api.get<any>('/resources').subscribe((res: any) => {
      this.resources.set(res.resources || []);
    });
  }

  onSearch(event: any) {
    this.searchQuery.set(event.target.value);
  }

  openResModal(res?: any) {
    this.selectedRes.set(res || null);
    if (res) {
      this.resForm.patchValue(res);
    } else {
      this.resForm.reset({ category: 'Traitement', type: 'article' });
    }
    this.showModal.set(true);
  }

  saveResource() {
    if (this.resForm.invalid) return;
    this.loading.set(true);

    const obs = this.isEdit()
      ? this.api.patch<any>(`/resources/${this.selectedRes()._id}`, this.resForm.value)
      : this.api.post<any>('/resources', this.resForm.value);

    obs.subscribe({
      next: () => {
        this.toast.success('Ressource enregistrée');
        this.showModal.set(false);
        this.loadResources();
      },
      error: () => this.toast.error('Erreur lors de l\'enregistrement'),
      complete: () => this.loading.set(false)
    });
  }

  deleteResource(id: string) {
    if (confirm('Supprimer cette ressource ?')) {
      this.api.delete<any>(`/resources/${id}`).subscribe({
        next: () => {
          this.toast.info('Ressource supprimée');
          this.loadResources();
        }
      });
    }
  }
}
