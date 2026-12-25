/** Giá trị thay cho thông tin cá nhân; số và mã mời dạng này không ai nhập được nên không trùng, không tìm ra. */
export const deletedIdentity = (userId: string) => ({
  phone: `deleted:${userId}`,
  inviteCode: `deleted:${userId}`,
  displayName: 'Người dùng đã xoá',
  passwordHash: '',
  email: null,
  googleId: null,
  avatarUrl: null,
  notificationsEnabled: false,
  deletedAt: new Date(),
});
