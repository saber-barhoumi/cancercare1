import { Component, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../../core/auth/auth.service';
import { LucideAngularModule, Mail, Lock, ArrowLeft, Eye, EyeOff } from 'lucide-angular';

@Component({
  selector: 'cc-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, LucideAngularModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent {
  private auth = inject(AuthService);
  private router = inject(Router);

  email = '';
  password = '';
  showPassword = signal(false);
  loading = signal(false);
  error = signal('');

  readonly Mail = Mail;
  readonly Lock = Lock;
  readonly ArrowLeft = ArrowLeft;
  readonly Eye = Eye;
  readonly EyeOff = EyeOff;

  async submit() {
    if (!this.email || !this.password) {
      this.error.set('Veuillez remplir tous les champs.');
      return;
    }

    this.loading.set(true);
    this.error.set('');

    this.auth.login({ email: this.email, password: this.password, rememberMe: false }).subscribe({
      next: (response) => {
        const role = response.user.role.toLowerCase();
        this.router.navigate([`/${role}/dashboard`]);
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Identifiants invalides');
        this.loading.set(false);
      }
    });
  }
}
