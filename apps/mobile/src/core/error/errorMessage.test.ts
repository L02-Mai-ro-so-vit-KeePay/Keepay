import { AxiosError, type AxiosResponse } from 'axios';
import { describe, expect, it } from 'vitest';
import { AppError } from './AppError';
import { isUnexpected, OFFLINE_MESSAGE, toErrorMessage } from './errorMessage';

const httpError = (status: number, data: unknown) =>
  new AxiosError('Request failed', 'ERR', undefined, undefined, {
    status,
    data,
  } as AxiosResponse);

describe('toErrorMessage', () => {
  it('lỗi nghiệp vụ: giữ nguyên thông báo', () => {
    expect(toErrorMessage(new AppError('Chọn ít nhất 1 người'))).toBe('Chọn ít nhất 1 người');
  });
  it('máy chủ không trả lời: báo mất mạng', () => {
    expect(toErrorMessage(new AxiosError('timeout', 'ECONNABORTED'))).toBe(OFFLINE_MESSAGE);
  });
  it('máy chủ từ chối: hiện thông báo của máy chủ', () => {
    expect(toErrorMessage(httpError(409, { message: 'Nhóm đã lưu trữ' }))).toBe('Nhóm đã lưu trữ');
  });
  it('dữ liệu gửi lên sai: hiện lỗi của trường đầu tiên', () => {
    const data = {
      message: 'Validation failed',
      issues: [{ path: 'phone', message: 'Số điện thoại không hợp lệ' }],
    };
    expect(toErrorMessage(httpError(400, data))).toBe('Số điện thoại không hợp lệ');
  });
  it('phản hồi không có thông báo đọc được: chỉ báo mã lỗi', () => {
    for (const data of ['<html>', undefined, { message: ['a', 'b'] }])
      expect(toErrorMessage(httpError(502, data))).toBe('Có lỗi xảy ra (502).');
  });
  it('lỗi lạ: không lộ chi tiết kỹ thuật', () => {
    for (const e of [new TypeError('x is undefined'), 'chuỗi', null])
      expect(toErrorMessage(e)).toBe('Có lỗi không xác định.');
  });
});

it('isUnexpected: chỉ lỗi code mới cần báo cho nhóm phát triển', () => {
  expect(isUnexpected(new TypeError('x'))).toBe(true);
  expect(isUnexpected(new AppError('Chọn ít nhất 1 người'))).toBe(false);
  expect(isUnexpected(new AxiosError('timeout', 'ECONNABORTED'))).toBe(false);
});
