import { Component, Input } from '@angular/core';

@Component({
  selector: 'cc-badge',
  standalone: true,
  templateUrl: './badge.component.html'
})
export class BadgeComponent {
  @Input() label = '';
  @Input() variant: 'neutral' | 'primary' | 'success' | 'warning' | 'danger' = 'neutral';

  get variantClass() {
    return `cc-badge-${this.variant}`;
  }
}

