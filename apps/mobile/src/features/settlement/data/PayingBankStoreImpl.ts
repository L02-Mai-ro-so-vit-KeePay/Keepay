import * as SecureStore from 'expo-secure-store';
import type { PayingBankStore } from '../domain/repositories/PayingBankStore';

const KEY = 'keepay.payingBank';

export class PayingBankStoreImpl implements PayingBankStore {
  get() {
    return SecureStore.getItemAsync(KEY);
  }
  save(bin: string) {
    return SecureStore.setItemAsync(KEY, bin);
  }
}
