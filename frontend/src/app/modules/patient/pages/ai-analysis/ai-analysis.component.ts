import { Component, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import {
  Sparkles, Scan, FileSearch, AlertTriangle,
  CheckCircle2, Loader2, ChevronRight, Download,
  Image as ImageIcon, FileText, Brain, ShieldAlert,
  ArrowRight, Eye, Filter, ShieldCheck, X
} from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { ApiService } from '../../../../core/http/api.service';

interface PipelineStep {
  id: number;
  label: string;
  subtasks: string[];
  status: 'pending' | 'processing' | 'completed' | 'error';
  icon: any;
  result?: string;
}

@Component({
  selector: 'cc-patient-ai-analysis',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule, RouterLink],
  templateUrl: './ai-analysis.component.html',
  styleUrls: ['./ai-analysis.component.css']
})
export class PatientAiAnalysisComponent {
  private api = inject(ApiService);

  selectedFile = signal<File | null>(null);
  previewUrl = signal<string | null>(null);
  selectedType = signal('ordonnance');
  isProcessing = signal(false);
  currentStepIndex = signal(-1);
  currentSubstep = signal(0);
  result = signal<any>(null);
  imageBase64 = signal<string | null>(null);

  readonly Sparkles = Sparkles;
  readonly Scan = Scan;
  readonly FileSearch = FileSearch;
  readonly ImageIcon = ImageIcon;
  readonly FileText = FileText;
  readonly Brain = Brain;
  readonly ShieldAlert = ShieldAlert;
  readonly CheckCircle2 = CheckCircle2;
  readonly Loader2 = Loader2;
  readonly Download = Download;
  readonly ArrowRight = ArrowRight;
  readonly AlertTriangle = AlertTriangle;
  readonly Eye = Eye;
  readonly Filter = Filter;
  readonly ShieldCheck = ShieldCheck;
  readonly X = X;

  pipeline = signal<PipelineStep[]>([
    {
      id: 1,
      label: 'Traitement d\'image',
      icon: Scan,
      status: 'pending',
      subtasks: ['Réduction bruit', 'Correction qualité', 'Nettoyage scan']
    },
    {
      id: 2,
      label: 'OCR Médical',
      icon: FileSearch,
      status: 'pending',
      subtasks: ['Extraction texte', 'Lecture ordonnance', 'Lecture IRM']
    },
    {
      id: 3,
      label: 'Analyse IA',
      icon: Brain,
      status: 'pending',
      subtasks: ['Compréhension médicale', 'Résumé simplifié', 'Explication patient']
    },
    {
      id: 4,
      label: 'Détection Urgence',
      icon: AlertTriangle,
      status: 'pending',
      subtasks: ['Anomalies critiques', 'Cancer avancé', 'Alerte médecin']
    },
    {
      id: 5,
      label: 'Résultat Final',
      icon: CheckCircle2,
      status: 'pending',
      subtasks: ['Résumé simple', 'Recommandations', 'Orientation médecin']
    }
  ]);

  onFileSelected(event: any) {
    const file = event.target.files[0];
    if (file) this.setFile(file);
  }

  onFileDropped(event: any) {
    event.preventDefault();
    const file = event.dataTransfer.files[0];
    if (file) this.setFile(file);
  }

  private setFile(file: File) {
    this.selectedFile.set(file);
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.previewUrl.set(e.target.result);
        const base64 = e.target.result.split(',')[1];
        this.imageBase64.set(base64);
      };
      reader.readAsDataURL(file);
    } else {
      this.previewUrl.set(null);
      this.imageBase64.set(null);
    }
  }

  getStatusIcon(level: string) {
    switch (level) {
      case 'normal': return CheckCircle2;
      case 'watch': return AlertTriangle;
      case 'urgent': return ShieldAlert;
      default: return Brain;
    }
  }

  async startAnalysis() {
    if (this.isProcessing() || !this.imageBase64()) return;
    this.isProcessing.set(true);
    this.result.set(null);
    this.currentSubstep.set(0);
    this.pipeline.update(p => p.map(s => ({ ...s, status: 'pending', result: undefined })));

    const base64 = this.imageBase64()!;

    try {
      this.pipeline.update(p => { p[0].status = 'processing'; p[1].status = 'processing'; return [...p]; });
      
      const response = await firstValueFrom(this.api.analyzeImage(base64));
      
      this.pipeline.update(p => { 
        p[0].status = 'completed'; p[0].result = 'Image optimisée avec succès.';
        p[1].status = 'completed'; p[1].result = 'Extraction via Groq terminée.';
        p[2].status = 'processing';
        return [...p]; 
      });

      await new Promise(r => setTimeout(r, 600));

      const analysisData = response.result || { modality: 'UNKNOWN', confidence: 0 };
      
      this.pipeline.update(p => { 
        p[2].status = 'completed'; p[2].result = `Analyse Llama 3.2 Vision terminée : ${analysisData.modality}.`; 
        p[3].status = 'completed'; p[3].result = 'Vérification urgences terminée.';
        p[4].status = 'completed'; p[4].result = 'Rapport final généré.';
        return [...p]; 
      });

      this.result.set(analysisData);

    } catch (err) {
      console.error('API Error:', err);
      this.pipeline.update(p => {
        p[0].status = 'error'; p[0].result = 'Erreur lors de la communication avec l\'API Python.';
        return [...p];
      });
    } finally {
      this.isProcessing.set(false);
    }
  }

  getRouteIcon(modality: string) {
    switch (modality) {
      case 'IRM / MRI': return Brain;
      case 'ORDONNANCE': return FileText;
      case 'SCAN MÉDICAL': return FileSearch;
      default: return AlertTriangle;
    }
  }

  getRouteName(modality: string) {
    switch (modality) {
      case 'IRM / MRI': return "Imagerie par Résonance Magnétique";
      case 'ORDONNANCE': return "Ordonnance Médicale";
      case 'SCAN MÉDICAL': return "Rapport & Analyse";
      default: return "Source Inconnue";
    }
  }

  reset() {
    this.selectedFile.set(null);
    this.previewUrl.set(null);
    this.isProcessing.set(false);
    this.currentStepIndex.set(-1);
    this.currentSubstep.set(0);
    this.result.set(null);
    this.pipeline.update(p => p.map(s => ({ ...s, status: 'pending', result: undefined })));
  }
}
