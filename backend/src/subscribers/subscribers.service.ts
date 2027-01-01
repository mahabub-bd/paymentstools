import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { SubscriberEntity, type SubscriberStatus } from '../entities/subscriber.entity';
import { MailService } from '../mail/mail.service';
import type { CreateSubscriberDto } from './subscriber.dto';

@Injectable()
export class SubscribersService {
  constructor(
    @InjectRepository(SubscriberEntity)
    private readonly subRepo: Repository<SubscriberEntity>,
    private readonly mailService: MailService
  ) {}

  async subscribe(dto: CreateSubscriberDto) {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.subRepo.findOne({ where: { email } });

    if (existing) {
      if (existing.status === 'active') {
        if (dto.name?.trim() && !existing.name) {
          existing.name = dto.name.trim();
          await this.subRepo.save(existing);
        }
        return {
          subscribed: true,
          alreadySubscribed: true,
          message: 'You are already subscribed to Payment Workbench updates.',
          subscriber: existing,
        };
      }
      existing.status = 'active';
      if (dto.name?.trim()) existing.name = dto.name.trim();
      const reactivated = await this.subRepo.save(existing);
      const emailResult = await this.mailService.sendSubscribeThankYouEmail(reactivated.email, reactivated.name);
      return {
        subscribed: true,
        alreadySubscribed: false,
        welcomeEmailSent: emailResult.sent,
        message: 'Welcome back! Your subscription has been reactivated.',
        subscriber: reactivated,
      };
    }

    const created = this.subRepo.create({
      email,
      name: dto.name?.trim() || null,
      source: dto.source?.trim() || 'web',
      status: 'active',
    });
    const saved = await this.subRepo.save(created);
    const emailResult = await this.mailService.sendSubscribeThankYouEmail(saved.email, saved.name);
    return {
      subscribed: true,
      alreadySubscribed: false,
      welcomeEmailSent: emailResult.sent,
      message: emailResult.sent
        ? 'Subscribed successfully! A thank-you email has been sent to your inbox.'
        : 'Subscribed successfully! You will receive Payment Workbench updates.',
      subscriber: saved,
    };
  }

  async unsubscribe(emailRaw: string) {
    const email = emailRaw.trim().toLowerCase();
    const existing = await this.subRepo.findOne({ where: { email } });
    if (!existing) {
      return { unsubscribed: true, message: 'Email removed from subscription list.' };
    }
    existing.status = 'unsubscribed';
    await this.subRepo.save(existing);
    return { unsubscribed: true, message: 'You have been unsubscribed.' };
  }

  async findAll(query: { status?: string; search?: string; page?: number; pageSize?: number }) {
    const page = Math.max(1, Number(query.page) || 1);
    const pageSize = Math.max(5, Math.min(100, Number(query.pageSize) || 25));
    const qb = this.subRepo.createQueryBuilder('s').orderBy('s.createdAt', 'DESC');
    if (query.status === 'active' || query.status === 'unsubscribed') {
      qb.andWhere('s.status = :status', { status: query.status as SubscriberStatus });
    }
    if (query.search?.trim()) {
      const s = `%${query.search.trim().toLowerCase()}%`;
      qb.andWhere("(LOWER(s.email) LIKE :s OR LOWER(COALESCE(s.name, '')) LIKE :s)", { s });
    }
    const [items, total] = await qb
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();
    return {
      items,
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    };
  }

  async exportCsv(): Promise<string> {
    const rows = await this.subRepo.find({ order: { createdAt: 'DESC' } });
    const escape = (v: string | null | undefined) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const header = 'id,email,name,source,status,createdAt';
    const lines = rows.map((r) =>
      [r.id, r.email, r.name || '', r.source, r.status, r.createdAt.toISOString()].map(escape).join(',')
    );
    return [header, ...lines].join('\n');
  }

  async updateStatus(id: string, status: SubscriberStatus): Promise<SubscriberEntity> {
    const sub = await this.subRepo.findOne({ where: { id } });
    if (!sub) throw new NotFoundException('Subscriber not found');
    sub.status = status;
    return this.subRepo.save(sub);
  }

  async remove(id: string): Promise<{ deleted: boolean }> {
    const res = await this.subRepo.delete({ id });
    if (!res.affected) throw new NotFoundException('Subscriber not found');
    return { deleted: true };
  }

  async broadcastToActive(subject: string, message: string) {
    const active = await this.subRepo.find({ where: { status: 'active' } });
    let sentCount = 0;
    let failedCount = 0;
    for (const sub of active) {
      const res = await this.mailService.sendNewsletterEmail(sub.email, sub.name, subject, message);
      if (res.sent) sentCount++;
      else failedCount++;
    }
    return { totalActive: active.length, sentCount, failedCount };
  }

  async bulkImport(entries: { email: string; name?: string }[], sendWelcome = false) {
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    let added = 0;
    let reactivated = 0;
    let skipped = 0;
    let invalid = 0;

    for (const item of entries.slice(0, 500)) {
      const email = (item.email || '').trim().toLowerCase();
      if (!emailRe.test(email)) {
        invalid++;
        continue;
      }
      const cleanName = item.name?.trim()?.slice(0, 120) || null;
      const existing = await this.subRepo.findOne({ where: { email } });
      if (existing) {
        if (existing.status === 'active') {
          skipped++;
          continue;
        }
        existing.status = 'active';
        if (cleanName && !existing.name) existing.name = cleanName;
        await this.subRepo.save(existing);
        reactivated++;
        if (sendWelcome) {
          await this.mailService.sendSubscribeThankYouEmail(existing.email, existing.name);
        }
        continue;
      }
      const created = this.subRepo.create({
        email,
        name: cleanName,
        source: 'import',
        status: 'active',
      });
      await this.subRepo.save(created);
      added++;
      if (sendWelcome) {
        await this.mailService.sendSubscribeThankYouEmail(created.email, created.name);
      }
    }

    return { added, reactivated, skipped, invalid };
  }

  async bulkAction(ids: string[], action: 'activate' | 'unsubscribe' | 'delete') {
    if (action === 'delete') {
      const res = await this.subRepo.delete({ id: In(ids) });
      return { affected: res.affected || 0 };
    }
    const status: SubscriberStatus = action === 'activate' ? 'active' : 'unsubscribed';
    const res = await this.subRepo.update({ id: In(ids) }, { status });
    return { affected: res.affected || 0 };
  }
}
