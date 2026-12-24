import * as Haptics from 'expo-haptics';

// Web và một số máy Android không có mô-tơ rung: bỏ qua lỗi, rung chỉ là phản hồi phụ.
const ignore = () => undefined;

/** Rung nhẹ cho thao tác nhỏ (đổi lựa chọn, hiện thông báo ngắn). */
export function hapticLight(): void {
  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(ignore);
}

/** Rung báo thành công cho việc đóng một bước tiền bạc: xác nhận đã nhận, báo đã chuyển, lưu khoản chi. */
export function hapticSuccess(): void {
  void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(ignore);
}
