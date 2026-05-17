import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { PlayCircle } from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';

@Component({
  selector: 'cc-resources',
  standalone: true,
  imports: [FormsModule, LucideAngularModule],
  templateUrl: './resources.component.html',
  styleUrls: ['./resources.component.css']
})
export class ResourcesComponent implements OnInit {
  q = '';
  resources = signal<any[]>([]);
  activeCategory = signal('all');
  readonly PlayCircle = PlayCircle;

  educationalVideos = [
    { title: 'Comprendre la Chimiothérapie', description: 'Tout ce que vous devez savoir sur la chimio', duration: '12:45', thumbnail: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=600&q=80' },
    { title: 'Radiothérapie Expliquée', description: 'Le processus de radiothérapie étape par étape', duration: '15:20', thumbnail: 'https://images.unsplash.com/photo-1631217868264-e5b90bb7e133?auto=format&fit=crop&w=600&q=80' },
    { title: 'Immunothérapie Moderne', description: 'Les nouvelles approches de traitement', duration: '18:30', thumbnail: 'https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=600&q=80' },
    { title: 'Gestion des Effets Secondaires', description: 'Conseils pratiques pour mieux vivre le traitement', duration: '10:15', thumbnail: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=600&q=80' },
    { title: 'Nutrition Pendant le Cancer', description: 'Alimentation adaptée pour renforcer votre corps', duration: '14:50', thumbnail: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=600&q=80' },
    { title: 'Exercices Physiques Adaptés', description: 'Rester actif pendant et après le traitement', duration: '16:40', thumbnail: 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?auto=format&fit=crop&w=600&q=80' },
    { title: 'Yoga et Cancer', description: 'Pratiques douces pour le bien-être', duration: '20:15', thumbnail: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=600&q=80' },
    { title: 'Méditation Guidée', description: 'Techniques de relaxation profonde', duration: '25:00', thumbnail: 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=600&q=80' },
    { title: 'Sommeil et Récupération', description: 'Améliorer la qualité de votre sommeil', duration: '13:30', thumbnail: 'https://images.unsplash.com/photo-1541781774459-bb2af2f05b55?auto=format&fit=crop&w=600&q=80' }
  ];

  practicalGuides = [
    { title: 'Guide Complet de la Chimiothérapie', description: 'Tout savoir sur les protocoles, effets secondaires et conseils pratiques', category: 'Traitement', image: 'https://images.unsplash.com/photo-1631217868264-e5b90bb7e133?auto=format&fit=crop&w=600&q=80' },
    { title: 'Préparer Votre Première Séance', description: 'Checklist et conseils pour aborder sereinement votre premier rendez-vous', category: 'Préparation', image: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=600&q=80' },
    { title: 'Comprendre Vos Analyses Médicales', description: 'Décryptage des termes médicaux et résultats d\'analyses', category: 'Éducation', image: 'https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=600&q=80' },
    { title: 'Droits et Aides Financières', description: 'Toutes les aides disponibles pour les patients atteints de cancer', category: 'Administratif', image: 'https://images.unsplash.com/photo-1450101499163-c8848c66ca85?auto=format&fit=crop&w=600&q=80' }
  ];

  nutritionResources = [
    { title: 'Alimentation Anti-Cancer', description: 'Les aliments qui renforcent votre système immunitaire', image: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=600&q=80', tips: ['Fruits et légumes colorés', 'Protéines maigres', 'Grains entiers', 'Hydratation régulière'] },
    { title: 'Recettes Faciles et Nutritives', description: 'Des plats simples adaptés pendant le traitement', image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80', tips: ['Soupes réconfortantes', 'Smoothies énergétiques', 'Collations saines', 'Repas équilibrés'] },
    { title: 'Gérer les Nausées', description: 'Conseils alimentaires pour réduire les nausées', image: 'https://images.unsplash.com/photo-1505576399279-565b52d4ac71?auto=format&fit=crop&w=600&q=80', tips: ['Gingembre frais', 'Petits repas fréquents', 'Aliments froids', 'Éviter les odeurs fortes'] },
    { title: 'Suppléments Nutritionnels', description: 'Vitamines et minéraux essentiels', image: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=600&q=80', tips: ['Vitamine D', 'Oméga-3', 'Probiotiques', 'Antioxydants'] },
    { title: 'Hydratation Optimale', description: 'L’importance de bien s’hydrater', image: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=600&q=80', tips: ['2 litres d’eau par jour', 'Tisanes sans caféine', 'Eau de coco', 'Éviter l’alcool'] }
  ];

  regimesResources = [
    { 
      title: 'Régime Méditerranéen', 
      icon: '🍅',
      color: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      description: 'Riche en fruits, légumes, poissons et huile d’olive, ce régime est reconnu pour ses bienfaits anti-inflammatoires.',
      benefits: ['Réduit l’inflammation', 'Protège le cœur', 'Renforce l’immunité', 'Favorise la longévité'],
      foods: ['🥑 Avocat', '🍅 Tomates', '🥦 Ail', '🐟 Poisson gras', '🫒 Huile d’olive', '🍇 Raisins']
    },
    { 
      title: 'Régime Anti-Inflammatoire', 
      icon: '🥦',
      color: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
      description: 'Conçu pour réduire l’inflammation chronique et soutenir le système immunitaire.',
      benefits: ['Réduit la douleur', 'Améliore l’énergie', 'Soutient la guérison', 'Optimise la digestion'],
      foods: ['🥦 Curcuma', '🫑 Gingembre', '🥦 Baies', '🥬 Brocoli', '🌰 Thé vert', '🥜 Noix']
    },
    { 
      title: 'Régime Cétogène Adapté', 
      icon: '🥑',
      color: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
      description: 'Faible en glucides, riche en graisses saines. Peut aider à affamer les cellules cancéreuses.',
      benefits: ['Stabilise la glycémie', 'Augmente l’énergie', 'Réduit l’inflammation', 'Favorise la cétose'],
      foods: ['🥑 Avocat', '🥚 Œufs', '🧀 Fromage', '🥩 Viandes', '🥜 Noix', '🫒 Huiles saines']
    },
    { 
      title: 'Régime Riche en Protéines', 
      icon: '🍗',
      color: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
      description: 'Essentiel pour maintenir la masse musculaire et favoriser la récupération.',
      benefits: ['Préserve les muscles', 'Accélère la guérison', 'Renforce l’immunité', 'Augmente la satiété'],
      foods: ['🍗 Poulet', '🐟 Saumon', '🥚 Œufs', '🥛 Tofu', '🥜 Amandes', '🥛 Légumineuses']
    },
    { 
      title: 'Régime Alcalin', 
      icon: '🥦',
      color: 'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)',
      description: 'Favorise un pH équilibré dans le corps pour optimiser la santé cellulaire.',
      benefits: ['Équilibre le pH', 'Détoxifie l’organisme', 'Augmente l’énergie', 'Améliore la digestion'],
      foods: ['🥬 Légumes verts', '🍋 Citron', '🥒 Concombre', '🥕 Carottes', '🍉 Pastèque', '🥑 Avocat']
    },
    { 
      title: 'Régime Sans Gluten', 
      icon: '🌾',
      color: 'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)',
      description: 'Réduit l’inflammation intestinale et améliore la digestion.',
      benefits: ['Réduit les ballonnements', 'Améliore l’énergie', 'Favorise la digestion', 'Réduit l’inflammation'],
      foods: ['🍚 Riz', '🥔 Quinoa', '🥔 Patates douces', '🍌 Bananes', '🥚 Œufs', '🥦 Légumes']
    }
  ];

  psychologyResources = [
    { icon: '🧘', title: 'Méditation Guidée', description: 'Techniques de relaxation pour réduire le stress et l\'anxiété' },
    { icon: '💬', title: 'Groupes de Soutien', description: 'Rejoignez une communauté de patients pour partager votre expérience' },
    { icon: '📝', title: 'Journal Thérapeutique', description: 'Exprimez vos émotions à travers l\'écriture' },
    { icon: '🎨', title: 'Art-Thérapie', description: 'Utilisez la créativité pour gérer vos émotions' }
  ];

  testimonials = [
    { name: 'Marie L.', quote: 'Grâce aux ressources de CancerCare, j\'ai pu mieux comprendre mon traitement et me sentir moins seule.', status: '✅ En rémission', photo: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=200&q=80' },
    { name: 'Ahmed K.', quote: 'Les vidéos éducatives m\'ont aidé à préparer mes séances de chimio. Je me sens plus confiant.', status: '💪 En traitement', photo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80' },
    { name: 'Sophie D.', quote: 'Les conseils nutritionnels ont vraiment fait la différence dans ma récupération.', status: '🌟 Guérie', photo: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=200&q=80' },
    { name: 'Jean-Pierre M.', quote: 'Le soutien psychologique et les groupes de parole m’ont aidé à traverser les moments difficiles.', status: '✅ En rémission', photo: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80' },
    { name: 'Fatima B.', quote: 'Les exercices adaptés m’ont permis de garder ma force pendant le traitement.', status: '💪 En traitement', photo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80' }
  ];

  motivationalQuotes = [
    { text: 'La force ne vient pas de ce que vous pouvez faire. Elle vient de surmonter ce que vous pensiez ne pas pouvoir faire.', author: 'Rikki Rogers' },
    { text: 'Chaque jour est une nouvelle chance de devenir plus fort.', author: 'Anonyme' },
    { text: 'Le courage n’est pas l’absence de peur, mais la capacité de la vaincre.', author: 'Nelson Mandela' },
    { text: 'Vous êtes plus courageux que vous ne le croyez, plus fort que vous ne le semblez.', author: 'A.A. Milne' },
    { text: 'La guérison est un voyage, pas une destination.', author: 'Anonyme' },
    { text: 'Votre attitude détermine votre direction.', author: 'Anonyme' },
    { text: 'Les défis sont ce qui rend la vie intéressante. Les surmonter est ce qui lui donne un sens.', author: 'Joshua J. Marine' },
    { text: 'Croyez en vous et tout devient possible.', author: 'Anonyme' }
  ];

  successStories = [
    { 
      name: 'Claire, 45 ans', 
      badge: '🌟 3 ans sans cancer',
      story: 'Après 18 mois de traitement intensif, j’ai retrouvé ma vie. Le sport et une alimentation saine ont été mes meilleurs alliés.',
      duration: '18 mois de traitement',
      treatment: 'Chimio + Radio',
      image: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=80'
    },
    { 
      name: 'Marc, 52 ans', 
      badge: '💪 En rémission',
      story: 'La méditation et le soutien de ma famille m’ont aidé à rester positif. Aujourd’hui, je profite de chaque instant.',
      duration: '12 mois de traitement',
      treatment: 'Immunothérapie',
      image: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=400&q=80'
    },
    { 
      name: 'Nadia, 38 ans', 
      badge: '✅ Guérie',
      story: 'Le cancer m’a appris à apprécier les petites choses. Je suis maintenant coach en nutrition pour aider d’autres patients.',
      duration: '24 mois de traitement',
      treatment: 'Chirurgie + Chimio',
      image: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=400&q=80'
    }
  ];

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    const query = this.q ? `?q=${encodeURIComponent(this.q)}` : '';
    this.api.get<any>(`/resources${query}`).subscribe((data) => this.resources.set(data.resources || []));
  }
}
