import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { 
  Calendar, Clock, ChevronLeft, ChevronRight, 
  MapPin, Video, User, Plus, Filter, 
  CheckCircle2, AlertCircle, MoreHorizontal
} from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { ApiService } from '../../../../core/http/api.service';

@Component({
  selector: 'cc-doctor-planning',
  standalone: true,
  imports: [CommonModule, DatePipe, LucideAngularModule, RouterLink],
  templateUrl: './planning.component.html',
  styleUrls: ['./planning.component.css']
})
export class PlanningComponent implements OnInit {
  private api = inject(ApiService);

  readonly Calendar = Calendar;
  readonly Clock = Clock;
  readonly ChevronLeft = ChevronLeft;
  readonly ChevronRight = ChevronRight;
  readonly MapPin = MapPin;
  readonly Video = Video;
  readonly Plus = Plus;
  readonly MoreHorizontal = MoreHorizontal;

  viewDate = new Date();
  weekDays = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
  selectedDate = signal<string>(new Date().toISOString().split('T')[0]);
  appointments = signal<any[]>([]);

  calendarDays = computed(() => {
    const days = [];
    const firstDay = new Date(this.viewDate.getFullYear(), this.viewDate.getMonth(), 1);
    const lastDay = new Date(this.viewDate.getFullYear(), this.viewDate.getMonth() + 1, 0);
    
    // Fill previous month days
    let startDay = firstDay.getDay(); 
    if (startDay === 0) startDay = 7; // Sunday fix
    for (let i = startDay - 1; i > 0; i--) {
      const d = new Date(firstDay);
      d.setDate(firstDay.getDate() - i);
      days.push({ date: d, isCurrentMonth: false, dateString: d.toISOString().split('T')[0] });
    }

    // Current month
    for (let i = 1; i <= lastDay.getDate(); i++) {
      const d = new Date(this.viewDate.getFullYear(), this.viewDate.getMonth(), i);
      days.push({ date: d, isCurrentMonth: true, dateString: d.toISOString().split('T')[0] });
    }

    // Fill next month days
    const remaining = 42 - days.length;
    for (let i = 1; i <= remaining; i++) {
      const d = new Date(lastDay);
      d.setDate(lastDay.getDate() + i);
      days.push({ date: d, isCurrentMonth: false, dateString: d.toISOString().split('T')[0] });
    }

    return days;
  });

  selectedDayAppointments = computed(() => {
    const sel = this.selectedDate();
    return this.appointments().filter(a => a.startsAt.startsWith(sel));
  });

  ngOnInit() {
    this.load();
  }

  load() {
    this.api.get<any>('/doctors/appointments').subscribe(res => {
      this.appointments.set(res.appointments || []);
    });
  }

  isToday(date: Date) {
    const today = new Date();
    return date.getDate() === today.getDate() && 
           date.getMonth() === today.getMonth() && 
           date.getFullYear() === today.getFullYear();
  }

  getAptsForDay(dateString: string) {
    return this.appointments().filter(a => a.startsAt.startsWith(dateString));
  }

  prevMonth() {
    this.viewDate = new Date(this.viewDate.getFullYear(), this.viewDate.getMonth() - 1, 1);
    this.load();
  }

  nextMonth() {
    this.viewDate = new Date(this.viewDate.getFullYear(), this.viewDate.getMonth() + 1, 1);
    this.load();
  }
}
