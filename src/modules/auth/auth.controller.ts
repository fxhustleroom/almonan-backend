import { Body, Controller, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ok } from '../../common/envelope';
import { Public } from '../../common/decorators/public.decorator';
import { AuthService } from './auth.service';
import { LoginDto, RefreshDto, RegisterOfflineDto, RegisterOnlineDto } from './dto';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post('register/online')
  async registerOnline(@Body() dto: RegisterOnlineDto) { return ok(await this.auth.registerOnline(dto)); }

  @Public()
  @Post('register/offline')
  async registerOffline(@Body() dto: RegisterOfflineDto) { return ok(await this.auth.registerOffline(dto)); }

  @Public()
  @Post('login')
  async login(@Body() dto: LoginDto) { return ok(await this.auth.login(dto)); }

  @Public()
  @Post('refresh')
  async refresh(@Body() dto: RefreshDto) { return ok(await this.auth.refresh(dto.refreshToken)); }

  @ApiBearerAuth()
  @Post('logout')
  async logout() { return ok({ loggedOut: true }); }
}
