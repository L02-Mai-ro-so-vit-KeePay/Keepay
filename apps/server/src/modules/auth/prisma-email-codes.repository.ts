import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import {
  EmailCodesRepository,
  type EmailCodePurpose,
  type EmailCodeRecord,
} from './email-codes.repository';

@Injectable()
export class PrismaEmailCodesRepository extends EmailCodesRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }
  find(userId: string, purpose: EmailCodePurpose): Promise<EmailCodeRecord | null> {
    return this.prisma.emailCode.findUnique({ where: { userId_purpose: { userId, purpose } } });
  }
  async save({ userId, purpose, ...data }: EmailCodeRecord): Promise<void> {
    await this.prisma.emailCode.upsert({
      where: { userId_purpose: { userId, purpose } },
      create: { userId, purpose, ...data },
      update: data,
    });
  }
  async takeAttempt(userId: string, purpose: EmailCodePurpose, maxAttempts: number, now: Date) {
    const { count } = await this.prisma.emailCode.updateMany({
      where: { userId, purpose, attempts: { lt: maxAttempts }, expiresAt: { gt: now } },
      data: { attempts: { increment: 1 } },
    });
    return count === 1 ? this.find(userId, purpose) : null;
  }
  async consume({ userId, purpose, codeHash }: EmailCodeRecord): Promise<boolean> {
    const { count } = await this.prisma.emailCode.deleteMany({
      where: { userId, purpose, codeHash },
    });
    return count === 1;
  }
}
