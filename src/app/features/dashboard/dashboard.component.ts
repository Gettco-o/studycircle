import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Profile } from '../../core/models';
import { ProfileService } from '../../core/services/profile.service';
import { StatsService } from '../../core/services/stats.service';
import { UserStats } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { StudyGroup, StudyGroupsStore } from '../study-groups/study-groups.store';
import { SessionsStore, StudySession } from '../sessions/sessions.store';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css'
})
export class DashboardComponent implements OnInit {
  profile: Profile | null = null;
  stats: UserStats | null = null;
  myGroups: StudyGroup[] = [];
  recommendedGroups: StudyGroup[] = [];
  recommendedLoading = true;
  recommendedError: string | null = null;
  upcomingSessions: StudySession[] = [];
  sessionsLoading = true;
  sessionsError: string | null = null;

  constructor(
    private readonly changeDetector: ChangeDetectorRef,
    private readonly groupsStore: StudyGroupsStore,
    private readonly sessionsStore: SessionsStore,
    private readonly profileService: ProfileService,
    private readonly statsService: StatsService,
    private readonly auth: AuthService
  ) {}

  async ngOnInit(): Promise<void> {
    await Promise.all([
      this.loadProfile(),
      this.loadStats(),
      this.loadMyGroups(),
      this.loadUpcomingSessions(),
      this.loadRecommendedGroups()
    ]);
    this.changeDetector.markForCheck();
  }

  get progressPercent(): number {
    if (!this.stats?.weeklyGoalHours) {
      return 0;
    }

    return Math.min(100, Math.round((this.stats.weeklyStudyHours / this.stats.weeklyGoalHours) * 100));
  }

  get progressDashArray(): string {
    return `${this.progressPercent} ${100 - this.progressPercent}`;
  }

  get firstName(): string {
    const fullName = this.profile?.fullName || this.auth.getActiveUser()?.fullName || 'there';
    return fullName.split(' ')[0];
  }

  private async loadProfile(): Promise<void> {
    try {
      this.profile = await this.profileService.getProfile();
    } catch {
      this.profile = null;
    }
  }

  private async loadStats(): Promise<void> {
    try {
      this.stats = await this.statsService.getUserStats();
    } catch {
      this.stats = null;
    }
  }

  private async loadMyGroups(): Promise<void> {
    try {
      this.myGroups = await this.groupsStore.getJoinedGroups();
    } catch {
      this.myGroups = [];
    }
  }

  private async loadRecommendedGroups(): Promise<void> {
    this.recommendedLoading = true;
    this.recommendedError = null;

    try {
      const allGroups = await this.groupsStore.getAllGroups();
      const joined = await this.groupsStore.getJoinedGroups();
      const joinedIds = new Set(joined.map((group) => group.id));

      const candidates = allGroups.filter((group) => !joinedIds.has(group.id));
      const scored = await Promise.all(
        candidates.map(async (group) => ({
          group,
          score: await this.groupsStore.getRecommendationScore(group)
        }))
      );

      this.recommendedGroups = scored
        .sort((a, b) => b.score - a.score)
        .map((entry) => entry.group)
        .slice(0, 4);
    } catch {
      this.recommendedError = 'Unable to load recommended groups.';
    } finally {
      this.recommendedLoading = false;
    }
  }

  private async loadUpcomingSessions(): Promise<void> {
    this.sessionsLoading = true;
    this.sessionsError = null;

    try {
      this.upcomingSessions = await this.sessionsStore.getUpcomingSessions();
    } catch {
      this.sessionsError = 'Unable to load upcoming sessions.';
    } finally {
      this.sessionsLoading = false;
    }
  }

  formatSessionTimeRange(session: StudySession): string {
    const start = new Date(session.startAt);
    const end = new Date(session.endAt);
    return `${start.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })} - ${end.toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit'
    })}`;
  }

  sessionTypeLabel(session: StudySession): string {
    if (session.type === 'in_person') return 'In-Person';
    if (session.type === 'virtual') return 'Virtual';
    return 'Solo Study';
  }

  isPrimarySessionCard(index: number): boolean {
    return index === 0;
  }

  async joinRecommendedGroup(groupId: string): Promise<void> {
    await this.groupsStore.joinGroup(groupId);
    await Promise.all([this.loadMyGroups(), this.loadRecommendedGroups()]);
    this.changeDetector.markForCheck();
  }
}
