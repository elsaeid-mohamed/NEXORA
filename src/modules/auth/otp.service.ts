import { BadRequestException, HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { EmailService } from '../../shared/email.service';
import { RedisService } from '../../shared/redis.service';
import { SecurityService } from '../../shared/security.service';

export type OtpPurpose = 'confirm-email' | 'reset-password';

const OTP_LIFETIME_IN_SECONDS = 10 * 60;
const RESEND_COOLDOWN_IN_SECONDS = 60;
const MAX_VERIFY_ATTEMPTS = 5;

@Injectable()
export class OtpService {
  constructor(
    private readonly redisService: RedisService,
    private readonly securityService: SecurityService,
    private readonly emailService: EmailService,
  ) {}

  async send(purpose: OtpPurpose, email: string): Promise<void> {
    const cooldownKey = this.key('cooldown', purpose, email);
    if (await this.redisService.exists(cooldownKey)) {
      throw new HttpException(
        'Please wait a moment before requesting another code',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const otp = this.securityService.generateOtp();
    const hashedOtp = await this.securityService.hash(otp);
    await this.redisService.set(
      this.key('code', purpose, email),
      hashedOtp,
      OTP_LIFETIME_IN_SECONDS,
    );
    await this.redisService.del(this.key('attempts', purpose, email));
    await this.redisService.set(cooldownKey, '1', RESEND_COOLDOWN_IN_SECONDS);

    const expiresInMinutes = OTP_LIFETIME_IN_SECONDS / 60;
    if (purpose === 'confirm-email') {
      await this.emailService.sendConfirmationCode(email, otp, expiresInMinutes);
    } else {
      await this.emailService.sendPasswordResetCode(email, otp, expiresInMinutes);
    }
  }

  async verify(purpose: OtpPurpose, email: string, otp: string): Promise<void> {
    const codeKey = this.key('code', purpose, email);
    const attemptsKey = this.key('attempts', purpose, email);

    const hashedOtp = await this.redisService.get(codeKey);
    if (!hashedOtp) {
      throw new BadRequestException('Verification code is invalid or expired');
    }

    const attempts = await this.redisService.incr(attemptsKey);
    if (attempts === 1) {
      await this.redisService.expire(attemptsKey, OTP_LIFETIME_IN_SECONDS);
    }
    if (attempts > MAX_VERIFY_ATTEMPTS) {
      await this.redisService.del(codeKey, attemptsKey);
      throw new HttpException(
        'Too many failed attempts, please request a new code',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const isValid = await this.securityService.compare(otp, hashedOtp);
    if (!isValid) {
      throw new BadRequestException('Verification code is invalid or expired');
    }
    await this.redisService.del(codeKey, attemptsKey);
  }

  private key(type: string, purpose: OtpPurpose, email: string): string {
    return `otp:${type}:${purpose}:${email}`;
  }
}
