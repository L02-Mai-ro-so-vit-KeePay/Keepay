import { Injectable, Logger } from '@nestjs/common';
import type { ActivityQuery } from '@keepay/shared';
import { decodeCursor, encodeCursor } from '../../common/paging/cursor';
import { NotificationsRepository } from './notifications.repository';
import { PushSender } from './push-sender';
import { PushTokensRepository } from './push-tokens.repository';

export interface Notice {
  title: string;
  body: string;
  /** App đọc để mở đúng màn hình; đổi thì sửa cả `pushRoute.ts` của mobile. */
  data: Record<string, string>;
}

/** Kênh ưu tiên cao để lời nhắc bật lên màn hình thay vì chỉ nằm trên thanh trạng thái. Mobile tạo kênh trong `push.ts`. */
const REMINDER_DELIVERY = { channelId: 'reminders', priority: 'high' } as const;

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly notifications: NotificationsRepository,
    private readonly tokens: PushTokensRepository,
    private readonly sender: PushSender,
  ) {}

  registerToken(userId: string, token: string) {
    return this.tokens.save(userId, token);
  }

  removeToken(userId: string, token: string) {
    return this.tokens.remove(userId, token);
  }

  async list(userId: string, query: ActivityQuery) {
    const rows = await this.notifications.page(userId, decodeCursor(query.cursor), query.limit + 1);
    const items = rows.slice(0, query.limit);
    const last = items.at(-1);
    return { items, nextCursor: rows.length > query.limit && last ? encodeCursor(last) : null };
  }

  countUnread(userId: string) {
    return this.notifications.countUnread(userId);
  }

  markRead(userId: string, until: Date) {
    return this.notifications.markRead(userId, until);
  }

  /**
   * Lưu vào danh sách thông báo rồi đẩy push; tắt push thì vẫn xem lại được trong app. Lỗi ở đây không được làm hỏng thao tác chính
   * (ghi khoản chi, xác nhận trả tiền), nên mọi lỗi chỉ được ghi log.
   */
  async notifyEach(notices: { userId: string; notice: Notice }[]): Promise<void> {
    await this.logFailure('lưu', () =>
      this.notifications.createMany(notices.map(({ userId, notice }) => ({ userId, ...notice }))),
    );
    await this.logFailure('gửi', () => this.push(notices));
  }

  private async logFailure(action: string, run: () => Promise<void>): Promise<void> {
    try {
      await run();
    } catch (e) {
      this.logger.warn(
        `Không ${action} được thông báo: ${e instanceof Error ? e.name : 'unknown'}`,
      );
    }
  }

  private async push(notices: { userId: string; notice: Notice }[]): Promise<void> {
    const userIds = [...new Set(notices.map((n) => n.userId))];
    const tokens = await this.tokens.listForUsers(userIds);
    const messages = tokens.flatMap((t) =>
      notices
        .filter((n) => n.userId === t.userId)
        .map(({ notice }) => ({
          to: t.token,
          ...notice,
          ...(notice.data.type === 'reminder' ? REMINDER_DELIVERY : {}),
        })),
    );
    if (messages.length === 0) return;
    const { invalidTokens } = await this.sender.send(messages);
    await this.tokens.deleteTokens(invalidTokens);
  }
}
