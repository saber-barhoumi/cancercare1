import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ThemeService } from '../../../core/theme.service';
import { LucideAngularModule, Moon, Sun, Menu, X } from 'lucide-angular';

@Component({
  selector: 'cc-public-header',
  standalone: true,
  imports: [CommonModule, RouterModule, LucideAngularModule],
  templateUrl: './public-header.component.html',
  styleUrls: ['./public-header.component.css']
})
export class PublicHeaderComponent {
  public theme = inject(ThemeService);
  public isMobileMenuOpen = signal(false);
  
  readonly Sun = Sun;
  readonly Moon = Moon;
  readonly Menu = Menu;
  readonly X = X;
  
  readonly themeIcon = computed(() => this.theme.effectiveTheme() === 'dark' ? this.Sun : this.Moon);

  toggleMobileMenu() {
    this.isMobileMenuOpen.update(v => !v);
  }
}
