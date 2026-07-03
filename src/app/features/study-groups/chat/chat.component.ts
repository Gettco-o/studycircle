import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ChatService } from '../../../core/services/chat.service';
import { ChatMessageView } from '../../../core/models';
import { StudyGroup, StudyGroupsStore } from '../study-groups.store';

@Component({
  selector: 'app-study-group-chat',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './chat.component.html',
  styleUrl: './chat.component.css'
})
export class ChatComponent implements OnInit {
  group: StudyGroup | null = null;
  draft = '';
  messages: ChatMessageView[] = [];
  loading = true;
  error: string | null = null;
  sending = false;

  constructor(
    private readonly route: ActivatedRoute,
    private readonly groupsStore: StudyGroupsStore,
    private readonly chatService: ChatService,
    private readonly changeDetector: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    void this.loadGroup();
  }

  private async loadGroup(): Promise<void> {
    const groupId = this.route.snapshot.paramMap.get('id');
    if (!groupId) {
      return;
    }

    this.loading = true;
    this.error = null;

    try {
      const [group, messages] = await Promise.all([
        this.groupsStore.getGroupById(groupId),
        this.chatService.getGroupMessages(groupId)
      ]);

      this.group = group ?? null;
      this.messages = messages;
    } catch {
      this.error = 'Unable to load chat messages.';
    } finally {
      this.loading = false;
      this.changeDetector.markForCheck();
    }
  }

  async send(): Promise<void> {
    const value = this.draft.trim();
    const groupId = this.group?.id;

    if (!value || !groupId || this.sending) {
      return;
    }

    this.sending = true;

    try {
      const message = await this.chatService.sendMessage(groupId, value);
      this.messages = [...this.messages, message];
      this.draft = '';
    } catch {
      this.error = 'Unable to send message.';
    } finally {
      this.sending = false;
      this.changeDetector.markForCheck();
    }
  }
}
