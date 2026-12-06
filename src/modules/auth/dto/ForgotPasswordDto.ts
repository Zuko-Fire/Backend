import { ApiProperty } from '@nestjs/swagger';
import { IsEmail } from 'class-validator';

export class ForgotPasswordDto {
  @ApiProperty({ description: 'Email пользователя', example: 'user@example.com' })
  @IsEmail()
  email!: string;
}

export class ForgotPasswordResponseDto {
  @ApiProperty({ description: 'Сообщение о результате' })
  message!: string;
}
