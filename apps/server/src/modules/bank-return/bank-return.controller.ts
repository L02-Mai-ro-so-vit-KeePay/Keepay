import { Controller, Get, Redirect } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';

/**
 * Link quay về sau khi chuyển tiền. VietQR nhận link https, nên phải đi qua server rồi mới mở lại app;
 * đích cố định để không ai mượn trang này chuyển hướng tới nơi khác.
 */
@ApiExcludeController()
@Controller('bank-return')
export class BankReturnController {
  @Get()
  @Redirect('keepay://bank-return', 302)
  open(): void {}
}
