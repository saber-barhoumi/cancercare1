import { Component, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../../core/auth/auth.service';
import { LucideAngularModule, Mail, Lock, User, Phone, ArrowLeft, Eye, EyeOff, ShieldCheck, Stethoscope, Hash } from 'lucide-angular';

@Component({
  selector: 'cc-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, LucideAngularModule],
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.css']
})
export class RegisterComponent {
  private auth = inject(AuthService);
  private router = inject(Router);

  formData = {
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    role: 'patient' as 'patient' | 'doctor',
    specialty: '',
    rppsNumber: '',
    hospital: ''
  };

  showPassword = signal(false);
  loading = signal(false);
  error = signal('');
  validationErrors = signal<string[]>([]);

  readonly Mail = Mail;
  readonly Lock = Lock;
  readonly User = User;
  readonly Phone = Phone;
  readonly ArrowLeft = ArrowLeft;
  readonly Eye = Eye;
  readonly EyeOff = EyeOff;
  readonly ShieldCheck = ShieldCheck;
  readonly Stethoscope = Stethoscope;
  readonly Hash = Hash;

  async submit() {
    // Basic frontend validation
    if (!this.formData.firstName || !this.formData.lastName || !this.formData.email || !this.formData.password) {
      this.error.set('Veuillez remplir tous les champs obligatoires.');
      return;
    }

    if (this.formData.password.length < 8) {
      this.error.set('Le mot de passe doit contenir au moins 8 caractères.');
      return;
    }

    if (this.formData.password !== this.formData.confirmPassword) {
      this.error.set('Les mots de passe ne correspondent pas.');
      return;
    }

    if (this.formData.role === 'doctor' && (!this.formData.specialty || !this.formData.rppsNumber)) {
      this.error.set('Spécialité et numéro RPPS requis pour un médecin.');
      return;
    }

    this.loading.set(true);
    this.error.set('');
    this.validationErrors.set([]);

    const payload: any = {
      role: this.formData.role,
      email: this.formData.email.toLowerCase().trim(),
      password: this.formData.password,
      firstName: this.formData.firstName.trim(),
      lastName: this.formData.lastName.trim(),
      phone: this.formData.phone || undefined
    };

    if (this.formData.role === 'doctor') {
      payload.specialty = this.formData.specialty;
      payload.rppsNumber = this.formData.rppsNumber;
      payload.hospital = this.formData.hospital;
    }

    this.auth.register(payload).subscribe({
      next: () => {
        this.router.navigate(['/auth/login'], { queryParams: { registered: 'true' } });
      },
      error: (err) => {
        this.loading.set(false);
        if (err.status === 422 && err.error?.details) {
          this.error.set('Certains champs sont invalides :');
          // Extract Zod validation errors
          const details = err.error.details.fieldErrors;
          const errors: string[] = [];
          for (const field in details) {
            errors.push(`${field}: ${details[field].join(', ')}`);
          }
          this.validationErrors.set(errors);
        } else {
          this.error.set(err.error?.message || 'Une erreur est survenue lors de l\'inscription.');
        }
      }
    });
  }
}
