import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { NotificationService } from '../../../core/notification/notification.service';
import { ChatbotFloatingComponent } from '../../../shared/components/chatbot-floating/chatbot-floating.component';

@Component({
  selector: 'cc-patient-shell',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterOutlet, ChatbotFloatingComponent],
  templateUrl: './patient-shell.component.html',
  styleUrls: ['./patient-shell.component.css']
})
export class PatientShellComponent {
  private auth = inject(AuthService);
  private router = inject(Router);
  public notif = inject(NotificationService);

  logout() {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}