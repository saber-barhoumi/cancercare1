import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { HeartPulse, Github, Twitter, Linkedin, Mail, Phone, MapPin } from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';

@Component({
  selector: 'cc-footer',
  standalone: true,
  imports: [CommonModule, RouterLink, LucideAngularModule],
  templateUrl: './footer.component.html',
  styleUrls: ['./footer.component.css']
})
export class FooterComponent {
  readonly HeartPulse = HeartPulse;
  readonly iconTwitter = Twitter;
  readonly iconLinkedin = Linkedin;
  readonly iconGithub = Github;
  readonly iconMail = Mail;
  readonly iconPhone = Phone;
  readonly iconMap = MapPin;
}
