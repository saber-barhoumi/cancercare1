import { Injectable, signal } from '@angular/core';

export type ThemeMode = 'light' | 'dark' | 'system';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly mode = signal<ThemeMode>(this.readMode());

  constructor() {
    this.apply();
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => this.apply());
  }

  setMode(mode: ThemeMode) {
    this.mode.set(mode);
    localStorage.setItem('cc_theme_mode', mode);
    this.apply();
  }

  toggle() {
    const current = this.effectiveTheme();
    this.setMode(current === 'dark' ? 'light' : 'dark');
  }

  effectiveTheme(): 'light' | 'dark' {
    const mode = this.mode();
    if (mode === 'system') return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    return mode;
  }

  apply() {
    const theme = this.effectiveTheme();
    document.documentElement.setAttribute('data-theme', theme);
  }

  private readMode(): ThemeMode {
    const raw = localStorage.getItem('cc_theme_mode');
    if (raw === 'light' || raw === 'dark' || raw === 'system') return raw;
    return 'system';
  }
}

