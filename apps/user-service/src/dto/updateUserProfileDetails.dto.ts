import {
  IsUrl,
  IsInt,
  Min,
  Max,
  IsString,
  IsOptional,
  MaxLength,
  IsEnum,
} from 'class-validator';
import { Type } from 'class-transformer';

export enum Gender {
  MALE = 'MALE',
  FEMALE = 'FEMALE',
  OTHERS = 'OTHERS',
}

export class UpdateUserProfileDetailsDto {
  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'Bio cannot exceed 500 characters' })
  bio?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100, { message: 'Location cannot exceed 100 characters' })
  location?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Age must be a valid integer' })
  @Min(1, { message: 'Age must be at least 1' })
  @Max(120, { message: 'Age cannot exceed 120' })
  age?: number;

  @IsOptional()
  @IsEnum(Gender, { message: 'Invalid gender value' })
  gender?: Gender;

  @IsOptional()
  @IsUrl({}, { message: 'Invalid photo URL' })
  photoUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30, { message: 'Vital Status cannot exceed 30 characters' })
  vitalStatus?: string;
}
