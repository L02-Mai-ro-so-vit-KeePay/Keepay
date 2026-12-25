export interface LegalSection {
  title: string;
  points: string[];
}

export const UPDATED_AT = '25/12/2026';

const CONTACT = 'Góp ý hoặc yêu cầu về dữ liệu: github.com/L02-Mai-ro-so-vit-KeePay/Keepay.';

export const TERMS: LegalSection[] = [
  {
    title: 'KeePay làm gì',
    points: [
      'KeePay giúp nhóm bạn ghi khoản chi, tính ai nợ ai và tạo mã VietQR để trả nhau.',
      'KeePay không giữ tiền và không chuyển tiền thay bạn. Tiền đi thẳng giữa tài khoản ngân hàng của hai người.',
      'Đây là sản phẩm của một nhóm sinh viên làm cho môn học, miễn phí và có thể thay đổi hoặc dừng.',
    ],
  },
  {
    title: 'Khi chuyển tiền',
    points: [
      'Luôn xem lại tên người nhận, số tiền và nội dung trong app ngân hàng trước khi xác nhận.',
      'KeePay không biết giao dịch ở ngân hàng đã thành công hay chưa. Khoản nợ chỉ được trừ khi người nhận xác nhận đã nhận tiền.',
      'Chuyển nhầm thì bạn cần liên hệ ngân hàng của mình; KeePay không thể lấy lại tiền.',
    ],
  },
  {
    title: 'Trách nhiệm của bạn',
    points: [
      'Dùng số điện thoại và tài khoản ngân hàng của chính bạn, giữ kín mật khẩu.',
      'Chỉ ghi khoản chi có thật và chỉ đăng ảnh bạn có quyền dùng.',
      'Không dùng KeePay để lừa đảo, quấy rối hoặc đòi nợ trái pháp luật.',
    ],
  },
  {
    title: 'Ngừng sử dụng',
    points: [
      'Bạn có thể xoá tài khoản trong Tôi › Tài khoản, sau khi trả hết nợ ở mọi nhóm.',
      CONTACT,
    ],
  },
];

export const PRIVACY: LegalSection[] = [
  {
    title: 'Dữ liệu KeePay lưu',
    points: [
      'Số điện thoại, tên hiển thị và mật khẩu đã mã hoá một chiều.',
      'Nếu bạn vào bằng Google: tên, email và mã tài khoản Google. KeePay không nhận mật khẩu Google của bạn.',
      'Nếu bạn thêm: ảnh đại diện, email, tài khoản ngân hàng nhận tiền.',
      'Nhóm, khoản chi, ảnh hoá đơn, các lần trả tiền và danh sách bạn bè.',
      'Mã thiết bị để gửi thông báo, nếu bạn cho phép.',
      'Số liệu sử dụng trên Android: màn đã mở, thao tác đã làm (ví dụ tạo nhóm, chọn cách chia), thời gian dùng, loại máy và lỗi app. Không gồm tên, số điện thoại, số tài khoản, số tiền hay nội dung khoản chi.',
      'KeePay không hỏi mật khẩu, mã OTP hay số dư ngân hàng của bạn.',
    ],
  },
  {
    title: 'Ai thấy được',
    points: [
      'Người biết số điện thoại hoặc email đã xác nhận của bạn tìm được tên và ảnh của bạn để mời kết bạn. KeePay không cho họ xem email.',
      'Bạn bè trên KeePay thấy tên, ảnh và số điện thoại của bạn.',
      'Thành viên cùng nhóm thấy khoản chi, công nợ và tài khoản ngân hàng nhận tiền của bạn.',
      'Khi bạn tạo link xem nợ, ai có link đều xem được số nợ và tài khoản nhận tiền của bạn. Link hết hạn sau 7 ngày và bạn tắt được bất cứ lúc nào.',
      'Ảnh hoá đơn và ảnh đại diện mở được bởi người có link ảnh, nên đừng chụp giấy tờ cá nhân.',
    ],
  },
  {
    title: 'Dịch vụ bên ngoài',
    points: [
      'Máy chủ và dữ liệu đặt tại Railway. Email gửi qua Mailjet. Thông báo đẩy đi qua Expo và Google.',
      'Số liệu sử dụng và báo lỗi gửi tới Google (Firebase Analytics và Crashlytics), gắn với một mã ngẫu nhiên của lần cài app, không gắn với tài khoản KeePay. Nhóm dùng để sửa lỗi và cải thiện app.',
      'Khi bạn bấm mở app ngân hàng, link đi qua VietQR. Với ngân hàng nhận thông tin điền sẵn, link kèm số tài khoản, tên người nhận, số tiền và nội dung.',
      'KeePay không bán dữ liệu và không có quảng cáo.',
    ],
  },
  {
    title: 'Quyền trên điện thoại',
    points: [
      'Camera: quét mã QR kết bạn, chụp hoá đơn và ảnh đại diện.',
      'Ảnh: lấy ảnh bạn chọn và lưu mã QR vào thư viện.',
      'Thông báo: báo khoản chi mới, lời nhắc và xác nhận trả tiền.',
    ],
  },
  {
    title: 'Xoá dữ liệu',
    points: [
      'Xoá tài khoản sẽ xoá số điện thoại, email, ảnh đại diện, tài khoản ngân hàng, bạn bè và thông báo.',
      'Khoản chi, ảnh hoá đơn và lần trả tiền trong nhóm được giữ lại dưới tên “Người dùng đã xoá” để người khác không mất sổ.',
      CONTACT,
    ],
  },
];
