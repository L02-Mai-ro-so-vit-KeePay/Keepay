import type { FriendTargetInput } from '@keepay/shared';

export interface Person {
  id: string;
  displayName: string;
  avatarUrl: string | null;
}

/** `outgoing`: tôi đã mời; `incoming`: họ đã mời tôi. */
export type FriendRelation = 'self' | 'none' | 'friend' | 'outgoing' | 'incoming';
export type Candidate = Person & { relation: FriendRelation };

/** Người vừa tìm thấy, kèm cách đã tìm ra họ để gửi lời mời. */
export interface FoundPerson {
  target: FriendTargetInput;
  candidate: Candidate;
}

export interface FriendRequests {
  incoming: Person[];
  outgoing: Person[];
}
