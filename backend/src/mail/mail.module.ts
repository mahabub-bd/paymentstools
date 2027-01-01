import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EmailLogEntity } from '../entities/email-log.entity';
import { MailService } from './mail.service';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([EmailLogEntity])],
  providers: [MailService],
  exports: [MailService],
})
export class MailModule {}
