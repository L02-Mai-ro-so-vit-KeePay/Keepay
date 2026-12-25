import { AuthRepositoryImpl, SecureSessionStore } from '@/features/auth/data/AuthRepositoryImpl';
import {
  ChangePasswordUseCase,
  ForgotPasswordUseCase,
  GoogleLoginUseCase,
  GoogleRegisterUseCase,
  LoginUseCase,
  LogoutUseCase,
  RegisterUseCase,
  ResetPasswordUseCase,
  RestoreSessionUseCase,
} from '@/features/auth/domain/usecases/auth.usecases';
import { ExpenseRepositoryImpl } from '@/features/expense/data/ExpenseRepositoryImpl';
import {
  CreateExpenseUseCase,
  DeleteExpenseUseCase,
  GetExpenseUseCase,
  ListExpensesUseCase,
  peopleIn,
  UpdateExpenseUseCase,
  UploadBillUseCase,
} from '@/features/expense/domain/usecases/expense.usecases';
import { FriendRepositoryImpl } from '@/features/friend/data/FriendRepositoryImpl';
import {
  AcceptFriendRequestUseCase,
  FindByInviteUseCase,
  FindByContactUseCase,
  GetFriendDebtsUseCase,
  ListFriendRequestsUseCase,
  ListFriendsUseCase,
  RemoveFriendRequestUseCase,
  SendFriendRequestUseCase,
  UnfriendUseCase,
} from '@/features/friend/domain/usecases/friend.usecases';
import { GroupRepositoryImpl } from '@/features/group/data/GroupRepositoryImpl';
import {
  AddMemberUseCase,
  CreateGroupUseCase,
  GetGroupActivityUseCase,
  GetGroupBalancesUseCase,
  GetGroupDetailUseCase,
  ListOpenGroupsUseCase,
  LeaveGroupUseCase,
  RenameGroupUseCase,
  SetGroupArchivedUseCase,
} from '@/features/group/domain/usecases/group.usecases';
import { SummaryRepositoryImpl } from '@/features/home/data/SummaryRepositoryImpl';
import { GetSummaryUseCase } from '@/features/home/domain/usecases/summary.usecases';
import { NotificationRepositoryImpl } from '@/features/notification/data/NotificationRepositoryImpl';
import { OpenNotificationsUseCase } from '@/features/notification/domain/usecases/notification.usecases';
import { ProfileRepositoryImpl } from '@/features/profile/data/ProfileRepositoryImpl';
import {
  ConfirmEmailUseCase,
  DeleteAccountUseCase,
  GetProfileUseCase,
  RemoveAvatarUseCase,
  RenameUseCase,
  SaveBankAccountUseCase,
  SetAvatarPresetUseCase,
  SetAvatarUseCase,
  StartEmailChangeUseCase,
  UpdateSettingsUseCase,
} from '@/features/profile/domain/usecases/profile.usecases';
import { PayingBankStoreImpl } from '@/features/settlement/data/PayingBankStoreImpl';
import { SettlementRepositoryImpl } from '@/features/settlement/data/SettlementRepositoryImpl';
import {
  CreateDebtLinkUseCase,
  FindDebtLinkUseCase,
  RemoveDebtLinkUseCase,
} from '@/features/settlement/domain/usecases/debtLink.usecases';
import { SendReminderUseCase } from '@/features/settlement/domain/usecases/reminder.usecases';
import {
  GetPayingBankUseCase,
  SavePayingBankUseCase,
} from '@/features/settlement/domain/usecases/payingBank.usecases';
import {
  GetPaymentQrUseCase,
  RecordSettlementUseCase,
  RespondSettlementUseCase,
  CancelSettlementUseCase,
} from '@/features/settlement/domain/usecases/settlement.usecases';
import { googleAccounts } from '@/features/auth/data/googleAccounts';
import { httpClient } from '../api/httpClient';
import { yesNo } from '../metrics/events';
import { tracked } from '../metrics/metrics';

/**
 * Composition root: NƠI DUY NHẤT nối domain với data.
 * Thêm feature mới = tạo repository impl + use case, rồi đăng ký ở đây.
 */
const sessionStore = new SecureSessionStore();
const authRepo = new AuthRepositoryImpl(httpClient);
const groupRepo = new GroupRepositoryImpl(httpClient);
const expenseRepo = new ExpenseRepositoryImpl(httpClient);
const settlementRepo = new SettlementRepositoryImpl(httpClient);
const payingBankStore = new PayingBankStoreImpl();
const profileRepo = new ProfileRepositoryImpl(httpClient);
const friendRepo = new FriendRepositoryImpl(httpClient);
const notificationRepo = new NotificationRepositoryImpl(httpClient);
const summaryRepo = new SummaryRepositoryImpl(httpClient);

export const container = {
  auth: {
    login: tracked(new LoginUseCase(authRepo, sessionStore), ['login']),
    register: tracked(new RegisterUseCase(authRepo, sessionStore), ['sign_up']),
    googleLogin: new GoogleLoginUseCase(googleAccounts, authRepo, sessionStore),
    googleRegister: tracked(new GoogleRegisterUseCase(authRepo, sessionStore), ['sign_up']),
    logout: new LogoutUseCase(sessionStore),
    forgotPassword: new ForgotPasswordUseCase(authRepo),
    resetPassword: tracked(new ResetPasswordUseCase(authRepo, sessionStore), ['password_reset']),
    changePassword: new ChangePasswordUseCase(authRepo, sessionStore),
    restore: new RestoreSessionUseCase(authRepo, sessionStore),
  },
  group: {
    listOpen: new ListOpenGroupsUseCase(groupRepo),
    create: tracked(new CreateGroupUseCase(groupRepo), ({ memberIds }) => [
      'group_created',
      { members: memberIds.length + 1 },
    ]),
    detail: new GetGroupDetailUseCase(groupRepo),
    balances: new GetGroupBalancesUseCase(groupRepo),
    addMember: tracked(new AddMemberUseCase(groupRepo), ['member_added']),
    rename: new RenameGroupUseCase(groupRepo),
    leave: new LeaveGroupUseCase(groupRepo),
    setArchived: new SetGroupArchivedUseCase(groupRepo),
    activity: new GetGroupActivityUseCase(groupRepo),
  },
  friend: {
    list: new ListFriendsUseCase(friendRepo),
    debts: new GetFriendDebtsUseCase(summaryRepo, groupRepo),
    findByContact: new FindByContactUseCase(friendRepo),
    findByInvite: new FindByInviteUseCase(friendRepo),
    requests: new ListFriendRequestsUseCase(friendRepo),
    sendRequest: tracked(new SendFriendRequestUseCase(friendRepo), ['friend_requested']),
    acceptRequest: tracked(new AcceptFriendRequestUseCase(friendRepo), ['friend_accepted']),
    removeRequest: new RemoveFriendRequestUseCase(friendRepo),
    unfriend: new UnfriendUseCase(friendRepo),
  },
  notification: {
    open: new OpenNotificationsUseCase(notificationRepo),
  },
  home: {
    summary: new GetSummaryUseCase(summaryRepo),
  },
  expense: {
    create: tracked(new CreateExpenseUseCase(expenseRepo), ({ split, billImageUrl }) => [
      'expense_created',
      { split: split.type, people: peopleIn(split), has_bill: yesNo(billImageUrl) },
    ]),
    update: tracked(new UpdateExpenseUseCase(expenseRepo), ['expense_updated']),
    remove: tracked(new DeleteExpenseUseCase(expenseRepo), ['expense_deleted']),
    list: new ListExpensesUseCase(expenseRepo),
    get: new GetExpenseUseCase(expenseRepo),
    uploadBill: new UploadBillUseCase(expenseRepo),
  },
  settlement: {
    paymentQr: new GetPaymentQrUseCase(settlementRepo),
    record: tracked(new RecordSettlementUseCase(settlementRepo), (_, { expenseId }) => [
      'payment_reported',
      { for_expense: yesNo(expenseId) },
    ]),
    respond: tracked(new RespondSettlementUseCase(settlementRepo), (_groupId, _id, action) => [
      'payment_answered',
      { action },
    ]),
    cancel: tracked(new CancelSettlementUseCase(settlementRepo), ['payment_cancelled']),
    remind: tracked(new SendReminderUseCase(settlementRepo), (_groupId, _debtorId, expenseId?) => [
      'reminder_sent',
      { for_expense: yesNo(expenseId) },
    ]),
    findDebtLink: new FindDebtLinkUseCase(settlementRepo),
    createDebtLink: tracked(new CreateDebtLinkUseCase(settlementRepo), ['debt_link_created']),
    removeDebtLink: new RemoveDebtLinkUseCase(settlementRepo),
    payingBank: new GetPayingBankUseCase(payingBankStore, profileRepo),
    savePayingBank: new SavePayingBankUseCase(payingBankStore),
  },
  profile: {
    get: new GetProfileUseCase(profileRepo),
    saveBankAccount: tracked(new SaveBankAccountUseCase(profileRepo), ['bank_account_saved']),
    updateSettings: tracked(new UpdateSettingsUseCase(profileRepo), ({ notificationsEnabled }) => [
      'notifications_set',
      { enabled: yesNo(notificationsEnabled) },
    ]),
    rename: new RenameUseCase(profileRepo),
    setAvatar: tracked(new SetAvatarUseCase(profileRepo), () => [
      'avatar_saved',
      { kind: 'photo' },
    ]),
    setAvatarPreset: tracked(new SetAvatarPresetUseCase(profileRepo), () => [
      'avatar_saved',
      { kind: 'preset' },
    ]),
    removeAvatar: new RemoveAvatarUseCase(profileRepo),
    startEmailChange: new StartEmailChangeUseCase(profileRepo),
    confirmEmail: tracked(new ConfirmEmailUseCase(profileRepo), ['email_verified']),
    deleteAccount: tracked(new DeleteAccountUseCase(profileRepo), ['account_deleted']),
    /** Push token không có luật nghiệp vụ, gọi thẳng repository. */
    pushTokens: profileRepo,
  },
};

export type Container = typeof container;
