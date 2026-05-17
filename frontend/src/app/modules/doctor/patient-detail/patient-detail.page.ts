import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, signal, computed } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { 
  User, Activity, Pill, FileText, Calendar, 
  ChevronLeft, Phone, Mail, MapPin, AlertCircle
} from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { ApiService } from '../../../core/api.service';

@Component({
  selector: 'cc-patient-detail-page',
  standalone: true,
  imports: [CommonModule, DatePipe, RouterLink, LucideAngularModule],
  templateUrl: './patient-detail.page.html',
  styleUrls: ['./patient-detail.page.css']
})
export class PatientDetailPage implements OnInit {
  readonly ChevronLeft = ChevronLeft;
  readonly FileText = FileText;
  readonly Activity = Activity;
  readonly Mail = Mail;
  readonly Phone = Phone;
  readonly MapPin = MapPin;
  readonly Pill = Pill;
  readonly Calendar = Calendar;
  readonly AlertCircle = AlertCircle;
  id: string = '';
  loading = signal(true);
  error = signal('');
  data = signal<any>(null);
  age = computed(() => {
    const bDate = this.data()?.record?.patient?.patientProfile?.birthDate;
    if (!bDate) return 'N/A';
    const birthYear = new Date(bDate).getFullYear();
    return new Date().getFullYear() - birthYear;
  });

  constructor(
    private route: ActivatedRoute,
    private api: ApiService
  ) {}

  ngOnInit() {
    this.id = this.route.snapshot.paramMap.get('id') || '';
    if (this.id) this.load();
  }

  load() {
    this.loading.set(true);
    this.api.get<any>(`/doctors/patients/${this.id}/record`).subscribe({
      next: (res) => {
        this.data.set(res);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Impossible de charger le patient');
        this.loading.set(false);
      }
    });
  }
}
