import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  InternalServerErrorException,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  randomInt,
  randomBytes,
  createHmac,
  createHash,
  timingSafeEqual,
} from 'crypto';import { ConfigService } from '@nestjs/config';

import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';

import { UsersService } from '../users/users.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

import { PasswordResetToken } from './entities/password-reset-token.entity';
import { MailService } from '../mail/mail.service';

@Injectable()
export class AuthService {
  constructor(
  private readonly usersService: UsersService,
  private readonly jwtService: JwtService,
  private readonly mailService: MailService,
  private readonly configService: ConfigService,

  @InjectRepository(PasswordResetToken)
  private readonly passwordResetRepository: Repository<PasswordResetToken>,
) {}
  async register(dto: RegisterDto) {
    const existingUser = await this.usersService.findByEmail(dto.email);

    if (existingUser) {
      throw new ConflictException('An account with this email already exists.');
    }

    const hashedPassword = await bcrypt.hash(dto.password, 12);

    const user = await this.usersService.create({
      firstName: dto.firstName,
      lastName: dto.lastName,
      email: dto.email,
      password: hashedPassword,
    });

    return {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      createdAt: user.createdAt,
    };
  }

  async login(dto: LoginDto) {
    const user = await this.usersService.findByEmailWithPassword(dto.email);

    if (!user) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    const isPasswordValid = await bcrypt.compare(dto.password, user.password);

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    const payload = {
      sub: user.id,
      email: user.email,
    };

    const accessToken = await this.jwtService.signAsync(payload);

    return {
      access_token: accessToken,
      token_type: 'Bearer',
      expires_in: 3600,
      user: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
      },
    };
  }

  async requestPasswordResetOtp(email: string) {
  const normalizedEmail = email.trim().toLowerCase();

  const user = await this.usersService.findByEmail(normalizedEmail);

  // پاسخ یکسان برای ایمیل‌های ثبت‌نشده
  if (!user) {
    return {
      message: 'If an account exists, a verification code has been sent.',
    };
  }

  const existingRecord = await this.passwordResetRepository.findOne({
    where: { userId: user.id },
  });

  const now = new Date();

  // محدودیت ارسال مجدد: حداقل ۶۰ ثانیه
  if (
    existingRecord?.lastOtpSentAt &&
    now.getTime() - existingRecord.lastOtpSentAt.getTime() < 60_000
  ) {
    throw new HttpException(
  'Please wait before requesting another verification code.',
  HttpStatus.TOO_MANY_REQUESTS,
);
  }

  // تولید کد تصادفی شش‌رقمی
  const otp = randomInt(100000, 1000000).toString();

  const otpSecret = this.configService.get<string>('OTP_HASH_SECRET');

  if (!otpSecret) {
    throw new InternalServerErrorException(
      'OTP configuration is missing.',
    );
  }

  // هش امن کد با HMAC-SHA256
  const otpHash = createHmac('sha256', otpSecret)
    .update(otp)
    .digest('hex');

  const otpExpiresAt = new Date(now.getTime() + 5 * 60 * 1000);

  if (existingRecord) {
    existingRecord.otpHash = otpHash;
    existingRecord.otpExpiresAt = otpExpiresAt;
    existingRecord.attempts = 0;
    existingRecord.resetTokenHash = null;
    existingRecord.resetTokenExpiresAt = null;
    existingRecord.lastOtpSentAt = now;

    await this.passwordResetRepository.save(existingRecord);
  } else {
    const newRecord = this.passwordResetRepository.create({
      userId: user.id,
      otpHash,
      otpExpiresAt,
      attempts: 0,
      lastOtpSentAt: now,
    });

    await this.passwordResetRepository.save(newRecord);
  }

  await this.mailService.sendOtpEmail(normalizedEmail, otp);

  return {
    message: 'If an account exists, a verification code has been sent.',
  };
}

async verifyPasswordResetOtp(email: string, otp: string) {
  const normalizedEmail = email.trim().toLowerCase();

  const user = await this.usersService.findByEmail(normalizedEmail);

  if (!user) {
    throw new UnauthorizedException('Invalid or expired verification code.');
  }

  const record = await this.passwordResetRepository.findOne({
    where: { userId: user.id },
  });

  if (!record || !record.otpHash || !record.otpExpiresAt) {
    throw new UnauthorizedException('Invalid or expired verification code.');
  }

  const now = new Date();

  // بررسی انقضای OTP
  if (now.getTime() > record.otpExpiresAt.getTime()) {
    record.otpHash = null;
    record.otpExpiresAt = null;
    await this.passwordResetRepository.save(record);

    throw new UnauthorizedException('Invalid or expired verification code.');
  }

  // محدودیت تعداد تلاش‌ها
  if (record.attempts >= 5) {
    record.otpHash = null;
    record.otpExpiresAt = null;
    await this.passwordResetRepository.save(record);

    throw new UnauthorizedException('Too many verification attempts.');
  }

  const otpSecret = this.configService.get<string>('OTP_HASH_SECRET');

  if (!otpSecret) {
    throw new InternalServerErrorException(
      'OTP configuration is missing.',
    );
  }

  const submittedOtpHash = createHmac('sha256', otpSecret)
    .update(otp)
    .digest('hex');

  const isOtpValid = timingSafeEqual(
    Buffer.from(record.otpHash, 'hex'),
    Buffer.from(submittedOtpHash, 'hex'),
  );

  if (!isOtpValid) {
    record.attempts += 1;

    if (record.attempts >= 5) {
      record.otpHash = null;
      record.otpExpiresAt = null;
    }

    await this.passwordResetRepository.save(record);

    throw new UnauthorizedException('Invalid or expired verification code.');
  }

  // تولید توکن امن برای مرحله تغییر رمز
  const resetToken = randomBytes(32).toString('hex');

  const resetTokenHash = createHash('sha256')
    .update(resetToken)
    .digest('hex');

  record.otpHash = null;
  record.otpExpiresAt = null;
  record.attempts = 0;
  record.resetTokenHash = resetTokenHash;
  record.resetTokenExpiresAt = new Date(now.getTime() + 10 * 60 * 1000);

  await this.passwordResetRepository.save(record);

  return {
    message: 'Verification successful.',
    reset_token: resetToken,
    expires_in: 600,
  };
}

async resetPassword(resetToken: string, newPassword: string) {
  const resetTokenHash = createHash('sha256')
    .update(resetToken)
    .digest('hex');

  const record = await this.passwordResetRepository.findOne({
    where: { resetTokenHash },
  });

  if (!record || !record.resetTokenExpiresAt) {
    throw new UnauthorizedException('Invalid or expired reset token.');
  }

  const now = new Date();

  if (now.getTime() > record.resetTokenExpiresAt.getTime()) {
    await this.passwordResetRepository.delete({ id: record.id });

    throw new UnauthorizedException('Invalid or expired reset token.');
  }

  const hashedPassword = await bcrypt.hash(newPassword, 12);

  await this.usersService.updatePassword(
    record.userId,
    hashedPassword,
  );

  // حذف توکن بازیابی پس از تغییر موفق رمز
  await this.passwordResetRepository.delete({ id: record.id });

  return {
    message: 'Password has been reset successfully.',
  };
}
}
