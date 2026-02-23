import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { User } from '../../../entities/user.entity';
import { Profile } from '../../../entities/profile.entity';
import { JwtGuard } from '../../../guards/jwt.guard';
import { JwtStrategy } from '../../../strategies/jwt.strategy';

@Module({
  imports: [TypeOrmModule.forFeature([User, Profile])],
  controllers: [UsersController],
  providers: [UsersService, JwtGuard, JwtStrategy],
  exports: [UsersService],
})
export class UsersModule {}
