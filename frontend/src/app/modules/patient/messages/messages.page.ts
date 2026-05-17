import { CommonModule, DatePipe } from '@angular/common';
import {
  Component, OnInit, signal, computed, inject,
  ViewChild, ElementRef, AfterViewChecked
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, FormsModule } from '@angular/forms';
import {
  Send, Paperclip, Search,
  MoreVertical, Phone, Video,
  CheckCircle2, MessageSquare, X,
  Circle, Smile, Image as ImageIcon, CheckCheck
} from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { ApiService } from '../../../core/api.service';
import { AuthService } from '../../../core/auth.service';
import { ToastService } from '../../../shared/toast/toast.service';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'cc-patient-messages',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, LucideAngularModule, DatePipe],
  templateUrl: './messages.page.html',
  styleUrls: ['./messages.page.css']
})
export class PatientMessagesPage implements OnInit, AfterViewChecked {

  @ViewChild('scrollContainer') private scrollContainer!: ElementRef;

  private api = inject(ApiService);
  private auth = inject(AuthService);
  private fb = inject(FormBuilder);
  private toast = inject(ToastService);

  // Icons
  readonly iconSearch = Search;
  readonly iconPaperclip = Paperclip;
  readonly iconSend = Send;
  readonly iconMessageSquare = MessageSquare;
  readonly iconCheckCircle2 = CheckCircle2;
  readonly iconMore = MoreVertical;
  readonly iconPhone = Phone;
  readonly iconVideo = Video;
  readonly iconInfo = X;
  readonly iconPlus = Circle;
  readonly iconImage = ImageIcon;
  readonly iconSmile = Smile;
  readonly iconCheckCheck = CheckCheck;

  currentUserId = signal<string>('');
  searchQuery = '';
  newMessage = '';
  loading = signal(false);
  sending = signal(false);

  conversations = signal<any[]>([]);
  activeMessages = signal<any[]>([]);
  selectedDoctor = signal<any>(null);

  filteredConversations = computed(() => {
    const q = this.searchQuery.toLowerCase().trim();
    if (!q) return this.conversations();
    return this.conversations().filter(c => 
      c.doctor?.firstName?.toLowerCase().includes(q) || 
      c.doctor?.lastName?.toLowerCase().includes(q)
    );
  });

  constructor() {
    this.currentUserId.set(this.auth.currentUser()?._id || '');
  }

  ngOnInit() {
    this.loadConversations();
  }

  ngAfterViewChecked() {
    this.scrollToBottom();
  }

  loadConversations() {
    this.loading.set(true);
    this.api.get<any>('/messages/conversations').subscribe({
      next: (res) => {
        const msgs = res.messages || [];
        const groups = new Map();
        msgs.forEach((m: any) => {
          const other = m.sender._id === this.currentUserId() ? m.receiver : m.sender;
          if (!groups.has(other._id)) {
            groups.set(other._id, { doctor: other, lastMessage: m, messages: [] });
          }
          groups.get(other._id).messages.push(m);
        });
        const list = Array.from(groups.values());
        this.conversations.set(list);
        
        // Auto select first if none selected
        if (!this.selectedDoctor() && list.length > 0) {
          this.selectConversation(list[0]);
        }
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  selectConversation(conv: any) {
    this.selectedDoctor.set(conv.doctor);
    this.activeMessages.set([...conv.messages].reverse());
    this.markAsRead(conv.messages);
    setTimeout(() => this.scrollToBottom(), 100);
  }

  isOwn(msg: any) {
    const senderId = (typeof msg.sender === 'object') ? msg.sender?._id : msg.sender;
    return senderId === this.currentUserId();
  }

  getUnreadCount(msgs: any[]) {
    return msgs.filter(m => m.receiver?._id === this.currentUserId() && !m.readAt).length;
  }

  markAsRead(msgs: any[]) {
    const unread = msgs.filter(m => m.receiver?._id === this.currentUserId() && !m.readAt);
    unread.forEach(m => {
       this.api.patch(`/messages/${m._id}/read`, {}).subscribe(() => {
         m.readAt = new Date();
       });
    });
  }

  searchUsers() {
    // Computed does the filtering for existing ones
  }

  loadAllDoctors() {
    this.api.get<any>('/users/doctors').subscribe((res: any) => {
       const doctors = res.doctors || [];
       const current = this.conversations();
       const newConvs = doctors
         .filter((d: any) => !current.find((c: any) => c.doctor._id === d._id))
         .map((d: any) => ({ doctor: d, lastMessage: null, messages: [] }));
       
       this.conversations.set([...current, ...newConvs]);
    });
  }

  sendMessage() {
    if (!this.newMessage.trim() || !this.selectedDoctor()) return;

    this.sending.set(true);
    const payload = {
      receiverId: this.selectedDoctor()._id,
      body: this.newMessage
    };

    this.api.post('/messages', payload).subscribe({
      next: (res: any) => {
        this.activeMessages.update(prev => [...prev, res.message]);
        this.newMessage = '';
        this.loadConversations(); // refresh list
      },
      error: () => this.toast.error('Erreur envoi message'),
      complete: () => this.sending.set(false)
    });
  }

  private scrollToBottom(): void {
    try {
      this.scrollContainer.nativeElement.scrollTop = this.scrollContainer.nativeElement.scrollHeight;
    } catch (err) {}
  }
}