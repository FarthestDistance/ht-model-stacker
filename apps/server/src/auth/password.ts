import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

const keyLength = 64;

function deriveKey(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, keyLength, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString('hex');
  const key = await deriveKey(password, salt);
  return `${salt}:${key.toString('hex')}`;
}

export async function verifyPassword(password: string, passwordHash?: string): Promise<boolean> {
  const [salt, hash] = passwordHash?.split(':') ?? [];
  const expected = hash ? Buffer.from(hash, 'hex') : Buffer.alloc(keyLength);
  const actual = await deriveKey(password, salt ?? '00000000000000000000000000000000');
  return expected.length === keyLength && timingSafeEqual(expected, actual) && !!passwordHash;
}
