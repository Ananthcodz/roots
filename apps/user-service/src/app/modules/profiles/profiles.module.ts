import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProfilesService } from './profiles.service';
import { ProfilesController } from './profiles.controller';
import { User } from '../../../entities/user-details.entity';
import { Profile } from '../../../entities/profile.entity';
import { JwtGuard } from '../../../guards/jwt.guard';
import { JwtStrategy } from '../../../strategies/jwt.strategy';
import { RolesGuard } from '../../../guards/roles.guards';

@Module({
  imports: [TypeOrmModule.forFeature([User, Profile])],
  controllers: [ProfilesController],
  providers: [ProfilesService, JwtGuard, JwtStrategy, RolesGuard],
  exports: [ProfilesService],
})
export class ProfilesModule {}
