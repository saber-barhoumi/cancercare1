import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BarChart3, TrendingUp, Users, Activity } from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';

@Component({
  selector: 'app-stats',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  templateUrl: './stats.page.html',
  styleUrls: ['./stats.page.css']
})
export class StatsPage {
  readonly Users = Users;
  readonly Activity = Activity;
  readonly TrendingUp = TrendingUp;
  readonly BarChart3 = BarChart3;
}
