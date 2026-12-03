import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { createCipheriv, createDecipheriv, randomBytes, randomInt, randomUUID } from 'crypto';

@Injectable()
export class SecurityService {
  private readonly saltRounds: number;
  private readonly encryptionKey: Buffer;

  constructor(config: ConfigService) {
    this.saltRounds = Number(config.get('SALT_ROUNDS', 10));
    this.encryptionKey = Buffer.from(config.getOrThrow<string>('ENCRYPTION_KEY'), 'hex');
  }

  hash(plainText: string): Promise<string> {
    return bcrypt.hash(plainText, this.saltRounds);
  }

  compare(plainText: string, hashed: string): Promise<boolean> {
    return bcrypt.compare(plainText, hashed);
  }

  encrypt(plainText: string): string {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.encryptionKey, iv);
    const encrypted = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()]);
    const authTag = cipher.getAuthTag();
    return [iv, authTag, encrypted].map((part) => part.toString('hex')).join(':');
  }

  decrypt(payload: string): string {
    const [iv, authTag, encrypted] = payload.split(':').map((part) => Buffer.from(part, 'hex'));
    const decipher = createDecipheriv('aes-256-gcm', this.encryptionKey, iv);
    decipher.setAuthTag(authTag);
    return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8');
  }

  generateOtp(): string {
    return randomInt(100000, 1000000).toString();
  }

  generateId(): string {
    return randomUUID();
  }
}
