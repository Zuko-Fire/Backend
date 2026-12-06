import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsInt, Min } from 'class-validator';

export class CreateTeamDto {
  @ApiProperty({ description: 'Название команды', example: 'Отдел межевания' })
  @IsString()
  name!: string;

  @ApiPropertyOptional({
    description: 'Описание команды',
    example: 'Команда для работы с проектами по межеванию',
  })
  @IsOptional()
  @IsString()
  description?: string;
}

export class UpdateTeamDto {
  @ApiPropertyOptional({ description: 'Название команды', example: 'Отдел межевания' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({
    description: 'Описание команды',
    example: 'Команда для работы с проектами по межеванию',
  })
  @IsOptional()
  @IsString()
  description?: string;
}
