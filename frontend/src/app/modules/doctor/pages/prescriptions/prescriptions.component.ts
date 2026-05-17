import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators, FormArray } from '@angular/forms';
import { 
  Pill, Plus, Trash2, Save, Printer, 
  Search, FileText, ChevronRight, User,
  AlertCircle, CheckCircle2, History,
  Clock, Calendar, Sparkles, Send
} from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { ApiService } from '../../../../core/http/api.service';
import { ToastService } from '../../../../shared/toast/toast.service';

@Component({
  selector: 'cc-doctor-prescriptions',
  standalone: true,
  imports: [CommonModule, DatePipe, FormsModule, ReactiveFormsModule, LucideAngularModule, RouterLink],
  template: `
    <div class="prescriptions-container fade-in">
      <header class="page-header">
        <div class="h-left">
          <span class="eyebrow">Pharmacologie & Suivi</span>
          <h1>Gestion des Prescriptions</h1>
          <p class="muted">Rédigez des ordonnances sécurisées et suivez l'historique médicamenteux.</p>
        </div>
        <div class="h-actions">
           <button class="btn btn-history" (click)="showHistory.set(!showHistory())">
             <lucide-icon [img]="History" size="18"></lucide-icon> Historique
           </button>
           <button class="btn btn-primary-pro" (click)="openNewModal()">
             <lucide-icon [img]="iconPlus" size="18"></lucide-icon> Nouvelle Ordonnance
           </button>
        </div>
      </header>

      <!-- ACTIVE PRESCRIPTIONS FEED -->
      <div class="prescription-layout">
        <main class="active-prescriptions">
          <div class="section-head">
            <h2><lucide-icon [img]="Pill" size="20"></lucide-icon> Prescriptions en cours</h2>
            <div class="search-mini">
              <lucide-icon [img]="Search" size="14"></lucide-icon>
              <input type="text" [(ngModel)]="searchQuery" placeholder="Filtrer par patient...">
            </div>
          </div>

          <div class="pres-grid">
            @for (pres of filteredPrescriptions(); track pres._id) {
              <article class="pres-card glass">
                <div class="pres-header">
                  <div class="patient-info">
                    <div class="avatar-mini gradient-bg">
                      {{ pres.patient?.firstName?.[0] }}{{ pres.patient?.lastName?.[0] }}
                    </div>
                    <div>
                      <h3>{{ pres.patient?.firstName }} {{ pres.patient?.lastName }}</h3>
                      <span class="date-pres">Le {{ pres.createdAt | date:'dd MMM yyyy' }}</span>
                    </div>
                  </div>
                  <div class="pres-actions">
                    <button class="btn-icon" (click)="printPres(pres)"><lucide-icon [img]="Printer" size="16"></lucide-icon></button>
                    <button class="btn-icon delete" (click)="deletePres(pres._id)"><lucide-icon [img]="iconTrash" size="16"></lucide-icon></button>
                  </div>
                </div>

                <div class="meds-list-mini">
                  @for (med of pres.medications; track med.name + i; let i = $index) {
                    <div class="med-item-mini">
                      <strong>{{ med.name }}</strong>
                      <span>{{ med.dosage }} · {{ med.frequency }}</span>
                    </div>
                  }
                </div>

                <div class="pres-footer">
                  <span class="status-tag" [class]="pres.status">{{ pres.status }}</span>
                  <button class="btn-details" (click)="viewDetails(pres)">Détails <lucide-icon [img]="ChevronRight" size="14"></lucide-icon></button>
                </div>
              </article>
            } @empty {
              <div class="empty-state glass">
                <lucide-icon [img]="Pill" size="48"></lucide-icon>
                <p>Aucune prescription active trouvée.</p>
              </div>
            }
          </div>
        </main>

        <aside class="side-insights glass" *ngIf="!showHistory()">
           <div class="insight-card">
              <div class="i-icon"><lucide-icon [img]="Sparkles" size="20"></lucide-icon></div>
              <h3>Assistant IA Prescription</h3>
              <p>Vérifiez les interactions médicamenteuses potentielles en temps réel.</p>
           </div>
           
           <div class="protocols">
              <h3>Protocoles Fréquents</h3>
              <button class="protocol-btn">
                <span>Chimiothérapie Standard</span>
                <lucide-icon [img]="iconPlus" size="14"></lucide-icon>
              </button>
              <button class="protocol-btn">
                <span>Soins de Support</span>
                <lucide-icon [img]="iconPlus" size="14"></lucide-icon>
              </button>
           </div>
        </aside>
      </div>
    </div>

    <!-- NEW PRESCRIPTION MODAL -->
    @if (showModal()) {
      <div class="modal-overlay" (click)="showModal.set(false)">
        <div class="modal-card glass-heavy fade-in" (click)="$event.stopPropagation()">
          <header class="modal-header">
            <h2>Nouvelle Ordonnance</h2>
            <button class="btn-close" (click)="showModal.set(false)"><lucide-icon [img]="iconTrash" size="20"></lucide-icon></button>
          </header>

          <form [formGroup]="presForm" (ngSubmit)="submitPres()">
            <div class="modal-body custom-scrollbar">
              <div class="form-group mb-4">
                <label>Sélectionner un patient</label>
                <select formControlName="patientId">
                  <option value="">-- Choisir un patient --</option>
                  @for (p of patients(); track p.patient?._id) {
                    <option [value]="p.patient?._id">{{ p.patient?.firstName }} {{ p.patient?.lastName }}</option>
                  }
                </select>
              </div>

              <div class="medications-section">
                <div class="section-title">
                  <h3>Médicaments</h3>
                  <button type="button" class="btn-add-med" (click)="addMedication()">
                    <lucide-icon [img]="iconPlus" size="14"></lucide-icon> Ajouter
                  </button>
                </div>

                <div formArrayName="medications" class="meds-form-list">
                  @for (med of medications.controls; track i; let i = $index) {
                    <div [formGroupName]="i" class="med-row glass">
                      <div class="med-inputs">
                        <div class="form-group">
                          <label>Nom du médicament</label>
                          <input type="text" formControlName="name" placeholder="Ex: Paracétamol">
                        </div>
                        <div class="form-row">
                          <div class="form-group">
                            <label>Dosage</label>
                            <input type="text" formControlName="dosage" placeholder="500mg">
                          </div>
                          <div class="form-group">
                            <label>Fréquence</label>
                            <input type="text" formControlName="frequency" placeholder="1 matin / 1 soir">
                          </div>
                        </div>
                      </div>
                      <button type="button" class="btn-remove" (click)="removeMedication(i)">
                        <lucide-icon [img]="iconTrash" size="18"></lucide-icon>
                      </button>
                    </div>
                  }
                </div>
              </div>

              <div class="form-group mt-4">
                <label>Instructions additionnelles</label>
                <textarea formControlName="instructions" placeholder="Recommandations particulières..."></textarea>
              </div>
            </div>

            <footer class="modal-footer">
              <button type="button" class="btn btn-ghost" (click)="showModal.set(false)">Annuler</button>
              <button type="submit" class="btn btn-primary-pro" [disabled]="presForm.invalid || loading()">
                {{ loading() ? 'Envoi...' : 'Générer & Envoyer' }}
                <lucide-icon [img]="iconSend" size="18"></lucide-icon>
              </button>
            </footer>
          </form>
        </div>
      </div>
    }
  `,
  styles: [`
    .prescriptions-container { padding: 40px; max-width: 1400px; margin: 0 auto; }
    .page-header { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 40px; }
    .eyebrow { color: var(--primary); font-weight: 800; text-transform: uppercase; font-size: 0.75rem; letter-spacing: 1px; }
    h1 { font-size: 2.2rem; color: var(--text); margin: 5px 0; }
    
    .prescription-layout { display: grid; grid-template-columns: 1fr 380px; gap: 24px; align-items: start; }
    .glass { background: var(--surface); border: 1px solid var(--line); border-radius: 24px; box-shadow: var(--shadow-sm); }
    .glass-heavy { background: white; border-radius: 32px; box-shadow: 0 50px 100px rgba(0,0,0,0.15); border: 1px solid var(--line); }

    .section-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; }
    .section-head h2 { font-size: 1.1rem; display: flex; align-items: center; gap: 10px; margin: 0; }
    .search-mini { display: flex; align-items: center; gap: 8px; background: var(--bg); border: 1px solid var(--line); padding: 6px 12px; border-radius: 100px; }
    .search-mini input { border: none; background: transparent; font-size: 0.85rem; outline: none; width: 180px; }

    .pres-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 20px; }
    .pres-card { padding: 24px; display: flex; flex-direction: column; gap: 16px; transition: 0.3s; }
    .pres-card:hover { transform: translateY(-4px); box-shadow: var(--shadow-md); }
    
    .pres-header { display: flex; justify-content: space-between; align-items: flex-start; }
    .patient-info { display: flex; gap: 12px; align-items: center; }
    .avatar-mini { width: 40px; height: 40px; border-radius: 12px; display: flex; align-items: center; justify-content: center; color: white; font-weight: 700; font-size: 0.9rem; }
    .gradient-bg { background: linear-gradient(135deg, var(--primary), var(--secondary)); }
    .patient-info h3 { margin: 0; font-size: 0.95rem; color: var(--text); }
    .date-pres { font-size: 0.75rem; color: var(--muted); font-weight: 600; }

    .pres-actions { display: flex; gap: 4px; }
    .btn-icon { width: 32px; height: 32px; border-radius: 8px; border: 1px solid var(--line); background: var(--bg); color: var(--muted); cursor: pointer; display: flex; align-items: center; justify-content: center; transition: 0.2s; }
    .btn-icon:hover { color: var(--primary); border-color: var(--primary); }
    .btn-icon.delete:hover { color: #ef4444; border-color: #ef4444; }

    .meds-list-mini { display: flex; flex-direction: column; gap: 8px; padding: 12px; background: var(--bg); border-radius: 12px; }
    .med-item-mini { display: flex; justify-content: space-between; font-size: 0.85rem; }
    .med-item-mini strong { color: var(--text); }
    .med-item-mini span { color: var(--muted); font-weight: 600; }

    .pres-footer { display: flex; justify-content: space-between; align-items: center; margin-top: 10px; }
    .status-tag { font-size: 0.7rem; font-weight: 800; text-transform: uppercase; padding: 3px 8px; border-radius: 6px; background: #ecfdf5; color: #10b981; }
    .btn-details { background: none; border: none; color: var(--primary); font-size: 0.85rem; font-weight: 700; cursor: pointer; display: flex; align-items: center; gap: 4px; }

    /* SIDEBAR */
    .side-insights { padding: 24px; display: flex; flex-direction: column; gap: 30px; }
    .insight-card { background: rgba(var(--primary-rgb), 0.05); padding: 20px; border-radius: 20px; text-align: center; border: 1px solid rgba(var(--primary-rgb), 0.1); }
    .i-icon { width: 44px; height: 44px; background: white; color: var(--primary); border-radius: 12px; display: grid; place-items: center; margin: 0 auto 12px; box-shadow: var(--shadow-sm); }
    .insight-card h3 { font-size: 1rem; margin-bottom: 8px; }
    .insight-card p { font-size: 0.85rem; color: var(--muted); margin: 0; }
    
    .protocol-btn { width: 100%; padding: 14px 20px; border-radius: 16px; border: 1px solid var(--line); background: var(--bg); color: var(--text); font-weight: 700; cursor: pointer; display: flex; justify-content: space-between; align-items: center; transition: 0.2s; margin-bottom: 10px; }
    .protocol-btn:hover { border-color: var(--primary); color: var(--primary); background: white; }

    /* MODAL */
    .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.3); backdrop-filter: blur(8px); z-index: 2000; display: flex; align-items: center; justify-content: center; padding: 20px; }
    .modal-card { width: 100%; max-width: 700px; max-height: 90vh; display: flex; flex-direction: column; }
    .modal-header { padding: 24px 32px; border-bottom: 1px solid var(--line); display: flex; justify-content: space-between; align-items: center; }
    .modal-body { padding: 32px; overflow-y: auto; flex: 1; }
    
    .section-title { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; padding-top: 20px; border-top: 1px solid var(--line); }
    .btn-add-med { background: var(--bg); border: 1px solid var(--line); padding: 6px 12px; border-radius: 8px; font-weight: 700; font-size: 0.8rem; cursor: pointer; display: flex; align-items: center; gap: 6px; }
    
    .med-row { padding: 20px; display: flex; gap: 16px; align-items: flex-start; margin-bottom: 12px; }
    .med-inputs { flex: 1; display: flex; flex-direction: column; gap: 12px; }
    .form-group { display: flex; flex-direction: column; gap: 6px; }
    .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    label { font-size: 0.8rem; font-weight: 700; color: var(--muted); }
    input, select, textarea { padding: 10px 14px; border: 1.5px solid var(--line); border-radius: 10px; background: var(--bg); color: var(--text); outline: none; font-size: 0.95rem; }
    input:focus { border-color: var(--primary); }
    
    .btn-remove { color: #ef4444; border: none; background: none; cursor: pointer; padding-top: 30px; }
    .modal-footer { padding: 24px 32px; background: #f9fafb; border-top: 1px solid var(--line); display: flex; justify-content: flex-end; gap: 12px; }
    
    .btn-primary-pro { background: var(--primary); color: white; border: none; padding: 12px 24px; border-radius: 12px; font-weight: 700; cursor: pointer; display: flex; align-items: center; gap: 10px; box-shadow: 0 10px 20px rgba(var(--primary-rgb), 0.2); }
    .btn-ghost { background: transparent; border: 1px solid var(--line); color: var(--muted); padding: 12px 24px; border-radius: 12px; font-weight: 700; cursor: pointer; }
    
    .custom-scrollbar::-webkit-scrollbar { width: 6px; }
    .custom-scrollbar::-webkit-scrollbar-thumb { background: var(--line); border-radius: 10px; }
    .fade-in { animation: fadeIn 0.4s ease-out; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
  `]
})
export class PrescriptionsComponent implements OnInit {
  private api = inject(ApiService);
  private fb = inject(FormBuilder);
  private toast = inject(ToastService);

  readonly iconPlus = Plus;
  readonly iconTrash = Trash2;
  readonly iconSend = Send;
  readonly Pill = Pill;
  readonly History = History;
  readonly Search = Search;
  readonly Printer = Printer;
  readonly ChevronRight = ChevronRight;
  readonly Sparkles = Sparkles;
  readonly Trash2 = Trash2;
  readonly Plus = Plus;

  searchQuery = '';
  loading = signal(false);
  showModal = signal(false);
  showHistory = signal(false);

  prescriptions = signal<any[]>([]);
  patients = signal<any[]>([]);

  presForm = this.fb.group({
    patientId: ['', Validators.required],
    instructions: [''],
    medications: this.fb.array([])
  });

  get medications() {
    return this.presForm.get('medications') as FormArray;
  }

  filteredPrescriptions = computed(() => {
    const q = this.searchQuery.toLowerCase().trim();
    if (!q) return this.prescriptions();
    return this.prescriptions().filter(p => 
      p.patient?.firstName?.toLowerCase().includes(q) || 
      p.patient?.lastName?.toLowerCase().includes(q)
    );
  });

  ngOnInit() {
    this.load();
    this.loadPatients();
  }

  load() {
    this.api.get<any>('/doctors/prescriptions').subscribe(res => {
      this.prescriptions.set(res.prescriptions || []);
    });
  }

  loadPatients() {
    this.api.get<any>('/doctors/patients').subscribe(res => {
      this.patients.set(res.patients || []);
    });
  }

  openNewModal() {
    this.presForm.reset();
    this.medications.clear();
    this.addMedication();
    this.showModal.set(true);
  }

  addMedication() {
    const med = this.fb.group({
      name: ['', Validators.required],
      dosage: ['', Validators.required],
      frequency: ['', Validators.required]
    });
    this.medications.push(med);
  }

  removeMedication(index: number) {
    this.medications.removeAt(index);
  }

  submitPres() {
    if (this.presForm.invalid) return;
    this.loading.set(true);
    
    this.api.post('/doctors/prescriptions', this.presForm.value).subscribe({
      next: () => {
        this.toast.success('Ordonnance générée avec succès');
        this.showModal.set(false);
        this.load();
      },
      error: (err) => this.toast.error(err.error?.message || 'Erreur'),
      complete: () => this.loading.set(false)
    });
  }

  deletePres(id: string) {
    if (confirm('Supprimer cette ordonnance ?')) {
      this.api.delete(`/doctors/prescriptions/${id}`).subscribe(() => {
        this.toast.info('Ordonnance supprimée');
        this.load();
      });
    }
  }

  printPres(pres: any) {
    this.toast.info('Préparation de l\'impression...');
    // Logic for PDF generation would go here
  }

  viewDetails(pres: any) {
    // Logic for detailed view
  }
}
