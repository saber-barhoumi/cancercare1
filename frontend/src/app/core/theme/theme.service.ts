import { Injectable, signal } from '@angular/core';

type Theme = 'light' | 'dark';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly themeSignal = signal<Theme>(this.readTheme());

  constructor() {
    this.applyTheme();
  }

  get theme() {
    return this.themeSignal.asReadonly();
  }

  toggleTheme(): void {
    const newTheme: Theme = this.themeSignal() === 'light' ? 'dark' : 'light';
    this.themeSignal.set(newTheme);
    localStorage.setItem('cc_theme', newTheme);
    this.applyTheme();
  }

  setTheme(theme: Theme): void {
    this.themeSignal.set(theme);
    localStorage.setItem('cc_theme', theme);
    this.applyTheme();
  }

  private applyTheme(): void {
    const theme = this.themeSignal();
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }

  private readTheme(): Theme {
    const stored = localStorage.getItem('cc_theme');
    return (stored as Theme) || 'light';
  }
}
