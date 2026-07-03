import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { Profile, UserStats } from '../../../core/models';
import { AuthService } from '../../../core/services/auth.service';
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
  error: string | null = null;

  constructor(
    private readonly changeDetector: ChangeDetectorRef,
    private readonly auth: AuthService,
    private readonly profileService: ProfileService,
    private readonly statsService: StatsService
  ) {}

  async ngOnInit(): Promise<void> {
    this.loading = true;
    this.error = null;

    try {
      this.profile = await this.profileService.getProfile();
    } catch {
      this.profile = null;
      this.error = 'Unable to load your profile right now.';
    } finally {
      this.loading = false;
      this.changeDetector.markForCheck();
    }

    try {
      this.stats = await this.statsService.getUserStats();
    } catch {
      this.stats = null;
    } finally {
      this.changeDetector.markForCheck();
    }
  }

  get displayName(): string {
    return this.profile?.fullName || this.activeUserName || 'StudyCircle User';
  }

  get activeUserName(): string {
    return this.auth.getActiveUser()?.fullName ?? '';
  }

  get academicSummary(): string {
    return [this.profile?.course, this.profile?.academicLevel].filter(Boolean).join(', ');
  }
}
