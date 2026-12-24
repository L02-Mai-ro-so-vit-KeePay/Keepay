import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { healthResult } from '../../common/openapi/responses';
import { ApiResult } from '../../common/openapi/zod-openapi';

@SkipThrottle()
@ApiTags('Hệ thống')
@Controller('health')
export class HealthController {
  @Get()
  @ApiResult('Kiểm tra server còn chạy', 200, healthResult)
  check() {
    return { status: 'ok' };
  }
}
