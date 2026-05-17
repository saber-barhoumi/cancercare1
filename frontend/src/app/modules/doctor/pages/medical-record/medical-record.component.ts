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
  template: `
    <div class="record-page fade-in">
      <header class="page-header">
        <div class="h-left">
          <a [routerLink]="['/doctor/patients', patientId]" class="back-link">
            <lucide-icon [img]="ChevronLeft" size="18"></lucide-icon> Retour Patient
          </a>
          <h1>Dossier Médical de Suivi</h1>
        </div>
        <div class="h-actions">
          <button class="btn btn-save" (click)="saveRecord()">
            <lucide-icon [img]="Save" size="18"></lucide-icon> Enregistrer les modifications
          </button>
        </div>
      </header>

      @if (loading()) {
        <div class="loader">Initialisation du dossier clinique...</div>
      } @else {
        <div class="record-layout">
          <!-- MAIN FORM AREA -->
          <div class="main-column">
            <section class="form-card glass mb-4">
              <div class="card-head">
                <lucide-icon [img]="Shield" size="20"></lucide-icon>
                <h2>Informations de Diagnostic</h2>
              </div>
              <div class="form-grid">
                <div class="form-group">
                  <label>Type de Cancer</label>
                  <input type="text" [(ngModel)]="record.cancerType" placeholder="Ex: Adénocarcinome">
                </div>
                <div class="form-group">
                  <label>Stade</label>
                  <select [(ngModel)]="record.stage">
                    <option value="Stage I">Stade I</option>
                    <option value="Stage II">Stade II</option>
                    <option value="Stage III">Stade III</option>
                    <option value="Stage IV">Stade IV</option>
                  </select>
                </div>
                <div class="form-group full">
                  <label>Diagnostic Détaillé</label>
                  <textarea [(ngModel)]="record.diagnosis" rows="3"></textarea>
                </div>
              </div>
            </section>

            <section class="form-card glass">
              <div class="card-head">
                <lucide-icon [img]="ClipboardList" size="20"></lucide-icon>
                <h2>Historique de la Maladie</h2>
              </div>
              <div class="timeline-editor">
                @for (entry of record.timeline; track i; let i = $index) {
                  <div class="timeline-row">
                    <input type="date" [(ngModel)]="entry.date" class="date-input">
                    <div class="row-content">
                      <input type="text" [(ngModel)]="entry.title" placeholder="Titre de l'évènement">
                      <textarea [(ngModel)]="entry.description" placeholder="Description..."></textarea>
                    </div>
                    <button class="btn-delete" (click)="removeTimeline(i)"><lucide-icon [img]="Trash2" size="16"></lucide-icon></button>
                  </div>
                }
                <button class="btn-add" (click)="addTimeline()">
                  <lucide-icon [img]="Plus" size="16"></lucide-icon> Ajouter un évènement
                </button>
              </div>
            </section>
          </div>

          <!-- SIDEBAR: PATIENT OVERVIEW -->
          <aside class="side-column">
            <div class="patient-mini-card glass mb-4">
               <div class="avatar-sm gradient-bg">
                 {{ record.patient?.firstName?.[0] }}{{ record.patient?.lastName?.[0] }}
               </div>
               <h3>{{ record.patient?.firstName }} {{ record.patient?.lastName }}</h3>
               <p class="muted">Né le {{ record.patient?.patientProfile?.birthDate | date:'dd/MM/yyyy' }}</p>
            </div>

            <div class="status-card glass mb-4" [class.warning]="record.status === 'urgent'">
               <label>État de Vigilance</label>
               <select [(ngModel)]="record.status">
                 <option value="stable">Stable</option>
                 <option value="monitoring">À Surveiller</option>
                 <option value="urgent">Critique / Urgent</option>
               </select>
            </div>

            <div class="notes-card glass">
              <h3>Notes Cliniques Privées</h3>
              <textarea [(ngModel)]="record.notes" placeholder="Notes visibles uniquement par l'équipe médicale..."></textarea>
            </div>
          </aside>
        </div>
      }
    </div>
  `,
  styles: [`
    .record-page { padding: 40px; max-width: 1400px; margin: 0 auto; }
    .page-header { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 40px; }
    .back-link { display: flex; align-items: center; gap: 8px; color: var(--muted); text-decoration: none; font-weight: 700; font-size: 0.9rem; margin-bottom: 8px; }
    h1 { margin: 0; font-size: 2rem; color: var(--text); }
    
    .record-layout { display: grid; grid-template-columns: 1fr 380px; gap: 30px; }
    .glass { background: var(--surface); border: 1px solid var(--line); border-radius: 24px; padding: 24px; box-shadow: var(--shadow-sm); }
    .mb-4 { margin-bottom: 24px; }
    
    .card-head { display: flex; align-items: center; gap: 12px; margin-bottom: 24px; color: var(--primary); }
    .card-head h2 { margin: 0; font-size: 1.1rem; color: var(--text); }
    
    .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
    .form-group.full { grid-column: span 2; }
    label { display: block; font-size: 0.85rem; font-weight: 700; color: var(--muted); margin-bottom: 8px; }
    input, select, textarea { width: 100%; padding: 12px 16px; border: 2px solid var(--line); border-radius: 12px; background: var(--bg); color: var(--text); outline: none; transition: 0.3s; }
    input:focus, textarea:focus { border-color: var(--primary); }
    
    .timeline-editor { display: flex; flex-direction: column; gap: 16px; }
    .timeline-row { display: flex; gap: 16px; padding: 16px; background: var(--bg); border-radius: 16px; position: relative; }
    .date-input { width: 150px; flex-shrink: 0; }
    .row-content { flex: 1; display: flex; flex-direction: column; gap: 10px; }
    .btn-delete { color: #ef4444; border: none; background: none; cursor: pointer; padding: 5px; }
    .btn-add { display: flex; align-items: center; gap: 8px; padding: 12px; border: 2px dashed var(--line); background: none; color: var(--muted); border-radius: 12px; cursor: pointer; justify-content: center; font-weight: 700; }
    .btn-add:hover { border-color: var(--primary); color: var(--primary); }
    
    .patient-mini-card { text-align: center; }
    .avatar-sm { width: 60px; height: 60px; border-radius: 20px; display: flex; align-items: center; justify-content: center; color: white; font-weight: 800; font-size: 1.5rem; margin: 0 auto 16px; }
    .gradient-bg { background: linear-gradient(135deg, var(--primary), var(--secondary)); }
    
    .status-card.warning { border-left: 5px solid #ef4444; }
    .btn-save { background: var(--primary); color: white; border: none; padding: 12px 24px; border-radius: 12px; font-weight: 700; cursor: pointer; display: flex; align-items: center; gap: 8px; box-shadow: 0 10px 20px rgba(var(--primary-rgb), 0.2); }
    
    .fade-in { animation: fadeIn 0.4s ease-out; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
  `]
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
    status: 'stable',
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
    this.api.patch(`/doctors/patients/${this.patientId}/record`, this.record).subscribe({
      next: () => this.toast.success('Dossier mis à jour avec succès'),
      error: () => this.toast.error('Erreur lors de la sauvegarde')
    });
  }
}
