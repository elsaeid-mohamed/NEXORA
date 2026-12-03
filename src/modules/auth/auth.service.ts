import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Role } from '../../common/enums/role.enum';
import { RealtimeService } from '../../realtime/realtime.service';
import { RedisService } from '../../shared/redis.service';
import { SecurityService } from '../../shared/security.service';
import { TokenService } from '../../shared/token.service';
import { UserRepository } from '../user/user.repository';
import { UserDocument } from '../user/user.schema';
import { ConfirmEmailDto } from './dto/confirm-email.dto';
import { LoginDto } from './dto/login.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { SignupDto } from './dto/signup.dto';
import { OtpService } from './otp.service';

const MAX_FAILED_LOGINS = 5;
const FAILED_LOGIN_WINDOW_IN_SECONDS = 15 * 60;

@Injectable()
export class AuthService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly securityService: SecurityService,
    private readonly tokenService: TokenService,
    private readonly otpService: OtpService,
    private readonly realtimeService: RealtimeService,
    private readonly redisService: RedisService,
  ) {}

  async signup(dto: SignupDto) {
    const existingUser = await this.userRepository.findByEmail(dto.email);
    if (existingUser) {
      throw new ConflictException('Email is already registered');
    }

    const user = await this.userRepository.create({
      firstName: dto.firstName,
      lastName: dto.lastName,
      email: dto.email,
      password: dto.password,
      phone: dto.phone,
      role: dto.role ?? Role.Customer,
    });
    await this.otpService.send('confirm-email', user.email);
    return { message: 'Account created, check your email for the verification code' };
  }

  async confirmEmail(dto: ConfirmEmailDto) {
    const user = await this.userRepository.findByEmail(dto.email);
    if (!user) {
      throw new BadRequestException('Verification code is invalid or expired');
    }
    if (user.isEmailConfirmed) {
      throw new ConflictException('Email is already confirmed');
    }

    await this.otpService.verify('confirm-email', dto.email, dto.otp);
    user.isEmailConfirmed = true;
    await user.save();
    return { message: 'Email confirmed, you can log in now' };
  }

  async resendConfirmationCode(email: string) {
    const user = await this.userRepository.findByEmail(email);
    if (user && !user.isEmailConfirmed) {
      await this.otpService.send('confirm-email', email);
    }
    return { message: 'If the account exists and is not confirmed, a new code was sent' };
  }

  async login(dto: LoginDto) {
    const attemptsKey = `login:failures:${dto.email}`;
    const failedAttempts = Number((await this.redisService.get(attemptsKey)) ?? 0);
    if (failedAttempts >= MAX_FAILED_LOGINS) {
      throw new HttpException(
        'Too many failed login attempts, please try again later',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const user = await this.userRepository.findByEmailWithPassword(dto.email);
    const passwordMatches =
      user !== null && (await this.securityService.compare(dto.password, user.password));
    if (!user || !passwordMatches) {
      const failures = await this.redisService.incr(attemptsKey);
      if (failures === 1) {
        await this.redisService.expire(attemptsKey, FAILED_LOGIN_WINDOW_IN_SECONDS);
      }
      throw new UnauthorizedException('Invalid email or password');
    }
    if (!user.isEmailConfirmed) {
      throw new ForbiddenException('Please confirm your email before logging in');
    }

    await this.redisService.del(attemptsKey);
    const tokens = await this.tokenService.issueTokens(user.id, user.role);
    return {
      user: {
        id: user.id as string,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
      },
      ...tokens,
    };
  }

  async refreshTokens(refreshToken: string) {
    const payload = await this.tokenService.verifyRefreshToken(refreshToken);
    const sessionIsActive = await this.tokenService.hasSession(payload.sub, payload.sid);
    if (!sessionIsActive) {
      throw new UnauthorizedException('Session has expired, please log in again');
    }

    const user = await this.userRepository.findById(payload.sub);
    if (!user || this.tokenService.isIssuedBefore(payload.iat, user.changeCredentialsTime)) {
      throw new UnauthorizedException('Session has expired, please log in again');
    }

    await this.tokenService.revokeSession(payload.sub, payload.sid);
    return this.tokenService.issueTokens(user.id, user.role);
  }

  async logout(userId: string, sessionId: string) {
    await this.tokenService.revokeSession(userId, sessionId);
    this.realtimeService.disconnectSession(sessionId);
    return { message: 'Logged out' };
  }

  async forgotPassword(email: string) {
    const user = await this.userRepository.findByEmail(email);
    if (user && user.isEmailConfirmed) {
      await this.otpService.send('reset-password', email);
    }
    return { message: 'If the email is registered, a reset code was sent' };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const user = await this.userRepository.findByEmail(dto.email);
    if (!user) {
      throw new NotFoundException('Account not found');
    }

    await this.otpService.verify('reset-password', dto.email, dto.otp);
    await this.applyNewPassword(user, dto.newPassword);
    return { message: 'Password reset, please log in with your new password' };
  }

  private async applyNewPassword(user: UserDocument, newPassword: string) {
    user.password = newPassword;
    user.changeCredentialsTime = new Date();
    await user.save();
  }
}
