export type GroupRole = 'member' | 'admin' | 'pending';

export interface User {
  id: string;
  email: string;
  fullName: string;
}

export interface AuthSession {
  token: string;
  user: User;
  hasProfile: boolean;
  onboardingRequired?: boolean;
  message?: string;
}

export interface Profile {
  id?: string;
  userId: string;
  university: string;
  course: string;
  academicLevel: string;
  goals: string;
  interests: string[];
  preferredStudyMode: string;
  preferredStudyTimes: string;
  learningStyle: string;
  bio: string;
  avatarUrl?: string;
  fullName?: string;
  email?: string;
}

export interface University {
  id: string;
  name: string;
}

export interface StudyGroupRecord {
  id: string;
  name: string;
  subject: string;
  category: string;
  description: string;
  scheduleLabel: string;
  chipPrimary: string;
  chipSecondary: string;
  icon: 'code' | 'broadcast';
  maxMembers: number;
  memberCount: number;
}

export interface GroupMembership {
  id: string;
  userId: string;
  groupId: string;
  role: GroupRole;
  joinedAt: string;
}

export interface StudySessionRecord {
  id: string;
  userId: string;
  groupId: string | null;
  title: string;
  subtitle: string;
  type: 'virtual' | 'in_person' | 'solo';
  startAt: string;
  endAt: string;
  location?: string;
  status: 'past' | 'current' | 'upcoming';
  accent: 'blue' | 'purple' | 'gray';
  participantIds: string[];
  extraParticipants: number;
  dayBadge: string;
}

export interface Message {
  id: string;
  groupId: string;
  senderId: string;
  text: string;
  createdAt: string;
}

export interface UserStats {
  id: string;
  userId: string;
  weeklyStudyHours: number;
  weeklyGoalHours: number;
  streakDays: number;
  studyPartners: number;
  activeGroups: number;
  avgGoalCompletion: number;
}

export interface ChatMessageView {
  id: string;
  sender: string;
  text: string;
  at: string;
  mine?: boolean;
}

export interface ChatPreview {
  groupId: string;
  lastMessage?: string;
  lastMessageAt?: string;
}
