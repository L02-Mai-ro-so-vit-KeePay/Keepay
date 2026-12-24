export interface GroupRecord {
  id: string;
  name: string;
  createdById: string;
  /** Chỉ thành viên hiện tại, dùng để phân quyền. */
  memberIds: string[];
  /** Người đã rời, chỉ dùng để hiện tên trong lịch sử. */
  formerMemberIds: string[];
}
