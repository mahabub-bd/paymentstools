import { Body, Controller, Delete, Get, Header, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ArrayMinSize, IsArray, IsBoolean, IsEmail, IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { AuditService } from '../admin-ops/audit.service';
import { AdminAuthGuard, type AuthenticatedRequest } from '../auth/admin-auth.guard';
import { MailService } from '../mail/mail.service';
import { CreateSubscriberDto, UnsubscribeDto, UpdateSubscriberDto } from './subscriber.dto';
import { SubscribersService } from './subscribers.service';

class BroadcastNewsletterDto {
  @IsString()
  @MinLength(3)
  @MaxLength(180)
  subject: string;

  @IsString()
  @MinLength(5)
  @MaxLength(5000)
  message: string;
}

class TestEmailDto {
  @IsEmail()
  email: string;
}

class BulkImportSubscribersDto {
  @IsArray()
  @ArrayMinSize(1)
  entries: { email: string; name?: string }[];

  @IsOptional()
  @IsBoolean()
  sendWelcome?: boolean;
}

class BulkActionSubscribersDto {
  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  ids: string[];

  @IsIn(['activate', 'unsubscribe', 'delete'])
  action: 'activate' | 'unsubscribe' | 'delete';
}

@Controller('api')
export class SubscribersController {
  constructor(
    private readonly subscribersService: SubscribersService,
    private readonly mailService: MailService,
    private readonly auditService: AuditService
  ) {}

  @Post('subscribers')
  subscribe(@Body() dto: CreateSubscriberDto) {
    return this.subscribersService.subscribe(dto);
  }

  @Post('subscribers/unsubscribe')
  unsubscribe(@Body() dto: UnsubscribeDto) {
    return this.subscribersService.unsubscribe(dto.email);
  }

  @UseGuards(AdminAuthGuard)
  @Get('admin/subscribers')
  listSubscribers(
    @Query('status') status?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string
  ) {
    return this.subscribersService.findAll({
      status,
      search,
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
    });
  }

  @UseGuards(AdminAuthGuard)
  @Post('admin/subscribers')
  async adminAddSubscriber(@Req() req: AuthenticatedRequest, @Body() dto: CreateSubscriberDto) {
    const res = await this.subscribersService.subscribe({ ...dto, source: dto.source || 'admin' });
    await this.auditService.log({
      adminEmail: req.admin!.email,
      action: 'ADD_SUBSCRIBER',
      target: dto.email,
      ip: req.ip,
    });
    return res;
  }

  @UseGuards(AdminAuthGuard)
  @Get('admin/subscribers/export')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @Header('Content-Disposition', 'attachment; filename="paymentstools-subscribers.csv"')
  exportCsv() {
    return this.subscribersService.exportCsv();
  }

  @UseGuards(AdminAuthGuard)
  @Patch('admin/subscribers/:id')
  async updateStatus(@Req() req: AuthenticatedRequest, @Param('id') id: string, @Body() dto: UpdateSubscriberDto) {
    const updated = await this.subscribersService.updateStatus(id, dto.status);
    await this.auditService.log({
      adminEmail: req.admin!.email,
      action: 'UPDATE_SUBSCRIBER',
      target: updated.email,
      details: `status=${updated.status}`,
      ip: req.ip,
    });
    return updated;
  }

  @UseGuards(AdminAuthGuard)
  @Post('admin/subscribers/broadcast')
  async broadcast(@Req() req: AuthenticatedRequest, @Body() dto: BroadcastNewsletterDto) {
    const result = await this.subscribersService.broadcastToActive(dto.subject.trim(), dto.message.trim());
    await this.auditService.log({
      adminEmail: req.admin!.email,
      action: 'BROADCAST_EMAIL',
      target: dto.subject.trim(),
      details: `sent=${result.sentCount}, failed=${result.failedCount}`,
      ip: req.ip,
    });
    return result;
  }

  @UseGuards(AdminAuthGuard)
  @Post('admin/mail/test')
  async sendTestEmail(@Req() req: AuthenticatedRequest, @Body() dto: TestEmailDto) {
    const result = await this.mailService.sendSubscribeThankYouEmail(
      dto.email.trim(),
      req.admin?.name || 'Admin',
      'test'
    );
    await this.auditService.log({
      adminEmail: req.admin!.email,
      action: 'TEST_EMAIL',
      target: dto.email.trim(),
      details: `sent=${result.sent}${result.error ? `, error=${result.error}` : ''}`,
      ip: req.ip,
    });
    return result;
  }

  @UseGuards(AdminAuthGuard)
  @Post('admin/subscribers/bulk-import')
  async bulkImport(@Req() req: AuthenticatedRequest, @Body() dto: BulkImportSubscribersDto) {
    const res = await this.subscribersService.bulkImport(dto.entries || [], Boolean(dto.sendWelcome));
    await this.auditService.log({
      adminEmail: req.admin!.email,
      action: 'BULK_IMPORT_SUBSCRIBERS',
      target: `${dto.entries?.length || 0} row(s)`,
      details: `added=${res.added}, reactivated=${res.reactivated}, skipped=${res.skipped}, invalid=${res.invalid}`,
      ip: req.ip,
    });
    return res;
  }

  @UseGuards(AdminAuthGuard)
  @Post('admin/subscribers/bulk-action')
  async bulkAction(@Req() req: AuthenticatedRequest, @Body() dto: BulkActionSubscribersDto) {
    const res = await this.subscribersService.bulkAction(dto.ids, dto.action);
    await this.auditService.log({
      adminEmail: req.admin!.email,
      action: 'BULK_SUBSCRIBER_ACTION',
      target: `${res.affected} subscriber(s)`,
      details: `action=${dto.action}`,
      ip: req.ip,
    });
    return res;
  }

  @UseGuards(AdminAuthGuard)
  @Delete('admin/subscribers/:id')
  async remove(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    const res = await this.subscribersService.remove(id);
    await this.auditService.log({
      adminEmail: req.admin!.email,
      action: 'DELETE_SUBSCRIBER',
      target: id,
      ip: req.ip,
    });
    return res;
  }
}
