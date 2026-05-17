import { DatePipe } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'cc-profile',
  standalone: true,
  imports: [DatePipe, FormsModule, RouterLink],
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.css']
})
export class ProfileComponent implements OnInit {
  profile = signal<any>(null);
  activeTab = signal('info');
  message = signal('');
  error = signal('');
  deleteConfirmed = false;
  newAllergy = '';
  allergies = signal<string[]>([]);

  infoForm = { firstName: '', lastName: '', email: '', phone: '', address: '' };
  medicalForm = { cancerType: '', diagnosisDate: '', birthDate: '' };
  passwordForm = { oldPassword: '', newPassword: '', confirmPassword: '' };

  constructor(
    private api: ApiService,
    private auth: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.api.get<any>('/profile').subscribe((data) => {
      this.profile.set(data);
      this.infoForm = {
        firstName: data.user?.firstName || '',
        lastName: data.user?.lastName || '',
        email: data.user?.email || '',
        phone: data.user?.phone || '',
        address: data.user?.address || ''
      };
      this.medicalForm = {
        cancerType: data.user?.patientProfile?.cancerType || '',
        diagnosisDate: data.user?.patientProfile?.diagnosisDate?.slice?.(0, 10) || '',
        birthDate: data.user?.patientProfile?.birthDate?.slice?.(0, 10) || ''
      };
      this.allergies.set(data.user?.patientProfile?.allergies || []);
    });
  }

  initials(): string {
    const first = this.profile()?.user?.firstName?.[0] || '';
    const last = this.profile()?.user?.lastName?.[0] || '';
    return (first + last).toUpperCase();
  }

  roleLabel(): string {
    const role = this.profile()?.user?.role;
    return role === 'patient' ? '👤 Patient' : role === 'doctor' ? '👨‍⚕️ Médecin' : '👑 Admin';
  }

  uploadAvatar(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('avatar', file);
    this.api.post('/users/me/avatar', formData).subscribe({
      next: () => {
        this.message.set('Photo de profil mise à jour');
        this.load();
      },
      error: (err) => this.error.set(err.error?.message || 'Upload impossible')
    });
  }

  saveInfo(): void {
    this.message.set('');
    this.error.set('');
    this.api.patch('/users/me', this.infoForm).subscribe({
      next: () => {
        this.message.set('✅ Informations mises à jour');
        this.load();
      },
      error: (err) => this.error.set(err.error?.message || 'Modification impossible')
    });
  }

  saveMedical(): void {
    this.message.set('');
    this.error.set('');
    const payload = {
      ...this.medicalForm,
      allergies: this.allergies()
    };
    this.api.patch('/users/me', payload).subscribe({
      next: () => {
        this.message.set('✅ Informations médicales mises à jour');
        this.load();
      },
      error: (err) => this.error.set(err.error?.message || 'Modification impossible')
    });
  }

  addAllergy(): void {
    if (!this.newAllergy.trim()) return;
    this.allergies.update(list => [...list, this.newAllergy.trim()]);
    this.newAllergy = '';
  }

  removeAllergy(index: number): void {
    this.allergies.update(list => list.filter((_, i) => i !== index));
  }

  changePassword(): void {
    this.message.set('');
    this.error.set('');
    if (this.passwordForm.newPassword !== this.passwordForm.confirmPassword) {
      this.error.set('Les mots de passe ne correspondent pas');
      return;
    }
    if (this.passwordForm.newPassword.length < 8) {
      this.error.set('Le mot de passe doit contenir au moins 8 caractères');
      return;
    }
    this.api.patch('/users/me/password', {
      oldPassword: this.passwordForm.oldPassword,
      newPassword: this.passwordForm.newPassword
    }).subscribe({
      next: () => {
        this.message.set('✅ Mot de passe changé avec succès');
        this.passwordForm = { oldPassword: '', newPassword: '', confirmPassword: '' };
      },
      error: (err) => this.error.set(err.error?.message || 'Changement impossible')
    });
  }

  deactivateAccount(): void {
    if (!confirm('⚠️ Êtes-vous sûr de vouloir désactiver votre compte ?')) return;
    this.api.patch('/users/me', { status: 'suspended' }).subscribe({
      next: () => {
        this.message.set('Compte désactivé');
        setTimeout(() => this.auth.logout(), 2000);
      },
      error: (err) => this.error.set(err.error?.message || 'Désactivation impossible')
    });
  }

  deleteAccount(): void {
    if (!this.deleteConfirmed) return;
    if (!confirm('⚠️ DERNIÈRE CONFIRMATION : Voulez-vous vraiment supprimer définitivement votre compte ? Cette action est IRRÉVERSIBLE.')) return;
    this.api.delete('/users/me').subscribe({
      next: () => {
        alert('✅ Votre compte a été supprimé. Nous sommes désolés de vous voir partir.');
        this.auth.logout();
      },
      error: (err) => this.error.set(err.error?.message || 'Suppression impossible')
    });
  }
}
