import { describe, expect, it } from 'vitest';
import { shareSummary } from './shareSummary';

describe('shareSummary', () => {
  it('gom theo người nhận, số lớn trước, và cộng phần người khác nợ tôi', () => {
    const r = shareSummary(
      [
        { fromUserId: 'c', toUserId: 'me', amount: 100 },
        { fromUserId: 'me', toUserId: 'b', amount: 50 },
        { fromUserId: 'd', toUserId: 'me', amount: 300 },
      ],
      'me',
    );
    expect(r.owedToMe).toBe(400);
    expect(r.lines.map((l) => `${l.fromUserId}>${l.toUserId}`)).toEqual(['me>b', 'd>me', 'c>me']);
  });
  it('không ai nợ tôi thì owedToMe = 0', () => {
    expect(shareSummary([], 'me')).toEqual({ lines: [], owedToMe: 0 });
  });
});
