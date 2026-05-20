import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, signal, computed } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { User, Activity, Pill, FileText, Calendar, ChevronLeft, Phone, Mail, MapPin, AlertCircle } from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { ApiService } from '../../../../core/http/api.service';

@Component({
  selector: 'cc-patient-detail',
  standalone: true,
  imports: [CommonModule, DatePipe, RouterLink, LucideAngularModule],
  template: `
    <div class="detail-container fade-in">
      <header class="page-header">
        <a routerLink="/doctor/patients" class="back-btn">
          <lucide-icon [img]="ChevronLeft" size="20"></lucide-icon> Retour à la liste
        </a>
        <div class="actions">
          <a [routerLink]="['/doctor/patients', id, 'documents']" class="secondary-btn">
            <lucide-icon [img]="FileText" size="18"></lucide-icon> Documents
          </a>
          <a [routerLink]="['/doctor/patients', id, 'medical-record']" class="primary-btn">
            <lucide-icon [img]="Activity" size="18"></lucide-icon> Dossier Médical
          </a>
        </div>
      </header>

      @if (loading()) {
        <div class="loading-state">Chargement du profil patient...</div>
      } @else if (error()) {
        <div class="error-state glass">
          <lucide-icon [img]="AlertCircle" size="48"></lucide-icon>
          <p>{{ error() }}</p>
        </div>
      } @else {
        <div class="profile-grid">
          <!-- INFO CARD -->
          <aside class="info-aside">
            <div class="profile-card glass">
              <div class="avatar-large gradient-bg">
                {{ data()?.record?.patient?.firstName?.[0] }}{{ data()?.record?.patient?.lastName?.[0] }}
              </div>
              <h2>{{ data()?.record?.patient?.firstName }} {{ data()?.record?.patient?.lastName }}</h2>
              <span class="status-badge" [class]="data()?.record?.status">{{ data()?.record?.status }}</span>
              
              <div class="contact-list">
                <div class="contact-item">
                  <lucide-icon [img]="Mail" size="16"></lucide-icon>
                  <span>{{ data()?.record?.patient?.email }}</span>
                </div>
                <div class="contact-item">
                  <lucide-icon [img]="Phone" size="16"></lucide-icon>
                  <span>{{ data()?.record?.patient?.phone || 'Non renseigné' }}</span>
                </div>
                <div class="contact-item">
                  <lucide-icon [img]="MapPin" size="16"></lucide-icon>
                  <span>{{ data()?.record?.patient?.address || 'Adresse non renseignée' }}</span>
                </div>
              </div>
            </div>

            <div class="quick-stats glass">
              <h3>Détails Médicaux</h3>
              <div class="detail-row">
                <span class="label">Cancer</span>
                <span class="val">{{ data()?.record?.cancerType || 'N/A' }}</span>
              </div>
              <div class="detail-row">
                <span class="label">Diagnostic</span>
                <span class="val">{{ data()?.record?.diagnosis || 'N/A' }}</span>
              </div>
              <div class="detail-row">
                <span class="label">Âge</span>
                <span class="val">{{ age() }} ans</span>
              </div>
            </div>
          </aside>

          <!-- MAIN CONTENT -->
          <main class="main-content">
            <!-- TREATMENTS -->
            <section class="panel glass">
              <div class="panel-head">
                <h3><lucide-icon [img]="Pill" size="20"></lucide-icon> Traitements en cours</h3>
              </div>
              <div class="treatment-grid">
                @for (t of data()?.treatments; track t._id) {
                  <div class="treatment-card">
                    <div class="t-head">
                      <strong>{{ t.name }}</strong>
                      <span class="t-status" [class]="t.status">{{ t.status }}</span>
                    </div>
                    <p class="small muted">{{ t.dosage }} - {{ t.frequency }}</p>
                    <p class="small muted" *ngIf="t.endsAt">Jusqu'au {{ t.endsAt | date:'dd/MM/yy' }}</p>
                  </div>
                } @empty {
                  <div class="empty">Aucun traitement actif.</div>
                }
              </div>
            </section>

            <!-- ANALYSES / DOCUMENTS -->
            <section class="panel glass">
              <div class="panel-head">
                <h3><lucide-icon [img]="FileText" size="20"></lucide-icon> Analyses & Documents</h3>
              </div>
              <div class="doc-list">
                @for (doc of data()?.documents; track doc._id) {
                  <div class="doc-item">
                    <div class="doc-icon">📄</div>
                    <div class="doc-info">
                      <strong>{{ doc.originalName || doc.title }}</strong>
                      <p class="small muted">{{ doc.documentType }} · {{ doc.createdAt | date:'shortDate' }}</p>
                    </div>
                    <a [href]="getFileUrl(doc.fileUrl)" target="_blank" class="view-link">Voir</a>
                  </div>
                } @empty {
                  <div class="empty">Aucun document disponible.</div>
                }
              </div>
            </section>

            <!-- HISTORY TIMELINE -->
            <section class="panel glass">
              <div class="panel-head">
                <h3><lucide-icon [img]="Calendar" size="20"></lucide-icon> Historique du suivi</h3>
              </div>
              <div class="timeline">
                @for (event of data()?.record?.timeline; track $index) {
                  <div class="timeline-item">
                    <div class="time">{{ event.date | date:'dd/MM/yy' }}</div>
                    <div class="dot"></div>
                    <div class="content">
                      <strong>{{ event.title }}</strong>
                      <p class="small">{{ event.description }}</p>
                    </div>
                  </div>
                }
              </div>
            </section>
          </main>
        </div>
      }
    </div>
  `,
  styles: [`
    .detail-container { max-width: 1300px; margin: 0 auto; padding: 40px; }
    .page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 30px; }
    .back-btn { display: flex; align-items: center; gap: 8px; color: var(--muted); font-weight: 600; text-decoration: none; }
    .actions { display: flex; gap: 12px; }
    .profile-grid { display: grid; grid-template-columns: 350px 1fr; gap: 30px; align-items: start; }
    .glass { background: var(--surface); border: 1px solid var(--line); border-radius: 24px; padding: 30px; box-shadow: var(--shadow-sm); }
    .avatar-large { width: 100px; height: 100px; border-radius: 30px; font-size: 2.5rem; font-weight: 800; display: flex; align-items: center; justify-content: center; margin: 0 auto 20px; color: white; }
    .gradient-bg { background: linear-gradient(135deg, var(--primary), var(--secondary)); }
    .status-badge { padding: 4px 12px; border-radius: 20px; font-size: 0.75rem; font-weight: 700; text-transform: uppercase; }
    .status-badge.active { background: #dcfce7; color: #166534; }
    .contact-list { margin-top: 30px; display: flex; flex-direction: column; gap: 15px; }
    .contact-item { display: flex; align-items: center; gap: 12px; color: var(--muted); font-size: 0.9rem; }
    .quick-stats h3 { font-size: 1.1rem; margin-bottom: 20px; }
    .detail-row { display: flex; justify-content: space-between; padding: 12px 0; border-bottom: 1px solid var(--line); }
    .detail-row:last-child { border: none; }
    .treatment-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 15px; }
    .treatment-card { background: var(--bg); padding: 20px; border-radius: 16px; border: 1px solid var(--line); }
    .t-head { display: flex; justify-content: space-between; margin-bottom: 10px; }
    .t-status.active { color: #10b981; font-size: 0.7rem; font-weight: 700; text-transform: uppercase; }
    .doc-list { display: flex; flex-direction: column; gap: 12px; }
    .doc-item { display: flex; align-items: center; gap: 15px; padding: 15px; background: var(--bg); border-radius: 16px; border: 1px solid var(--line); }
    .view-link { color: var(--primary); font-weight: 600; text-decoration: none; }
    .timeline { padding-left: 20px; position: relative; border-left: 2px solid var(--line); margin-left: 10px; }
    .timeline-item { position: relative; display: flex; gap: 20px; margin-bottom: 25px; align-items: flex-start; }
    .timeline-item .dot { position: absolute; left: -27px; top: 5px; width: 12px; height: 12px; border-radius: 50%; background: var(--primary); border: 3px solid var(--surface); }
    .timeline-item .time { width: 70px; font-size: 0.8rem; font-weight: 700; color: var(--muted); }
    .primary-btn { background: var(--primary); color: white; padding: 12px 24px; border-radius: 12px; font-weight: 600; text-decoration: none; display: flex; align-items: center; gap: 8px; }
    .secondary-btn { background: var(--surface-soft); color: var(--text); padding: 12px 24px; border-radius: 12px; font-weight: 600; text-decoration: none; display: flex; align-items: center; gap: 8px; border: 1px solid var(--line); }
    .fade-in { animation: fadeIn 0.4s ease-out; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
  `]
})
export class PatientDetailComponent implements OnInit {
  readonly ChevronLeft = ChevronLeft;
  readonly FileText = FileText;
  readonly Activity = Activity;
  readonly Mail = Mail;
  readonly Phone = Phone;
  readonly MapPin = MapPin;
  readonly Pill = Pill;
  readonly Calendar = Calendar;
  readonly AlertCircle = AlertCircle;
  
  id: string = '';
  loading = signal(true);
  error = signal('');
  data = signal<any>(null);
  
  age = computed(() => {
    const bDate = this.data()?.record?.patient?.patientProfile?.birthDate;
    if (!bDate) return 'N/A';
    const birthYear = new Date(bDate).getFullYear();
    return new Date().getFullYear() - birthYear;
  });

  getFileUrl(path: string): string {
    if (!path) return '';
    if (path.startsWith('http')) return path;
    return `http://${window.location.hostname}:5000${path}`;
  }

  constructor(
    private route: ActivatedRoute,
    private api: ApiService
  ) {}

  ngOnInit() {
    this.id = this.route.snapshot.paramMap.get('id') || '';
    if (this.id) this.load();
  }

  load() {
    this.loading.set(true);
    this.api.get<any>(`/doctors/patients/${this.id}/record`).subscribe({
      next: (res) => {
        this.data.set(res);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Impossible de charger le patient');
        this.loading.set(false);
      }
    });
  }
}
