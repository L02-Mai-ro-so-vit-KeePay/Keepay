import { Module } from '@nestjs/common';
import { SecurityModule } from '../../common/security/security.module';
import { FileStorage } from './file-storage';
import { LocalFileStorage } from './local-file-storage';
import { UploadsController } from './uploads.controller';

@Module({
  imports: [SecurityModule],
  controllers: [UploadsController],
  providers: [{ provide: FileStorage, useClass: LocalFileStorage }],
  exports: [FileStorage],
})
export class UploadsModule {}
