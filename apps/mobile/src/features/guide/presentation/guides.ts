import type { Feather } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import friend from '../../../../assets/guide/friend.mp4';
import pay from '../../../../assets/guide/pay.mp4';
import intro from '../../../../assets/intro.mp4';
import remind from '../../../../assets/guide/remind.mp4';
import split from '../../../../assets/guide/split.mp4';

export interface Guide {
  id: string;
  title: string;
  subtitle: string;
  icon: ComponentProps<typeof Feather>['name'];
  tone: 'positive' | 'accent' | 'negative' | 'subtle';
  source: number;
  /** Rộng chia cao của video. */
  ratio: number;
  /** Đọc thay video cho người dùng trình đọc màn hình. */
  description: string;
}

const INTRO_RATIO = 720 / 1560;
const STEP_RATIO = 720 / 1200;

/** Giới thiệu trước, rồi theo thứ tự một người mới sẽ dùng: kết bạn, chia tiền, trả tiền, nhắc nợ. */
export const guides = [
  {
    id: 'intro',
    title: 'Giới thiệu KeePay',
    subtitle: 'Vì sao nên chia tiền bằng app',
    icon: 'film',
    tone: 'subtle',
    source: intro,
    ratio: INTRO_RATIO,
    description: 'Nhóm bạn đi chơi, rối chuyện chia tiền, rồi dùng KeePay để chia và trả tiền.',
  },
  {
    id: 'friend',
    title: 'Kết bạn',
    subtitle: 'Tìm bạn hoặc quét mã QR',
    icon: 'user-plus',
    tone: 'positive',
    source: friend,
    ratio: STEP_RATIO,
    description:
      'Vào Bạn bè, bấm dấu cộng rồi quét mã QR hoặc tìm bằng số điện thoại, email. Người kia đồng ý thì hai bạn thành bạn bè.',
  },
  {
    id: 'split',
    title: 'Chia tiền',
    subtitle: 'Tạo nhóm và ghi khoản chi',
    icon: 'divide',
    tone: 'accent',
    source: split,
    ratio: STEP_RATIO,
    description:
      'Tạo nhóm và chọn bạn, ghi số tiền vừa chi, KeePay chia phần cho từng người rồi bạn lưu lại.',
  },
  {
    id: 'pay',
    title: 'Trả tiền',
    subtitle: 'Mở app ngân hàng hoặc quét QR',
    icon: 'credit-card',
    tone: 'negative',
    source: pay,
    ratio: STEP_RATIO,
    description:
      'Bấm Mở app ngân hàng, chọn ngân hàng và chuyển tiền. Quay lại KeePay báo đã chuyển, người nhận xác nhận là xong.',
  },
  {
    id: 'remind',
    title: 'Nhắc nợ',
    subtitle: 'Nhờ KeePay nhắc hoặc tự nhắn',
    icon: 'bell',
    tone: 'subtle',
    source: remind,
    ratio: STEP_RATIO,
    description:
      'Bấm Nhắc khéo, xem trước người kia sẽ thấy gì rồi nhờ KeePay nhắc. Lời nhắc hiện trên điện thoại và đầu Trang chủ của họ, đứng tên KeePay. Muốn tự nhắn thì vẫn có lời viết sẵn.',
  },
] as const satisfies readonly Guide[];

export type GuideId = (typeof guides)[number]['id'];
