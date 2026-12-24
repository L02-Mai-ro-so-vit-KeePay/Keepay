import { Module } from '@nestjs/common';
import { BrevoMailSender } from './brevo-mail-sender';
import { MailSender } from './mail-sender';

@Module({
  providers: [{ provide: MailSender, useClass: BrevoMailSender }],
  exports: [MailSender],
})
export class MailModule {}
