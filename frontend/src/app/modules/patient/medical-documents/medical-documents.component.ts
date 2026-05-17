import { DatePipe, NgClass } from '@angular/common';
import { Component, OnInit, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  AlertTriangle,
  CheckCircle,
  Clock,
  Download,
  Eye,
  FileText,
  Loader,
  ScanSearch,
  Sparkles,
  UploadCloud,
  XCircle
} from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';
import { ApiService } from '../../../core/api.service';

type DocType = 'all' | 'prescription' | 'mri' | 'ct_scan' | 'analysis' | 'other';
type DocStatus = 'uploaded' | 'ocr_pending' | 'ocr_done' | 'analysis_done' | 'failed';

interface MedDoc {
  _id: string;
  originalName: string;
  documentType: string;
  typeLabel: string;
  status: DocStatus;
  riskLevel: 'normal' | 'warning' | 'urgent';
  mimeType: string;
  size: number;
  ocrSupported: boolean;
  createdAt: string;
  error?: string;
}

const TABS: { key: DocType; label: string }[] = [
  { key: 'all', label: 'Tous' },
  { key: 'prescription', label: 'Ordonnances' },
  { key: 'mri', label: 'IRM' },
  { key: 'ct_scan', label: 'Scanner CT' },
  { key: 'analysis', label: 'Analyses' },
  { key: 'other', label: 'Autres' }
];

@Component({
  selector: 'cc-medical-documents',
  standalone: true,
  imports: [FormsModule, DatePipe, NgClass, LucideAngularModule],
  templateUrl: './medical-documents.component.html'
})
export class MedicalDocumentsComponent implements OnInit {
  readonly AlertTriangle = AlertTriangle;
  readonly CheckCircle = CheckCircle;
  readonly Clock = Clock;
  readonly Download = Download;
  readonly Eye = Eye;
  readonly FileText = FileText;
  readonly Loader = Loader;
  readonly ScanSearch = ScanSearch;
  readonly Sparkles = Sparkles;
  readonly UploadCloud = UploadCloud;
  readonly XCircle = XCircle;

  readonly tabs = TABS;
  readonly docTypes = [
    { value: 'prescription', label: 'Ordonnance' },
    { value: 'mri', label: 'IRM' },
    { value: 'ct_scan', label: 'Scanner CT' },
    { value: 'analysis', label: 'Analyse' },
    { value: 'other', label: 'Rapport PDF / autre' }
  ];

  documents = signal<MedDoc[]>([]);
  activeTab = signal<DocType>('all');
  searchQuery = '';
  documentType = 'mri';
  file: File | null = null;
  uploading = signal(false);
  uploadError = signal('');
  uploadSuccess = signal('');
  loadError = signal('');
  busyIds = signal<Set<string>>(new Set());
  activeResult = signal<{ docName: string; text: string; urgent: boolean; kind: string } | null>(null);

  urgentCount = computed(() => this.documents().filter((doc) => doc.riskLevel === 'urgent').length);

  filtered = computed(() => {
    const tab = this.activeTab();
    const query = this.searchQuery.toLowerCase().trim();
    return this.documents().filter((doc) => {
      const matchTab = tab === 'all' || doc.documentType === tab;
      const matchSearch = !query || `${doc.originalName} ${doc.typeLabel}`.toLowerCase().includes(query);
      return matchTab && matchSearch;
    });
  });

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loadError.set('');
    this.api.get<any>('/documents').subscribe({
      next: (response) => this.documents.set(response.documents ?? []),
      error: (error) => this.loadError.set(error.error?.message ?? 'Unable to load documents.')
    });
  }

  selectFile(event: Event): void {
    this.file = (event.target as HTMLInputElement).files?.[0] ?? null;
    this.uploadError.set('');
    this.uploadSuccess.set('');
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.file = event.dataTransfer?.files?.[0] ?? null;
    this.uploadError.set('');
    this.uploadSuccess.set('');
  }

  upload(): void {
    if (!this.file) return;
    this.uploading.set(true);
    this.uploadError.set('');
    this.uploadSuccess.set('');

    const form = new FormData();
    form.append('document', this.file);
    form.append('documentType', this.documentType);

    this.api.post<any>('/documents/upload', form).subscribe({
      next: (response) => {
        this.uploadSuccess.set(response.message ?? 'Document uploaded.');
        this.file = null;
        this.uploading.set(false);
        this.load();
      },
      error: (error) => {
        this.uploading.set(false);
        this.uploadError.set(error.error?.message ?? 'Upload failed. Please verify file format and size.');
      }
    });
  }

  runOcr(doc: MedDoc): void {
    this.setBusy(doc._id, true);
    this.api.post<any>(`/documents/${doc._id}/ocr`, {}).subscribe({
      next: () => {
        this.setBusy(doc._id, false);
        this.load();
      },
      error: (error) => {
        this.setBusy(doc._id, false);
        this.patchDocError(doc._id, error.error?.message ?? 'OCR failed. Please try a clearer file.');
      }
    });
  }

  analyze(doc: MedDoc): void {
    this.setBusy(doc._id, true);
    this.api.post<any>(`/documents/${doc._id}/analyze`, { question: 'Explain this medical document in simple patient-friendly language.' }).subscribe({
      next: (response) => {
        this.setBusy(doc._id, false);
        this.load();
        this.activeResult.set({ docName: doc.originalName, text: response.analysis ?? '', urgent: response.urgent ?? false, kind: 'Explication IA' });
      },
      error: (error) => {
        this.setBusy(doc._id, false);
        this.patchDocError(doc._id, error.error?.message ?? 'AI analysis failed.');
      }
    });
  }

  viewExtractedText(id: string): void {
    this.api.get<any>(`/documents/${id}`).subscribe({
      next: (response) => {
        const doc = response.document as MedDoc;
        this.activeResult.set({
          docName: doc.originalName,
          text: response.extractedText || 'No extracted text available.',
          urgent: false,
          kind: 'Texte extrait'
        });
      }
    });
  }

  viewResult(id: string): void {
    this.api.get<any>(`/documents/${id}`).subscribe({
      next: (response) => {
        const doc = response.document as MedDoc;
        this.activeResult.set({
          docName: doc.originalName,
          text: response.analysis || 'No explanation available.',
          urgent: doc.riskLevel === 'urgent',
          kind: 'Explication IA'
        });
      }
    });
  }

  downloadExplanation(doc: MedDoc): void {
    this.api.get<any>(`/documents/${doc._id}`).subscribe({
      next: (response) => {
        const text = response.analysis || 'No explanation available.';
        const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${doc.originalName}-explanation.txt`;
        a.click();
        URL.revokeObjectURL(url);
      }
    });
  }

  canRunOcr(doc: MedDoc): boolean {
    return doc.ocrSupported && (doc.status === 'uploaded' || doc.status === 'failed');
  }

  canAnalyze(doc: MedDoc): boolean {
    return doc.status === 'ocr_done' || doc.status === 'analysis_done';
  }

  busy(id: string): boolean {
    return this.busyIds().has(id);
  }

  countByType(type: DocType): number {
    if (type === 'all') return this.documents().length;
    return this.documents().filter((doc) => doc.documentType === type).length;
  }

  riskLabel(risk: string): string {
    return { normal: 'Normal', warning: 'Warning', urgent: 'Urgent' }[risk] ?? risk;
  }

  statusLabel(status: DocStatus): string {
    return { uploaded: 'Uploaded', ocr_pending: 'OCR...', ocr_done: 'OCR Done', analysis_done: 'Analyzed', failed: 'Failed' }[status] ?? status;
  }

  statusClass(status: DocStatus): string {
    return { uploaded: 'badge-neutral', ocr_pending: 'badge-pending', ocr_done: 'badge-ok', analysis_done: 'badge-done', failed: 'badge-fail' }[status] ?? '';
  }

  statusIcon(status: DocStatus) {
    return { uploaded: Clock, ocr_pending: Loader, ocr_done: CheckCircle, analysis_done: Sparkles, failed: XCircle }[status] ?? Clock;
  }

  private setBusy(id: string, on: boolean): void {
    this.busyIds.update((set) => {
      const next = new Set(set);
      on ? next.add(id) : next.delete(id);
      return next;
    });
  }

  private patchDocError(id: string, message: string): void {
    this.documents.update((docs) => docs.map((doc) => (doc._id === id ? { ...doc, status: 'failed' as DocStatus, error: message } : doc)));
  }
}

