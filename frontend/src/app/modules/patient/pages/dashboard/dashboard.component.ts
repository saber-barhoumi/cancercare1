import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  Activity, Calendar, ChevronRight, Clock,
  FileText, Pill, Plus, Globe, BookOpen,
  TrendingUp, Stethoscope, ShieldCheck, Zap,
  Info, Sparkles, HeartPulse, Bell, MessageCircle,
  Play, Video, FileDown, ArrowRight, Star
} from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { ApiService } from '../../../../core/http/api.service';
import { AuthService } from '../../../../core/auth/auth.service';

@Component({
  selector: 'cc-patient-dashboard',
  standalone: true,
  imports: [CommonModule, LucideAngularModule, RouterLink, DatePipe],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class PatientDashboardComponent implements OnInit {
  private api = inject(ApiService);
  private auth = inject(AuthService);

  readonly user = computed(() => this.auth.currentUser());
  
  stats = signal<any>(null);
  nextAppointment = signal<any>(null);
  allResources = signal<any[]>([]);

  readonly Sparkles = Sparkles;
  readonly Zap = Zap;
  readonly Calendar = Calendar;
  readonly Clock = Clock;
  readonly Pill = Pill;
  readonly FileText = FileText;
  readonly ArrowRight = ArrowRight;
  readonly Play = Play;
  readonly Video = Video;
  readonly Star = Star;
  readonly MessageCircle = MessageCircle;

  ngOnInit(): void {
    this.loadDashboardData();
    this.loadResources();
  }

  loadDashboardData() {
    this.api.get<any>('/patients/dashboard').subscribe({
      next: (res) => {
        this.stats.set(res.stats);
        this.nextAppointment.set(res.nextAppointment);
      },
      error: () => {
        // Fallback or empty state
      }
    });
  }

  loadResources() {
    const defaults = [
      {
        _id: '1',
        category: 'Nutrition',
        type: 'video',
        title: 'Régime Anti-Cancer : Les Aliments Clés',
        description: 'Découvrez comment une alimentation équilibrée peut soutenir votre corps pendant le traitement.',
        link: 'https://www.youtube.com/watch?v=cGtQwxdCPbQ',
        thumbnail: 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=800'
      },
      {
        _id: '2',
        category: 'Sport',
        type: 'video',
        title: 'Exercices Doux à la Maison',
        description: 'Maintenez votre mobilité avec ces exercices adaptés à faible impact.',
        link: 'https://www.youtube.com/watch?v=wWTbPmGJGyw',
        thumbnail: 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=800'
      },
      {
        _id: '3',
        category: 'Bien-être',
        type: 'article',
        title: 'Gérer le Stress au Quotidien',
        description: 'Techniques de respiration et de méditation pour un esprit apaisé.',
        link: '#',
        thumbnail: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=800'
      },
      {
        _id: '4',
        category: 'Médical',
        type: 'article',
        title: 'Comprendre vos Analyses de Sang',
        description: 'Un guide simple pour décrypter les termes médicaux courants.',
        link: '#',
        thumbnail: 'https://images.unsplash.com/photo-1579154234431-152866956271?w=800'
      },
      {
        _id: '5',
        category: 'Nutrition',
        type: 'video',
        title: 'Recettes Énergisantes',
        description: 'Des plats savoureux et riches en nutriments pour garder la forme.',
        link: 'https://www.youtube.com/watch?v=SEQTAiz0R5Q',
        thumbnail: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=800'
      },
      {
        _id: '6',
        category: 'Support',
        type: 'article',
        title: 'Guide pour les Proches',
        description: 'Comment la famille peut aider au mieux pendant cette période.',
        link: '#',
        thumbnail: 'https://images.unsplash.com/photo-1516533075015-a3838414c3ca?w=800'
      }
    ];

    this.api.get<any>('/resources').subscribe({
      next: (res) => {
        const apiResources = res.resources || [];
        this.allResources.set([...defaults, ...apiResources]);
      },
      error: () => {
        this.allResources.set(defaults);
      }
    });
  }
}
