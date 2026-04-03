import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { UsersModule } from './modules/users/users.module';
import { ProfilesModule } from './modules/profiles/profiles.module';
import { User } from '../entities/user.entity';
import { Profile } from '../entities/profile.entity';
import { PassportModule } from '@nestjs/passport';
import { JwtModule } from '@nestjs/jwt';
import { JwtStrategy } from '../strategies/jwt.strategy';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', 'apps/user-service/.env'],
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const password = configService.get<string>('DB_PASSWORD', '');

        console.log('🔍 Config loaded:');
        console.log('  DB_HOST:', configService.get('DB_HOST'));
        console.log('  DB_PORT:', configService.get('DB_PORT'));
        console.log('  DB_USERNAME:', configService.get('DB_USERNAME'));
        console.log('  DB_PASSWORD exists:', !!password);
        console.log('  DB_NAME:', configService.get('DB_NAME'));

        return {
          type: 'postgres',
          host: configService.get<string>('DB_HOST', 'localhost'),
          port: configService.get<number>('DB_PORT', 5432),
          username: configService.get<string>('DB_USERNAME', 'postgres'),
          password: password,
          database: configService.get<string>('DB_NAME', 'postgres'),
          entities: [User, Profile],
          synchronize: false, //keep false for prod
          logging: false, //keep false for prod
          migrations: ['dist/migrations/*.js'],
          migrationsRun: true,
          extra: {
            options: '-c search_path=users,auth,public',
          },
        };
      },
    }),
    TypeOrmModule.forFeature([User, Profile]),

    PassportModule.register({ defaultStrategy: 'jwt' }),

    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.getOrThrow<string>('JWT_SECRET'),
        signOptions: {
          expiresIn: 604800, //7 days in seconds
        },
      }),
    }),

    // Isolated feature modules of user-service
    UsersModule,
    ProfilesModule,
  ],
  providers: [JwtStrategy],
})
export class AppModule {}
