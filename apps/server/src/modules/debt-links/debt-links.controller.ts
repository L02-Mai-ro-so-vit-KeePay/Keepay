import { Controller, Delete, Get, Header, HttpCode, Param, Post, Req, Res } from '@nestjs/common';
import { ApiExcludeController, ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { createDebtLinkSchema, type CreateDebtLinkInput } from '@keepay/shared';
import { CurrentUser, type AuthUser } from '../../common/decorators/current-user.decorator';
import { publicUrl } from '../../common/http/public-url';
import { debtLinkResult } from '../../common/openapi/responses';
import { ApiNoContent, ApiResult, RequireAuth, ZodBody } from '../../common/openapi/zod-openapi';
import type { DebtLinkRecord } from './debt-links.repository';
import { DebtLinksService } from './debt-links.service';
import { renderDebtPage, renderGonePage } from './debt-page';

const toResult = (req: Request, link: DebtLinkRecord) => ({
  debtorId: link.debtorId,
  url: publicUrl(req, `/no/${link.token}`),
  expiresAt: link.expiresAt,
});

@ApiTags('Link xem nợ')
@Controller('groups/:groupId/debt-links')
@RequireAuth()
export class DebtLinksController {
  constructor(private readonly links: DebtLinksService) {}

  @Post()
  @ApiResult('Tạo hoặc gia hạn link xem nợ cho người đang nợ tôi', 201, debtLinkResult)
  async create(
    @Req() req: Request,
    @CurrentUser() user: AuthUser,
    @Param('groupId') groupId: string,
    @ZodBody(createDebtLinkSchema, { debtorId: 'id-nguoi-no' }) body: CreateDebtLinkInput,
  ) {
    return toResult(req, await this.links.create(groupId, user.id, body.debtorId));
  }

  @Get()
  @ApiResult('Các link tôi đã gửi trong nhóm và còn dùng được', 200, z.array(debtLinkResult))
  async list(
    @Req() req: Request,
    @CurrentUser() user: AuthUser,
    @Param('groupId') groupId: string,
  ) {
    return (await this.links.list(groupId, user.id)).map((link) => toResult(req, link));
  }

  @Delete(':debtorId')
  @HttpCode(204)
  @ApiNoContent('Tắt link đã gửi cho người này')
  async remove(
    @CurrentUser() user: AuthUser,
    @Param('groupId') groupId: string,
    @Param('debtorId') debtorId: string,
  ) {
    await this.links.remove(groupId, user.id, debtorId);
  }
}

/** Trang web cho người nhận link, không cần đăng nhập. Nằm ngoài /api/v1 để link ngắn gọn. */
@ApiExcludeController()
@Controller('no')
export class DebtPageController {
  constructor(private readonly links: DebtLinksService) {}

  @Get(':token')
  @Header('Cache-Control', 'no-store')
  @Header('X-Robots-Tag', 'noindex, nofollow')
  async show(@Param('token') token: string, @Res() res: Response) {
    const page = await this.links.page(token);
    res
      .status(page ? 200 : 404)
      .type('html')
      .send(page ? await renderDebtPage(page) : renderGonePage());
  }
}
