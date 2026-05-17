import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Send } from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { ApiService } from '../../../core/api.service';

@Component({
  selector: 'cc-chatbot',
  standalone: true,
  imports: [FormsModule, LucideAngularModule],
  templateUrl: './chatbot.component.html',

  styleUrls: ['./chatbot.component.css']
})
export class ChatbotComponent {

  readonly Send = Send;

  message = '';

  messages = signal([
    { role: 'assistant', content: 'Hi 👋 كيف نجم نعاونك؟' }
  ]);

  constructor(private api: ApiService) {}

  ask(): void {

    if (!this.message.trim()) return;

    const text = this.message;

    this.messages.update(m => [
      ...m,
      { role: 'user', content: text }
    ]);

    this.message = '';

    this.api.post<any>('/chatbot/ask', { message: text })
      .subscribe(res => {
        this.messages.update(m => [
          ...m,
          { role: 'assistant', content: res.answer }
        ]);
      });
  }
}