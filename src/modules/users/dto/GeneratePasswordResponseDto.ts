import { ApiProperty } from '@nestjs/swagger';

export class GeneratePasswordResponseDto {
  @ApiProperty({ description: 'Generated plain password' })
  password!: string;

  @ApiProperty({ description: 'User ID' })
  userId!: number;

  @ApiProperty({ description: 'User email' })
  email!: string;

  @ApiProperty({ description: 'User name' })
  name!: string;
}
