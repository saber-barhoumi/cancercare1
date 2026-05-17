import { CommonModule } from '@angular/common';
import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { 
  Search, Play, Video, 
  BookOpen, Heart, ChevronRight,
  Info, Filter, Clock
} from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { ApiService } from '../../../core/api.service';

@Component({
  selector: 'cc-patient-resources',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  templateUrl: './resources.page.html',
  styleUrls: ['./resources.page.css']
})
export class PatientResourcesPage implements OnInit {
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
      { _id: '6', type: 'article', category: 'Nutrition', title: 'Recettes anti-nausées', description: '15 recettes faciles à digérer pour lutter contre les nausées liées au traitement.', link: 'https://example.com/recettes', thumbnail: 'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&q=80&w=800', views: 1680 },
      { _id: '7', type: 'video', category: 'Traitement', title: 'Immunothérapie : nouvelle approche', description: 'Comprendre l\'immunothérapie, ses avantages et son fonctionnement dans le traitement du cancer.', link: 'https://www.youtube.com/watch?v=example4', thumbnail: 'https://images.unsplash.com/photo-1532938911079-1b06ac7ceec7?auto=format&fit=crop&q=80&w=800', views: 3200 },
      { _id: '8', type: 'article', category: 'Psychologie', title: 'Soutien familial et communication', description: 'Comment parler de votre maladie avec vos proches et maintenir des relations saines.', link: 'https://example.com/famille', thumbnail: 'https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&q=80&w=800', views: 950 },
      { _id: '9', type: 'video', category: 'Lifestyle', title: 'Méditation et pleine conscience', description: 'Séances guidées de méditation pour réduire le stress et améliorer votre bien-être.', link: 'https://www.youtube.com/watch?v=example5', thumbnail: 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&q=80&w=800', views: 1890 },
      { _id: '10', type: 'article', category: 'Traitement', title: 'Effets secondaires : comment les gérer', description: 'Guide pratique pour anticiper et gérer les effets secondaires des traitements.', link: 'https://example.com/effets', thumbnail: 'https://images.unsplash.com/photo-1584820927498-cfe5211fd8bf?auto=format&fit=crop&q=80&w=800', views: 2340 },
      { _id: '11', type: 'video', category: 'Nutrition', title: 'Compléments alimentaires : vrai ou faux', description: 'Démêlez le vrai du faux sur les compléments alimentaires pendant le traitement.', link: 'https://www.youtube.com/watch?v=example6', thumbnail: 'https://images.unsplash.com/photo-1505751172876-fa1923c5c528?auto=format&fit=crop&q=80&w=800', views: 1120 },
      { _id: '12', type: 'article', category: 'Psychologie', title: 'Retrouver l\'estime de soi', description: 'Conseils pour préserver et reconstruire votre estime de soi pendant et après le traitement.', link: 'https://example.com/estime', thumbnail: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=800', views: 670 },
      { _id: '13', type: 'video', category: 'Lifestyle', title: 'Yoga thérapeutique', description: 'Postures de yoga douces spécialement conçues pour les patients en traitement.', link: 'https://www.youtube.com/watch?v=example7', thumbnail: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&q=80&w=800', views: 1560 },
      { _id: '14', type: 'article', category: 'Traitement', title: 'Chirurgie oncologique : préparation', description: 'Comment se préparer physiquement et mentalement à une intervention chirurgicale.', link: 'https://example.com/chirurgie', thumbnail: 'https://images.unsplash.com/photo-1551190822-a9333d879b1f?auto=format&fit=crop&q=80&w=800', views: 890 },
      { _id: '15', type: 'video', category: 'Nutrition', title: 'Hydratation et cancer', description: 'L\'importance de l\'hydratation et comment maintenir un bon équilibre hydrique.', link: 'https://www.youtube.com/watch?v=example8', thumbnail: 'https://images.unsplash.com/photo-1548839140-29a749e1cf4d?auto=format&fit=crop&q=80&w=800', views: 720 },
      { _id: '16', type: 'article', category: 'Psychologie', title: 'Groupes de soutien : pourquoi participer', description: 'Les bienfaits des groupes de soutien et comment trouver celui qui vous convient.', link: 'https://example.com/groupes', thumbnail: 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&q=80&w=800', views: 1340 },
      { _id: '17', type: 'video', category: 'Lifestyle', title: 'Sommeil réparateur', description: 'Techniques pour améliorer la qualité de votre sommeil pendant le traitement.', link: 'https://www.youtube.com/watch?v=example9', thumbnail: 'https://images.unsplash.com/photo-1541781774459-bb2af2f05b55?auto=format&fit=crop&q=80&w=800', views: 980 },
      { _id: '18', type: 'article', category: 'Traitement', title: 'Thérapies ciblées : innovation', description: 'Découvrez les thérapies ciblées, une approche personnalisée du traitement du cancer.', link: 'https://example.com/ciblees', thumbnail: 'https://images.unsplash.com/photo-1582719471384-894fbb16e074?auto=format&fit=crop&q=80&w=800', views: 2890 },
      { _id: '19', type: 'video', category: 'Nutrition', title: 'Superaliments anti-cancer', description: 'Les aliments à privilégier pour renforcer votre système immunitaire naturellement.', link: 'https://www.youtube.com/watch?v=example10', thumbnail: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&q=80&w=800', views: 3450 },
      { _id: '20', type: 'article', category: 'Psychologie', title: 'Après le cancer : la rémission', description: 'Vivre après le cancer, gérer la peur de la récidive et retrouver une vie normale.', link: 'https://example.com/remission', thumbnail: 'https://images.unsplash.com/photo-1516302752625-fcc3c50ae61f?auto=format&fit=crop&q=80&w=800', views: 1780 },
      { _id: '21', type: 'video', category: 'Lifestyle', title: 'Retour au travail progressif', description: 'Conseils pour reprendre votre activité professionnelle en douceur après le traitement.', link: 'https://www.youtube.com/watch?v=example11', thumbnail: 'https://images.unsplash.com/photo-1497032628192-86f99bcd76bc?auto=format&fit=crop&q=80&w=800', views: 1120 },
      { _id: '22', type: 'article', category: 'Traitement', title: 'Essais cliniques : participer ou non', description: 'Tout savoir sur les essais cliniques, leurs avantages et comment y participer.', link: 'https://example.com/essais', thumbnail: 'https://images.unsplash.com/photo-1582560475093-ba66accbc424?auto=format&fit=crop&q=80&w=800', views: 1560 },
      { _id: '23', type: 'video', category: 'Nutrition', title: 'Jeûne intermittent et cancer', description: 'Le jeûne intermittent peut-il aider pendant le traitement ? Réponses d\'experts.', link: 'https://www.youtube.com/watch?v=example12', thumbnail: 'https://images.unsplash.com/photo-1495195134817-aeb325a55b65?auto=format&fit=crop&q=80&w=800', views: 2670 },
      { _id: '24', type: 'article', category: 'Psychologie', title: 'Sexualité et cancer', description: 'Maintenir une vie intime épanouie malgré la maladie et les traitements.', link: 'https://example.com/sexualite', thumbnail: 'https://images.unsplash.com/photo-1518199266791-5375a83190b7?auto=format&fit=crop&q=80&w=800', views: 890 }
    ];
    
    this.resources.update(existing => [...existing, ...defaultResources]);
  }

  loadResources() {
    this.api.get<any>('/resources').subscribe((res: any) => {
      this.resources.set(res.resources || []);
    });
  }

  onSearch(event: any) {
    this.searchQuery.set(event.target.value);
  }
}
