import { Controller, Post, Body, HttpCode, UseGuards, Req, Get, Res, BadRequestException } from '@nestjs/common';
import { AuthService } from './auth.service';
import express from 'express';

import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
interface AuthenticatedRequest extends express.Request {
  user: { id: string }; // Add other fields as needed
}
@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('register')
  register(@Body() registerDto: RegisterDto) {
    return this.authService.register(registerDto);
  }

@Post('login')
@HttpCode(200)
async login(@Body() loginDto: LoginDto, @Res({ passthrough: true }) res: express.Response) {
  const { accessToken, refreshToken, user } = await this.authService.login(loginDto);
  
  console.log('About to set cookie with token:', refreshToken);
  
  // Minimal cookie settings for testing
  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
  
  console.log('Cookie set');
  
  return { accessToken, user };
}
 @Post('refresh')
@HttpCode(200)
async refreshToken(@Body() refreshTokenDto: RefreshTokenDto, @Req() req: express.Request) {
  // Try to get refresh token from cookie first, then from body
  const refreshToken = req.cookies?.refreshToken || refreshTokenDto.refreshToken;
  
  if (!refreshToken) {
    throw new BadRequestException('No refresh token provided');
  }
  
  return this.authService.refreshToken(refreshToken);
}
  @UseGuards(JwtAuthGuard)
  @Post('logout')
  @HttpCode(200)
 logout(@Req() req: AuthenticatedRequest, @Res({ passthrough: true }) res: express.Response) {
  const refreshToken = req.cookies?.refreshToken;
  return this.authService.logout(req.user.id, refreshToken);
}

  @UseGuards(JwtAuthGuard)
  @Get('profile')
  getProfile(@Req() req) {
    return req.user;
  }
}