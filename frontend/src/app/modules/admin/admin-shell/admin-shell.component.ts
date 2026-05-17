import { Component, inject, signal } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule } from '@angular/common';
import { 
  LayoutDashboard, Users, FileText, 
  BarChart3, ShieldCheck, LogOut, 
  Settings, Bell, Search, Menu, X,
  Activity
} from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { AuthService } from '../../../core/auth/auth.service';

@Component({
  selector: 'cc-admin-shell',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive, LucideAngularModule],
  templateUrl: './admin-shell.component.html',
  styleUrls: ['./admin-shell.component.css']
})
export class AdminShellComponent {
  private auth = inject(AuthService);
  
  readonly LayoutDashboard = LayoutDashboard;
  readonly Users = Users;
  readonly FileText = FileText;
  readonly BarChart3 = BarChart3;
  readonly ShieldCheck = ShieldCheck;
  readonly LogOut = LogOut;
  readonly Settings = Settings;
  readonly Bell = Bell;
  readonly Search = Search;
  readonly Menu = Menu;
  readonly X = X;
  readonly Activity = Activity;

  user = this.auth.currentUser;
  isSidebarOpen = signal(true);

  toggleSidebar() {
    this.isSidebarOpen.update(v => !v);
  }

  logout() {
    this.auth.logout();
  }
}
