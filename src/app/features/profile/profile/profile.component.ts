import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { Profile, UserStats } from '../../../core/models';
import { ProfileService } from '../../../core/services/profile.service';
import { StatsService } from '../../../core/services/stats.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.css'
})
export class ProfileComponent implements OnInit {
  profile: Profile | null = null;
  stats: UserStats | null = null;
  loading = true;

  constructor(
    private readonly profileService: ProfileService,
    private readonly statsService: StatsService
  ) {}

  async ngOnInit(): Promise<void> {
    this.loading = true;

    try {
      const [profile, stats] = await Promise.all([
        this.profileService.getProfile(),
        this.statsService.getUserStats()
      ]);
      this.profile = profile;
      this.stats = stats;
    } catch {
      this.profile = null;
      this.stats = null;
    } finally {
      this.loading = false;
    }
  }
}
