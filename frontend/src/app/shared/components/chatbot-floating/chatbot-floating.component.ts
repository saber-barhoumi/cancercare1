import { Component, signal, inject, ViewChild, ElementRef, AfterViewChecked, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { 
  Bot, X, Send, Paperclip, 
  Sparkles, Loader2, CheckCircle2, 
  AlertTriangle, Info, ChevronRight,
  FileSearch, Image as ImageIcon, MoreVertical,
  History, MessageSquare, Heart, ShieldAlert
} from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../../core/http/api.service';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  urgent?: boolean;
  timestamp: Date;
  pipelineSteps?: any[];
  documentUrl?: string;
}

@Component({
  selector: 'cc-chatbot-floating',
  standalone: true,
  imports: [CommonModule, LucideAngularModule, FormsModule],
  templateUrl: './chatbot-floating.component.html',
  styleUrls: ['./chatbot-floating.component.css']
})
export class ChatbotFloatingComponent implements OnInit, AfterViewChecked {
  private api = inject(ApiService);
  @ViewChild('scrollContainer') private scrollContainer!: ElementRef;

  isOpen = signal(false);
  userInput = '';
  isTyping = signal(false);
  hasUnread = signal(false);
  messages = signal<Message[]>([]);

  readonly iconBot = Bot;
  readonly iconX = X;
  readonly iconSend = Send;
  readonly iconAlert = AlertTriangle;
  readonly iconMore = MoreVertical;

  ngOnInit() {
    this.loadHistory();
    if (this.messages().length === 0) {
      this.messages.set([{
        role: 'assistant',
        content: "Bonjour. Je peux vous aider avec des informations générales et du soutien. En cas d'urgence, contactez immédiatement un professionnel de santé.",
        timestamp: new Date()
      }]);
    }
  }

  ngAfterViewChecked() {
    this.scrollToBottom();
  }

  toggleChat() {
    this.isOpen.set(!this.isOpen());
    if (this.isOpen()) {
      this.hasUnread.set(false);
      setTimeout(() => this.scrollToBottom(), 100);
    }
  }

  scrollToBottom() {
    if (this.scrollContainer) {
      this.scrollContainer.nativeElement.scrollTop = this.scrollContainer.nativeElement.scrollHeight;
    }
  }

  loadHistory() {
    const history = localStorage.getItem('cc_chat_history');
    if (history) {
      try {
        const parsed = JSON.parse(history);
        this.messages.set(parsed.map((m: any) => ({ ...m, timestamp: new Date(m.timestamp) })));
      } catch (e) {
        console.error('Failed to load chat history');
      }
    }
  }

  saveHistory() {
    localStorage.setItem('cc_chat_history', JSON.stringify(this.messages()));
  }

  quickAsk(text: string) {
    this.userInput = text;
    this.send();
  }

  send() {
    const text = this.userInput.trim();
    if (!text || this.isTyping()) return;

    const userMsg: Message = { role: 'user', content: text, timestamp: new Date() };
    this.messages.update(m => [...m, userMsg]);
    this.userInput = '';
    this.isTyping.set(true);
    this.saveHistory();

    this.api.post<any>('/chatbot/ask', { message: text }).subscribe({
      next: (res) => {
        const botMsg: Message = { 
          role: 'assistant', 
          content: res.answer, 
          urgent: res.urgent,
          timestamp: new Date() 
        };
        this.messages.update(m => [...m, botMsg]);
        this.saveHistory();
      },
      error: () => {
        this.messages.update(m => [...m, { 
          role: 'assistant', 
          content: 'Désolé, une erreur est survenue. Réessayez plus tard.', 
          timestamp: new Date() 
        }]);
      },
      complete: () => this.isTyping.set(false)
    });
  }
}
