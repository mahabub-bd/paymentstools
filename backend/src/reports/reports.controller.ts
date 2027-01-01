import { Body, Controller, Delete, Get, Header, Headers, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { AuditService } from '../admin-ops/audit.service';
import { AdminAuthGuard, type AuthenticatedRequest } from '../auth/admin-auth.guard';
import { BulkDeleteReportsDto, BulkStatusReportDto, CreateReportDto, ReplyReportDto, UpdateReportDto } from './report.dto';
import { ReportsService } from './reports.service';

@Controller('api')
export class ReportsController {
  constructor(
    private readonly reportsService: ReportsService,
    private readonly auditService: AuditService
  ) {}

  @Post('reports')
  async submitReport(
    @Body() dto: CreateReportDto,
    @Headers('user-agent') userAgent?: string
  ) {
    const saved = await this.reportsService.create(dto, userAgent);
    return {
      id: saved.id,
      type: saved.type,
      status: saved.status,
      createdAt: saved.createdAt,
      message: saved.type === 'bug' ? 'Bug report submitted. Thank you!' : 'Feedback received. Thank you!',
    };
  }

  @UseGuards(AdminAuthGuard)
  @Get('admin/reports')
  listReports(
    @Query('type') type?: string,
    @Query('status') status?: string,
    @Query('severity') severity?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string
  ) {
    return this.reportsService.findAll({
      type,
      status,
      severity,
      search,
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
    });
  }

  @UseGuards(AdminAuthGuard)
  @Get('admin/reports/export')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @Header('Content-Disposition', 'attachment; filename="paymentstools-reports.csv"')
  exportCsv() {
    return this.reportsService.exportCsv();
  }

  @UseGuards(AdminAuthGuard)
  @Post('admin/reports/bulk-status')
  async bulkStatus(@Req() req: AuthenticatedRequest, @Body() dto: BulkStatusReportDto) {
    const res = await this.reportsService.bulkUpdateStatus(dto.ids, dto.status);
    await this.auditService.log({
      adminEmail: req.admin!.email,
      action: 'BULK_UPDATE_REPORTS',
      target: `${dto.ids.length} report(s)`,
      details: `status=${dto.status}`,
      ip: req.ip,
    });
    return res;
  }

  @UseGuards(AdminAuthGuard)
  @Post('admin/reports/bulk-delete')
  async bulkDelete(@Req() req: AuthenticatedRequest, @Body() dto: BulkDeleteReportsDto) {
    const res = await this.reportsService.bulkRemove(dto.ids);
    await this.auditService.log({
      adminEmail: req.admin!.email,
      action: 'BULK_DELETE_REPORTS',
      target: `${res.deleted} report(s)`,
      ip: req.ip,
    });
    return res;
  }

  @UseGuards(AdminAuthGuard)
  @Post('admin/reports/:id/reply')
  async replyReport(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() dto: ReplyReportDto
  ) {
    const res = await this.reportsService.replyToReport(id, dto.message, dto.status);
    await this.auditService.log({
      adminEmail: req.admin!.email,
      action: 'REPLY_REPORT',
      target: res.report.email || res.report.title,
      details: `sent=${res.sent}, status=${res.report.status}`,
      ip: req.ip,
    });
    return res;
  }

  @UseGuards(AdminAuthGuard)
  @Patch('admin/reports/:id')
  async updateReport(@Req() req: AuthenticatedRequest, @Param('id') id: string, @Body() dto: UpdateReportDto) {
    const updated = await this.reportsService.update(id, dto);
    await this.auditService.log({
      adminEmail: req.admin!.email,
      action: 'UPDATE_REPORT',
      target: updated.title,
      details: `status=${updated.status}`,
      ip: req.ip,
    });
    return updated;
  }

  @UseGuards(AdminAuthGuard)
  @Delete('admin/reports/:id')
  async deleteReport(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    const res = await this.reportsService.remove(id);
    await this.auditService.log({
      adminEmail: req.admin!.email,
      action: 'DELETE_REPORT',
      target: id,
      ip: req.ip,
    });
    return res;
  }
}
