import {
  IsEmail,
  IsString,
  IsOptional,
  IsArray,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateUserDto {
  @ApiProperty({ description: 'User email', example: 'user@example.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ description: 'User full name', example: 'John Doe' })
  @IsString()
  name!: string;

  @ApiPropertyOptional({
    description: 'User roles (default: ["viewer"])',
    example: ['viewer', 'editor'],
    isArray: true,
    required: false,
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  roles?: string[];
}

export class CreateUserResponseDto {
  @ApiProperty({ description: 'Unique user identifier' })
  id!: number;

  @ApiProperty({ description: 'Email address' })
  email!: string;

  @ApiProperty({ description: 'Full name' })
  name!: string;

  @ApiProperty({ description: 'Active status' })
  isActive!: boolean;

  @ApiProperty({ description: 'Assigned roles', isArray: true })
  roles!: string[];

  @ApiProperty({ description: 'Generated plain password (shown once!)' })
  password!: string;

  @ApiProperty({ description: 'Creation timestamp' })
  createdAt!: Date;
}
