import { Body, Controller, Delete, Get, Header, Headers, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { AuditService } from '../admin-ops/audit.service';
import { AdminAuthGuard, type AuthenticatedRequest } from '../auth/admin-auth.guard';
import { VisitsService } from './visits.service';

@Controller('api')
export class VisitsController {
  constructor(
    private readonly visitsService: VisitsService,
    private readonly auditService: AuditService
  ) {}

  @Get('health')
  async health() {
    const visits = await this.visitsService.getVisits();
    return { ok: true, database: 'postgresql', totalVisits: visits.total, timestamp: new Date().toISOString() };
  }

  @Get('visits')
  getVisits() {
    return this.visitsService.getVisits();
  }

  @Post('visits')
  recordVisit(
    @Req() req: Request,
    @Body() body?: { path?: string; referrer?: string },
    @Headers('user-agent') userAgent?: string,
    @Headers('referer') refererHeader?: string
  ) {
    const forwarded = req.headers['x-forwarded-for'];
    const ip =
      (typeof forwarded === 'string' && forwarded.trim()) ||
      req.ip ||
      req.socket?.remoteAddress ||
      'unknown';

    return this.visitsService.recordVisit({
      ip,
      path: typeof body?.path === 'string' ? body.path : '/',
      referrer: typeof body?.referrer === 'string' ? body.referrer : refererHeader,
      userAgent,
    });
  }

  @UseGuards(AdminAuthGuard)
  @Get('admin/stats')
  getAdminStats() {
    return this.visitsService.getAdminDashboardStats();
  }

  @UseGuards(AdminAuthGuard)
  @Get('admin/visitors')
  listVisitors(
    @Query('search') search?: string,
    @Query('device') device?: string,
    @Query('limit') limit?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string
  ) {
    return this.visitsService.listVisitors({
      search,
      device,
      limit: limit ? Number(limit) : undefined,
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
    });
  }

  @UseGuards(AdminAuthGuard)
  @Get('admin/visitors/export')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @Header('Content-Disposition', 'attachment; filename="paymentstools-visitors.csv"')
  exportVisitorsCsv() {
    return this.visitsService.exportVisitorsCsv();
  }

  @UseGuards(AdminAuthGuard)
  @Delete('admin/visitors/purge')
  async purgeVisitors(@Req() req: AuthenticatedRequest, @Query('days') days?: string) {
    const n = days !== undefined ? Number(days) : 30;
    const res = await this.visitsService.purgeVisitors(Number.isNaN(n) ? 30 : n);
    await this.auditService.log({
      adminEmail: req.admin!.email,
      action: 'PURGE_VISITORS',
      target: n <= 0 ? 'all logs' : `older than ${n} days`,
      details: `deleted=${res.deleted}`,
      ip: req.ip,
    });
    return res;
  }

  @UseGuards(AdminAuthGuard)
  @Delete('admin/visitors/:id')
  removeVisitorLog(@Param('id') id: string) {
    return this.visitsService.removeVisitorLog(id);
  }
}
