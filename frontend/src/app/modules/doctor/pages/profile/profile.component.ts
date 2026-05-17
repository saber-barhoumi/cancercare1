import { CommonModule } from '@angular/common';
import { Component, OnInit, signal, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { 
  User, Mail, Phone, MapPin, Shield, 
  Lock, Camera, Save, LogOut, ChevronRight,
  Stethoscope, Award, Briefcase, Globe
} from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { ApiService } from '../../../../core/http/api.service';
import { AuthService } from '../../../../core/auth/auth.service';
import { ToastService } from '../../../../shared/toast/toast.service';

@Component({
  selector: 'cc-doctor-profile',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, LucideAngularModule, RouterLink],
  template: `
    <div class="profile-container fade-in">
      <header class="page-header">
        <div>
          <span class="eyebrow">Compte Professionnel</span>
          <h1>Mon Profil Médical</h1>
          <p class="muted">Gérez vos informations personnelles et vos paramètres de sécurité.</p>
        </div>
        <button class="btn btn-logout" (click)="logout()">
          <lucide-icon [img]="LogOut" size="18"></lucide-icon> Déconnexion
        </button>
      </header>

      <div class="profile-layout">
        <!-- SIDEBAR: AVATAR & QUICK LINKS -->
        <aside class="profile-sidebar">
          <div class="avatar-card glass mb-4">
            <div class="avatar-edit">
              <div class="avatar-large gradient-bg">
                {{ user()?.firstName?.[0] }}{{ user()?.lastName?.[0] }}
              </div>
              <button class="cam-btn"><lucide-icon [img]="Camera" size="16"></lucide-icon></button>
            </div>
            <h2>Dr. {{ user()?.firstName }} {{ user()?.lastName }}</h2>
            <p class="specialty">{{ user()?.doctorProfile?.specialization || 'Oncologue' }}</p>
          </div>

          <div class="nav-card glass">
             <button class="nav-item active"><lucide-icon [img]="User" size="18"></lucide-icon> Informations</button>
             <button class="nav-item"><lucide-icon [img]="Lock" size="18"></lucide-icon> Sécurité</button>
             <button class="nav-item"><lucide-icon [img]="Globe" size="18"></lucide-icon> Préférences</button>
          </div>
        </aside>

        <!-- MAIN FORM -->
        <main class="profile-main">
          <section class="form-section glass">
            <header class="section-head">
              <div class="icon-box"><lucide-icon [img]="Stethoscope" size="20"></lucide-icon></div>
              <h3>Identité Professionnelle</h3>
            </header>

            <form [formGroup]="profileForm" (ngSubmit)="saveProfile()" class="profile-form">
              <div class="form-grid">
                <div class="form-group">
                  <label>Prénom</label>
                  <input type="text" formControlName="firstName">
                </div>
                <div class="form-group">
                  <label>Nom</label>
                  <input type="text" formControlName="lastName">
                </div>
                <div class="form-group full">
                  <label>Email Professionnel</label>
                  <input type="email" formControlName="email" readonly>
                </div>
                <div class="form-group">
                  <label>Numéro de Téléphone</label>
                  <input type="text" formControlName="phone">
                </div>
                <div class="form-group">
                  <label>Spécialisation</label>
                  <input type="text" formControlName="specialization">
                </div>
              </div>

              <div class="form-footer">
                <button type="submit" class="btn btn-primary-pro" [disabled]="profileForm.invalid || loading()">
                  <lucide-icon [img]="Save" size="18"></lucide-icon> 
                  {{ loading() ? 'Enregistrement...' : 'Enregistrer les modifications' }}
                </button>
              </div>
            </form>
          </section>

          <section class="form-section glass mt-4">
            <header class="section-head">
              <div class="icon-box warning"><lucide-icon [img]="Award" size="20"></lucide-icon></div>
              <h3>Titres & Qualifications</h3>
            </header>
            <div class="qualif-list">
               <div class="qual-item">
                 <strong>Diplôme d'État en Médecine</strong>
                 <span>Université de Médecine de Paris · 2012</span>
               </div>
               <div class="qual-item">
                 <strong>Spécialisation en Oncologie</strong>
                 <span>Institut Curie · 2015</span>
               </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  `,
  styles: [`
    .profile-container { padding: 40px; max-width: 1200px; margin: 0 auto; }
    .page-header { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 40px; }
    .eyebrow { color: var(--primary); font-weight: 800; text-transform: uppercase; font-size: 0.75rem; letter-spacing: 1px; }
    h1 { font-size: 2.2rem; color: var(--text); margin: 5px 0; }
    
    .profile-layout { display: grid; grid-template-columns: 320px 1fr; gap: 32px; align-items: start; }
    .glass { background: var(--surface); border: 1px solid var(--line); border-radius: 24px; box-shadow: var(--shadow-sm); }
    .mb-4 { margin-bottom: 24px; }
    .mt-4 { margin-top: 24px; }

    .profile-sidebar { display: flex; flex-direction: column; }
    .avatar-card { padding: 32px; text-align: center; }
    .avatar-edit { position: relative; width: 100px; height: 100px; margin: 0 auto 20px; }
    .avatar-large { width: 100%; height: 100%; border-radius: 32px; display: flex; align-items: center; justify-content: center; color: white; font-weight: 800; font-size: 2.5rem; }
    .gradient-bg { background: linear-gradient(135deg, var(--primary), var(--secondary)); }
    .cam-btn { position: absolute; bottom: -5px; right: -5px; width: 32px; height: 32px; border-radius: 10px; background: white; border: 1px solid var(--line); color: var(--primary); cursor: pointer; display: grid; place-items: center; box-shadow: var(--shadow-sm); }
    
    .avatar-card h2 { font-size: 1.2rem; margin: 0 0 4px; }
    .specialty { font-size: 0.85rem; color: var(--primary); font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; }
    
    .nav-card { padding: 12px; display: flex; flex-direction: column; gap: 4px; }
    .nav-item { display: flex; align-items: center; gap: 12px; padding: 12px 16px; border: none; background: transparent; color: var(--muted); font-weight: 700; cursor: pointer; border-radius: 12px; text-align: left; transition: 0.2s; }
    .nav-item:hover { background: var(--bg); color: var(--text); }
    .nav-item.active { background: rgba(var(--primary-rgb), 0.05); color: var(--primary); }

    .profile-main { display: flex; flex-direction: column; }
    .form-section { padding: 32px; }
    .section-head { display: flex; align-items: center; gap: 16px; margin-bottom: 32px; }
    .icon-box { width: 44px; height: 44px; border-radius: 12px; background: #eff6ff; color: #2563eb; display: grid; place-items: center; }
    .icon-box.warning { background: #fdf2f8; color: #db2777; }
    .section-head h3 { font-size: 1.1rem; margin: 0; }

    .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
    .form-group.full { grid-column: span 2; }
    label { display: block; font-size: 0.8rem; font-weight: 700; color: var(--muted); margin-bottom: 8px; }
    input { width: 100%; padding: 12px 16px; border: 1.5px solid var(--line); border-radius: 12px; background: var(--bg); color: var(--text); outline: none; transition: 0.3s; font-size: 0.95rem; }
    input:focus { border-color: var(--primary); }
    input[readonly] { background: #f9fafb; cursor: not-allowed; }

    .form-footer { margin-top: 32px; padding-top: 24px; border-top: 1px solid var(--line); display: flex; justify-content: flex-end; }
    
    .btn-primary-pro { background: var(--primary); color: white; border: none; padding: 12px 24px; border-radius: 12px; font-weight: 700; cursor: pointer; display: flex; align-items: center; gap: 10px; box-shadow: 0 10px 20px rgba(var(--primary-rgb), 0.2); }
    .btn-logout { background: #fee2e2; color: #ef4444; border: none; padding: 10px 20px; border-radius: 12px; font-weight: 700; cursor: pointer; display: flex; align-items: center; gap: 8px; }
    
    .qualif-list { display: flex; flex-direction: column; gap: 16px; }
    .qual-item { padding: 16px; background: var(--bg); border-radius: 16px; border: 1px solid var(--line); }
    .qual-item strong { display: block; font-size: 0.95rem; margin-bottom: 4px; }
    .qual-item span { font-size: 0.85rem; color: var(--muted); font-weight: 600; }

    .fade-in { animation: fadeIn 0.4s ease-out; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
  `]
})
export class DoctorProfileComponent implements OnInit {
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  private fb = inject(FormBuilder);

  readonly User = User;
  readonly Mail = Mail;
  readonly Lock = Lock;
  readonly Globe = Globe;
  readonly Camera = Camera;
  readonly Stethoscope = Stethoscope;
  readonly Award = Award;
  readonly Save = Save;
  readonly LogOut = LogOut;

  user = signal<any>(null);
  loading = signal(false);

  profileForm = this.fb.group({
    firstName: ['', Validators.required],
    lastName: ['', Validators.required],
    email: [''],
    phone: [''],
    specialization: ['']
  });

  ngOnInit() {
    const currentUser = this.auth.currentUser();
    this.user.set(currentUser);
    if (currentUser) {
      this.profileForm.patchValue({
        firstName: currentUser.firstName,
        lastName: currentUser.lastName,
        email: currentUser.email,
        phone: currentUser.phone,
        specialization: currentUser.doctorProfile?.specialization
      });
    }
  }

  saveProfile() {
    if (this.profileForm.invalid) return;
    this.loading.set(true);
    
    this.api.patch('/auth/profile', this.profileForm.value).subscribe({
      next: (res: any) => {
        this.toast.success('Profil mis à jour');
        this.auth.updateUser(res.user);
      },
      error: () => this.toast.error('Erreur lors de la mise à jour'),
      complete: () => this.loading.set(false)
    });
  }

  logout() {
    this.auth.logout();
  }
}
