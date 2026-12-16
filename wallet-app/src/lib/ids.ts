const HEX = '0123456789abcdef';
const VARIANT = '89ab';

function randomFrom(characters: string): string {
  return characters[Math.floor(Math.random() * characters.length)];
}

function randomHex(length: number): string {
  return Array.from({ length }, () => randomFrom(HEX)).join('');
}

export function newIdempotencyKey(): string {
  return `${randomHex(8)}-${randomHex(4)}-4${randomHex(3)}-${randomFrom(VARIANT)}${randomHex(3)}-${randomHex(12)}`;
}
