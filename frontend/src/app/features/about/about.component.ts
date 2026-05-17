import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-about',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './about.component.html',
  styleUrls: ['./about.component.css']
})
export class AboutComponent {
  stats = [
    { label: 'Patients Accompagnés', value: '5000+', icon: '👥' },
    { label: 'Experts Médicaux', value: '150+', icon: '👨‍⚕️' },
    { label: 'Centres Partenaires', value: '45', icon: '🏥' },
    { label: 'Taux de Satisfaction', value: '98%', icon: '⭐' }
  ];
}
