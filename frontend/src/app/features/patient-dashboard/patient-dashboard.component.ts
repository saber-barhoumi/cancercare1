import { CommonModule } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  Pill,
  Activity,
  FileText,
  CheckCircle2,
  Calendar
} from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { ApiService } from '../../core/api.service';

@Component({
  selector: 'cc-patient-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, LucideAngularModule],
  templateUrl: './patient-dashboard.component.html',
  styleUrls: ['./patient-dashboard.component.css']
})
export class PatientDashboardComponent implements OnInit {

  readonly Pill = Pill;
  readonly Activity = Activity;
  readonly FileText = FileText;
  readonly CheckCircle2 = CheckCircle2;
  readonly Calendar = Calendar;

  data = signal<any>(null);

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.api.get('/patients/dashboard')
      .subscribe(res => this.data.set(res));
  }

  markTaken(id: string): void {
    this.api.post(`/treatments/${id}/adherence`, { status: 'taken' })
      .subscribe(() => this.load());
  }
}