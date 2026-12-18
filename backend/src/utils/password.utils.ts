import bcrypt from 'bcryptjs';

const SALT_ROUNDS = 12;
const MAX_PASSWORD_BYTES = 72;

export class PasswordUtils {
  public static async hashPassword(password: string): Promise<string> {
    if (!password || Buffer.byteLength(password, 'utf8') > MAX_PASSWORD_BYTES) {
      throw new Error('Invalid password length');
    }

    return bcrypt.hash(password, SALT_ROUNDS);
  }

  public static async comparePassword(password: string, hashedPassword: string): Promise<boolean> {
    if (!password || !hashedPassword || Buffer.byteLength(password, 'utf8') > MAX_PASSWORD_BYTES) {
      return false;
    }

    return bcrypt.compare(password, hashedPassword);
  }
}