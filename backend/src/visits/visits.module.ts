import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ReportEntity } from '../entities/report.entity';
import { SubscriberEntity } from '../entities/subscriber.entity';
import { DailyVisitEntity, SiteStatEntity, VisitorLogEntity } from '../entities/visit.entity';
import { VisitsController } from './visits.controller';
import { VisitsService } from './visits.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      SiteStatEntity,
      DailyVisitEntity,
      VisitorLogEntity,
      ReportEntity,
      SubscriberEntity,
    ]),
  ],
  controllers: [VisitsController],
  providers: [VisitsService],
  exports: [VisitsService],
})
export class VisitsModule {}
