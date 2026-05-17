import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterOutlet, RouterLinkActive } from '@angular/router';
import { CommonModule } from '@angular/common';
import { 
  LayoutDashboard, Users, Calendar, 
  Pill, Bell, MessageSquare, User, 
  LogOut, Plus, Search, Brain, 
  Menu, X, ClipboardList, ShieldAlert
} from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { AuthService } from '../../../core/auth/auth.service';
import { NotificationService } from '../../../core/notification/notification.service';

@Component({
  selector: 'cc-doctor-shell',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive, LucideAngularModule],
  templateUrl: './doctor-shell.component.html',
  styleUrls: ['./doctor-shell.component.css']
})
export class DoctorShellComponent {
  private auth = inject(AuthService);
  private router = inject(Router);
  public notif = inject(NotificationService);

  isSidebarCollapsed = false;
  user = this.auth.currentUser;

  readonly Dashboard = LayoutDashboard;
  readonly Users = Users;
  readonly Calendar = Calendar;
  readonly Pill = Pill;
  readonly Bell = Bell;
  readonly MessageSquare = MessageSquare;
  readonly User = User;
  readonly LogOut = LogOut;
  readonly Brain = Brain;
  readonly ClipboardList = ClipboardList;
  readonly ShieldAlert = ShieldAlert;

  logout() {
    this.auth.logout();
    this.router.navigate(['/auth/login']);
  }
}
