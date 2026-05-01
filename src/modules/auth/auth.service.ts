import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { UserRole } from '../../common/roles';
import { LoginDto, RegisterOfflineDto, RegisterOnlineDto } from './dto';

type JwtPayload = { sub: string; role: UserRole };

@Injectable()
export class AuthService {
  private accessSecret: string;
  private refreshSecret: string;
  private accessExpiresIn: string;
  private refreshExpiresIn: string;

  constructor(private prisma: PrismaService, private jwt: JwtService, config: ConfigService) {
    this.accessSecret = config.get<string>('JWT_ACCESS_SECRET', '');
    this.refreshSecret = config.get<string>('JWT_REFRESH_SECRET', '');
    this.accessExpiresIn = config.get<string>('JWT_ACCESS_EXPIRES_IN', '15m');
    this.refreshExpiresIn = config.get<string>('JWT_REFRESH_EXPIRES_IN', '30d');
  }

  async registerOnline(dto: RegisterOnlineDto) {
    const existing = await this.prisma.user.findFirst({ where: { OR: [{ email: dto.email }, { phone: dto.phone }] } });
    if (existing) throw new BadRequestException('Email or phone already exists');
    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = await this.prisma.user.create({ data: { fullName: dto.fullName, email: dto.email, phone: dto.phone, passwordHash, role: UserRole.STUDENT_ONLINE }, select: { id: true, role: true } });
    return { userId: user.id, role: 'student_online', requiresOtp: false };
  }

  async registerOffline(dto: RegisterOfflineDto) {
    const existingMatric = await this.prisma.user.findUnique({ where: { matricNumber: dto.matricNumber } });
    if (existingMatric) throw new BadRequestException('Matric number already exists');
    const user = await this.prisma.user.create({
      data: { fullName: dto.fullName, email: dto.email, phone: dto.phone, matricNumber: dto.matricNumber, department: dto.department, level: dto.level, role: UserRole.STUDENT_OFFLINE, profileVisible: false },
      select: { id: true, role: true },
    });
    return { userId: user.id, role: 'student_offline', privacy: { matricNumberVisibleTo: ['self', 'admin'] } };
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findFirst({ where: { OR: [{ email: dto.emailOrPhone }, { phone: dto.emailOrPhone }] } });
    if (!user || !user.passwordHash) throw new UnauthorizedException('Invalid credentials');
    const okPass = await bcrypt.compare(dto.password, user.passwordHash);
    if (!okPass) throw new UnauthorizedException('Invalid credentials');
    const tokens = await this.issueTokens({ sub: user.id, role: user.role as UserRole });
    return { ...tokens, user: { id: user.id, fullName: user.fullName, role: user.role, studentType: user.role === UserRole.STUDENT_OFFLINE ? 'offline' : 'online' } };
  }

  async refresh(refreshToken: string) {
    try {
      const decoded = await this.jwt.verifyAsync<JwtPayload>(refreshToken, { secret: this.refreshSecret });
      return this.issueTokens({ sub: decoded.sub, role: decoded.role });
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  private async issueTokens(payload: JwtPayload) {
    const accessToken = await this.jwt.signAsync(payload, { secret: this.accessSecret, expiresIn: this.accessExpiresIn });
    const refreshToken = await this.jwt.signAsync(payload, { secret: this.refreshSecret, expiresIn: this.refreshExpiresIn });
    return { accessToken, refreshToken };
  }
}
