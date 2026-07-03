import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ChatMessageView, Message } from '../models';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class ChatService {
  private readonly baseUrl = environment.apiUrl;
  private readonly userNameCache = new Map<string, string>();

  constructor(
    private readonly http: HttpClient,
    private readonly auth: AuthService
  ) {}

  async getGroupMessages(groupId: string): Promise<ChatMessageView[]> {
    const messages = await firstValueFrom(
      this.http.get<Message[]>(`${this.baseUrl}/messages`, { params: { groupId } })
    );

    const sorted = [...messages].sort(
      (a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt)
    );

    const currentUserId = this.auth.getActiveUserId();
    const views: ChatMessageView[] = [];

    for (const message of sorted) {
      views.push({
        id: message.id,
        sender: await this.resolveSenderName(message.senderId, currentUserId),
        text: message.text,
        at: this.formatTime(message.createdAt),
        mine: message.senderId === currentUserId
      });
    }

    return views;
  }

  async sendMessage(groupId: string, text: string): Promise<ChatMessageView> {
    const userId = this.auth.getActiveUserId();
    if (!userId) {
      throw new Error('Not authenticated');
    }

    const message = await firstValueFrom(
      this.http.post<Message>(`${this.baseUrl}/messages`, {
        groupId,
        senderId: userId,
        text,
        createdAt: new Date().toISOString()
      })
    );

    const user = this.auth.getActiveUser();
    return {
      id: message.id,
      sender: user?.fullName?.split(' ')[0] ?? 'You',
      text: message.text,
      at: this.formatTime(message.createdAt),
      mine: true
    };
  }

  async getLastMessage(groupId: string): Promise<Message | undefined> {
    const messages = await firstValueFrom(
      this.http.get<Message[]>(`${this.baseUrl}/messages`, { params: { groupId } })
    );

    if (!messages.length) {
      return undefined;
    }

    return [...messages].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))[0];
  }

  private async resolveSenderName(senderId: string, currentUserId: string | null): Promise<string> {
    if (senderId === currentUserId) {
      return 'You';
    }

    if (this.userNameCache.has(senderId)) {
      return this.userNameCache.get(senderId)!;
    }

    const users = await firstValueFrom(
      this.http.get<{ id: string; fullName: string }[]>(`${this.baseUrl}/users`, {
        params: { id: senderId }
      })
    );

    const name = users[0]?.fullName?.split(' ')[0] ?? 'Member';
    this.userNameCache.set(senderId, name);
    return name;
  }

  private formatTime(iso: string): string {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
}
