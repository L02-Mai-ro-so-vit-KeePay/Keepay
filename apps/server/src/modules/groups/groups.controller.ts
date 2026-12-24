import { Controller, Delete, Get, HttpCode, Param, Patch, Post, Put } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import {
  addMemberSchema,
  archiveGroupSchema,
  createGroupSchema,
  renameGroupSchema,
  type AddMemberInput,
  type ArchiveGroupInput,
  type CreateGroupInput,
  type RenameGroupInput,
} from '@keepay/shared';
import { CurrentUser, type AuthUser } from '../../common/decorators/current-user.decorator';
import { groupDetailResult, groupResult } from '../../common/openapi/responses';
import { ApiNoContent, ApiResult, RequireAuth, ZodBody } from '../../common/openapi/zod-openapi';
import { GroupsService } from './groups.service';

@ApiTags('Nhóm')
@Controller('groups')
@RequireAuth()
export class GroupsController {
  constructor(private readonly groups: GroupsService) {}

  @Post()
  @ApiResult('Tạo nhóm', 201, groupResult)
  create(
    @CurrentUser() user: AuthUser,
    @ZodBody(createGroupSchema, { name: 'Đà Lạt 3N2Đ', memberIds: ['id-ban-be'] })
    body: CreateGroupInput,
  ) {
    return this.groups.create(user.id, body);
  }

  @Get()
  @ApiResult('Các nhóm của tôi', 200, z.array(groupResult))
  list(@CurrentUser() user: AuthUser) {
    return this.groups.listForUser(user.id);
  }

  @Get(':groupId')
  @ApiResult('Chi tiết nhóm', 200, groupDetailResult)
  get(@CurrentUser() user: AuthUser, @Param('groupId') groupId: string) {
    return this.groups.getDetail(groupId, user.id);
  }

  @Patch(':groupId')
  @ApiResult('Đổi tên nhóm', 200, groupDetailResult)
  rename(
    @CurrentUser() user: AuthUser,
    @Param('groupId') groupId: string,
    @ZodBody(renameGroupSchema, { name: 'Đà Lạt 4N3Đ' }) body: RenameGroupInput,
  ) {
    return this.groups.rename(groupId, user.id, body.name);
  }

  @Put(':groupId/archived')
  @ApiResult('Lưu trữ nhóm (khi cả nhóm đã huề) hoặc mở lại', 200, groupDetailResult)
  setArchived(
    @CurrentUser() user: AuthUser,
    @Param('groupId') groupId: string,
    @ZodBody(archiveGroupSchema, { archived: true }) body: ArchiveGroupInput,
  ) {
    return this.groups.setArchived(groupId, user.id, body.archived);
  }

  @Delete(':groupId/members/me')
  @HttpCode(204)
  @ApiNoContent('Rời nhóm (khi đã hết nợ)')
  leave(@CurrentUser() user: AuthUser, @Param('groupId') groupId: string) {
    return this.groups.leave(groupId, user.id);
  }

  @Post(':groupId/members')
  @ApiResult('Thêm bạn bè vào nhóm', 201, groupDetailResult)
  addMember(
    @CurrentUser() user: AuthUser,
    @Param('groupId') groupId: string,
    @ZodBody(addMemberSchema, { userId: 'id-ban-be' }) body: AddMemberInput,
  ) {
    return this.groups.addMember(groupId, user.id, body.userId);
  }
}
