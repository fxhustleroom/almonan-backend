import { Controller, Get, Param, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service';
import { ok } from '../../common/envelope';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/roles';

@ApiTags('Certificates')
@ApiBearerAuth()
@Controller()
export class CertificatesController {
  constructor(private prisma: PrismaService) {}

  @Get('certificates/my')
  async my(@Req() req: any) {
    const userId = req.user.userId as string;
    const items = await this.prisma.certificate.findMany({ where: { userId }, include: { course: true }, orderBy: { issuedAt: 'desc' } });
    return ok(items);
  }

  @Get('certificates/verify/:code')
  async verify(@Param('code') code: string) {
    const cert = await this.prisma.certificate.findUnique({ where: { code }, include: { user: { select: { fullName: true } }, course: { select: { title: true } } } });
    return ok(cert ? { valid: true, certificate: cert } : { valid: false });
  }

  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @Post('admin/certificates/issue/:enrollmentId')
  async issue(@Param('enrollmentId') enrollmentId: string) {
    const enrollment = await this.prisma.enrollment.findUnique({ where: { id: enrollmentId } });
    if (!enrollment) return ok({ error: 'Enrollment not found' });
    const code = `ALM-CERT-${Date.now()}-${Math.random().toString(16).slice(2).toUpperCase()}`;
    const cert = await this.prisma.certificate.upsert({
      where: { courseId_userId: { courseId: enrollment.courseId, userId: enrollment.userId } },
      create: { courseId: enrollment.courseId, userId: enrollment.userId, code, pdfUrl: null },
      update: {},
    });
    return ok(cert);
  }
}
