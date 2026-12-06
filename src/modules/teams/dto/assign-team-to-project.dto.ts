import { ApiProperty } from '@nestjs/swagger';
import { IsInt } from 'class-validator';

export class AssignTeamToProjectDto {
  @ApiProperty({ description: 'ID команды', example: 1 })
  @IsInt()
  teamId!: number;

  @ApiProperty({ description: 'ID проекта', example: 1 })
  @IsInt()
  projectId!: number;
}
