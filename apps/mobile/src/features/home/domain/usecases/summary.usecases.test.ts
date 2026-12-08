import { describe, expect, it } from 'vitest';
import { greetingFor } from './summary.usecases';

describe('greetingFor', () => {
  it.each([
    [7, 'Chào buổi sáng,'],
    [12, 'Chào buổi trưa,'],
    [15, 'Chào buổi chiều,'],
    [21, 'Chào buổi tối,'],
  ])('%i giờ -> %s', (hour, text) => {
    expect(greetingFor(hour)).toBe(text);
  });
});
