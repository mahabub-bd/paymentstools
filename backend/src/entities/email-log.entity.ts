import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

export type EmailLogKind = 'welcome' | 'broadcast' | 'reply' | 'test';
export type EmailLogStatus = 'sent' | 'failed' | 'skipped';

@Entity('email_logs')
export class EmailLogEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 180 })
  toEmail: string;

  @Column({ type: 'varchar', length: 120, nullable: true })
  toName: string | null;

  @Column({ type: 'varchar', length: 240 })
  subject: string;

  @Column({ type: 'varchar', length: 24, default: 'welcome' })
  kind: EmailLogKind;

  @Column({ type: 'varchar', length: 24, default: 'sent' })
  status: EmailLogStatus;

  @Column({ type: 'varchar', length: 500, nullable: true })
  error: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
