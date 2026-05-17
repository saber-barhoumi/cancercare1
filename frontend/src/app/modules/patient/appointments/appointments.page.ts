import { CommonModule } from '@angular/common';
import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { 
  Calendar, Clock, MapPin, 
  Plus, CalendarRange, AlertCircle, 
  CheckCircle2, X, Search, Info, Video
} from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { ApiService } from '../../../core/api.service';
import { ToastService } from '../../../shared/toast/toast.service';
import { futureDateValidator } from '../../../core/validators';

@Component({
  selector: 'cc-patient-appointments',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, LucideAngularModule],
  templateUrl: './appointments.page.html',
  styleUrls: ['./appointments.page.css']
})
export class PatientAppointmentsPage implements OnInit {
  private api = inject(ApiService);
  private fb = inject(FormBuilder);
  private toast = inject(ToastService);

  readonly iconPlus = Plus;
  readonly iconClock = Clock;
  readonly iconX = X;
  readonly iconSearch = Search;
  readonly iconCheckCircle2 = CheckCircle2;
  readonly iconAlertCircle = AlertCircle;
  readonly iconInfo = Info;
  readonly iconCalendarRange = CalendarRange;
  readonly iconVideo = Video;
  readonly iconMapPin = MapPin;
  readonly iconCalendar = Calendar;

  appointments = signal<any[]>([]);
  doctors = signal<any[]>([]);
  activeTab = signal<'pending' | 'upcoming' | 'history'>('upcoming');
  
  // Search for request form
  filteredDoctors = signal<any[]>([]);
  selectedDoctor = signal<any | null>(null);
  showDoctorDropdown = signal(false);

  // Search for planning viewer
  showPlanningModal = signal(false);
  filteredDoctorsPlanning = signal<any[]>([]);
  selectedDoctorPlanning = signal<any | null>(null);
  showDoctorDropdownPlanning = signal(false);
  doctorPlanningView = signal<{ availability: any[], blocks: any[] }>({ availability: [], blocks: [] });
  minDate = new Date().toISOString().split('T')[0];
  availableSlots = ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00'];
  loading = signal(false);
  showModal = signal(false);

  // Doctor planning (absences) for request form
  doctorPlanning = signal<{ availability: any[], blocks: any[] }>({ availability: [], blocks: [] });

  requestForm = this.fb.group({
    doctorId: ['', Validators.required],
    doctorSearch: [''],
    date: ['', [Validators.required, futureDateValidator()]],
    time: ['', Validators.required],
    type: ['follow_up', Validators.required],
    reason: ['', Validators.required]
  });

  upcomingAppointments = computed(() => 
    this.appointments().filter(a => new Date(a.startsAt) >= new Date() && a.status !== 'cancelled')
      .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())
  );

  pendingCount = computed(() => this.appointments().filter(a => a.status === 'requested').length);
  confirmedCount = computed(() => this.appointments().filter(a => a.status === 'confirmed').length);

  filteredApts = computed(() => {
    const tab = this.activeTab();
    const list = this.appointments();
    if (tab === 'pending') return list.filter(a => a.status === 'requested');
    if (tab === 'upcoming') return list.filter(a => a.status === 'confirmed' && new Date(a.startsAt) >= new Date());
    return list.filter(a => a.status === 'done' || a.status === 'cancelled' || a.status === 'refused' || new Date(a.startsAt) < new Date());
  });

  statusLabel(status: string) {
    const map: any = {
      requested: 'En attente',
      confirmed: 'Confirmé',
      done: 'Terminé',
      cancelled: 'Annulé',
      refused: 'Refusé'
    };
    return map[status] || status;
  }

  blockedMessage = computed(() => {
    const dateStr = this.requestForm.get('date')?.value;
    if (!dateStr || !this.doctorPlanning().blocks.length) return null;
    const selectedDate = new Date(dateStr);
    const block = this.doctorPlanning().blocks.find(b => {
      const start = new Date(b.startsAt);
      const end = new Date(b.endsAt);
      selectedDate.setHours(0,0,0,0);
      start.setHours(0,0,0,0);
      end.setHours(0,0,0,0);
      return selectedDate >= start && selectedDate <= end;
    });
    return block ? `Indisponible : ${block.reason || 'Congés/Séminaire'}` : null;
  });

  next14Days = computed(() => {
    const days = [];
    const now = new Date();
    for (let i = 0; i < 14; i++) {
      const d = new Date(now);
      d.setDate(now.getDate() + i);
      d.setHours(0,0,0,0);
      
      const block = this.doctorPlanningView().blocks.find(b => {
        const s = new Date(b.startsAt);
        const e = new Date(b.endsAt);
        s.setHours(0,0,0,0);
        e.setHours(0,0,0,0);
        return d >= s && d <= e;
      });
      
      days.push({
        date: d,
        isBlocked: !!block,
        reason: block?.reason
      });
    }
    return days;
  });

  ngOnInit() {
    this.loadAppointments();
    this.loadDoctors();
  }

  loadAppointments() {
    this.api.get<any>('/appointments').subscribe(res => this.appointments.set(res.appointments || []));
  }

  loadDoctors() {
    this.api.get<any>('/doctors').subscribe(res => this.doctors.set(res.doctors || []));
  }

  openRequestModal() {
    this.requestForm.reset({ type: 'follow_up' });
    this.selectedDoctor.set(null);
    this.doctorPlanning.set({ availability: [], blocks: [] });
    this.showModal.set(true);
  }

  onDoctorSearch(event: any) {
    const query = event.target.value.toLowerCase().trim();
    if (query.length < 2) {
      this.filteredDoctors.set([]);
      this.showDoctorDropdown.set(false);
      return;
    }
    const filtered = this.doctors().filter(doc => 
      doc.email.toLowerCase().includes(query) ||
      `${doc.firstName} ${doc.lastName}`.toLowerCase().includes(query)
    );
    this.filteredDoctors.set(filtered);
    this.showDoctorDropdown.set(true);
  }

  selectDoctor(doctor: any) {
    this.selectedDoctor.set(doctor);
    this.requestForm.patchValue({ doctorId: doctor._id, doctorSearch: doctor.email });
    this.showDoctorDropdown.set(false);
    this.api.get<any>(`/doctors/${doctor._id}/planning`).subscribe(res => this.doctorPlanning.set(res));
  }

  // PLANNING VIEWER LOGIC
  openPlanningModal() {
    this.selectedDoctorPlanning.set(null);
    this.filteredDoctorsPlanning.set([]);
    this.showPlanningModal.set(true);
  }

  onDoctorSearchPlanning(event: any) {
    const query = event.target.value.toLowerCase().trim();
    if (query.length < 2) {
      this.filteredDoctorsPlanning.set([]);
      this.showDoctorDropdownPlanning.set(false);
      return;
    }
    const filtered = this.doctors().filter(doc => 
      doc.email.toLowerCase().includes(query) ||
      `${doc.firstName} ${doc.lastName}`.toLowerCase().includes(query)
    );
    this.filteredDoctorsPlanning.set(filtered);
    this.showDoctorDropdownPlanning.set(true);
  }

  selectDoctorPlanning(doctor: any) {
    this.selectedDoctorPlanning.set(doctor);
    this.showDoctorDropdownPlanning.set(false);
    this.api.get<any>(`/doctors/${doctor._id}/planning`).subscribe(res => this.doctorPlanningView.set(res));
  }

  startBookingWithSelected() {
    if (!this.selectedDoctorPlanning()) return;
    const doc = this.selectedDoctorPlanning();
    this.showPlanningModal.set(false);
    this.openRequestModal();
    this.selectDoctor(doc);
  }

  submitRequest() {
    if (this.requestForm.invalid || this.blockedMessage()) return;
    this.loading.set(true);
    const { doctorId, date, time, type, reason } = this.requestForm.value;
    const startsAt = new Date(`${date}T${time}`).toISOString();

    this.api.post<any>('/appointments', { doctorId, startsAt, type, reason }).subscribe({
      next: () => {
        this.toast.success('Demande envoyée');
        this.showModal.set(false);
        this.loadAppointments();
      },
      error: (err) => this.toast.error(err.error?.message || 'Erreur'),
      complete: () => this.loading.set(false)
    });
  }

  cancelAppointment(id: string) {
    if (confirm('Annuler ce rendez-vous ?')) {
      this.api.patch<any>(`/appointments/${id}/status`, { status: 'cancelled' }).subscribe(() => {
        this.loadAppointments();
        this.toast.info('Rendez-vous annulé');
      });
    }
  }
}
