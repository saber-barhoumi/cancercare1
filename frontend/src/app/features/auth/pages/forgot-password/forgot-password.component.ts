import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../../core/auth/auth.service';
import { Router, RouterLink } from '@angular/router';
import { PublicHeaderComponent } from '../../../../shared/components/public-header/public-header.component';

@Component({
  selector: 'cc-forgot-password',
  standalone: true,
  imports: [FormsModule, RouterLink, PublicHeaderComponent],
  templateUrl: './forgot-password.component.html',
  styleUrls: ['./forgot-password.component.css']
})
export class ForgotPasswordComponent {
  email = '';
  code = '';
  newPassword = '';

  step = signal(1);
  message = signal('');
  error = signal('');

  constructor(private auth: AuthService, private router: Router) { }

  buttonText(): string {
    return this.step() === 1
      ? 'Envoyer le code'
      : this.step() === 2
        ? 'Vérifier le code'
        : 'Changer le mot de passe';
  }

  submit(): void {
    this.error.set('');
    this.message.set('');

    if (this.step() === 1) {
      this.auth.forgotPassword(this.email).subscribe({
        next: (response) => {
          this.message.set(response.message);
          this.step.set(2);
        },
        error: (err) =>
          this.error.set(err.error?.message || 'Envoi impossible')
      });
    }

    else if (this.step() === 2) {
      this.auth.verifyResetCode(this.email, this.code).subscribe({
        next: (response) => {
          this.message.set(response.message);
          this.step.set(3);
        },
        error: (err) =>
          this.error.set(err.error?.message || 'Code invalide')
      });
    }

    else {
      this.auth.resetPassword(this.email, this.code, this.newPassword).subscribe({
        next: (response) => {
          this.message.set(response.message);
          setTimeout(() => {
            this.router.navigate(['/auth/login']);
          }, 2000);
        },
        error: (err) =>
          this.error.set(err.error?.message || 'Réinitialisation impossible')
      });
    }
  }
}
