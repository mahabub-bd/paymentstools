import { Column, CreateDateColumn, Entity, Index, PrimaryColumn, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

@Entity('site_stats')
export class SiteStatEntity {
  @PrimaryColumn({ type: 'varchar', length: 40 })
  key: string;

  @Column({ type: 'bigint', default: 0 })
  totalVisits: string;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}

@Entity('daily_visits')
export class DailyVisitEntity {
  @PrimaryColumn({ type: 'varchar', length: 10 })
  day: string;

  @Column({ type: 'integer', default: 0 })
  visits: number;
}

@Entity('visitor_logs')
export class VisitorLogEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ type: 'varchar', length: 64 })
  ip: string;

  @Column({ type: 'varchar', length: 300, default: '/' })
  path: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  referrer: string | null;

  @Column({ type: 'varchar', length: 60, default: 'Unknown' })
  browser: string;

  @Column({ type: 'varchar', length: 60, default: 'Unknown' })
  os: string;

  @Index()
  @Column({ type: 'varchar', length: 30, default: 'Desktop' })
  device: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  userAgent: string | null;

  @Index()
  @CreateDateColumn({ type: 'timestamptz' })
  visitedAt: Date;
}
