import { CommonModule, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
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
import { ApiService } from '../../../../core/http/api.service';
import { AuthService } from '../../../../core/auth/auth.service';
import { ToastService } from '../../../../shared/toast/toast.service';
import { environment } from '../../../../../environments/environment';

@Component({
  selector: 'cc-doctor-messages',
  standalone: true,
  imports: [CommonModule, DatePipe, FormsModule, ReactiveFormsModule, LucideAngularModule, RouterLink],
  template: `
    <div class="messenger-container fade-in">
      <div class="messenger-card glass">
        
        <!-- SIDEBAR: PATIENTS -->
        <aside class="sidebar">
          <header class="sidebar-header">
            <div class="header-top">
              <h1>Messages Patients</h1>
              <div class="header-actions">
                <button class="icon-btn"><lucide-icon [img]="iconMore" size="20"></lucide-icon></button>
              </div>
            </div>
            <div class="search-wrapper">
              <lucide-icon [img]="iconSearch" size="16" class="search-icon"></lucide-icon>
              <input 
                [(ngModel)]="searchQuery" 
                placeholder="Rechercher un patient..." 
                class="search-input"
              />
            </div>
          </header>

          <div class="contact-list custom-scrollbar">
            @for (conv of filteredConversations(); track conv.patient?._id) {
              <div 
                class="contact-item" 
                [class.active]="selectedPatient()?._id === conv.patient?._id"
                (click)="selectConversation(conv)"
              >
                <div class="avatar-wrapper">
                  <div class="avatar gradient-bg">
                    {{ conv.patient?.firstName?.[0] }}{{ conv.patient?.lastName?.[0] }}
                  </div>
                  <span class="status-dot online"></span>
                </div>
                <div class="contact-info">
                  <div class="contact-name-row">
                    <span class="name">{{ conv.patient?.firstName }} {{ conv.patient?.lastName }}</span>
                    <span class="time">{{ conv.lastMessage?.createdAt | date:'HH:mm' }}</span>
                  </div>
                  <div class="contact-preview-row">
                    <p class="preview-text" [class.unread]="getUnreadCount(conv.messages) > 0">
                      {{ conv.lastMessage?.body || 'Démarrer une discussion' }}
                    </p>
                    @if (getUnreadCount(conv.messages) > 0) {
                      <span class="unread-indicator"></span>
                    }
                  </div>
                </div>
              </div>
            } @empty {
              <div class="empty-list">
                <p>Aucun patient trouvé</p>
              </div>
            }
          </div>
        </aside>

        <!-- MAIN CHAT AREA -->
        <main class="chat-main">
          @if (selectedPatient()) {
            <header class="chat-header">
              <div class="header-user">
                <div class="avatar-sm-wrapper">
                  <div class="avatar-sm gradient-bg">
                    {{ selectedPatient()?.firstName?.[0] }}{{ selectedPatient()?.lastName?.[0] }}
                  </div>
                  <span class="status-dot online"></span>
                </div>
                <div class="user-meta">
                  <h2>{{ selectedPatient()?.firstName }} {{ selectedPatient()?.lastName }}</h2>
                  <span class="status-label">Patient • Connecté</span>
                </div>
              </div>
              <div class="header-tools">
                <a [href]="'tel:' + selectedPatient()?.phone" class="tool-btn" *ngIf="selectedPatient()?.phone">
                  <lucide-icon [img]="iconPhone" size="20"></lucide-icon>
                </a>
                <a [href]="'mailto:' + selectedPatient()?.email" class="tool-btn">
                  <lucide-icon [img]="iconMail" size="20"></lucide-icon>
                </a>
                <button class="tool-btn"><lucide-icon [img]="iconInfo" size="20"></lucide-icon></button>
              </div>
            </header>

            <div class="chat-body custom-scrollbar" #scrollContainer>
              <div class="chat-intro">
                <div class="avatar-lg gradient-bg">
                  {{ selectedPatient()?.firstName?.[0] }}{{ selectedPatient()?.lastName?.[0] }}
                </div>
                <h3>{{ selectedPatient()?.firstName }} {{ selectedPatient()?.lastName }}</h3>
                <p>Dossier Patient CancerCare</p>
                <a class="view-profile-btn" [routerLink]="['/doctor/patients', selectedPatient()?._id]">Consulter le dossier</a>
              </div>

              <div class="messages-stack">
                @for (msg of activeMessages(); track msg._id; let i = $index) {
                  <div class="message-wrapper" [class.own]="msg.sender?._id === currentUserId()">
                    @if (msg.sender?._id !== currentUserId()) {
                      <div class="msg-avatar">
                         {{ selectedPatient()?.firstName?.[0] }}
                      </div>
                    }
                    <div class="message-content">
                      <div class="bubble" [title]="msg.createdAt | date:'medium'">
                        {{ msg.body }}
                        
                        @if (msg.attachments?.length) {
                          <div class="attachments-list">
                            @for (att of msg.attachments; track att.fileUrl) {
                              <a [href]="getFileUrl(att.fileUrl)" target="_blank" class="att-link">
                                <lucide-icon [img]="iconFile" size="14"></lucide-icon>
                                <span>{{ att.originalName || 'Fichier' }}</span>
                              </a>
                            }
                          </div>
                        }
                      </div>
                      @if (msg.sender?._id === currentUserId() && i === activeMessages().length - 1) {
                        <div class="read-receipt">
                           <lucide-icon [img]="iconCheckCheck" size="12" [class.is-read]="msg.readAt"></lucide-icon>
                        </div>
                      }
                    </div>
                  </div>
                }
              </div>
            </div>

            <footer class="chat-footer">
              <div class="footer-actions">
                <button class="footer-btn" (click)="fileInput.click()"><lucide-icon [img]="iconPlus" size="20"></lucide-icon></button>
                <input type="file" #fileInput (change)="onFileSelected($event)" hidden />
                <button class="footer-btn"><lucide-icon [img]="iconImage" size="20"></lucide-icon></button>
                <button class="footer-btn"><lucide-icon [img]="iconSmile" size="20"></lucide-icon></button>
              </div>
              <div class="message-form-wrapper">
                <input 
                  [(ngModel)]="newMessage" 
                  (keyup.enter)="sendMessage()" 
                  placeholder="Écrire à votre patient..." 
                  class="message-input"
                  autocomplete="off"
                />
                <button (click)="sendMessage()" class="send-btn" [disabled]="!newMessage.trim() && !selectedFile">
                  <lucide-icon [img]="iconSend" size="20"></lucide-icon>
                </button>
              </div>
            </footer>
          } @else {
            <div class="chat-placeholder">
              <div class="placeholder-content">
                <div class="icon-circle">
                  <lucide-icon [img]="iconMessage" size="48"></lucide-icon>
                </div>
                <h2>Messagerie Médicale</h2>
                <p>Sélectionnez un patient pour échanger en toute sécurité.</p>
                <button class="new-msg-btn" (click)="loadConversations()">Nouvelle discussion</button>
              </div>
            </div>
          }
        </main>
      </div>
    </div>
  `,
  styles: [`
    .messenger-container { height: calc(100vh - 140px); width: 100%; max-width: 1400px; margin: 0 auto; padding: 20px; }
    .messenger-card { height: 100%; display: flex; border-radius: 20px; overflow: hidden; border: 1px solid var(--line); box-shadow: var(--shadow-lg); background: var(--surface); }
    .sidebar { width: 360px; border-right: 1px solid var(--line); display: flex; flex-direction: column; background: var(--bg); }
    .sidebar-header { padding: 24px 20px; }
    .header-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
    .header-top h1 { font-size: 1.4rem; font-weight: 800; color: var(--text); margin: 0; }
    .search-wrapper { position: relative; background: var(--surface); border: 1px solid var(--line); border-radius: 12px; padding: 8px 12px; display: flex; align-items: center; gap: 10px; }
    .search-icon { color: var(--muted); }
    .search-input { background: transparent; border: none; color: var(--text); outline: none; width: 100%; font-size: 0.9rem; }
    .contact-list { flex: 1; overflow-y: auto; padding: 10px; }
    .contact-item { display: flex; gap: 12px; padding: 12px; border-radius: 12px; cursor: pointer; transition: 0.2s; align-items: center; }
    .contact-item:hover { background: var(--surface-soft); }
    .contact-item.active { background: rgba(var(--primary-rgb), 0.1); }
    .avatar-wrapper { position: relative; flex-shrink: 0; }
    .avatar { width: 48px; height: 48px; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-weight: 700; font-size: 1rem; }
    .status-dot { position: absolute; bottom: 2px; right: 2px; width: 12px; height: 12px; border-radius: 50%; border: 2px solid var(--surface); }
    .status-dot.online { background: #10b981; }
    .contact-info { flex: 1; min-width: 0; }
    .contact-name-row { display: flex; justify-content: space-between; margin-bottom: 4px; }
    .name { font-weight: 600; color: var(--text); font-size: 0.95rem; }
    .time { font-size: 0.75rem; color: var(--muted); }
    .contact-preview-row { display: flex; justify-content: space-between; align-items: center; }
    .preview-text { font-size: 0.85rem; color: var(--muted); margin: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .unread-indicator { width: 8px; height: 8px; background: var(--primary); border-radius: 50%; flex-shrink: 0; }
    .chat-main { flex: 1; display: flex; flex-direction: column; background: var(--surface); position: relative; }
    .chat-header { padding: 12px 24px; border-bottom: 1px solid var(--line); display: flex; justify-content: space-between; align-items: center; }
    .header-user { display: flex; align-items: center; gap: 12px; }
    .avatar-sm { width: 40px; height: 40px; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-weight: 600; }
    .user-meta h2 { font-size: 1.1rem; font-weight: 700; margin: 0; }
    .status-label { font-size: 0.8rem; color: var(--muted); }
    .tool-btn { width: 38px; height: 38px; border-radius: 50%; border: none; background: transparent; color: var(--primary); cursor: pointer; display: flex; align-items: center; justify-content: center; }
    .chat-body { flex: 1; overflow-y: auto; padding: 24px; display: flex; flex-direction: column; background: var(--bg); }
    .chat-intro { display: flex; flex-direction: column; align-items: center; padding: 48px 0; text-align: center; }
    .avatar-lg { width: 80px; height: 80px; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-weight: 700; font-size: 2rem; margin-bottom: 16px; }
    .view-profile-btn { background: var(--surface); border: 1px solid var(--line); padding: 8px 20px; border-radius: 20px; font-weight: 600; cursor: pointer; }
    .messages-stack { display: flex; flex-direction: column; gap: 8px; }
    .message-wrapper { display: flex; gap: 12px; max-width: 75%; }
    .message-wrapper.own { align-self: flex-end; flex-direction: row-reverse; }
    .bubble { padding: 12px 16px; border-radius: 16px; font-size: 0.95rem; line-height: 1.5; }
    .message-wrapper:not(.own) .bubble { background: var(--surface); color: var(--text); border-bottom-left-radius: 4px; box-shadow: var(--shadow-sm); }
    .message-wrapper.own .bubble { background: var(--primary); color: white; border-bottom-right-radius: 4px; }
    .chat-footer { padding: 20px 24px; display: flex; align-items: center; gap: 16px; border-top: 1px solid var(--line); }
    .message-form-wrapper { flex: 1; display: flex; background: var(--bg); border: 1px solid var(--line); border-radius: 24px; padding: 4px 8px 4px 16px; align-items: center; }
    .message-input { flex: 1; background: transparent; border: none; padding: 10px 0; outline: none; }
    .send-btn { width: 40px; height: 40px; border-radius: 50%; border: none; background: var(--primary); color: white; cursor: pointer; display: flex; align-items: center; justify-content: center; }
    .chat-placeholder { flex: 1; display: flex; align-items: center; justify-content: center; text-align: center; }
    .gradient-bg { background: linear-gradient(135deg, var(--primary), var(--secondary)); }
    .custom-scrollbar::-webkit-scrollbar { width: 6px; }
    .custom-scrollbar::-webkit-scrollbar-thumb { background: var(--line); border-radius: 10px; }
    .fade-in { animation: fadeIn 0.4s ease-out; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
  `]
})
export class MessagesComponent implements OnInit, AfterViewChecked {
  @ViewChild('scrollContainer') private scrollContainer!: ElementRef;

  private api = inject(ApiService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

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
  
  conversations = signal<any[]>([]);
  activeMessages = signal<any[]>([]);
  selectedPatient = signal<any>(null);

  filteredConversations = computed(() => {
    const q = this.searchQuery.toLowerCase().trim();
    if (!q) return this.conversations();
    return this.conversations().filter(c => 
      c.patient?.firstName?.toLowerCase().includes(q) || 
      c.patient?.lastName?.toLowerCase().includes(q)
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

  sendMessage() {
    if (!this.newMessage.trim() && !this.selectedFile) return;
    
    const patientId = this.selectedPatient()._id;
    const formData = new FormData();
    formData.append('receiverId', patientId);
    if (this.newMessage.trim()) formData.append('body', this.newMessage);
    if (this.selectedFile) formData.append('attachments', this.selectedFile);

    this.api.post('/messages', formData).subscribe({
      next: (res: any) => {
        this.activeMessages.update(prev => [...prev, res.message]);
        this.newMessage = '';
        this.selectedFile = null;
        this.loadConversations(); 
      },
      error: () => this.toast.error("Erreur d'envoi")
    });
  }

  onFileSelected(event: any) {
    this.selectedFile = event.target.files[0];
    if (this.selectedFile) this.toast.info(`Fichier : ${this.selectedFile.name}`);
  }

  private scrollToBottom(): void {
    try {
      this.scrollContainer.nativeElement.scrollTop = this.scrollContainer.nativeElement.scrollHeight;
    } catch (err) {}
  }
}
