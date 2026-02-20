import {
  IsString,
  IsOptional,
  MinLength,
  MaxLength,
  IsEmail,
  IsEnum,
  IsBoolean,
} from 'class-validator';

export enum UserStatus {
  ACTIVE = 'ACTIVE',
  SUSPENDED = 'SUSPENDED',
  DELETED = 'DELETED',
}

export class UpdateUserDetailsDto {
  @IsOptional()
  @IsString()
  @MinLength(2, { message: 'First name must be at least 2 characters' })
  @MaxLength(50, { message: 'First name cannot exceed 50 characters' })
  firstName?: string;

  @IsOptional()
  @IsString()
  @MinLength(2, { message: 'Last name must be at least 2 characters' })
  @MaxLength(50, { message: 'Last name cannot exceed 50 characters' })
  lastName?: string;

  @IsOptional()
  @IsEmail({}, { message: `Invalid email format` })
  @MaxLength(100, { message: 'email cannot exceed 100 characters' })
  email?: string;

  @IsOptional()
  @IsEnum(UserStatus, { message: `Invalid User Status Value` })
  status?: UserStatus;

  @IsOptional()
  @IsBoolean()
  emailVerified?: boolean;
}
