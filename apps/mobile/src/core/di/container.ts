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
  AcceptInviteUseCase,
  AddFriendByPhoneUseCase,
  GetFriendDebtsUseCase,
  ListFriendsUseCase,
} from '@/features/friend/domain/usecases/friend.usecases';
import { GroupRepositoryImpl } from '@/features/group/data/GroupRepositoryImpl';
import {
  AddMemberUseCase,
  CreateGroupUseCase,
  GetGroupActivityUseCase,
  GetGroupBalancesUseCase,
  GetGroupDetailUseCase,
  ListGroupsUseCase,
  LeaveGroupUseCase,
  RenameGroupUseCase,
} from '@/features/group/domain/usecases/group.usecases';
import { SummaryRepositoryImpl } from '@/features/home/data/SummaryRepositoryImpl';
import { GetSummaryUseCase } from '@/features/home/domain/usecases/summary.usecases';
import { ProfileRepositoryImpl } from '@/features/profile/data/ProfileRepositoryImpl';
import {
  ConfirmEmailUseCase,
  DeleteAccountUseCase,
  GetProfileUseCase,
  RemoveAvatarUseCase,
  RenameUseCase,
  SaveBankAccountUseCase,
  SetAvatarUseCase,
  StartEmailChangeUseCase,
  UpdateSettingsUseCase,
} from '@/features/profile/domain/usecases/profile.usecases';
import { PayingBankStoreImpl } from '@/features/settlement/data/PayingBankStoreImpl';
import { SettlementRepositoryImpl } from '@/features/settlement/data/SettlementRepositoryImpl';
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
    list: new ListGroupsUseCase(groupRepo),
    create: new CreateGroupUseCase(groupRepo),
    detail: new GetGroupDetailUseCase(groupRepo),
    balances: new GetGroupBalancesUseCase(groupRepo),
    addMember: new AddMemberUseCase(groupRepo),
    rename: new RenameGroupUseCase(groupRepo),
    leave: new LeaveGroupUseCase(groupRepo),
    activity: new GetGroupActivityUseCase(groupRepo),
  },
  friend: {
    list: new ListFriendsUseCase(friendRepo),
    debts: new GetFriendDebtsUseCase(summaryRepo, groupRepo),
    addByPhone: new AddFriendByPhoneUseCase(friendRepo),
    acceptInvite: new AcceptInviteUseCase(friendRepo),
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
    payingBank: new GetPayingBankUseCase(payingBankStore, profileRepo),
    savePayingBank: new SavePayingBankUseCase(payingBankStore),
  },
  profile: {
    get: new GetProfileUseCase(profileRepo),
    saveBankAccount: new SaveBankAccountUseCase(profileRepo),
    updateSettings: new UpdateSettingsUseCase(profileRepo),
    rename: new RenameUseCase(profileRepo),
    setAvatar: new SetAvatarUseCase(profileRepo),
    removeAvatar: new RemoveAvatarUseCase(profileRepo),
    startEmailChange: new StartEmailChangeUseCase(profileRepo),
    confirmEmail: new ConfirmEmailUseCase(profileRepo),
    deleteAccount: new DeleteAccountUseCase(profileRepo),
    /** Push token không có luật nghiệp vụ, gọi thẳng repository. */
    pushTokens: profileRepo,
  },
};

export type Container = typeof container;
