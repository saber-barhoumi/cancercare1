import { CommonModule, DatePipe } from '@angular/common';
import { 
  Component, OnInit, signal, computed, ElementRef, 
  ViewChild, AfterViewChecked, inject 
} from '@angular/core';
import { FormsModule, FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { 
  Send, Paperclip, Search, Phone, Mail, 
  MoreVertical, CheckCheck, Smile, User, FileText,
  Video, Info, Circle, Image as ImageIcon, X,
  MessageSquare
} from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { ApiService } from '../../../core/api.service';
import { AuthService } from '../../../core/auth.service';
import { ToastService } from '../../../shared/toast/toast.service';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'cc-doctor-messages-page',
  standalone: true,
  imports: [CommonModule, DatePipe, FormsModule, ReactiveFormsModule, LucideAngularModule],
  templateUrl: './messages.page.html',
  styleUrls: ['./messages.page.css']
})
export class DoctorMessagesPage implements OnInit, AfterViewChecked {
  @ViewChild('scrollContainer') private scrollContainer!: ElementRef;

  private api = inject(ApiService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  // Icons
  readonly iconSearch = Search;
  readonly iconPhone = Phone;
  readonly iconMail = Mail;
  readonly iconMore = MoreVertical;
  readonly iconCheckCheck = CheckCheck;
  readonly iconFile = FileText;
  readonly iconPaperclip = Paperclip;
  readonly iconSmile = Smile;
  readonly iconSend = Send;
  readonly iconVideo = Video;
  readonly iconInfo = Info;
  readonly iconPlus = Circle;
  readonly iconImage = ImageIcon;
  readonly iconMessage = MessageSquare;

  currentUserId = signal<string>('');
  searchQuery = '';
  newMessage = '';
  selectedFile: File | null = null;
  environment = environment;
  
  conversations = signal<any[]>([]);
  activeMessages = signal<any[]>([]);
  selectedPatient = signal<any>(null);

  filteredConversations = computed(() => {
    const q = this.searchQuery.toLowerCase().trim();
    if (!q) return this.conversations();
    return this.conversations().filter(c => 
      c.patient?.firstName?.toLowerCase().includes(q) || 
      c.patient?.lastName?.toLowerCase().includes(q) ||
      c.patient?.email?.toLowerCase().includes(q)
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

  getFileUrl(path: string) {
    if (!path) return '';
    return path.startsWith('http') ? path : `${environment.apiUrl.replace('/api', '')}${path}`;
  }

  loadConversations() {
    this.api.get<any>('/messages/conversations').subscribe({
      next: (res) => {
        const msgs = res.messages || [];
        const groups = new Map();
        msgs.forEach((m: any) => {
          const other = m.sender._id === this.currentUserId() ? m.receiver : m.sender;
          if (!groups.has(other._id)) {
            groups.set(other._id, { patient: other, lastMessage: m, messages: [] });
          }
          groups.get(other._id).messages.push(m);
        });
        this.conversations.set(Array.from(groups.values()));
        
        // Auto select first if none selected
        if (!this.selectedPatient() && groups.size > 0) {
          this.selectConversation(Array.from(groups.values())[0]);
        }
      }
    });
  }

  selectConversation(conv: any) {
    this.selectedPatient.set(conv.patient);
    this.activeMessages.set([...conv.messages].reverse());
    this.markAsRead(conv.messages);
    setTimeout(() => this.scrollToBottom(), 100);
  }

  getUnreadCount(msgs: any[]) {
    return msgs.filter(m => m.receiver === this.currentUserId() && !m.readAt).length;
  }

  markAsRead(msgs: any[]) {
    const unread = msgs.filter(m => m.receiver === this.currentUserId() && !m.readAt);
    unread.forEach(m => {
       this.api.patch(`/messages/${m._id}/read`, {}).subscribe(() => {
         m.readAt = new Date();
       });
    });
  }

  searchUsers() {
    // Already handled by computed filteredConversations for existing ones.
    // If they want to find NEW patients, we could call an API search.
  }

  sendMessage() {
    if (!this.newMessage.trim() && !this.selectedFile) return;
    
    const patientId = this.selectedPatient()._id;
    const formData = new FormData();
    formData.append('receiverId', patientId);
    if (this.newMessage.trim()) {
      formData.append('body', this.newMessage);
    }
    if (this.selectedFile) {
      formData.append('attachments', this.selectedFile);
    }

    this.api.post('/messages', formData).subscribe({
      next: (res: any) => {
        this.activeMessages.update(prev => [...prev, res.message]);
        this.newMessage = '';
        this.selectedFile = null;
        this.loadConversations(); 
      },
      error: () => this.toast.error("Erreur lors de l'envoi du message")
    });
  }

  onFileSelected(event: any) {
    this.selectedFile = event.target.files[0];
    if (this.selectedFile) {
      this.toast.info(`Fichier : ${this.selectedFile.name}`);
    }
  }

  private scrollToBottom(): void {
    try {
      this.scrollContainer.nativeElement.scrollTop = this.scrollContainer.nativeElement.scrollHeight;
    } catch (err) {}
  }
}
