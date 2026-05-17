import { Injectable, signal, computed, inject } from '@angular/core';
import { ApiService } from './api.service';
import { AuthService } from './auth.service';
import { timer, switchMap, filter, of } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private api = inject(ApiService);
  private auth = inject(AuthService);

  private _unreadCount = signal(0);
  public unreadCount = computed(() => this._unreadCount());

  constructor() {
    // Poll for notifications every 30 seconds if logged in
    timer(0, 30000).pipe(
      filter(() => !!this.auth.currentUser()),
      switchMap(() => this.api.get<{ count: number }>('/notifications/unread-count')),
    ).subscribe({
      next: (res) => this._unreadCount.set(res.count || 0),
      error: () => console.warn('Failed to fetch notification count')
    });
  }

  public refreshCount() {
    if (!this.auth.currentUser()) return;
    this.api.get<{ count: number }>('/notifications/unread-count').subscribe(res => {
      this._unreadCount.set(res.count || 0);
    });
  }

  public decrement() {
    this._unreadCount.update(c => Math.max(0, c - 1));
  }

  public clear() {
    this._unreadCount.set(0);
  }
}
