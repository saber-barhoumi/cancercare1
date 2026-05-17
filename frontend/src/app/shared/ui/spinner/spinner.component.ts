import { Component, Input } from '@angular/core';

@Component({
  selector: 'cc-spinner',
  standalone: true,
  templateUrl: './spinner.component.html'
})
export class SpinnerComponent {
  @Input() size = 18;
}

