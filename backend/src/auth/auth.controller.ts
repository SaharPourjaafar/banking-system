import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import {
  ApiBody,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiOperation,
  ApiTags,
  ApiBadRequestResponse,
  ApiOkResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { LoginDto } from './dto/login.dto';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { VerifyOtpDto } from './dto/verify-otp.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) { }

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Register a new user',
    description:
      'Creates a new account using first name, last name, email, and password.',
  })
  @ApiBody({ type: RegisterDto })
  @ApiCreatedResponse({
    description: 'User registered successfully.',
  })
  @ApiBadRequestResponse({
    description: 'Invalid registration data.',
  })
  @ApiConflictResponse({
    description: 'An account with this email already exists.',
  })
  async register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Log in a user',
    description: 'Validates credentials and returns a JWT access token.',
  })
  @ApiBody({ type: LoginDto })
  @ApiOkResponse({ description: 'Login successful; access token returned.' })
  @ApiUnauthorizedResponse({ description: 'Invalid email or password.' })
  async login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Post('forgot-password/request-otp')
@HttpCode(HttpStatus.OK)
@ApiOperation({
  summary: 'Request a password reset OTP',
  description: 'Sends a verification code to the registered email address.',
})
@ApiBody({ type: ForgotPasswordDto })
@ApiOkResponse({
  description: 'If an account exists, a verification code has been sent.',
})
@ApiBadRequestResponse({
  description: 'Invalid email address.',
})
async requestPasswordResetOtp(@Body() dto: ForgotPasswordDto) {
  return this.authService.requestPasswordResetOtp(dto.email);
}

@Post('forgot-password/verify-otp')
@HttpCode(HttpStatus.OK)
@ApiOperation({
  summary: 'Verify password reset OTP',
  description: 'Verifies the OTP and returns a password reset token.',
})
@ApiBody({ type: VerifyOtpDto })
@ApiOkResponse({
  description: 'OTP verified successfully.',
})
@ApiBadRequestResponse({
  description: 'Invalid request data.',
})
@ApiUnauthorizedResponse({
  description: 'Invalid or expired verification code.',
})
async verifyPasswordResetOtp(@Body() dto: VerifyOtpDto) {
  return this.authService.verifyPasswordResetOtp(
    dto.email,
    dto.otp,
  );
}

@Post('reset-password')
@HttpCode(HttpStatus.OK)
@ApiOperation({
  summary: 'Reset password',
  description: 'Resets the account password using a valid reset token.',
})
@ApiBody({ type: ResetPasswordDto })
@ApiOkResponse({
  description: 'Password reset successfully.',
})
@ApiBadRequestResponse({
  description: 'Invalid request data.',
})
@ApiUnauthorizedResponse({
  description: 'Invalid or expired reset token.',
})
async resetPassword(@Body() dto: ResetPasswordDto) {
  return this.authService.resetPassword(
    dto.resetToken,
    dto.newPassword,
  );
}
}
