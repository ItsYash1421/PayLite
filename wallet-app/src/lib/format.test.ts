import {
  dayLabel,
  formatPaise,
  formatSignedPaise,
  formatTime,
  groupIndian,
  initials,
  parseRupeesToPaise,
  sanitizeRupeeInput,
} from './format';

describe('money', () => {
  it('groups digits the Indian way', () => {
    expect(groupIndian('100')).toBe('100');
    expect(groupIndian('1000')).toBe('1,000');
    expect(groupIndian('100000')).toBe('1,00,000');
    expect(groupIndian('12345678')).toBe('1,23,45,678');
  });

  it('formats paise as rupees', () => {
    expect(formatPaise(0)).toBe('₹0.00');
    expect(formatPaise(18000)).toBe('₹180.00');
    expect(formatPaise(64250)).toBe('₹642.50');
    expect(formatPaise(48200005)).toBe('₹4,82,000.05');
    expect(formatSignedPaise(18000, 'out')).toBe('−₹180.00');
    expect(formatSignedPaise(100000, 'in')).toBe('+₹1,000.00');
  });

  it('parses typed rupees without floating point', () => {
    expect(parseRupeesToPaise('180')).toBe(18000);
    expect(parseRupeesToPaise('0.1')).toBe(10);
    expect(parseRupeesToPaise('1,000.55')).toBe(100055);
    expect(parseRupeesToPaise('0')).toBeNull();
    expect(parseRupeesToPaise('1.234')).toBeNull();
    expect(parseRupeesToPaise('abc')).toBeNull();
  });

  it('keeps amount input tidy while typing', () => {
    expect(sanitizeRupeeInput('00500')).toBe('500');
    expect(sanitizeRupeeInput('12.345')).toBe('12.34');
    expect(sanitizeRupeeInput('.5')).toBe('0.5');
    expect(sanitizeRupeeInput('1a2')).toBe('12');
  });
});

describe('dates', () => {
  const now = Date.parse('2026-12-16T10:00:00Z');

  it('shows times in India time', () => {
    expect(formatTime('2026-12-16T04:11:00Z')).toBe('9:41 am');
    expect(formatTime('2026-12-16T13:42:00Z')).toBe('7:12 pm');
  });

  it('labels days relative to today in India', () => {
    expect(dayLabel('2026-12-16T04:11:00Z', now)).toBe('Today');
    expect(dayLabel('2026-12-15T13:42:00Z', now)).toBe('Yesterday');
    expect(dayLabel('2026-12-14T05:18:00Z', now)).toBe('Mon, 14 Dec');
    expect(dayLabel('2026-12-15T19:00:00Z', now)).toBe('Today');
  });

  it('builds initials', () => {
    expect(initials('Isha Rao')).toBe('IR');
    expect(initials('Brew & Bytes Cafe')).toBe('BC');
    expect(initials('chai')).toBe('CH');
  });
});
