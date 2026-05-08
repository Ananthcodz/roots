import { IsNumber, IsString, IsNotEmpty } from 'class-validator';

export class LogoutDto {
  @IsNumber()
  userId!: number;

  @IsString()
  @IsNotEmpty()
  refreshToken!: string;
}
