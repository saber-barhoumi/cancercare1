import { CommonModule } from '@angular/common';
import { Component, OnInit, signal, computed, inject } from '@angular/core';
import {
  Pill,
  Clock,
  Calendar,
  CheckCircle2,
  Activity,
  History,
  AlertTriangle,
  ChevronRight,
  Info,
  Download,
  Heart,
  Eye,
  Trash2,
  X
} from 'lucide-angular';

import { LucideAngularModule } from 'lucide-angular';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../core/api.service';
import { ToastService } from '../../../shared/toast/toast.service';
import { Treatment } from '../../../core/models';

@Component({
  selector: 'cc-patient-medications',
  standalone: true,
  imports: [CommonModule, LucideAngularModule, RouterLink],
  templateUrl: './medications.page.html',

  styleUrls: ['./medications.page.css']
})
export class PatientMedicationsPage implements OnInit {

  private api = inject(ApiService);
  private toast = inject(ToastService);

  readonly iconPill = Pill;
  readonly iconClock = Clock;
  readonly iconCalendar = Calendar;
  readonly iconCheckCircle2 = CheckCircle2;
  readonly iconActivity = Activity;
  readonly iconHistory = History;
  readonly iconAlert = AlertTriangle;
  readonly iconChevronRight = ChevronRight;
  readonly iconInfo = Info;
  readonly iconDownload = Download;
  readonly iconHeart = Heart;
  readonly iconEye = Eye;
  readonly iconTrash = Trash2;
  readonly iconX = X;

  treatments = signal<Treatment[]>([]);
  selectedMed = signal<Treatment | null>(null);

  takenTodayCount = computed(() =>
    this.treatments().filter(t => this.isTakenToday(t)).length
  );

  remainingCount = computed(() =>
    this.treatments().length - this.takenTodayCount()
  );

  adherenceRate = computed(() => {
    if (!this.treatments().length) return 100;
    return Math.round((this.takenTodayCount() / this.treatments().length) * 100);
  });

  ngOnInit() {
    this.loadTreatments();
  }

  loadTreatments() {
    this.api.get<any>('/treatments')
      .subscribe(res => this.treatments.set(res.treatments || []));
  }

  isTakenToday(t: any): boolean {
    const today = new Date().toISOString().split('T')[0];
    return !!t.adherence?.find((l: any) =>
      l.date.split('T')[0] === today && l.status === 'taken'
    );
  }

  getTakenTime(t: any): string {
    const today = new Date().toISOString().split('T')[0];
    const log = t.adherence?.find((l: any) =>
      l.date.split('T')[0] === today && l.status === 'taken'
    );
    return log ? new Date(log.date).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit'
    }) : '';
  }

  toggleAdherence(t: any) {
    if (this.isTakenToday(t)) return;

    this.api.post(`/treatments/${t._id}/adherence`, {
      date: new Date().toISOString(),
      status: 'taken'
    }).subscribe(() => {
      this.toast.success("Prise confirmée: " + t.name);
      this.loadTreatments();
    });
  }

  downloadMeds() {
    this.toast.info("Génération de l'ordonnance complète...");
    this.api.getBlob('/treatments/full-prescription.pdf').subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = "ordonnance-complete-" + new Date().getTime() + ".pdf";
        link.click();
        window.URL.revokeObjectURL(url);
      },
      error: () => this.toast.error("Erreur lors de la génération de l'ordonnance")
    });
  }

  downloadIndividual(t: any) {
    this.toast.info("Téléchargement ordonnance: " + t.name);
    this.api.getBlob("/treatments/" + t._id + "/prescription.pdf").subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = "ordonnance-" + t.name + "-" + new Date().getTime() + ".pdf";
        link.click();
        window.URL.revokeObjectURL(url);
      },
      error: () => this.toast.error("Erreur lors du téléchargement")
    });
  }

  deleteMed(id: string) {
    if (!confirm('Voulez-vous vraiment supprimer ce traitement de votre liste ?')) return;
    this.api.delete("/treatments/" + id).subscribe({
      next: () => {
        this.toast.success('Traitement supprimé');
        this.loadTreatments();
      },
      error: () => this.toast.error('Erreur lors de la suppression')
    });
  }
}