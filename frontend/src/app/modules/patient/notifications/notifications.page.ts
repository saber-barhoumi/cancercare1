import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { Bell, CheckCircle, Info, AlertTriangle, Trash2 } from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { ApiService } from '../../../core/api.service';
import { NotificationService } from '../../../core/notification.service';
import { ToastService } from '../../../shared/toast/toast.service';

@Component({
  selector: 'cc-patient-notifications-page',
  standalone: true,
  imports: [CommonModule, DatePipe, LucideAngularModule],
  templateUrl: './notifications.page.html',
  styleUrls: ['./notifications.page.css']
})
export class PatientNotificationsPage implements OnInit {
  readonly Bell = Bell;
  readonly Trash2 = Trash2;

  notifications = signal<any[]>([]);

  constructor(private api: ApiService, private toast: ToastService, public notif: NotificationService) {}

  ngOnInit() {
    this.load();
  }

  load() {
    this.api.get<any>('/notifications').subscribe({
      next: (res) => {
        this.notifications.set(res.notifications || []);
        this.notif.refreshCount();
      },
      error: () => this.toast.error('Impossible de charger les notifications')
    });
  }

  getIcon(type: string) {
    switch (type) {
      case 'prescription': return Info;
      case 'appointment': return CheckCircle;
      case 'urgent': return AlertTriangle;
      default: return Bell;
    }
  }

  markAllAsRead() {
    this.api.patch('/notifications/read-all', {}).subscribe(() => {
      this.load();
    });
  }

  deleteNotif(id: string) {
    this.api.delete(`/notifications/${id}`).subscribe(() => {
      this.notifications.update(list => list.filter(n => n._id !== id));
      this.notif.decrement();
    });
  }
}
