import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  OneToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';

@Entity('password_reset_tokens')
export class PasswordResetToken {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'int' })
userId!: number;

  @OneToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user!: User;

  @Column({ type: 'varchar', length: 255, nullable: true })
  otpHash!: string | null;

  @Column({ type: 'datetime', nullable: true })
  otpExpiresAt!: Date | null;

  @Column({ type: 'int', default: 0 })
  attempts!: number;

  @Column({ type: 'datetime', nullable: true })
  lastOtpSentAt!: Date | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  resetTokenHash!: string | null;

  @Column({ type: 'datetime', nullable: true })
  resetTokenExpiresAt!: Date | null;

  @CreateDateColumn()
  createdAt!: Date;
}