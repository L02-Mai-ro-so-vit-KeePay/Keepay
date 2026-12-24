import { AuthRepositoryImpl, SecureSessionStore } from '@/features/auth/data/AuthRepositoryImpl';
import {
  ChangePasswordUseCase,
  ForgotPasswordUseCase,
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
  UpdateExpenseUseCase,
  UploadBillUseCase,
} from '@/features/expense/domain/usecases/expense.usecases';
import { FriendRepositoryImpl } from '@/features/friend/data/FriendRepositoryImpl';
import {
  AcceptFriendRequestUseCase,
  FindByInviteUseCase,
  FindByPhoneUseCase,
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
import { httpClient } from '../api/httpClient';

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
    login: new LoginUseCase(authRepo, sessionStore),
    register: new RegisterUseCase(authRepo, sessionStore),
    logout: new LogoutUseCase(sessionStore),
    forgotPassword: new ForgotPasswordUseCase(authRepo),
    resetPassword: new ResetPasswordUseCase(authRepo, sessionStore),
    changePassword: new ChangePasswordUseCase(authRepo, sessionStore),
    restore: new RestoreSessionUseCase(authRepo, sessionStore),
  },
  group: {
    listOpen: new ListOpenGroupsUseCase(groupRepo),
    create: new CreateGroupUseCase(groupRepo),
    detail: new GetGroupDetailUseCase(groupRepo),
    balances: new GetGroupBalancesUseCase(groupRepo),
    addMember: new AddMemberUseCase(groupRepo),
    rename: new RenameGroupUseCase(groupRepo),
    leave: new LeaveGroupUseCase(groupRepo),
    setArchived: new SetGroupArchivedUseCase(groupRepo),
    activity: new GetGroupActivityUseCase(groupRepo),
  },
  friend: {
    list: new ListFriendsUseCase(friendRepo),
    debts: new GetFriendDebtsUseCase(summaryRepo, groupRepo),
    findByPhone: new FindByPhoneUseCase(friendRepo),
    findByInvite: new FindByInviteUseCase(friendRepo),
    requests: new ListFriendRequestsUseCase(friendRepo),
    sendRequest: new SendFriendRequestUseCase(friendRepo),
    acceptRequest: new AcceptFriendRequestUseCase(friendRepo),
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
    create: new CreateExpenseUseCase(expenseRepo),
    update: new UpdateExpenseUseCase(expenseRepo),
    remove: new DeleteExpenseUseCase(expenseRepo),
    list: new ListExpensesUseCase(expenseRepo),
    get: new GetExpenseUseCase(expenseRepo),
    uploadBill: new UploadBillUseCase(expenseRepo),
  },
  settlement: {
    paymentQr: new GetPaymentQrUseCase(settlementRepo),
    record: new RecordSettlementUseCase(settlementRepo),
    respond: new RespondSettlementUseCase(settlementRepo),
    cancel: new CancelSettlementUseCase(settlementRepo),
    findDebtLink: new FindDebtLinkUseCase(settlementRepo),
    createDebtLink: new CreateDebtLinkUseCase(settlementRepo),
    removeDebtLink: new RemoveDebtLinkUseCase(settlementRepo),
    payingBank: new GetPayingBankUseCase(payingBankStore, profileRepo),
    savePayingBank: new SavePayingBankUseCase(payingBankStore),
  },
  profile: {
    get: new GetProfileUseCase(profileRepo),
    saveBankAccount: new SaveBankAccountUseCase(profileRepo),
    updateSettings: new UpdateSettingsUseCase(profileRepo),
    rename: new RenameUseCase(profileRepo),
    setAvatar: new SetAvatarUseCase(profileRepo),
    setAvatarPreset: new SetAvatarPresetUseCase(profileRepo),
    removeAvatar: new RemoveAvatarUseCase(profileRepo),
    startEmailChange: new StartEmailChangeUseCase(profileRepo),
    confirmEmail: new ConfirmEmailUseCase(profileRepo),
    deleteAccount: new DeleteAccountUseCase(profileRepo),
    /** Push token không có luật nghiệp vụ, gọi thẳng repository. */
    pushTokens: profileRepo,
  },
};

export type Container = typeof container;
