import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AnnouncementEntity } from '../entities/announcement.entity';
import { AuditLogEntity } from '../entities/audit-log.entity';
import { EmailLogEntity } from '../entities/email-log.entity';
import { ReportEntity } from '../entities/report.entity';
import { SubscriberEntity } from '../entities/subscriber.entity';
import { DailyVisitEntity, VisitorLogEntity } from '../entities/visit.entity';
import { AdminOpsController } from './admin-ops.controller';
import { AuditService } from './audit.service';

@Global()
@Module({
  imports: [
    TypeOrmModule.forFeature([
      AnnouncementEntity,
      AuditLogEntity,
      EmailLogEntity,
      VisitorLogEntity,
      DailyVisitEntity,
      ReportEntity,
      SubscriberEntity,
    ]),
  ],
  controllers: [AdminOpsController],
  providers: [AuditService],
  exports: [AuditService],
})
export class AdminOpsModule {}
