import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

export class ResetPasswordDto {
  @ApiProperty({ description: 'Токен сброса пароля', example: 'abc123token' })
  @IsString()
  token!: string;

  @ApiProperty({
    description: 'Новый пароль',
    minLength: 6,
    example: 'newPassword123',
  })
  @IsString()
  @MinLength(6)
  newPassword!: string;
}

export class ResetPasswordResponseDto {
  @ApiProperty({ description: 'Сообщение о результате' })
  message!: string;
}
