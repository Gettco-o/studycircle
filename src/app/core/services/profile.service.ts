import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Profile, University } from '../models';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class ProfileService {
  private readonly baseUrl = environment.apiUrl;
  private profileCache: Profile | null = null;

  constructor(
    private readonly http: HttpClient,
    private readonly auth: AuthService
  ) {}

  async getProfile(): Promise<Profile | null> {
    const userId = this.auth.getUserId();
    if (!userId) {
      return null;
    }

    if (this.profileCache?.userId === userId) {
      return this.profileCache;
    }

    const profiles = await firstValueFrom(
      this.http.get<Profile[]>(`${this.baseUrl}/profiles`, { params: { userId } })
    );

    const user = this.auth.getCurrentUser();
    const profile = profiles[0] ?? null;

    if (profile && user) {
      profile.fullName = user.fullName;
      profile.email = user.email;
    }

    this.profileCache = profile;
    return profile;
  }

  async createProfile(payload: Omit<Profile, 'id' | 'userId'>): Promise<Profile> {
    const userId = this.auth.getActiveUserId();
    if (!userId) {
      throw new Error('Not authenticated');
    }

    const profile = await firstValueFrom(
      this.http.post<Profile>(`${this.baseUrl}/profiles`, { ...payload, userId })
    );

    const user = this.auth.getActiveUser();
    if (user) {
      profile.fullName = user.fullName;
      profile.email = user.email;
    }

    this.profileCache = profile;
    await this.ensureUserStats(userId);
    return profile;
  }

  async getUniversities(): Promise<University[]> {
    return firstValueFrom(this.http.get<University[]>(`${this.baseUrl}/universities`));
  }

  clearCache(): void {
    this.profileCache = null;
  }

  private async ensureUserStats(userId: string): Promise<void> {
    const existing = await firstValueFrom(
      this.http.get<{ id: string }[]>(`${this.baseUrl}/userStats`, { params: { userId } })
    );

    if (existing.length) {
      return;
    }

    await firstValueFrom(
      this.http.post(`${this.baseUrl}/userStats`, {
        userId,
        weeklyStudyHours: 0,
        weeklyGoalHours: 20,
        streakDays: 0,
        studyPartners: 0,
        activeGroups: 0,
        avgGoalCompletion: 0
      })
    );
  }
}
