import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, computed, signal } from '@angular/core';
import { ApiService } from '../../../core/api.service';

type NotificationItem = {
  _id: string;
  title: string;
  body: string;
  type: string;
  channel: string;
  data?: any;
  readAt?: string | null;
  createdAt?: string;
};

@Component({
  selector: 'cc-notifications-center',
  standalone: true,
  imports: [CommonModule, DatePipe],
  templateUrl: './notifications-center.component.html',
  styleUrls: ['./notifications-center.component.css']
})
export class NotificationsCenterComponent implements OnInit {
  readonly open = signal(false);
  readonly loading = signal(false);
  readonly items = signal<NotificationItem[]>([]);
  readonly unread = signal(0);

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.refresh();
  }

  toggle() {
    this.open.set(!this.open());
    if (this.open()) this.refresh();
  }

  refresh() {
    this.loading.set(true);
    this.api.get<any>('/notifications').subscribe({
      next: (data) => {
        this.items.set(data.notifications || []);
        this.unread.set(data.unread || 0);
      },
      error: () => undefined,
      complete: () => this.loading.set(false)
    });
  }

  markRead(n: NotificationItem) {
    if (n.readAt) return;
    this.api.patch<any>(`/notifications/${n._id}/read`, {}).subscribe({
      next: () => this.refresh(),
      error: () => undefined
    });
  }
}

