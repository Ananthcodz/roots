import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { ProfilesProxyController } from './profiles-proxy.controller';
import { ProxyService } from '../../proxy/proxy.service';
import { JwtAuthGuard } from '../../guards/jwt.guard';
import { RolesGuard } from '../../guards/roles.guard';

@Module({
  imports: [HttpModule],
  controllers: [ProfilesProxyController],
  providers: [ProxyService, JwtAuthGuard, RolesGuard],
})
export class ProfilesProxyModule {}
