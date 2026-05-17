import { Component, Input } from '@angular/core';

@Component({
  selector: 'cc-card',
  standalone: true,
  templateUrl: './card.component.html'
})
export class CardComponent {
  @Input() className = '';
}

