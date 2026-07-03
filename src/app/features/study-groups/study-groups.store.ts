import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { GroupMembership, GroupRole, StudyGroupRecord } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { ProfileService } from '../../core/services/profile.service';

export type StudyGroup = {
  id: string;
  name: string;
  subject: string;
  membersLabel: string;
  scheduleLabel: string;
  chipPrimary: string;
  chipSecondary: string;
  category: string;
  icon: 'code' | 'broadcast';
  badgeClass: string;
  primaryChipClass: string;
  buttonVariant: 'primary' | 'secondary';
  description: string;
  role: GroupRole;
};

const GROUP_STYLES: Record<
  string,
  { badgeClass: string; primaryChipClass: string; buttonVariant: 'primary' | 'secondary' }
> = {
  code: {
    badgeClass: 'bg-[#1d63b8] text-white shadow-md shadow-blue-600/10',
    primaryChipClass: 'bg-blue-50 text-[#005cb2]',
    buttonVariant: 'primary'
  },
  broadcast: {
    badgeClass: 'bg-[#df9fff] text-[#8e24aa] shadow-md shadow-purple-500/10',
    primaryChipClass: 'bg-purple-50 text-purple-600',
    buttonVariant: 'secondary'
  }
};

@Injectable({ providedIn: 'root' })
export class StudyGroupsStore {
  private readonly baseUrl = environment.apiUrl;
  private groupsCache: StudyGroup[] | null = null;
  private membershipsCache: GroupMembership[] | null = null;

  constructor(
    private readonly http: HttpClient,
    private readonly auth: AuthService,
    private readonly profileService: ProfileService
  ) {}

  async getAllGroups(): Promise<StudyGroup[]> {
    return this.loadGroups();
  }

  async getGroupById(groupId: string): Promise<StudyGroup | undefined> {
    const groups = await this.loadGroups();
    return groups.find((group) => group.id === groupId);
  }

  async joinGroup(groupId: string): Promise<void> {
    const userId = this.auth.getActiveUserId();
    if (!userId) {
      return;
    }

    const memberships = await this.getMemberships();
    if (memberships.some((membership) => membership.groupId === groupId)) {
      return;
    }

    await firstValueFrom(
      this.http.post<GroupMembership>(`${this.baseUrl}/groupMemberships`, {
        userId,
        groupId,
        role: 'member',
        joinedAt: new Date().toISOString()
      })
    );

    this.membershipsCache = null;
    this.groupsCache = null;
  }

  async isJoined(groupId: string): Promise<boolean> {
    const memberships = await this.getMemberships();
    return memberships.some((membership) => membership.groupId === groupId);
  }

  async getJoinedGroups(): Promise<StudyGroup[]> {
    const memberships = await this.getMemberships();
    const joinedIds = new Set(memberships.map((membership) => membership.groupId));
    const groups = await this.loadGroups();
    return groups.filter((group) => joinedIds.has(group.id));
  }

  async getRecommendationScore(group: StudyGroup): Promise<number> {
    const profile = await this.profileService.getProfile();
    if (!profile?.interests?.length) {
      return 0;
    }

    let score = 0;
    for (const interest of profile.interests) {
      const normalized = interest.toLowerCase();
      if (
        group.subject.toLowerCase().includes(normalized) ||
        group.chipPrimary.toLowerCase().includes(normalized) ||
        group.chipSecondary.toLowerCase().includes(normalized)
      ) {
        score += 2;
      }
    }

    return score;
  }

  invalidateCache(): void {
    this.groupsCache = null;
    this.membershipsCache = null;
  }

  private async loadGroups(): Promise<StudyGroup[]> {
    if (this.groupsCache) {
      return this.groupsCache;
    }

    const [records, memberships] = await Promise.all([
      firstValueFrom(this.http.get<StudyGroupRecord[]>(`${this.baseUrl}/studyGroups`)),
      this.getMemberships()
    ]);

    const membershipByGroup = new Map(memberships.map((membership) => [membership.groupId, membership]));

    this.groupsCache = records.map((record) => this.toViewModel(record, membershipByGroup.get(record.id)));
    return this.groupsCache;
  }

  private async getMemberships(): Promise<GroupMembership[]> {
    const userId = this.auth.getActiveUserId();
    if (!userId) {
      return [];
    }

    if (this.membershipsCache) {
      return this.membershipsCache;
    }

    this.membershipsCache = await firstValueFrom(
      this.http.get<GroupMembership[]>(`${this.baseUrl}/groupMemberships`, { params: { userId } })
    );

    return this.membershipsCache;
  }

  private toViewModel(record: StudyGroupRecord, membership?: GroupMembership): StudyGroup {
    const style = GROUP_STYLES[record.icon] ?? GROUP_STYLES['code'];
    const membersLabel =
      record.maxMembers > 0
        ? `${record.memberCount}/${record.maxMembers} members`
        : `${record.memberCount} members`;

    return {
      id: record.id,
      name: record.name,
      subject: record.subject,
      membersLabel,
      scheduleLabel: record.scheduleLabel,
      chipPrimary: record.chipPrimary,
      chipSecondary: record.chipSecondary,
      category: record.category,
      icon: record.icon,
      badgeClass: style.badgeClass,
      primaryChipClass: style.primaryChipClass,
      buttonVariant: style.buttonVariant,
      description: record.description,
      role: membership?.role ?? 'pending'
    };
  }
}
