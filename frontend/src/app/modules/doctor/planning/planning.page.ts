import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators, FormsModule } from '@angular/forms';
import { 
  Calendar, Clock, CheckCircle2, XCircle, 
  Plus, ChevronLeft, ChevronRight, Ban, Trash2, CalendarDays
} from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { ApiService } from '../../../core/api.service';
import { ToastService } from '../../../shared/toast/toast.service';
import { AuthService } from '../../../core/auth.service';
import { Availability, LeaveBlock } from '../../../core/models';

@Component({
  selector: 'cc-doctor-planning',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, DatePipe, LucideAngularModule],
  templateUrl: './planning.page.html',
  styleUrls: ['./planning.page.css']
})
export class PlanningPage implements OnInit {
  private api = inject(ApiService);
  private toast = inject(ToastService);
  private fb = inject(FormBuilder);

  readonly iconChevronLeft = ChevronLeft;
  readonly iconChevronRight = ChevronRight;
  readonly iconClock = Clock;
  readonly iconBan = Ban;
  readonly iconPlus = Plus;
  readonly iconTrash = Trash2;

  currentDate = signal(new Date());
  availability = signal<Availability[]>([]);
  blocks = signal<LeaveBlock[]>([]);
  
  showAvailForm = signal(false);
  showLeaveForm = signal(false);
  saving = signal(false);
  todayStr = new Date().toISOString().split('T')[0];

  availForm = this.fb.group({
    dayOfWeek: [1, Validators.required],
    start: ['09:00', Validators.required],
    end: ['17:00', Validators.required]
  });

  leaveForm = this.fb.group({
    reason: ['', Validators.required],
    startsAt: ['', Validators.required],
    endsAt: ['', Validators.required]
  });

  daysOfWeek = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
  daysOfWeekFull = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];

  calendarDays = computed(() => {
    const date = this.currentDate();
    const year = date.getFullYear();
    const month = date.getMonth();

    const firstDay = new Date(year, month, 1).getDay();
    const normalizedFirstDay = firstDay === 0 ? 6 : firstDay - 1;
    
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();

    const days = [];
    
    // Prev month
    for (let i = normalizedFirstDay - 1; i >= 0; i--) {
      const d = new Date(year, month - 1, daysInPrevMonth - i);
      days.push(this.createDayObj(d, false));
    }

    // Current month
    for (let i = 1; i <= daysInMonth; i++) {
      const d = new Date(year, month, i);
      days.push(this.createDayObj(d, true));
    }

    // Next month
    const remaining = 42 - days.length;
    for (let i = 1; i <= remaining; i++) {
      const d = new Date(year, month + 1, i);
      days.push(this.createDayObj(d, false));
    }

    return days;
  });

  currentMonthLabel = computed(() => {
    return this.currentDate().toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  });

  ngOnInit() {
    this.loadData();
  }

  loadData() {
    this.api.get<any>('/doctors/availability').subscribe(res => this.availability.set(res.availability || []));
    this.api.get<any>('/doctors/blocks').subscribe(res => this.blocks.set(res.blocks || []));
  }

  createDayObj(date: Date, isCurrentMonth: boolean) {
    const dateStr = date.toISOString().split('T')[0];
    const todayStr = new Date().toISOString().split('T')[0];
    const dayOfWeek = date.getDay();
    
    const events = [];
    
    // Check if it's a work day
    const isWorkDay = this.availability().find(a => a.dayOfWeek === dayOfWeek);
    if (isWorkDay) {
      events.push({ _id: 'work-' + dayOfWeek, label: `${isWorkDay.start}-${isWorkDay.end}`, type: 'work' });
    }

    // Check if it's a leave day
    const leave = this.blocks().find(b => {
      const start = new Date(b.startsAt).toISOString().split('T')[0];
      const end = new Date(b.endsAt).toISOString().split('T')[0];
      return dateStr >= start && dateStr <= end;
    });
    if (leave) {
      events.push({ _id: leave._id, label: leave.reason || 'Congés', type: 'leave' });
    }

    return {
      num: date.getDate(),
      date: dateStr,
      isToday: dateStr === todayStr,
      isCurrentMonth,
      events
    };
  }

  prevMonth() {
    this.currentDate.update(d => new Date(d.getFullYear(), d.getMonth() - 1, 1));
  }

  nextMonth() {
    this.currentDate.update(d => new Date(d.getFullYear(), d.getMonth() + 1, 1));
  }

  goToToday() {
    this.currentDate.set(new Date());
  }

  submitAvail() {
    if (this.availForm.invalid) return;
    this.saving.set(true);
    const val = this.availForm.value;
    this.api.post('/doctors/availability', val).subscribe({
      next: () => {
        this.toast.success('Horaire enregistré');
        this.showAvailForm.set(false);
        this.loadData();
      },
      error: () => this.toast.error("Erreur lors de l'enregistrement"),
      complete: () => this.saving.set(false)
    });
  }

  deleteAvailability(slot: any) {
    this.api.delete(`/doctors/availability/${slot.dayOfWeek}`).subscribe(() => {
      this.toast.info('Horaire supprimé');
      this.loadData();
    });
  }

  submitLeave() {
    if (this.leaveForm.invalid) return;
    this.saving.set(true);
    const val = this.leaveForm.value;
    this.api.post('/doctors/blocks', val).subscribe({
      next: () => {
        this.toast.success('Période bloquée enregistrée');
        this.showLeaveForm.set(false);
        this.loadData();
        this.leaveForm.reset();
      },
      error: () => this.toast.error("Erreur lors du blocage"),
      complete: () => this.saving.set(false)
    });
  }

  deleteBlock(id: string) {
    this.api.delete(`/doctors/blocks/${id}`).subscribe(() => {
      this.toast.info('Absence annulée');
      this.loadData();
    });
  }
}
