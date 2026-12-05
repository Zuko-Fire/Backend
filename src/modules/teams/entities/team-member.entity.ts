import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Team } from './team.entity';
import { User } from 'src/modules/users/entities/user.entity';

export const TEAM_MEMBER_ROLES = {
  VIEWER: 'viewer',
  EDITOR: 'editor',
  ADMIN: 'admin',
} as const;

@Entity('team_members')
export class TeamMember {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'int' })
  teamId!: number;

  @Column({ type: 'int' })
  userId!: number;

  @Column({
    type: 'enum',
    enum: TEAM_MEMBER_ROLES,
    default: TEAM_MEMBER_ROLES.VIEWER,
  })
  role!: string;

  @CreateDateColumn()
  joinedAt!: Date;

  @ManyToOne(() => Team, (team) => team.members, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'teamId' })
  team!: Team;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user!: User;
}
