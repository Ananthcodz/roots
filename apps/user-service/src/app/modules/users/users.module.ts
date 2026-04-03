import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { PassportModule } from '@nestjs/passport';
import { JwtModule } from '@nestjs/jwt';

import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { User } from '../../../entities/user.entity';
import { Profile } from '../../../entities/profile.entity';
import { JwtGuard } from '../../../guards/jwt.guard';
import { JwtStrategy } from '../../../strategies/jwt.strategy';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, Profile]),

    // needed so JwtService can be injected in UsersController
    ConfigModule,
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.getOrThrow<string>('JWT_SECRET'),
        signOptions: { expiresIn: 604800 },
      }),
    }),
  ],
  controllers: [UsersController],
  providers: [UsersService, JwtGuard, JwtStrategy],
  exports: [UsersService],
})
export class UsersModule {}
