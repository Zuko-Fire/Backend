import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Team } from './team.entity';
import { Project } from 'src/modules/project/entities/project.entity';

@Entity('team_projects')
export class TeamProject {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'int' })
  teamId!: number;

  @Column({ type: 'int' })
  projectId!: number;

  @CreateDateColumn()
  assignedAt!: Date;

  @ManyToOne(() => Team, (team) => team.projects, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'teamId' })
  team!: Team;

  @ManyToOne(() => Project, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'projectId' })
  project!: Project;
}
