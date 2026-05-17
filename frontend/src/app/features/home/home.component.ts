import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { 
  Sparkles, Stethoscope, Activity, HeartPulse, 
  Calendar, Phone, User, Clock, CheckCircle2,
  Play, ArrowRight, ShieldCheck, Zap, Brain, BookOpen,
  ChevronRight, Facebook, Twitter, Instagram, Linkedin
} from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';

@Component({
  selector: 'cc-home',
  standalone: true,
  imports: [CommonModule, RouterModule, LucideAngularModule],

  templateUrl: './home.component.html',

  styleUrls: ['./home.component.css']
})
export class HomeComponent implements OnInit {
  Sparkles = Sparkles;
  ShieldCheck = ShieldCheck;
  HeartPulse = HeartPulse;
  User = User;
  Phone = Phone;
  Calendar = Calendar;
  Clock = Clock;
  Activity = Activity;
  Brain = Brain;
  BookOpen = BookOpen;
  Zap = Zap;
  CheckCircle2 = CheckCircle2;
  ChevronRight = ChevronRight;
  ArrowRight = ArrowRight;
  Facebook = Facebook;
  Twitter = Twitter;
  Instagram = Instagram;
  Linkedin = Linkedin;
  Stethoscope = Stethoscope;

  servicesList = [
    {
      title: 'Analyse par IA',
      desc: 'Détection précoce et diagnostic assisté par nos modèles d\'intelligence artificielle de pointe, formés sur des milliers d\'images médicales.',
      icon: Brain,
      image: 'https://images.unsplash.com/photo-1576086213369-97a306d36557?w=400&auto=format&fit=crop'
    },
    {
      title: 'Consultations Experts',
      desc: 'Accès direct aux meilleurs oncologues pour des avis spécialisés, un suivi rigoureux et des plans de traitement personnalisés.',
      icon: Stethoscope,
      image: 'https://images.unsplash.com/photo-1581056771107-24ca5f033842?w=400&auto=format&fit=crop'
    },
    {
      title: 'Suivi Psychologique',
      desc: 'Un accompagnement émotionnel constant pour vous et vos proches tout au long du parcours, avec des experts en psycho-oncologie.',
      icon: HeartPulse,
      image: 'https://images.unsplash.com/photo-1527137342181-19aab11a8ee8?w=400&auto=format&fit=crop'
    },
    {
      title: 'Plans Nutritionnels',
      desc: 'Des régimes adaptés pour soutenir votre corps pendant les traitements, conçus par des diététiciens spécialisés en nutrition oncologique.',
      icon: Activity,
      image: 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=400&auto=format&fit=crop'
    },
    {
      title: 'Urgence & Support',
      desc: 'Une ligne d\'assistance dédiée et un système d\'alerte intelligente en cas de symptômes graves détectés par notre chatbot.',
      icon: Zap,
      image: 'https://images.unsplash.com/photo-1516549655169-df83a0774514?w=400&auto=format&fit=crop'
    },
    {
      title: 'Dossier Sécurisé',
      desc: 'Tous vos rapports, imageries et ordonnances centralisés dans un espace hautement sécurisé et accessible en un clic.',
      icon: ShieldCheck,
      image: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=400&auto=format&fit=crop'
    }
  ];

  ngOnInit() {
    window.scrollTo(0, 0);
  }
}
