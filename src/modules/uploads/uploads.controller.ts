import { Body, Controller, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ok } from '../../common/envelope';
import { IsArray, IsOptional, IsString } from 'class-validator';

class PresignDto {
  @IsString() purpose!: 'assignment' | 'profile' | 'book' | 'lesson';
  @IsString() filename!: string;
  @IsString() mimeType!: string;
  @IsOptional() @IsString() sizeBytes?: string;
}
class PresignBatchDto { @IsArray() items!: PresignDto[]; }

@ApiTags('Uploads')
@ApiBearerAuth()
@Controller('uploads')
export class UploadsController {
  @Post('presign')
  async presign(@Body() dto: PresignDto) {
    // Replace with S3/MinIO presigned URL generation.
    const key = `${dto.purpose}/${Date.now()}_${dto.filename}`;
    return ok({ key, uploadUrl: `https://upload.example.com/${key}`, publicUrl: `https://cdn.example.com/${key}` });
  }

  @Post('presign/batch')
  async presignBatch(@Body() dto: PresignBatchDto) {
    const res = dto.items.map(i => {
      const key = `${i.purpose}/${Date.now()}_${i.filename}`;
      return { key, uploadUrl: `https://upload.example.com/${key}`, publicUrl: `https://cdn.example.com/${key}` };
    });
    return ok(res);
  }
}
