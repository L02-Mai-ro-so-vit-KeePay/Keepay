import { Injectable, Logger } from '@nestjs/common';
import { loadEnv } from '../../config/env';
import { PushSender, type PushMessage } from './push-sender';

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
/** Expo nhận tối đa 100 tin mỗi request. */
const CHUNK_SIZE = 100;
const TIMEOUT_MS = 10_000;

interface ExpoTicket {
  status: 'ok' | 'error';
  details?: { error?: string };
}

@Injectable()
export class ExpoPushSender extends PushSender {
  private readonly logger = new Logger(ExpoPushSender.name);

  async send(messages: PushMessage[]): Promise<{ invalidTokens: string[] }> {
    const invalidTokens: string[] = [];
    for (let i = 0; i < messages.length; i += CHUNK_SIZE) {
      const chunk = messages.slice(i, i + CHUNK_SIZE);
      const tickets = await this.post(chunk);
      // Vé trả về cùng thứ tự với tin gửi đi.
      tickets.forEach((t, idx) => {
        if (t.status !== 'error') return;
        if (t.details?.error === 'DeviceNotRegistered') invalidTokens.push(chunk[idx]!.to);
        else this.logger.warn(`Expo từ chối tin push: ${t.details?.error ?? 'unknown'}`);
      });
    }
    return { invalidTokens };
  }

  /** Không retry: push chỉ là nhắc nhở, gửi trùng còn phiền hơn gửi sót. */
  private async post(chunk: PushMessage[]): Promise<ExpoTicket[]> {
    const accessToken = loadEnv().EXPO_ACCESS_TOKEN;
    try {
      const res = await fetch(EXPO_PUSH_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        body: JSON.stringify(chunk.map((m) => ({ ...m, sound: 'default' }))),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!res.ok) {
        this.logger.warn(`Expo push trả HTTP ${res.status} cho ${chunk.length} tin`);
        return [];
      }
      const body = (await res.json()) as { data?: ExpoTicket[] };
      return body.data ?? [];
    } catch (e) {
      this.logger.warn(`Gửi Expo push thất bại: ${e instanceof Error ? e.name : 'unknown'}`);
      return [];
    }
  }
}
