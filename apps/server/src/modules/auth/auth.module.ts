import { Module } from '@nestjs/common';
import { SecurityModule } from '../../common/security/security.module';
import { MailModule } from '../mail/mail.module';
import { UsersModule } from '../users/users.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { EmailCodesRepository } from './email-codes.repository';
import { EmailCodesService } from './email-codes.service';
import { GoogleVerifier } from './google-verifier';
import { LoginAttempts } from './login-attempts';
import { OidcGoogleVerifier } from './oidc-google-verifier';
import { PrismaEmailCodesRepository } from './prisma-email-codes.repository';

@Module({
  imports: [SecurityModule, UsersModule, MailModule],
  controllers: [AuthController],
  providers: [
    AuthService,
    LoginAttempts,
    EmailCodesService,
    { provide: GoogleVerifier, useClass: OidcGoogleVerifier },
    { provide: EmailCodesRepository, useClass: PrismaEmailCodesRepository },
  ],
  exports: [AuthService, EmailCodesService],
})
export class AuthModule {}
