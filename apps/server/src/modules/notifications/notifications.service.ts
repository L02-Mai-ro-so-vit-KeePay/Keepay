import { Injectable, Logger } from '@nestjs/common';
import { PushSender } from './push-sender';
import { PushTokensRepository } from './push-tokens.repository';

export interface Notice {
  title: string;
  body: string;
  data?: Record<string, string>;
}

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly tokens: PushTokensRepository,
    private readonly sender: PushSender,
  ) {}

  registerToken(userId: string, token: string) {
    return this.tokens.save(userId, token);
  }

  removeToken(userId: string, token: string) {
    return this.tokens.remove(userId, token);
  }

  /**
   * Gửi cho từng user một nội dung riêng. Lỗi gửi push không được làm hỏng thao tác chính
   * (ghi khoản chi, xác nhận trả tiền), nên mọi lỗi chỉ được ghi log.
   */
  async notifyEach(notices: { userId: string; notice: Notice }[]): Promise<void> {
    try {
      const userIds = [...new Set(notices.map((n) => n.userId))];
      const tokens = await this.tokens.listForUsers(userIds);
      const messages = tokens.flatMap((t) =>
        notices.filter((n) => n.userId === t.userId).map((n) => ({ to: t.token, ...n.notice })),
      );
      if (messages.length === 0) return;
      const { invalidTokens } = await this.sender.send(messages);
      await this.tokens.deleteTokens(invalidTokens);
    } catch (e) {
      this.logger.warn(`Không gửi được thông báo: ${e instanceof Error ? e.name : 'unknown'}`);
    }
  }
}
