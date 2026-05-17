import { Injectable, signal, computed } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { ApiService } from '../http/api.service';

export interface Notification {
  _id: string;
  userId: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  readAt?: string | Date;
  createdAt: string | Date;
  link?: string;
}

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly notifications$ = new BehaviorSubject<Notification[]>([]);
  
  notifications = signal<Notification[]>([]);
  unreadCount = computed(() => this.notifications().filter(n => !n.readAt).length);

  constructor(private api: ApiService) {
    this.refreshCount();
  }

  getNotifications(): Observable<Notification[]> {
    return this.notifications$.asObservable();
  }

  refreshCount(): void {
    this.api.get<any>('/notifications').subscribe({
      next: (res) => {
        const list = res.notifications || [];
        this.notifications.set(list);
        this.notifications$.next(list);
      },
      error: () => console.error('Failed to fetch notifications')
    });
  }

  decrement(): void {
    // We can just refresh or manually update the signal
    this.refreshCount();
  }

  markAsRead(notificationId: string): Observable<void> {
    return this.api.patch<void>(`/notifications/${notificationId}`, { read: true });
  }

  deleteNotification(notificationId: string): Observable<void> {
    return this.api.delete<void>(`/notifications/${notificationId}`);
  }
}
