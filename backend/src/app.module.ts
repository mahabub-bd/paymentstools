import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminOpsModule } from './admin-ops/admin-ops.module';
import { AuthModule } from './auth/auth.module';
import { MailModule } from './mail/mail.module';
import { AdminUserEntity } from './entities/admin-user.entity';
import { AnnouncementEntity } from './entities/announcement.entity';
import { AuditLogEntity } from './entities/audit-log.entity';
import { EmailLogEntity } from './entities/email-log.entity';
import { ReportEntity } from './entities/report.entity';
import { SubscriberEntity } from './entities/subscriber.entity';
import { DailyVisitEntity, SiteStatEntity, VisitorLogEntity } from './entities/visit.entity';
import { ReportsModule } from './reports/reports.module';
import { SubscribersModule } from './subscribers/subscribers.module';
import { VisitsModule } from './visits/visits.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '.env.local'],
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const databaseUrl = config.get<string>('DATABASE_URL');
        const ssl = config.get<string>('DB_SSL') === 'true';
        const synchronize = config.get<string>('DB_SYNCHRONIZE') !== 'false';
        const entities = [
          AdminUserEntity,
          AnnouncementEntity,
          AuditLogEntity,
          EmailLogEntity,
          ReportEntity,
          SubscriberEntity,
          SiteStatEntity,
          DailyVisitEntity,
          VisitorLogEntity,
        ];

        if (databaseUrl) {
          return {
            type: 'postgres' as const,
            url: databaseUrl,
            ssl: ssl ? { rejectUnauthorized: false } : false,
            entities,
            synchronize,
          };
        }

        return {
          type: 'postgres' as const,
          host: config.get<string>('DB_HOST') || '127.0.0.1',
          port: Number(config.get<string>('DB_PORT') || '5432'),
          username: config.get<string>('DB_USER') || 'mahabub',
          password: config.get<string>('DB_PASSWORD') || 'postgres',
          database: config.get<string>('DB_NAME') || 'paybench',
          ssl: ssl ? { rejectUnauthorized: false } : false,
          entities,
          synchronize,
        };
      },
    }),
    MailModule,
    AdminOpsModule,
    AuthModule,
    ReportsModule,
    SubscribersModule,
    VisitsModule,
  ],
})
export class AppModule {}
