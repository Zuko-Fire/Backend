import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsOptional, IsEnum } from 'class-validator';

export const TEAM_MEMBER_ROLE = {
  VIEWER: 'viewer',
  EDITOR: 'editor',
  ADMIN: 'admin',
} as const;

export class AddTeamMemberDto {
  @ApiProperty({ description: 'ID пользователя', example: 5 })
  @IsInt()
  userId!: number;

  @ApiProperty({
    description: 'Роль в команде',
    enum: TEAM_MEMBER_ROLE,
    example: 'editor',
  })
  @IsOptional()
  @IsEnum(TEAM_MEMBER_ROLE)
  role?: string;
}
