import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';

import { RolesController } from './roles.controller';
import { RolesService } from './roles.service';
import { UserRole } from '../../../entities/user-roles.entity';
import { Role } from '../../../entities/user-roles-definitions.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([UserRole, Role]),
    ClientsModule.registerAsync([
      {
        name: 'AUTH_SERVICE',
        imports: [ConfigModule],
        inject: [ConfigService],
        useFactory: (config: ConfigService) => ({
          transport: Transport.RMQ,
          options: {
            urls: [config.getOrThrow<string>('RABBITMQ_URL')],
            queue: 'auth_service_queue',
            queueOptions: { durable: true },
          },
        }),
      },
    ]),
  ],
  controllers: [RolesController],
  providers: [RolesService],
  exports: [RolesService],
})
export class RolesModule {}
