import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCallback);
const KEY_LENGTH = 64;

export async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const key = await scrypt(password, salt, KEY_LENGTH);
  return `scrypt$${salt}$${key.toString('hex')}`;
}

export async function verifyPassword(password, encoded) {
  const [algorithm, salt, storedHex] = String(encoded || '').split('$');
  if (algorithm !== 'scrypt' || !salt || !storedHex || !/^[a-f\d]{128}$/i.test(storedHex)) return false;
  const expected = Buffer.from(storedHex, 'hex');
  const actual = await scrypt(password, salt, KEY_LENGTH);
  return timingSafeEqual(expected, actual);
}
