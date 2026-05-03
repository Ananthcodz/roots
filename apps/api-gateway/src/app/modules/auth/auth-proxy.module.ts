import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { AuthProxyController } from './auth-proxy.controller';
import { ProxyService } from '../../proxy/proxy.service';
import { JwtAuthGuard } from '../../guards/jwt.guard';
import { RolesGuard } from '../../guards/roles.guard';

@Module({
  imports: [HttpModule],
  controllers: [AuthProxyController],
  providers: [ProxyService, JwtAuthGuard, RolesGuard],
})
export class AuthProxyModule {}
