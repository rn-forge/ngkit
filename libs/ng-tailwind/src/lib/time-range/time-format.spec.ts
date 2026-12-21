import { formatTime, parseTime } from './time-format';

describe('formatTime', () => {
  it('formats short as m:ss.s', () => {
    expect(formatTime(0, false)).toBe('0:00.0');
    expect(formatTime(125.34, false)).toBe('2:05.3');
    expect(formatTime(125.36, false)).toBe('2:05.4');
    expect(formatTime(3599.94, false)).toBe('59:59.9');
  });

  it('formats long as h:mm:ss.s', () => {
    expect(formatTime(125.3, true)).toBe('0:02:05.3');
    expect(formatTime(4500, true)).toBe('1:15:00.0');
  });
});

describe('parseTime', () => {
  it('accepts the three forms', () => {
    expect(parseTime('2:05.3')).toBeCloseTo(125.3);
    expect(parseTime('0:02:05.3')).toBeCloseTo(125.3);
    expect(parseTime('75:00')).toBe(4500);
    expect(parseTime('12.5')).toBe(12.5);
    expect(parseTime('3')).toBe(3);
    expect(parseTime(' 60:00.0 ')).toBe(3600);
  });

  it('rejects anything else', () => {
    for (const text of ['', 'abc', '1:75', '1:2', '-1', '1:2:3:4']) {
      expect(parseTime(text)).toBeNull();
    }
  });
});
