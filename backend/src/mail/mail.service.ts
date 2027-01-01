import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EmailLogEntity, type EmailLogKind, type EmailLogStatus } from '../entities/email-log.entity';

export interface SendEmailResult {
  sent: boolean;
  skipped?: boolean;
  error?: string;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(
    private readonly config: ConfigService,
    @InjectRepository(EmailLogEntity)
    private readonly emailLogRepo: Repository<EmailLogEntity>
  ) {}

  private getSettings() {
    const apiUrl = (this.config.get<string>('ZEPTOMAIL_API_URL') || 'https://api.zeptomail.com/v1.1/email').trim();
    const rawKey = (this.config.get<string>('ZEPTOMAIL_API_KEY') || '').trim();
    const authHeader = rawKey
      ? rawKey.toLowerCase().startsWith('zoho-enczapikey')
        ? rawKey
        : `Zoho-enczapikey ${rawKey}`
      : '';
    const fromEmail = (this.config.get<string>('ZEPTOMAIL_FROM_EMAIL') || 'noreply@paybench.dev').trim();
    const fromName = (this.config.get<string>('ZEPTOMAIL_FROM_NAME') || 'Payment Workbench').trim();
    const siteUrl = (this.config.get<string>('SITE_URL') || 'https://paybench.dev').trim().replace(/\/+$/, '');
    return { apiUrl, authHeader, fromEmail, fromName, siteUrl };
  }

  isConfigured(): boolean {
    const { apiUrl, authHeader, fromEmail } = this.getSettings();
    return Boolean(apiUrl && authHeader && fromEmail);
  }

  getStatus() {
    const { apiUrl, fromEmail, fromName } = this.getSettings();
    return {
      configured: this.isConfigured(),
      provider: 'Zoho ZeptoMail',
      fromEmail,
      fromName,
      apiUrl,
    };
  }

  private async recordEmailLog(entry: {
    toEmail: string;
    toName?: string | null;
    subject: string;
    kind: EmailLogKind;
    status: EmailLogStatus;
    error?: string;
  }): Promise<void> {
    try {
      const row = this.emailLogRepo.create({
        toEmail: entry.toEmail.trim().slice(0, 180),
        toName: entry.toName?.trim()?.slice(0, 120) || null,
        subject: entry.subject.slice(0, 240),
        kind: entry.kind,
        status: entry.status,
        error: entry.error ? entry.error.slice(0, 500) : null,
      });
      await this.emailLogRepo.save(row);
    } catch {
      // Never fail email flow on logging error
    }
  }

  async listLogs(query: {
    page?: number;
    pageSize?: number;
    status?: string;
    kind?: string;
    search?: string;
  } = {}) {
    const page = Math.max(1, Number(query.page) || 1);
    const pageSize = Math.max(5, Math.min(100, Number(query.pageSize) || 25));
    const qb = this.emailLogRepo.createQueryBuilder('e').orderBy('e.createdAt', 'DESC');

    if (query.status && ['sent', 'failed', 'skipped'].includes(query.status)) {
      qb.andWhere('e.status = :status', { status: query.status });
    }
    if (query.kind && ['welcome', 'broadcast', 'reply', 'test'].includes(query.kind)) {
      qb.andWhere('e.kind = :kind', { kind: query.kind });
    }
    if (query.search?.trim()) {
      const s = `%${query.search.trim().toLowerCase()}%`;
      qb.andWhere(
        "(LOWER(e.toEmail) LIKE :s OR LOWER(e.subject) LIKE :s OR LOWER(COALESCE(e.error, '')) LIKE :s)",
        { s }
      );
    }

    const [[items, total], countsRaw] = await Promise.all([
      qb.skip((page - 1) * pageSize).take(pageSize).getManyAndCount(),
      this.emailLogRepo
        .createQueryBuilder('e')
        .select('e.status', 'status')
        .addSelect('COUNT(*)', 'count')
        .groupBy('e.status')
        .getRawMany<{ status: string; count: string }>(),
    ]);

    const summary = { sent: 0, failed: 0, skipped: 0 };
    for (const row of countsRaw) {
      if (row.status === 'sent' || row.status === 'failed' || row.status === 'skipped') {
        summary[row.status] = Number(row.count);
      }
    }

    return {
      items,
      total,
      summary,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    };
  }

  async purgeLogs(olderThanDays: number): Promise<{ deleted: number }> {
    if (olderThanDays <= 0) {
      const res = await this.emailLogRepo.createQueryBuilder().delete().execute();
      return { deleted: res.affected || 0 };
    }
    const cutoff = new Date(Date.now() - olderThanDays * 24 * 60 * 60 * 1000);
    const res = await this.emailLogRepo
      .createQueryBuilder()
      .delete()
      .where('createdAt < :cutoff', { cutoff })
      .execute();
    return { deleted: res.affected || 0 };
  }

  async sendEmail(params: {
    toEmail: string;
    toName?: string | null;
    subject: string;
    htmlBody: string;
    kind?: EmailLogKind;
  }): Promise<SendEmailResult> {
    const kind: EmailLogKind = params.kind || 'welcome';
    const { apiUrl, authHeader, fromEmail, fromName } = this.getSettings();
    if (!authHeader || !fromEmail) {
      this.logger.warn('ZeptoMail not configured (ZEPTOMAIL_API_KEY missing) — skipping email send.');
      const error = 'ZeptoMail API key not configured';
      await this.recordEmailLog({
        toEmail: params.toEmail,
        toName: params.toName,
        subject: params.subject,
        kind,
        status: 'skipped',
        error,
      });
      return { sent: false, skipped: true, error };
    }

    try {
      const res = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: authHeader,
        },
        body: JSON.stringify({
          from: {
            address: fromEmail,
            name: fromName,
          },
          to: [
            {
              email_address: {
                address: params.toEmail.trim(),
                name: (params.toName || '').trim() || params.toEmail.split('@')[0],
              },
            },
          ],
          subject: params.subject,
          htmlbody: params.htmlBody,
        }),
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        const error = `ZeptoMail HTTP ${res.status}: ${errText.slice(0, 200)}`;
        this.logger.error(`ZeptoMail API error (${res.status}) sending to ${params.toEmail}: ${errText.slice(0, 300)}`);
        await this.recordEmailLog({
          toEmail: params.toEmail,
          toName: params.toName,
          subject: params.subject,
          kind,
          status: 'failed',
          error,
        });
        return { sent: false, error };
      }

      this.logger.log(`ZeptoMail sent "${params.subject}" to ${params.toEmail}`);
      await this.recordEmailLog({
        toEmail: params.toEmail,
        toName: params.toName,
        subject: params.subject,
        kind,
        status: 'sent',
      });
      return { sent: true };
    } catch (err) {
      const msg = (err as Error).message || 'Network error';
      this.logger.error(`ZeptoMail request failed for ${params.toEmail}: ${msg}`);
      await this.recordEmailLog({
        toEmail: params.toEmail,
        toName: params.toName,
        subject: params.subject,
        kind,
        status: 'failed',
        error: msg,
      });
      return { sent: false, error: msg };
    }
  }

  async sendSubscribeThankYouEmail(
    email: string,
    name?: string | null,
    kind: EmailLogKind = 'welcome'
  ): Promise<SendEmailResult> {
    const { siteUrl, fromName } = this.getSettings();
    const safeName = name?.trim() ? escapeHtml(name.trim()) : 'Payment Engineer';
    const safeSiteUrl = escapeHtml(siteUrl);

    const htmlBody = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>
<body style="margin:0;padding:0;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f8fafc;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="background:linear-gradient(135deg,#0f172a 0%,#1d4ed8 55%,#0891b2 100%);padding:28px 32px;color:#ffffff;">
              <div style="font-size:12px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:#bae6fd;">${escapeHtml(fromName)}</div>
              <h1 style="margin:8px 0 0;font-size:22px;line-height:1.3;font-weight:800;color:#ffffff;">Thanks for Subscribing!</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 32px;">
              <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#1e293b;">
                Hi <strong>${safeName}</strong>,
              </p>
              <p style="margin:0 0 16px;font-size:14px;line-height:1.65;color:#475569;">
                Thank you for subscribing to <strong>Payment Workbench</strong> updates. You'll receive occasional release notes whenever we ship new tools or protocol updates — zero spam.
              </p>
              <div style="background-color:#f1f5f9;border-left:4px solid #2563eb;border-radius:8px;padding:14px 16px;margin:0 0 22px;">
                <div style="font-size:12px;font-weight:700;color:#0f172a;margin-bottom:6px;">What's inside Payment Workbench (53+ Tools):</div>
                <ul style="margin:0;padding-left:18px;font-size:13px;line-height:1.7;color:#334155;">
                  <li>ISO 8583 Bitmap Editor, Message Parser, Builder &amp; Diff</li>
                  <li>All-in-One EMV DE 55 Inspector, UDK/Session Keys &amp; Issuer Scripts</li>
                  <li>3DS 2.x (AReq/ARes/CReq/CRes/RReq/RRes) &amp; CAVV/ECI Inspector</li>
                  <li>PIN Blocks (Formats 0/1/3/4 AES), DUKPT, TR-31 B/D &amp; BanglaQR</li>
                </ul>
              </div>
              <table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 0 22px;">
                <tr>
                  <td style="border-radius:999px;background-color:#2563eb;">
                    <a href="${safeSiteUrl}" target="_blank" style="display:inline-block;padding:11px 22px;font-size:13px;font-weight:700;color:#ffffff;text-decoration:none;">
                      Open Payment Workbench →
                    </a>
                  </td>
                </tr>
              </table>
              <p style="margin:0;font-size:12px;line-height:1.6;color:#64748b;">
                Have a feature request or spotted a bug? Reply directly or contact
                <a href="mailto:contact@mahabub.bd" style="color:#2563eb;text-decoration:none;">contact@mahabub.bd</a>.
              </p>
            </td>
          </tr>
          <tr>
            <td style="background-color:#f8fafc;border-top:1px solid #e2e8f0;padding:16px 32px;font-size:11px;color:#94a3b8;text-align:center;">
              Payment Workbench · Open-Source ISO 8583, EMV &amp; HSM Utilities · <a href="${safeSiteUrl}" style="color:#64748b;text-decoration:none;">paybench.dev</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`.trim();

    return this.sendEmail({
      toEmail: email,
      toName: name,
      subject: 'Welcome to Payment Workbench — Thanks for Subscribing!',
      htmlBody,
      kind,
    });
  }

  async sendNewsletterEmail(email: string, name: string | null, subject: string, message: string): Promise<SendEmailResult> {
    const { siteUrl, fromName } = this.getSettings();
    const safeName = name?.trim() ? escapeHtml(name.trim()) : 'Payment Engineer';
    const safeMsg = escapeHtml(message).replace(/\n/g, '<br/>');
    const htmlBody = `
<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:24px 16px;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
  <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden;">
    <div style="background:#0f172a;padding:20px 28px;color:#ffffff;">
      <div style="font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:#38bdf8;">${escapeHtml(fromName)}</div>
      <h2 style="margin:6px 0 0;font-size:19px;font-weight:800;">${escapeHtml(subject)}</h2>
    </div>
    <div style="padding:24px 28px;font-size:14px;line-height:1.65;color:#334155;">
      <p style="margin:0 0 12px;">Hi <strong>${safeName}</strong>,</p>
      <p style="margin:0 0 18px;">${safeMsg}</p>
      <a href="${escapeHtml(siteUrl)}" style="display:inline-block;padding:10px 18px;border-radius:999px;background:#2563eb;color:#ffffff;font-size:13px;font-weight:700;text-decoration:none;">Visit Payment Workbench →</a>
    </div>
  </div>
</body>
</html>`.trim();

    return this.sendEmail({ toEmail: email, toName: name, subject, htmlBody, kind: 'broadcast' });
  }

  async sendReportReplyEmail(params: {
    toEmail: string;
    toName?: string | null;
    reportTitle: string;
    reportType: string;
    status: string;
    replyMessage: string;
  }): Promise<SendEmailResult> {
    const { siteUrl, fromName } = this.getSettings();
    const safeName = params.toName?.trim() ? escapeHtml(params.toName.trim()) : 'there';
    const safeTitle = escapeHtml(params.reportTitle);
    const safeReply = escapeHtml(params.replyMessage).replace(/\n/g, '<br/>');
    const safeStatus = escapeHtml(params.status.replace('_', ' ').toUpperCase());
    const subject = `Re: [${params.reportType.toUpperCase()}] ${params.reportTitle}`;

    const htmlBody = `
<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:24px 16px;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
  <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden;">
    <div style="background:linear-gradient(135deg,#0f172a 0%,#1d4ed8 100%);padding:20px 28px;color:#ffffff;">
      <div style="font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:#93c5fd;">${escapeHtml(fromName)} · Support Update</div>
      <h2 style="margin:6px 0 0;font-size:18px;font-weight:800;">${safeTitle}</h2>
    </div>
    <div style="padding:24px 28px;font-size:14px;line-height:1.65;color:#334155;">
      <p style="margin:0 0 12px;">Hi <strong>${safeName}</strong>,</p>
      <p style="margin:0 0 12px;">Thanks for reaching out on Payment Workbench. Here is an update on your submission (Status: <strong>${safeStatus}</strong>):</p>
      <div style="background:#f1f5f9;border-left:4px solid #2563eb;border-radius:8px;padding:14px 16px;margin:0 0 18px;color:#0f172a;">
        ${safeReply}
      </div>
      <a href="${escapeHtml(siteUrl)}" style="display:inline-block;padding:10px 18px;border-radius:999px;background:#2563eb;color:#ffffff;font-size:13px;font-weight:700;text-decoration:none;">Open Payment Workbench →</a>
    </div>
  </div>
</body>
</html>`.trim();

    return this.sendEmail({
      toEmail: params.toEmail,
      toName: params.toName,
      subject,
      htmlBody,
      kind: 'reply',
    });
  }
}
