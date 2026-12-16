import { normalizeAddress, parsePayQr } from './qr';

describe('parsePayQr', () => {
  it('reads a GenzPay QR', () => {
    expect(parsePayQr('genzpay://pay?pa=brewbytes4821%40genzpay&pn=Brew%20%26%20Bytes%20Cafe')).toEqual({
      address: 'brewbytes4821@genzpay',
      name: 'Brew & Bytes Cafe',
    });
  });

  it('accepts a QR without a name', () => {
    expect(parsePayQr('genzpay://pay?pa=shop123@genzpay')).toEqual({ address: 'shop123@genzpay', name: null });
  });

  it('rejects anything that is not a GenzPay QR', () => {
    expect(parsePayQr('upi://pay?pa=someone@okbank')).toBeNull();
    expect(parsePayQr('genzpay://pay')).toBeNull();
    expect(parsePayQr('genzpay://pay?pa=bad%20handle')).toBeNull();
    expect(parsePayQr('genzpay://pay?pa=%E0%A4%A')).toBeNull();
  });
});

describe('normalizeAddress', () => {
  it('adds the suffix and lowercases', () => {
    expect(normalizeAddress(' ShopName1234 ')).toBe('shopname1234@genzpay');
    expect(normalizeAddress('shopname1234@GENZPAY')).toBe('shopname1234@genzpay');
    expect(normalizeAddress('ab')).toBeNull();
    expect(normalizeAddress('shop@okbank')).toBeNull();
  });
});
