import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-contact',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './contact.component.html',
  styleUrls: ['./contact.component.css']
})
export class ContactComponent {
  formData = { name: '', email: '', subject: '', message: '' };

  onSubmit() {
    console.log('Form submitted:', this.formData);
    alert('Merci ! Votre message a bien été envoyé.');
    this.formData = { name: '', email: '', subject: '', message: '' };
  }
}
