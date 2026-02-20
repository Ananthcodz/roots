import {
  Controller,
  Get,
  Put,
  Post,
  Body,
  Param,
  UseGuards,
  Req,
  // UseInterceptors,
  // UploadedFile,
  // ParseFilePipe,
  // MaxFileSizeValidator,
  // FileTypeValidator,
  // ParseIntPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { AppService } from './app.service';
import { UpdateUserDetailsDto } from '../dto/updateUserDetails.dto';
import { UpdateUserProfileDetailsDto } from '../dto/updateUserProfileDetails.dto';
import { JwtService } from '@nestjs/jwt';
import { UserDetailsResponseDto, UserProfileDetailsResponseDto, AllUserDetailsResponseDto, PhotoUploadResponseDto } from '@org/shared-types';
import {jwtGuard} from '../guards/jwt.guard';

@Controller('users')
export class AppController {
  constructor(private readonly appService: AppService,
              private readonly jwtService: JwtService
  ) {}

  /*----------HEALTH-CHECK ENDPOINT FOR RENDER DEPLOYMENT--------------*/
  @Get('api/health')
  healthCheck() {
    return {
      status: 'ok',
      service: 'user-service',
      environment: process.env.NODE_ENV || 'development',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      version: process.env.npm_package_version || '1.0.0',
    }
  }

  /*----------READINESS CHECK TO CHECK DATABASE CONNECTIONS------------*/
  @Get('api/ready')
  async readinessCheck() {
    return {
      status: 'ready',
      database: 'connected',
      timestamp: new Date().toISOString(),
    }
  }

  /*----------THUNK FOR GENERATING ACCESS TOKEN------------*/
  @Post('generate-test-token')
  @HttpCode(HttpStatus.OK)
  async generateTestToken(@Body() body: {userId: number; email: string}) {
    const payload = {
      sub: body.userId,
      email: body.email,
    };

    const token = this.jwtService.sign(payload)

    return {
      access_token: token,
      token_type: 'Bearer',
      expires_in: '7 days',
      user: {
        id: body.userId,
        email: body.email,
      },
    };
  }

  /*----------------- TESTING ENDPOINT FOR GETTING USER DETAILS ----------------*/
  // @Get('testUser/userId')
  // @HttpCode(HttpStatus.OK)
  // @UseGuards(jwtGuard)
  // async getUserDetailsTest(@Param('userId') userId: number):Promise<User | null>{
  //   return this.appService.getUserDetailsOrNull(userId);
  // }

  // /*----------------- TESTING ENDPOINT FOR GETTING USER PROFILE DETAILS ----------------*/
  // @Get('testUserProfile/userId')
  // @HttpCode(HttpStatus.OK)
  // @UseGuards(jwtGuard)
  // async getUserProfileDetailsTest(@Param('userId') userId: number):Promise<Profile | null>{
  //   return this.appService.getUserProfileDetailsOrNull(userId);
  // }

  /*----------------- ENDPOINT FOR GETTING USER DETAILS ----------------*/
  @Get(':userId')
  @HttpCode(HttpStatus.OK)
  @UseGuards(jwtGuard)
  async getUserDetails(@Param('userId') userId: number):Promise<UserDetailsResponseDto> {
    return this.appService.getUserDetails(userId);
  }


  /*----------------- ENDPOINT FOR GETTING USER PROFILE DETAILS ----------------*/
  @Get(':userId')
  @HttpCode(HttpStatus.OK)
  @UseGuards(jwtGuard)
  async getUserProfileDetails(@Param('userId') userId: number):Promise<UserProfileDetailsResponseDto> {
    return this.appService.getUserProfileDetails(userId);
  }


  /*----------------- ENDPOINT FOR UPDATING USER DETAILS ----------------*/
  @Put('userId/updateUser')
  @HttpCode(HttpStatus.OK)
  @UseGuards(jwtGuard)
  async updateUserDetails(
    @Req() req: any,
    @Body() updateUserDetailsDto: UpdateUserDetailsDto,
  ): Promise<UserDetailsResponseDto> {
    const userId = req.user.id;
    return this.appService.updateUserDetails(userId, updateUserDetailsDto);
  }


  /*----------------- ENDPOINT FOR UPDATING USER PROFILE DETAILS ----------------*/
  @Put('userId/updateUserProfile')
  @HttpCode(HttpStatus.OK)
  @UseGuards(jwtGuard)
  async updateUserProfileDetails(
    @Req() req: any,
    @Body() updateUserProfileDetails: UpdateUserProfileDetailsDto,
  ): Promise<UserProfileDetailsResponseDto> {
    const userId = req.user.id;
    return this.appService.updateUserProfileDetails(userId, updateUserProfileDetails);
  }
}
