import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ChatService } from '../../../core/services/chat.service';
import { StudyGroup, StudyGroupsStore } from '../study-groups.store';

type ChatListItem = StudyGroup & {
  lastMessage?: string;
  lastMessageAt?: string;
};

@Component({
  selector: 'app-chat-list',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './chat-list.component.html',
  styleUrl: './chat-list.component.css'
})
export class ChatListComponent implements OnInit {
  groups: ChatListItem[] = [];
  loading = true;
  error: string | null = null;

  constructor(
    private readonly groupsStore: StudyGroupsStore,
    private readonly chatService: ChatService,
    private readonly changeDetector: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    void this.loadGroups();
  }

  private async loadGroups(): Promise<void> {
    this.loading = true;
    this.error = null;

    try {
      const joinedGroups = await this.groupsStore.getJoinedGroups();
      const enriched = await Promise.all(
        joinedGroups.map(async (group) => {
          const lastMessage = await this.chatService.getLastMessage(group.id);
          return {
            ...group,
            lastMessage: lastMessage?.text,
            lastMessageAt: lastMessage?.createdAt
          };
        })
      );

      this.groups = enriched.sort((a, b) => {
        const aTime = a.lastMessageAt ? Date.parse(a.lastMessageAt) : 0;
        const bTime = b.lastMessageAt ? Date.parse(b.lastMessageAt) : 0;
        return bTime - aTime;
      });
    } catch {
      this.error = 'Failed to load chat groups. Please try again.';
    } finally {
      this.loading = false;
      this.changeDetector.markForCheck();
    }
  }
}
