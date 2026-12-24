import { Module } from '@nestjs/common';
import { MailjetMailSender } from './mailjet-mail-sender';
import { MailSender } from './mail-sender';

@Module({
  providers: [{ provide: MailSender, useClass: MailjetMailSender }],
  exports: [MailSender],
})
export class MailModule {}
