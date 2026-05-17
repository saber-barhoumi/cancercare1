import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, signal, inject } from '@angular/core';
import { Bell, CheckCircle, Info, AlertTriangle, Trash2 } from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { ApiService } from '../../../../core/http/api.service';
import { NotificationService } from '../../../../core/notification/notification.service';

@Component({
  selector: 'cc-patient-notifications',
  standalone: true,
  imports: [CommonModule, DatePipe, LucideAngularModule],
  templateUrl: './notifications.component.html',
  styleUrls: ['./notifications.component.css']
})
export class PatientNotificationsComponent implements OnInit {
  private api = inject(ApiService);
  public notif = inject(NotificationService);

  readonly Bell = Bell;
  readonly Trash2 = Trash2;

  notifications = signal<any[]>([]);

  ngOnInit() {
    this.load();
  }

  load() {
    this.api.get<any>('/notifications').subscribe({
      next: (res) => {
        this.notifications.set(res.notifications || []);
        this.notif.refreshCount();
      },
      error: (err) => console.error(err)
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
