import { CommonModule } from '@angular/common';
import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { 
  Search, Play, Video, 
  BookOpen, Heart, ChevronRight,
  Info, Filter, Clock
} from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { ApiService } from '../../../../core/http/api.service';

@Component({
  selector: 'cc-patient-resources',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  templateUrl: './resources.component.html',
  styleUrls: ['./resources.component.css']
})
export class PatientResourcesComponent implements OnInit {
  private api = inject(ApiService);

  readonly Search = Search;
  readonly Play = Play;
  readonly Video = Video;
  readonly BookOpen = BookOpen;
  readonly Heart = Heart;
  readonly ChevronRight = ChevronRight;

  resources = signal<any[]>([]);
  searchQuery = signal('');
  selectedCategory = signal('Tout');

  categories = ['Tout', 'Traitement', 'Nutrition', 'Psychologie', 'Lifestyle'];

  filteredResources = computed(() => {
    return this.resources().filter(r => {
      const matchesSearch = r.title.toLowerCase().includes(this.searchQuery().toLowerCase()) ||
                            r.description.toLowerCase().includes(this.searchQuery().toLowerCase());
      const matchesCat = this.selectedCategory() === 'Tout' || r.category === this.selectedCategory();
      return matchesSearch && matchesCat;
    });
  });

  ngOnInit() {
    this.loadResources();
    this.loadDefaultResources();
  }

  loadDefaultResources() {
    const defaultResources = [
      { _id: '1', type: 'video', category: 'Traitement', title: 'Comprendre la chimiothérapie', description: 'Tout ce que vous devez savoir sur la chimiothérapie : effets, durée, et conseils pratiques.', link: 'https://www.youtube.com/watch?v=example1', thumbnail: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&q=80&w=800', views: 1250 },
      { _id: '2', type: 'article', category: 'Nutrition', title: 'Alimentation pendant le traitement', description: 'Guide complet pour maintenir une bonne nutrition pendant votre traitement contre le cancer.', link: 'https://example.com/nutrition', thumbnail: 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?auto=format&fit=crop&q=80&w=800', views: 890 },
      { _id: '3', type: 'video', category: 'Psychologie', title: 'Gérer le stress et l\'anxiété', description: 'Techniques de relaxation et conseils psychologiques pour mieux vivre votre parcours.', link: 'https://www.youtube.com/watch?v=example2', thumbnail: 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&q=80&w=800', views: 2100 },
      { _id: '4', type: 'article', category: 'Traitement', title: 'La radiothérapie expliquée', description: 'Découvrez comment fonctionne la radiothérapie et à quoi vous attendre pendant les séances.', link: 'https://example.com/radiotherapie', thumbnail: 'https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&q=80&w=800', views: 1450 },
      { _id: '5', type: 'video', category: 'Lifestyle', title: 'Activité physique adaptée', description: 'Exercices doux et adaptés pour maintenir votre forme physique pendant le traitement.', link: 'https://www.youtube.com/watch?v=example3', thumbnail: 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?auto=format&fit=crop&q=80&w=800', views: 780 },
      { _id: '6', type: 'article', category: 'Nutrition', title: 'Recettes anti-nausées', description: '15 recettes faciles à digérer pour lutter contre les nausées liées au traitement.', link: 'https://example.com/recettes', thumbnail: 'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&q=80&w=800', views: 1680 }
    ];
    this.resources.set(defaultResources);
  }

  loadResources() {
    this.api.get<any>('/patients/resources').subscribe((res: any) => {
      if (res.resources?.length) {
        this.resources.set(res.resources);
      }
    });
  }

  onSearch(event: any) {
    this.searchQuery.set(event.target.value);
  }
}
