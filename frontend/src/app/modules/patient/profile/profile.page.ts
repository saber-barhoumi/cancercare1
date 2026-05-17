import { CommonModule } from '@angular/common';
import { Component, OnInit, signal, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators, FormsModule } from '@angular/forms';
import { LucideAngularModule, User, Mail, Phone, Save, HeartPulse, Trash2 } from 'lucide-angular';
import { AuthService } from '../../../core/auth.service';

@Component({
  selector: 'cc-patient-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, LucideAngularModule],
  templateUrl: './profile.page.html',
  styleUrls: ['./profile.page.css']
})
export class PatientProfilePage implements OnInit {

  private auth = inject(AuthService);

  readonly User = User;
  readonly HeartPulse = HeartPulse;
  readonly Save = Save;
  readonly Trash2 = Trash2;

  user = signal<any>(null);

  userForm = new FormBuilder().group({
    firstName: [''],
    lastName: [''],
    email: [''],
    phone: ['']
  });

  medicalProfile = {
    cancerType: 'Poumon',
    stage: 'Stade I',
    allergies: ''
  };

  ngOnInit() {
    this.user.set(this.auth.currentUser());
    if (this.user()) this.userForm.patchValue(this.user());
  }

  updatePersonal() {}
  updateMedical() {}
}