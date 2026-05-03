import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { RolesProxyController } from './roles-proxy.controller';
import { ProxyService } from '../../proxy/proxy.service';
import { JwtAuthGuard } from '../../guards/jwt.guard';

@Module({
  imports: [HttpModule],
  controllers: [RolesProxyController],
  providers: [ProxyService, JwtAuthGuard],
})
export class RolesProxyModule {}
