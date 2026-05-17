import { Injectable, signal } from '@angular/core';

export type ToastKind = 'success' | 'error' | 'info';

export interface Toast {
  id: string;
  kind: ToastKind;
  title: string;
  message?: string;
  createdAt: number;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly toasts = signal<Toast[]>([]);

  success(title: string, message?: string) {
    this.push({ kind: 'success', title, message });
  }

  error(title: string, message?: string) {
    this.push({ kind: 'error', title, message });
  }

  info(title: string, message?: string) {
    this.push({ kind: 'info', title, message });
  }

  dismiss(id: string) {
    this.toasts.update((items) => items.filter((t) => t.id !== id));
  }

  private push(input: { kind: ToastKind; title: string; message?: string }) {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const toast: Toast = { id, createdAt: Date.now(), ...input };
    this.toasts.update((items) => [toast, ...items].slice(0, 5));
    window.setTimeout(() => this.dismiss(id), 4500);
  }
}

