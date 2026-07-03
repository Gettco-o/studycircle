import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { GroupMembership, Profile, StudySessionRecord } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';

export type StudySession = {
  id: string;
  title: string;
  subtitle: string;
  type: 'virtual' | 'in_person' | 'solo';
  startAt: string;
  endAt: string;
  location?: string;
  status: 'past' | 'current' | 'upcoming';
  accent: 'blue' | 'purple' | 'gray';
  participants: string[];
  extraParticipants: number;
  dayBadge: string;
};

@Injectable({ providedIn: 'root' })
export class SessionsStore {
  private readonly baseUrl = environment.apiUrl;
  private sessionsCache: StudySession[] | null = null;
  private profileAvatarCache = new Map<string, string>();

  constructor(
    private readonly http: HttpClient,
    private readonly auth: AuthService
  ) {}

  async getAllSessions(): Promise<StudySession[]> {
    return this.loadSessions();
  }

  async getUpcomingSessions(): Promise<StudySession[]> {
    const sessions = await this.loadSessions();
    return sessions
      .filter((session) => session.status === 'upcoming')
      .sort((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt));
  }

  async getTodayTimelineSessions(): Promise<StudySession[]> {
    const sessions = await this.loadSessions();
    const today = new Date();
    const yy = today.getUTCFullYear();
    const mm = today.getUTCMonth();
    const dd = today.getUTCDate();

    return sessions
      .filter((session) => {
        const date = new Date(session.startAt);
        return date.getUTCFullYear() === yy && date.getUTCMonth() === mm && date.getUTCDate() === dd;
      })
      .sort((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt));
  }

  async getSessionById(sessionId: string): Promise<StudySession | undefined> {
    const sessions = await this.loadSessions();
    return sessions.find((session) => session.id === sessionId);
  }

  invalidateCache(): void {
    this.sessionsCache = null;
  }

  private async loadSessions(): Promise<StudySession[]> {
    if (this.sessionsCache) {
      return this.sessionsCache;
    }

    const userId = this.auth.getActiveUserId();
    if (!userId) {
      return [];
    }

    const [records, memberships] = await Promise.all([
      firstValueFrom(this.http.get<StudySessionRecord[]>(`${this.baseUrl}/studySessions`)),
      firstValueFrom(this.http.get<GroupMembership[]>(`${this.baseUrl}/groupMemberships`, { params: { userId } }))
    ]);

    const joinedGroupIds = new Set(memberships.map((membership) => membership.groupId));
    const relevantRecords = records.filter(
      (record) =>
        record.userId === userId ||
        record.participantIds.includes(userId) ||
        (!!record.groupId && joinedGroupIds.has(record.groupId))
    );

    this.sessionsCache = await Promise.all(relevantRecords.map((record) => this.toViewModel(record)));
    return this.sessionsCache;
  }

  private async toViewModel(record: StudySessionRecord): Promise<StudySession> {
    const participants = await Promise.all(
      record.participantIds.map((userId) => this.resolveAvatar(userId))
    );

    return {
      id: record.id,
      title: record.title,
      subtitle: record.subtitle,
      type: record.type,
      startAt: record.startAt,
      endAt: record.endAt,
      location: record.location,
      status: record.status,
      accent: record.accent,
      participants: participants.filter(Boolean),
      extraParticipants: record.extraParticipants,
      dayBadge: record.dayBadge
    };
  }

  private async resolveAvatar(userId: string): Promise<string> {
    if (this.profileAvatarCache.has(userId)) {
      return this.profileAvatarCache.get(userId)!;
    }

    const profiles = await firstValueFrom(
      this.http.get<Profile[]>(`${this.baseUrl}/profiles`, { params: { userId } })
    );

    const avatar =
      profiles[0]?.avatarUrl ||
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=40&q=80';

    this.profileAvatarCache.set(userId, avatar);
    return avatar;
  }
}
