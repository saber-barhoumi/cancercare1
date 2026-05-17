import { Component, computed } from '@angular/core';
import { ToastService } from '../../toast/toast.service';

@Component({
  selector: 'cc-toast-host',
  standalone: true,
  templateUrl: './toast-host.component.html'
})
export class ToastHostComponent {
  readonly toasts = computed(() => this.toastService.toasts());

  constructor(private toastService: ToastService) {}

  dismiss(id: string) {
    this.toastService.dismiss(id);
  }
}

