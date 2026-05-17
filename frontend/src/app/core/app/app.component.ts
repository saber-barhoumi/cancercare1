import { Component, computed, signal } from '@angular/core';
import { RouterOutlet, Router } from '@angular/router';
import { NavigationEnd } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '@core/auth/auth.service';

@Component({
  selector: 'cc-root',
  standalone: true,
  imports: [RouterOutlet],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent {
  private url = signal('/');

  constructor(
    private router: Router,
    private auth: AuthService
  ) {
    this.url.set(router.url);

    router.events.pipe(
      filter((e) => e instanceof NavigationEnd)
    ).subscribe((e: any) => {
      this.url.set(e.urlAfterRedirects);
    });
  }
}