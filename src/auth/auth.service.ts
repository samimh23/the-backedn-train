import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from '../users/users.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import * as bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';
import { UserRole } from 'generated/prisma/client';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private usersService: UsersService,
    
  ) {}

  async register(registerDto: RegisterDto) {
    const { email, password, firstName, lastName, role } = registerDto;
    
    // Check if user already exists
    const existingUser = await this.prisma.user.findUnique({
      where: { email },
    });
    
    if (existingUser) {
      throw new BadRequestException('User with this email already exists');
    }
    
    // Hash password
    const passwordHash = await bcrypt.hash(password, 12);
    
    // Create user
    const user = await this.prisma.user.create({
      data: {
        email,
        passwordHash,
        firstName,
        lastName,
        role,
      },
    });
    
    // If role is CLIENT, create client record
    if (role === UserRole.CLIENT) {
      await this.prisma.client.create({
        data: {
          userId: user.id,
        },
      });
    }
    
    // If role is COACH, create coach record
    if (role === UserRole.COACH) {
      await this.prisma.coach.create({
        data: {
          userId: user.id,
          isAcceptingClients: true,
        },
      });
    }
    
    // Return user without password
    const { passwordHash: _, ...result } = user;
    return result;
  }

  async login(loginDto: LoginDto) {
    const { email, password } = loginDto;
    
    // Find user by email
    const user = await this.prisma.user.findUnique({
      where: { email },
    });
    
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }
    
    // Check if user is active
    if (!user.isActive) {
      throw new UnauthorizedException('Account is deactivated');
    }
    
    // Validate password
    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }
    
    // Create tokens
    const { accessToken, refreshToken } = await this.createTokens(user);
    
    // Update last login time
    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });
    
    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
      },
    };
  }

  async refreshToken(token: string) {
    // Find the refresh token
    const refreshTokenRecord = await this.prisma.refreshToken.findFirst({
      where: {
        token: token,
        expires: { gt: new Date() },
        isRevoked: false,
      },
      include: { user: true },
    });
    
    if (!refreshTokenRecord) {
      throw new UnauthorizedException('Invalid refresh token');
    }
    
    const user = refreshTokenRecord.user;
    
    // Create new tokens
    const tokens = await this.createTokens(user);
    
    // Revoke the old refresh token
    await this.prisma.refreshToken.update({
      where: { id: refreshTokenRecord.id },
      data: { isRevoked: true },
    });
    
    return tokens;
  }
  
 
  async logout(userId: string, refreshToken: string) {
    console.log(`Logout called for userId: ${userId} with refreshToken: ${refreshToken}`);

    try {
      const result = await this.prisma.refreshToken.updateMany({
        where: {
          userId,
          token: refreshToken,
        },
        data: {
          isRevoked: true,
        },
      });

      console.log(`Logout DB result: ${JSON.stringify(result)}`);
      return { success: true };
    } catch (error) {
      console.error(`Logout error for userId: ${userId}: ${error.message}`, error.stack);
      throw new Error('Failed to revoke refresh token');
    }
  }
  
  private async createTokens(user: any) {
    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };
    
    // Create access token
    const accessToken = this.jwtService.sign(payload);
    
    // Create refresh token
    const refreshToken = uuidv4();
    
    // Store refresh token in database
    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        token: refreshToken,
        expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      },
    });
    
    return {
      accessToken,
      refreshToken,
    };
  }
  
  async validateUser(payload: any) {
    return this.prisma.user.findUnique({
      where: { id: payload.sub },
    });
  }
}