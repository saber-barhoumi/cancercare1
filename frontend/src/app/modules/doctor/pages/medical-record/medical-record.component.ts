import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, signal, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { 
  Activity, Save, Plus, Trash2, History, 
  ChevronLeft, FileText, Pill, Heart, Shield,
  ClipboardList, AlertTriangle, CheckCircle2
} from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { ApiService } from '../../../../core/http/api.service';
import { ToastService } from '../../../../shared/toast/toast.service';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'cc-doctor-medical-record',
  standalone: true,
  imports: [CommonModule, DatePipe, RouterLink, LucideAngularModule, FormsModule],
  templateUrl: './medical-record.component.html',
  styleUrls: ['./medical-record.component.css']
})
export class MedicalRecordComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private api = inject(ApiService);
  private toast = inject(ToastService);

  readonly ChevronLeft = ChevronLeft;
  readonly Save = Save;
  readonly Plus = Plus;
  readonly Trash2 = Trash2;
  readonly Shield = Shield;
  readonly ClipboardList = ClipboardList;

  patientId: string = '';
  loading = signal(true);
  record: any = {
    cancerType: '',
    stage: 'Stage I',
    diagnosis: '',
    notes: '',
    vigilance: 'stable',
    status: 'active',
    timeline: []
  };

  ngOnInit() {
    this.patientId = this.route.snapshot.paramMap.get('id') || '';
    this.loadRecord();
  }

  loadRecord() {
    this.api.get<any>(`/doctors/patients/${this.patientId}/record`).subscribe({
      next: (res) => {
        if (res.record) {
          this.record = {
            ...res.record,
            stage: res.record.stage || 'Stage I',
            notes: res.record.notes || '',
            vigilance: res.record.vigilance || 'stable',
            timeline: res.record.timeline || []
          };
          // Format dates for input[type=date]
          this.record.timeline.forEach((item: any) => {
            if (item.date) item.date = new Date(item.date).toISOString().split('T')[0];
          });
        }
        this.loading.set(false);
      }
    });
  }

  addTimeline() {
    this.record.timeline.push({ date: new Date().toISOString().split('T')[0], title: '', description: '' });
  }

  removeTimeline(index: number) {
    this.record.timeline.splice(index, 1);
  }

  saveRecord() {
    // Only send up the fields we allow patching
    const payload = {
      cancerType: this.record.cancerType,
      stage: this.record.stage,
      diagnosis: this.record.diagnosis,
      notes: this.record.notes,
      vigilance: this.record.vigilance,
      status: this.record.status,
      timeline: this.record.timeline
    };

    this.api.patch(`/doctors/patients/${this.patientId}/record`, payload).subscribe({
      next: () => this.toast.success('Dossier mis à jour avec succès'),
      error: () => this.toast.error('Erreur lors de la sauvegarde')
    });
  }
}
