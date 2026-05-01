import { Controller, Get, Req, Patch, Body } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service';
import { ok } from '../../common/envelope';
import { RequestUser } from '../../common/request-user';
import { IsBoolean, IsOptional, IsString } from 'class-validator';

class UpdateProfileDto {
  @IsOptional() @IsString() fullName?: string;
  @IsOptional() @IsString() phone?: string;
  @IsOptional() @IsString() department?: string;
  @IsOptional() @IsString() level?: string;
  @IsOptional() @IsBoolean() profileVisible?: boolean;
}

@ApiTags('Me')
@ApiBearerAuth()
@Controller('me')
export class MeController {
  constructor(private prisma: PrismaService) {}

  @Get()
  async getMe(@Req() req: any) {
    const u = req.user as RequestUser;
    const me = await this.prisma.user.findUnique({
      where: { id: u.userId },
      select: { id: true, fullName: true, email: true, phone: true, role: true, matricNumber: true, department: true, level: true, profileVisible: true, createdAt: true },
    });
    return ok(me);
  }

  @Patch()
  async updateMe(@Req() req: any, @Body() dto: UpdateProfileDto) {
    const u = req.user as RequestUser;
    const updated = await this.prisma.user.update({
      where: { id: u.userId },
      data: dto,
      select: { id: true, fullName: true, email: true, phone: true, role: true, matricNumber: true, department: true, level: true, profileVisible: true, updatedAt: true },
    });
    return ok(updated);
  }
}
