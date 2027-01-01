'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { API_BASE_URL as API_BASE } from '../utils/apiBase';
import { BrandLogo } from './BrandLogo';

const TOKEN_KEY = 'pw_admin_jwt_v1';

interface AdminUser {
  id: string;
  email: string;
  name: string;
}

interface ReportRecord {
  id: string;
  type: 'bug' | 'feedback';
  title: string;
  description: string;
  toolId: string | null;
  category: string | null;
  severity: 'low' | 'medium' | 'high' | 'critical';
  rating: number | null;
  name: string | null;
  email: string | null;
  platform: string;
  pageUrl: string | null;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  adminNote: string | null;
  createdAt: string;
}

interface SubscriberRecord {
  id: string;
  email: string;
  name: string | null;
  source: string;
  status: 'active' | 'unsubscribed';
  createdAt: string;
}

interface VisitorLogRecord {
  id: string;
  ip: string;
  path: string;
  referrer: string | null;
  browser: string;
  os: string;
  device: string;
  visitedAt: string;
}

interface DailyVisitSummary {
  day: string;
  visits: number;
}

interface AnnouncementRecord {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'success' | 'maintenance';
  linkUrl: string | null;
  linkLabel: string | null;
  active: boolean;
  createdAt: string;
}

interface AuditLogRecord {
  id: string;
  adminEmail: string;
  action: string;
  target: string | null;
  details: string | null;
  ip: string | null;
  createdAt: string;
}

interface AnalyticsData {
  topPaths: { label: string; count: number }[];
  devices: { label: string; count: number }[];
  browsers: { label: string; count: number }[];
  os: { label: string; count: number }[];
  reportsByTool: { label: string; count: number }[];
  dailyTrend: DailyVisitSummary[];
}

interface SystemStatusData {
  nodeVersion: string;
  platform: string;
  uptimeSeconds: number;
  memoryMb: { rss: number; heapUsed: number; heapTotal: number };
  database: {
    name: string;
    version: string;
    tables: { reports: number; subscribers: number; visitorLogs: number; announcements: number };
  };
}

interface DashboardStats {
  visits: { total: number; today: number; uniqueIps?: number };
  bugs: { total: number; open: number };
  feedback: { total: number; avgRating: number | null };
  subscribers: { active: number; unsubscribed: number; total: number };
}

const SEVERITY_CLASS: Record<string, string> = {
  low: 'bg-slate-100 text-slate-700 dark:bg-zinc-800 dark:text-zinc-300',
  medium: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  high: 'bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300',
  critical: 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300',
};

const formatUptime = (sec: number) => {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return h > 0 ? `${h}h ${m}m` : m > 0 ? `${m}m ${s}s` : `${s}s`;
};

const AdminPanel = () => {
  const [token, setToken] = useState<string>('');
  const [admin, setAdmin] = useState<AdminUser | null>(null);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(TOKEN_KEY);
      if (saved) setToken(saved);
    } catch {
      // ignore storage errors
    }
  }, []);
  const [loginEmail, setLoginEmail] = useState('contact@mahabub.bd');
  const [loginPassword, setLoginPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<
    'overview' | 'reports' | 'subscribers' | 'visitors' | 'announcements' | 'audit'
  >('overview');

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [systemStatus, setSystemStatus] = useState<SystemStatusData | null>(null);
  const [reports, setReports] = useState<ReportRecord[]>([]);
  const [subscribers, setSubscribers] = useState<SubscriberRecord[]>([]);
  const [visitors, setVisitors] = useState<VisitorLogRecord[]>([]);
  const [dailyVisits, setDailyVisits] = useState<DailyVisitSummary[]>([]);
  const [uniqueIps, setUniqueIps] = useState(0);
  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [toast, setToast] = useState('');

  // Filters & Selections
  const [reportTypeFilter, setReportTypeFilter] = useState('all');
  const [reportStatusFilter, setReportStatusFilter] = useState('all');
  const [reportSearch, setReportSearch] = useState('');
  const [selectedReportIds, setSelectedReportIds] = useState<Set<string>>(() => new Set());
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  const [subStatusFilter, setSubStatusFilter] = useState('all');
  const [subSearch, setSubSearch] = useState('');
  const [newSubEmail, setNewSubEmail] = useState('');
  const [newSubName, setNewSubName] = useState('');
  const [mailSubject, setMailSubject] = useState('');
  const [mailBody, setMailBody] = useState('');
  const [testEmailAddr, setTestEmailAddr] = useState('contact@mahabub.bd');
  const [sendingMail, setSendingMail] = useState(false);

  const [visitorDeviceFilter, setVisitorDeviceFilter] = useState('all');
  const [visitorSearch, setVisitorSearch] = useState('');

  // New Announcement form
  const [annTitle, setAnnTitle] = useState('');
  const [annMessage, setAnnMessage] = useState('');
  const [annType, setAnnType] = useState<'info' | 'warning' | 'success' | 'maintenance'>('info');
  const [annLinkUrl, setAnnLinkUrl] = useState('');
  const [annLinkLabel, setAnnLinkLabel] = useState('');

  // Change password state
  const [curPwd, setCurPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [pwdMsg, setPwdMsg] = useState('');

  const showNotice = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2600);
  };

  const authHeaders = useCallback(
    () => ({
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    }),
    [token]
  );

  const handleLogout = useCallback(() => {
    sessionStorage.removeItem(TOKEN_KEY);
    setToken('');
    setAdmin(null);
  }, []);

  const loadAll = useCallback(async () => {
    if (!token) return;
    setLoadingData(true);
    try {
      const repParams = new URLSearchParams();
      if (reportTypeFilter !== 'all') repParams.set('type', reportTypeFilter);
      if (reportStatusFilter !== 'all') repParams.set('status', reportStatusFilter);
      if (reportSearch.trim()) repParams.set('search', reportSearch.trim());

      const subParams = new URLSearchParams();
      if (subStatusFilter !== 'all') subParams.set('status', subStatusFilter);
      if (subSearch.trim()) subParams.set('search', subSearch.trim());

      const visParams = new URLSearchParams();
      if (visitorDeviceFilter !== 'all') visParams.set('device', visitorDeviceFilter);
      if (visitorSearch.trim()) visParams.set('search', visitorSearch.trim());

      const [meRes, statsRes, analyticsRes, sysRes, repRes, subRes, visRes, annRes, auditRes] = await Promise.all([
        fetch(`${API_BASE}/api/admin/me`, { headers: authHeaders() }),
        fetch(`${API_BASE}/api/admin/stats`, { headers: authHeaders() }),
        fetch(`${API_BASE}/api/admin/analytics`, { headers: authHeaders() }),
        fetch(`${API_BASE}/api/admin/system`, { headers: authHeaders() }),
        fetch(`${API_BASE}/api/admin/reports?${repParams.toString()}`, { headers: authHeaders() }),
        fetch(`${API_BASE}/api/admin/subscribers?${subParams.toString()}`, { headers: authHeaders() }),
        fetch(`${API_BASE}/api/admin/visitors?${visParams.toString()}`, { headers: authHeaders() }),
        fetch(`${API_BASE}/api/admin/announcements`, { headers: authHeaders() }),
        fetch(`${API_BASE}/api/admin/audit-logs?limit=80`, { headers: authHeaders() }),
      ]);

      if (meRes.status === 401) {
        handleLogout();
        return;
      }

      const [meData, statsData, analyticsData, sysData, repData, subData, visData, annData, auditData] =
        await Promise.all([
          meRes.json(),
          statsRes.json(),
          analyticsRes.json(),
          sysRes.json(),
          repRes.json(),
          subRes.json(),
          visRes.json(),
          annRes.json(),
          auditRes.json(),
        ]);

      setAdmin(meData.admin || null);
      setStats(statsData);
      setAnalytics(analyticsData);
      setSystemStatus(sysData);
      setReports(repData.items || []);
      setSubscribers(subData.items || []);
      setVisitors(visData.items || []);
      setDailyVisits(visData.dailySummary || []);
      setUniqueIps(visData.uniqueIps ?? 0);
      setAnnouncements(annData.items || []);
      setAuditLogs(auditData.items || []);
    } catch {
      showNotice('Could not reach NestJS backend on port 8080.');
    } finally {
      setLoadingData(false);
    }
  }, [
    token,
    authHeaders,
    handleLogout,
    reportTypeFilter,
    reportStatusFilter,
    reportSearch,
    subStatusFilter,
    subSearch,
    visitorDeviceFilter,
    visitorSearch,
  ]);

  useEffect(() => {
    if (token) loadAll();
  }, [token, loadAll]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail.trim(), password: loginPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || data.error || `Login failed (HTTP ${res.status})`);
      sessionStorage.setItem(TOKEN_KEY, data.token);
      setToken(data.token);
      setAdmin(data.admin);
      setLoginPassword('');
    } catch (err) {
      setAuthError((err as Error).message || 'Login failed. Is NestJS + PostgreSQL running?');
    } finally {
      setAuthLoading(false);
    }
  };

  // Report actions
  const handleUpdateReport = async (id: string, patch: { status?: ReportRecord['status']; adminNote?: string }) => {
    const res = await fetch(`${API_BASE}/api/admin/reports/${id}`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      showNotice('Report updated');
      loadAll();
    }
  };

  const handleBulkReportStatus = async (status: ReportRecord['status']) => {
    const ids = Array.from(selectedReportIds);
    if (ids.length === 0) return;
    const res = await fetch(`${API_BASE}/api/admin/reports/bulk-status`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ ids, status }),
    });
    if (res.ok) {
      setSelectedReportIds(new Set());
      showNotice(`Updated ${ids.length} report(s) to ${status}`);
      loadAll();
    }
  };

  const handleDeleteReport = async (id: string) => {
    const res = await fetch(`${API_BASE}/api/admin/reports/${id}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    if (res.ok) {
      showNotice('Report deleted');
      loadAll();
    }
  };

  // Subscriber actions
  const handleManualAddSub = async (e: FormEvent) => {
    e.preventDefault();
    if (!newSubEmail.trim()) return;
    const res = await fetch(`${API_BASE}/api/admin/subscribers`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ email: newSubEmail.trim(), name: newSubName.trim() || undefined, source: 'admin' }),
    });
    if (res.ok) {
      const data = await res.json().catch(() => ({}));
      setNewSubEmail('');
      setNewSubName('');
      showNotice(data.welcomeEmailSent ? 'Subscriber added & thank-you email sent via ZeptoMail' : 'Subscriber added');
      loadAll();
    }
  };

  const handleSendTestEmail = async () => {
    if (!testEmailAddr.trim()) return;
    setSendingMail(true);
    try {
      const res = await fetch(`${API_BASE}/api/admin/mail/test`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ email: testEmailAddr.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      showNotice(data.sent ? `ZeptoMail test email sent to ${testEmailAddr}` : `Email failed: ${data.error || 'Check ZeptoMail config'}`);
      loadAll();
    } finally {
      setSendingMail(false);
    }
  };

  const handleBroadcastEmail = async (e: FormEvent) => {
    e.preventDefault();
    if (!mailSubject.trim() || !mailBody.trim()) return;
    setSendingMail(true);
    try {
      const res = await fetch(`${API_BASE}/api/admin/subscribers/broadcast`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ subject: mailSubject.trim(), message: mailBody.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setMailSubject('');
        setMailBody('');
        showNotice(`Broadcast finished: ${data.sentCount ?? 0} sent, ${data.failedCount ?? 0} failed`);
        loadAll();
      }
    } finally {
      setSendingMail(false);
    }
  };

  const handleToggleSub = async (sub: SubscriberRecord) => {
    const nextStatus = sub.status === 'active' ? 'unsubscribed' : 'active';
    const res = await fetch(`${API_BASE}/api/admin/subscribers/${sub.id}`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      showNotice(`Subscriber marked ${nextStatus}`);
      loadAll();
    }
  };

  const handleDeleteSub = async (id: string) => {
    const res = await fetch(`${API_BASE}/api/admin/subscribers/${id}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    if (res.ok) {
      showNotice('Subscriber deleted');
      loadAll();
    }
  };

  const downloadCsv = async (endpoint: string, filename: string) => {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return;
    const csv = await res.text();
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Visitor actions
  const handleDeleteVisitor = async (id: string) => {
    const res = await fetch(`${API_BASE}/api/admin/visitors/${id}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    if (res.ok) {
      showNotice('Visitor log removed');
      loadAll();
    }
  };

  const handlePurgeVisitors = async (days: number) => {
    const res = await fetch(`${API_BASE}/api/admin/visitors/purge?days=${days}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    if (res.ok) {
      const data = await res.json();
      showNotice(`Purged ${data.deleted ?? 0} visitor log(s)`);
      loadAll();
    }
  };

  // Announcement actions
  const handleCreateAnnouncement = async (e: FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annMessage.trim()) return;
    const res = await fetch(`${API_BASE}/api/admin/announcements`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        title: annTitle.trim(),
        message: annMessage.trim(),
        type: annType,
        linkUrl: annLinkUrl.trim() || undefined,
        linkLabel: annLinkLabel.trim() || undefined,
        active: true,
      }),
    });
    if (res.ok) {
      setAnnTitle('');
      setAnnMessage('');
      setAnnLinkUrl('');
      setAnnLinkLabel('');
      showNotice('Announcement published');
      loadAll();
    }
  };

  const handleToggleAnnouncement = async (ann: AnnouncementRecord) => {
    const res = await fetch(`${API_BASE}/api/admin/announcements/${ann.id}`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ active: !ann.active }),
    });
    if (res.ok) {
      showNotice(ann.active ? 'Announcement paused' : 'Announcement activated');
      loadAll();
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    const res = await fetch(`${API_BASE}/api/admin/announcements/${id}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    if (res.ok) {
      showNotice('Announcement deleted');
      loadAll();
    }
  };

  // Password change
  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPwdMsg('');
    const res = await fetch(`${API_BASE}/api/admin/change-password`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ currentPassword: curPwd, newPassword: newPwd }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setPwdMsg('Password updated successfully.');
      setCurPwd('');
      setNewPwd('');
      loadAll();
    } else {
      setPwdMsg(data.message || 'Failed to update password.');
    }
  };

  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-zinc-950 p-4">
        <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-zinc-800 dark:bg-zinc-900">
          <div className="mb-5 flex items-center justify-between">
            <BrandLogo className="h-7 w-auto" />
            <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 font-mono text-[10px] font-bold text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/50 dark:text-blue-300">
              ADMIN
            </span>
          </div>

          <h1 className="text-base font-bold text-slate-950 dark:text-white">Admin Panel Sign In</h1>
          <p className="mt-1 text-xs font-medium text-slate-500 dark:text-zinc-400">
            Manage bug reports, user feedback, subscribers, visitors, and site banners.
          </p>

          <form onSubmit={handleLogin} className="mt-5 space-y-3.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-zinc-300 mb-1">Admin Email</label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                className="w-full h-10 rounded-lg border border-slate-300 bg-slate-50 px-3 text-xs font-semibold text-slate-950 dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-zinc-300 mb-1">Password</label>
              <input
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-10 rounded-lg border border-slate-300 bg-slate-50 px-3 text-xs font-semibold text-slate-950 dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
              />
            </div>

            {authError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300">
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full h-10 rounded-lg bg-linear-to-r from-blue-600 to-cyan-600 text-xs font-bold text-white shadow-xs hover:from-blue-700 hover:to-cyan-700 disabled:opacity-50"
            >
              {authLoading ? 'Signing in...' : 'Sign In to Admin Panel'}
            </button>
          </form>

          <div className="mt-4 flex items-center justify-between text-[11px] text-slate-500 dark:text-zinc-400">
            <Link href="/" className="font-semibold hover:text-blue-600 dark:hover:text-blue-400">
              ← Back to Homepage
            </Link>
            <span className="font-mono">NestJS · PostgreSQL</span>
          </div>
        </div>
      </div>
    );
  }

  const maxDaily = Math.max(1, ...(analytics?.dailyTrend || []).map((d) => d.visits));

  return (
    <div className="min-h-screen w-full bg-slate-50 text-slate-900 dark:bg-zinc-950 dark:text-zinc-100">
      {/* Top Bar — Full Homepage Width (max-w-400) */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-xl dark:border-zinc-800 dark:bg-zinc-950/90">
        <div className="mx-auto flex h-14 w-full max-w-400 items-center justify-between gap-3 px-3 sm:px-6 lg:px-8 xl:px-10">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center">
              <BrandLogo className="h-7 w-auto" />
            </Link>
            <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 font-mono text-[10px] font-bold text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/50 dark:text-blue-300">
              ADMIN PANEL
            </span>
            {systemStatus && (
              <span className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                PG: {systemStatus.database.name}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs">
            <Link
              href="/"
              className="hidden sm:inline-flex h-8 items-center rounded-lg border border-slate-200 bg-white px-2.5 font-bold text-slate-700 hover:bg-slate-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
            >
              Homepage
            </Link>
            <span className="hidden lg:inline font-mono text-slate-500 dark:text-zinc-400">
              {admin?.email || loginEmail}
            </span>
            <button
              type="button"
              onClick={loadAll}
              className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 font-bold text-slate-700 hover:bg-slate-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
            >
              {loadingData ? 'Refreshing...' : 'Refresh'}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="h-8 rounded-lg border border-rose-200 bg-rose-50 px-2.5 font-bold text-rose-700 hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {/* Main Content — Full Homepage Width (max-w-400) */}
      <main className="mx-auto w-full max-w-400 px-3 py-6 sm:px-6 lg:px-8 xl:px-10 space-y-6">
        {toast && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
            {toast}
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
          <div className="rounded-xl border border-rose-200/80 bg-rose-50/50 p-4 dark:border-rose-900/50 dark:bg-rose-950/20">
            <div className="text-[11px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-400">Open Bugs</div>
            <div className="mt-1 font-mono text-2xl font-extrabold text-slate-950 dark:text-white">
              {stats?.bugs.open ?? 0}{' '}
              <span className="text-xs font-semibold text-slate-500">/ {stats?.bugs.total ?? 0}</span>
            </div>
          </div>
          <div className="rounded-xl border border-blue-200/80 bg-blue-50/50 p-4 dark:border-blue-900/50 dark:bg-blue-950/20">
            <div className="text-[11px] font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">Feedback</div>
            <div className="mt-1 font-mono text-2xl font-extrabold text-slate-950 dark:text-white">
              {stats?.feedback.total ?? 0}{' '}
              <span className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                {stats?.feedback.avgRating ? `★ ${stats.feedback.avgRating}` : '—'}
              </span>
            </div>
          </div>
          <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/20">
            <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">Active Subscribers</div>
            <div className="mt-1 font-mono text-2xl font-extrabold text-slate-950 dark:text-white">
              {stats?.subscribers.active ?? 0}{' '}
              <span className="text-xs font-semibold text-slate-500">/ {stats?.subscribers.total ?? 0}</span>
            </div>
          </div>
          <div className="rounded-xl border border-violet-200/80 bg-violet-50/50 p-4 dark:border-violet-900/50 dark:bg-violet-950/20">
            <div className="text-[11px] font-bold uppercase tracking-wider text-violet-700 dark:text-violet-400">Total Visits</div>
            <div className="mt-1 font-mono text-2xl font-extrabold text-slate-950 dark:text-white">
              {stats?.visits.total ?? 0}{' '}
              <span className="text-xs font-semibold text-slate-500">({stats?.visits.today ?? 0} today)</span>
            </div>
          </div>
          <div className="rounded-xl border border-cyan-200/80 bg-cyan-50/50 p-4 dark:border-cyan-900/50 dark:bg-cyan-950/20 col-span-2 md:col-span-1">
            <div className="text-[11px] font-bold uppercase tracking-wider text-cyan-700 dark:text-cyan-400">Unique IPs</div>
            <div className="mt-1 font-mono text-2xl font-extrabold text-slate-950 dark:text-white">
              {uniqueIps}{' '}
              <span className="text-xs font-semibold text-slate-500">
                · {announcements.filter((a) => a.active).length} banner(s)
              </span>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-zinc-800 dark:bg-zinc-900">
            {(
              [
                ['overview', 'Overview & Analytics'],
                ['reports', `Bugs & Feedback (${reports.length})`],
                ['subscribers', `Subscribers (${subscribers.length})`],
                ['visitors', `Visitors (${visitors.length})`],
                ['announcements', `Announcements (${announcements.length})`],
                ['audit', `Audit & Security (${auditLogs.length})`],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors ${
                  activeTab === id
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-zinc-950'
                    : 'text-slate-600 hover:text-slate-950 dark:text-zinc-400 dark:hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activeTab === 'subscribers' && (
              <button
                type="button"
                onClick={() =>
                  downloadCsv(
                    '/api/admin/subscribers/export',
                    `paymentstools-subscribers-${new Date().toISOString().slice(0, 10)}.csv`
                  )
                }
                className="h-9 rounded-lg bg-emerald-600 px-3.5 text-xs font-bold text-white hover:bg-emerald-700"
              >
                Export Subscribers CSV
              </button>
            )}
            {activeTab === 'visitors' && (
              <>
                <button
                  type="button"
                  onClick={() => handlePurgeVisitors(30)}
                  className="h-9 rounded-lg border border-amber-300 bg-amber-50 px-3 text-xs font-bold text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                >
                  Purge &gt;30 Days
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadCsv(
                      '/api/admin/visitors/export',
                      `paymentstools-visitors-${new Date().toISOString().slice(0, 10)}.csv`
                    )
                  }
                  className="h-9 rounded-lg bg-violet-600 px-3.5 text-xs font-bold text-white hover:bg-violet-700"
                >
                  Export Visitors CSV
                </button>
              </>
            )}
          </div>
        </div>

        {/* TAB 1: OVERVIEW & ANALYTICS */}
        {activeTab === 'overview' && (
          <div className="space-y-5">
            {/* 14-day Daily Bar Chart */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-slate-950 dark:text-white">Daily Traffic Trend (Last 14 Days)</h2>
                  <p className="text-xs text-slate-500 dark:text-zinc-400">Live PostgreSQL `daily_visits` aggregation</p>
                </div>
              </div>
              {analytics?.dailyTrend && analytics.dailyTrend.length > 0 ? (
                <div className="flex items-end gap-2 h-36 pt-4 overflow-x-auto">
                  {analytics.dailyTrend.map((d) => {
                    const pct = Math.max(8, Math.round((d.visits / maxDaily) * 100));
                    return (
                      <div key={d.day} className="flex flex-1 min-w-11 flex-col items-center gap-1.5">
                        <span className="font-mono text-[10px] font-bold text-slate-700 dark:text-zinc-300">
                          {d.visits}
                        </span>
                        <div className="w-full max-w-9 rounded-t-md bg-linear-to-t from-blue-600 to-cyan-400 transition-all" style={{ height: `${pct}%` }} />
                        <span className="font-mono text-[10px] text-slate-500 dark:text-zinc-400">
                          {d.day.slice(5)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-slate-500 dark:text-zinc-400">No traffic trend data yet.</p>
              )}
            </div>

            {/* Breakdown Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
              {(
                [
                  { title: 'Top Visited Pages', rows: analytics?.topPaths || [], badge: 'bg-blue-500' },
                  { title: 'Devices', rows: analytics?.devices || [], badge: 'bg-emerald-500' },
                  { title: 'Browsers', rows: analytics?.browsers || [], badge: 'bg-violet-500' },
                  { title: 'Operating Systems', rows: analytics?.os || [], badge: 'bg-cyan-500' },
                ] as const
              ).map((card) => {
                const maxVal = Math.max(1, ...card.rows.map((r) => r.count));
                return (
                  <div
                    key={card.title}
                    className="rounded-xl border border-slate-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 space-y-3"
                  >
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-zinc-300">
                      {card.title}
                    </h3>
                    {card.rows.length === 0 ? (
                      <p className="text-xs text-slate-400">No data yet</p>
                    ) : (
                      <div className="space-y-2">
                        {card.rows.map((r) => (
                          <div key={r.label} className="space-y-1">
                            <div className="flex justify-between text-xs gap-2">
                              <span className="font-mono truncate text-slate-800 dark:text-zinc-200">{r.label}</span>
                              <span className="font-mono font-bold text-slate-950 dark:text-white">{r.count}</span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-zinc-800 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${card.badge}`}
                                style={{ width: `${Math.max(6, Math.round((r.count / maxVal) * 100))}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* System & PostgreSQL Telemetry */}
            {systemStatus && (
              <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-zinc-300 mb-3">
                  NestJS Backend &amp; PostgreSQL Telemetry
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-6 gap-3 text-xs">
                  <div className="rounded-lg bg-slate-50 p-3 dark:bg-zinc-950">
                    <div className="text-[10px] font-bold uppercase text-slate-500">Database</div>
                    <div className="mt-0.5 font-mono font-bold">{systemStatus.database.name}</div>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3 dark:bg-zinc-950">
                    <div className="text-[10px] font-bold uppercase text-slate-500">Engine</div>
                    <div className="mt-0.5 font-mono font-bold truncate">{systemStatus.database.version}</div>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3 dark:bg-zinc-950">
                    <div className="text-[10px] font-bold uppercase text-slate-500">Node Runtime</div>
                    <div className="mt-0.5 font-mono font-bold">{systemStatus.nodeVersion}</div>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3 dark:bg-zinc-950">
                    <div className="text-[10px] font-bold uppercase text-slate-500">API Uptime</div>
                    <div className="mt-0.5 font-mono font-bold">{formatUptime(systemStatus.uptimeSeconds)}</div>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3 dark:bg-zinc-950">
                    <div className="text-[10px] font-bold uppercase text-slate-500">Memory (RSS / Heap)</div>
                    <div className="mt-0.5 font-mono font-bold">
                      {systemStatus.memoryMb.rss}MB / {systemStatus.memoryMb.heapUsed}MB
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3 dark:bg-zinc-950">
                    <div className="text-[10px] font-bold uppercase text-slate-500">Total DB Rows</div>
                    <div className="mt-0.5 font-mono font-bold">
                      {systemStatus.database.tables.reports +
                        systemStatus.database.tables.subscribers +
                        systemStatus.database.tables.visitorLogs +
                        systemStatus.database.tables.announcements}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: REPORTS */}
        {activeTab === 'reports' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <input
                type="text"
                value={reportSearch}
                onChange={(e) => setReportSearch(e.target.value)}
                placeholder="Search title, details, tool, or email..."
                className="h-9 flex-1 min-w-55 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium dark:border-zinc-700 dark:bg-zinc-900"
              />
              <select
                value={reportTypeFilter}
                onChange={(e) => setReportTypeFilter(e.target.value)}
                className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold dark:border-zinc-700 dark:bg-zinc-900"
              >
                <option value="all">All Types</option>
                <option value="bug">Bug Reports</option>
                <option value="feedback">Feedback</option>
              </select>
              <select
                value={reportStatusFilter}
                onChange={(e) => setReportStatusFilter(e.target.value)}
                className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold dark:border-zinc-700 dark:bg-zinc-900"
              >
                <option value="all">All Statuses</option>
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>
            </div>

            {selectedReportIds.size > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50/80 px-4 py-2.5 text-xs dark:border-blue-900/60 dark:bg-blue-950/30">
                <span className="font-bold text-blue-900 dark:text-blue-200">
                  {selectedReportIds.size} selected
                </span>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleBulkReportStatus('in_progress')}
                    className="rounded-lg bg-amber-600 px-3 py-1 font-bold text-white hover:bg-amber-700"
                  >
                    Mark In Progress
                  </button>
                  <button
                    type="button"
                    onClick={() => handleBulkReportStatus('resolved')}
                    className="rounded-lg bg-emerald-600 px-3 py-1 font-bold text-white hover:bg-emerald-700"
                  >
                    Mark Resolved
                  </button>
                  <button
                    type="button"
                    onClick={() => handleBulkReportStatus('closed')}
                    className="rounded-lg bg-slate-800 px-3 py-1 font-bold text-white hover:bg-slate-900"
                  >
                    Close Selected
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedReportIds(new Set())}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-bold text-slate-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                  >
                    Clear
                  </button>
                </div>
              </div>
            )}

            {reports.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-xs font-semibold text-slate-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                No bug reports or feedback match the current filter.
              </div>
            ) : (
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-3.5">
                {reports.map((r) => {
                  const checked = selectedReportIds.has(r.id);
                  return (
                    <div
                      key={r.id}
                      className={`rounded-xl border bg-white p-4 shadow-2xs dark:bg-zinc-900 space-y-3 ${
                        checked
                          ? 'border-blue-500 ring-1 ring-blue-500/30'
                          : 'border-slate-200 dark:border-zinc-800'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5 min-w-0 flex-1">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setSelectedReportIds((prev) => {
                                const next = new Set(prev);
                                if (next.has(r.id)) next.delete(r.id);
                                else next.add(r.id);
                                return next;
                              })
                            }
                            className="mt-1 h-4 w-4 rounded border-slate-300"
                          />
                          <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                  r.type === 'bug'
                                    ? 'bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-300'
                                    : 'bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300'
                                }`}
                              >
                                {r.type}
                              </span>
                              {r.type === 'bug' && (
                                <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${SEVERITY_CLASS[r.severity]}`}>
                                  {r.severity}
                                </span>
                              )}
                              {r.rating ? (
                                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                                  ★ {r.rating}/5
                                </span>
                              ) : null}
                              {r.toolId && (
                                <span className="rounded-full border border-slate-200 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-600 dark:border-zinc-700 dark:text-zinc-300">
                                  {r.toolId}
                                </span>
                              )}
                              <span className="rounded-full border border-slate-200 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-slate-500 dark:border-zinc-700 dark:text-zinc-400">
                                {r.platform}
                              </span>
                            </div>
                            <h3 className="text-sm font-bold text-slate-950 dark:text-white">{r.title}</h3>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <select
                            value={r.status}
                            onChange={(e) =>
                              handleUpdateReport(r.id, { status: e.target.value as ReportRecord['status'] })
                            }
                            className="h-8 rounded-lg border border-slate-300 bg-slate-50 px-2 text-xs font-bold dark:border-zinc-700 dark:bg-zinc-950"
                          >
                            <option value="open">Open</option>
                            <option value="in_progress">In Progress</option>
                            <option value="resolved">Resolved</option>
                            <option value="closed">Closed</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => handleDeleteReport(r.id)}
                            className="h-8 rounded-lg border border-rose-200 px-2.5 text-xs font-bold text-rose-600 hover:bg-rose-50 dark:border-rose-900/50 dark:text-rose-400 dark:hover:bg-rose-950/30"
                          >
                            Delete
                          </button>
                        </div>
                      </div>

                      <p className="whitespace-pre-wrap text-xs leading-relaxed text-slate-700 dark:text-zinc-300">
                        {r.description}
                      </p>

                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px] text-slate-500 dark:border-zinc-800 dark:text-zinc-400">
                        <span>
                          From: <strong className="text-slate-800 dark:text-zinc-200">{r.name || 'Anonymous'}</strong>
                          {r.email ? ` (${r.email})` : ''} · {new Date(r.createdAt).toLocaleString()}
                        </span>
                      </div>

                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={noteDrafts[r.id] ?? r.adminNote ?? ''}
                          onChange={(e) => setNoteDrafts((prev) => ({ ...prev, [r.id]: e.target.value }))}
                          placeholder="Add internal admin note..."
                          className="h-8 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs dark:border-zinc-800 dark:bg-zinc-950"
                        />
                        <button
                          type="button"
                          onClick={() => handleUpdateReport(r.id, { adminNote: noteDrafts[r.id] ?? r.adminNote ?? '' })}
                          className="h-8 rounded-lg bg-slate-900 px-3 text-xs font-bold text-white hover:bg-slate-800 dark:bg-white dark:text-zinc-950"
                        >
                          Save Note
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: SUBSCRIBERS */}
        {activeTab === 'subscribers' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              {/* Manual Add + Test ZeptoMail */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 space-y-3">
                <form onSubmit={handleManualAddSub} className="space-y-2">
                  <div className="text-xs font-bold text-slate-900 dark:text-white">Add Subscriber (Sends ZeptoMail Welcome Email)</div>
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="email"
                      required
                      value={newSubEmail}
                      onChange={(e) => setNewSubEmail(e.target.value)}
                      placeholder="email@company.com"
                      className="h-9 flex-1 min-w-45 rounded-lg border border-slate-300 bg-slate-50 px-3 text-xs dark:border-zinc-700 dark:bg-zinc-950"
                    />
                    <input
                      type="text"
                      value={newSubName}
                      onChange={(e) => setNewSubName(e.target.value)}
                      placeholder="Name (optional)"
                      className="h-9 w-36 rounded-lg border border-slate-300 bg-slate-50 px-3 text-xs dark:border-zinc-700 dark:bg-zinc-950"
                    />
                    <button
                      type="submit"
                      className="h-9 rounded-lg bg-blue-600 px-3.5 text-xs font-bold text-white hover:bg-blue-700"
                    >
                      + Add
                    </button>
                  </div>
                </form>

                <div className="border-t border-slate-100 pt-3 dark:border-zinc-800">
                  <div className="text-xs font-bold text-slate-700 dark:text-zinc-300 mb-2">Test ZeptoMail Delivery</div>
                  <div className="flex gap-2">
                    <input
                      type="email"
                      value={testEmailAddr}
                      onChange={(e) => setTestEmailAddr(e.target.value)}
                      placeholder="recipient@domain.com"
                      className="h-9 flex-1 rounded-lg border border-slate-300 bg-slate-50 px-3 text-xs dark:border-zinc-700 dark:bg-zinc-950"
                    />
                    <button
                      type="button"
                      disabled={sendingMail}
                      onClick={handleSendTestEmail}
                      className="h-9 rounded-lg border border-blue-200 bg-blue-50 px-3.5 text-xs font-bold text-blue-700 hover:bg-blue-100 disabled:opacity-50 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-300"
                    >
                      {sendingMail ? 'Sending...' : 'Send Test'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Broadcast Newsletter */}
              <form
                onSubmit={handleBroadcastEmail}
                className="rounded-xl border border-slate-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900 dark:text-white">Broadcast Email to Active Subscribers</span>
                  <span className="font-mono text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                    ZeptoMail · {stats?.subscribers.active ?? 0} active
                  </span>
                </div>
                <input
                  type="text"
                  required
                  value={mailSubject}
                  onChange={(e) => setMailSubject(e.target.value)}
                  placeholder="Subject (e.g., Payment Workbench v1.1 — 3DS 2.x & EMV Scripts)"
                  className="w-full h-9 rounded-lg border border-slate-300 bg-slate-50 px-3 text-xs dark:border-zinc-700 dark:bg-zinc-950"
                />
                <textarea
                  required
                  rows={2}
                  value={mailBody}
                  onChange={(e) => setMailBody(e.target.value)}
                  placeholder="Write your release update message..."
                  className="w-full rounded-lg border border-slate-300 bg-slate-50 p-2.5 text-xs dark:border-zinc-700 dark:bg-zinc-950"
                />
                <button
                  type="submit"
                  disabled={sendingMail}
                  className="h-9 rounded-lg bg-slate-900 px-4 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-white dark:text-zinc-950"
                >
                  {sendingMail ? 'Broadcasting...' : 'Send Broadcast via ZeptoMail'}
                </button>
              </form>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <input
                type="text"
                value={subSearch}
                onChange={(e) => setSubSearch(e.target.value)}
                placeholder="Search subscriber email or name..."
                className="h-9 flex-1 min-w-55 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium dark:border-zinc-700 dark:bg-zinc-900"
              />
              <select
                value={subStatusFilter}
                onChange={(e) => setSubStatusFilter(e.target.value)}
                className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold dark:border-zinc-700 dark:bg-zinc-900"
              >
                <option value="all">All Statuses</option>
                <option value="active">Active</option>
                <option value="unsubscribed">Unsubscribed</option>
              </select>
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
                    <tr>
                      <th className="px-4 py-2.5 font-bold">Email</th>
                      <th className="px-4 py-2.5 font-bold">Name</th>
                      <th className="px-4 py-2.5 font-bold">Source</th>
                      <th className="px-4 py-2.5 font-bold">Status</th>
                      <th className="px-4 py-2.5 font-bold">Subscribed</th>
                      <th className="px-4 py-2.5 text-right font-bold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                    {subscribers.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center font-semibold text-slate-500 dark:text-zinc-400">
                          No subscribers yet.
                        </td>
                      </tr>
                    ) : (
                      subscribers.map((s) => (
                        <tr key={s.id} className="hover:bg-slate-50/70 dark:hover:bg-zinc-800/40">
                          <td className="px-4 py-2.5 font-mono font-bold text-slate-950 dark:text-white">{s.email}</td>
                          <td className="px-4 py-2.5 text-slate-700 dark:text-zinc-300">{s.name || '—'}</td>
                          <td className="px-4 py-2.5 font-mono uppercase text-[11px] text-slate-500">{s.source}</td>
                          <td className="px-4 py-2.5">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                s.status === 'active'
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
                                  : 'bg-slate-200 text-slate-700 dark:bg-zinc-800 dark:text-zinc-400'
                              }`}
                            >
                              {s.status}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 font-mono text-[11px] text-slate-500">
                            {new Date(s.createdAt).toLocaleDateString()}
                          </td>
                          <td className="px-4 py-2.5 text-right space-x-2">
                            <button
                              type="button"
                              onClick={() => handleToggleSub(s)}
                              className="rounded border border-slate-200 px-2 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
                            >
                              {s.status === 'active' ? 'Unsubscribe' : 'Reactivate'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteSub(s.id)}
                              className="rounded border border-rose-200 px-2 py-1 text-[11px] font-bold text-rose-600 hover:bg-rose-50 dark:border-rose-900/50 dark:text-rose-400"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: VISITORS */}
        {activeTab === 'visitors' && (
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <div className="text-xs font-bold text-slate-900 dark:text-white">Daily Visit Activity (Last 14 Days)</div>
                <div className="flex items-center gap-3 font-mono text-xs text-slate-600 dark:text-zinc-300">
                  <span>Unique IPs: <strong className="text-violet-600 dark:text-violet-400">{uniqueIps}</strong></span>
                  <span>Logged Visits: <strong className="text-slate-950 dark:text-white">{visitors.length}</strong></span>
                </div>
              </div>
              {dailyVisits.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {dailyVisits.map((d) => (
                    <div
                      key={d.day}
                      className="rounded-lg border border-violet-200/70 bg-violet-50/60 px-2.5 py-1 font-mono text-[11px] dark:border-violet-900/50 dark:bg-violet-950/30"
                    >
                      <span className="text-slate-500 dark:text-zinc-400">{d.day}:</span>{' '}
                      <strong className="text-violet-700 dark:text-violet-300">{d.visits}</strong>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 dark:text-zinc-400">No daily visit data recorded yet.</p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <input
                type="text"
                value={visitorSearch}
                onChange={(e) => setVisitorSearch(e.target.value)}
                placeholder="Search IP, path, browser, OS, or referrer..."
                className="h-9 flex-1 min-w-55 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium dark:border-zinc-700 dark:bg-zinc-900"
              />
              <select
                value={visitorDeviceFilter}
                onChange={(e) => setVisitorDeviceFilter(e.target.value)}
                className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold dark:border-zinc-700 dark:bg-zinc-900"
              >
                <option value="all">All Devices</option>
                <option value="Desktop">Desktop</option>
                <option value="Mobile">Mobile</option>
                <option value="Tablet">Tablet</option>
                <option value="Bot">Bot</option>
              </select>
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
                    <tr>
                      <th className="px-4 py-2.5 font-bold">Visited At</th>
                      <th className="px-4 py-2.5 font-bold">IP Address</th>
                      <th className="px-4 py-2.5 font-bold">Page / Path</th>
                      <th className="px-4 py-2.5 font-bold">Device &amp; OS</th>
                      <th className="px-4 py-2.5 font-bold">Browser</th>
                      <th className="px-4 py-2.5 font-bold">Referrer</th>
                      <th className="px-4 py-2.5 text-right font-bold">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                    {visitors.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-4 py-8 text-center font-semibold text-slate-500 dark:text-zinc-400">
                          No visitor logs recorded yet.
                        </td>
                      </tr>
                    ) : (
                      visitors.map((v) => (
                        <tr key={v.id} className="hover:bg-slate-50/70 dark:hover:bg-zinc-800/40">
                          <td className="px-4 py-2.5 font-mono text-[11px] text-slate-600 dark:text-zinc-300 whitespace-nowrap">
                            {new Date(v.visitedAt).toLocaleString()}
                          </td>
                          <td className="px-4 py-2.5 font-mono font-bold text-slate-950 dark:text-white whitespace-nowrap">
                            {v.ip}
                          </td>
                          <td className="px-4 py-2.5 font-mono text-blue-700 dark:text-blue-400 max-w-55 truncate">
                            {v.path}
                          </td>
                          <td className="px-4 py-2.5 whitespace-nowrap">
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700 dark:bg-zinc-800 dark:text-zinc-300">
                              {v.device} · {v.os}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 text-slate-700 dark:text-zinc-300 whitespace-nowrap">{v.browser}</td>
                          <td className="px-4 py-2.5 font-mono text-[11px] text-slate-500 max-w-55 truncate">
                            {v.referrer || 'Direct'}
                          </td>
                          <td className="px-4 py-2.5 text-right">
                            <button
                              type="button"
                              onClick={() => handleDeleteVisitor(v.id)}
                              className="rounded border border-rose-200 px-2 py-1 text-[11px] font-bold text-rose-600 hover:bg-rose-50 dark:border-rose-900/50 dark:text-rose-400"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: ANNOUNCEMENTS */}
        {activeTab === 'announcements' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <form
              onSubmit={handleCreateAnnouncement}
              className="rounded-xl border border-slate-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900 space-y-3"
            >
              <h2 className="text-sm font-bold text-slate-950 dark:text-white">Publish Live Site Banner</h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                Active banners appear at the top of the Homepage automatically.
              </p>
              <div>
                <label className="block text-[11px] font-bold mb-1">Banner Type</label>
                <select
                  value={annType}
                  onChange={(e) => setAnnType(e.target.value as AnnouncementRecord['type'])}
                  className="w-full h-9 rounded-lg border border-slate-300 bg-slate-50 px-2.5 text-xs font-semibold dark:border-zinc-700 dark:bg-zinc-950"
                >
                  <option value="info">Info (Blue)</option>
                  <option value="success">Release / Success (Green)</option>
                  <option value="warning">Notice / Warning (Amber)</option>
                  <option value="maintenance">Maintenance (Rose)</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold mb-1">Title *</label>
                <input
                  type="text"
                  required
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                  placeholder="e.g., New 3DS 2.x & EMV UDK Tools Live!"
                  className="w-full h-9 rounded-lg border border-slate-300 bg-slate-50 px-3 text-xs dark:border-zinc-700 dark:bg-zinc-950"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold mb-1">Message *</label>
                <textarea
                  required
                  rows={3}
                  value={annMessage}
                  onChange={(e) => setAnnMessage(e.target.value)}
                  placeholder="Short announcement copy shown to visitors..."
                  className="w-full rounded-lg border border-slate-300 bg-slate-50 p-2.5 text-xs dark:border-zinc-700 dark:bg-zinc-950"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={annLinkLabel}
                  onChange={(e) => setAnnLinkLabel(e.target.value)}
                  placeholder="Link label (optional)"
                  className="h-9 rounded-lg border border-slate-300 bg-slate-50 px-2.5 text-xs dark:border-zinc-700 dark:bg-zinc-950"
                />
                <input
                  type="url"
                  value={annLinkUrl}
                  onChange={(e) => setAnnLinkUrl(e.target.value)}
                  placeholder="https://... (optional)"
                  className="h-9 rounded-lg border border-slate-300 bg-slate-50 px-2.5 text-xs dark:border-zinc-700 dark:bg-zinc-950"
                />
              </div>
              <button
                type="submit"
                className="w-full h-9 rounded-lg bg-blue-600 text-xs font-bold text-white hover:bg-blue-700"
              >
                Publish Announcement
              </button>
            </form>

            <div className="lg:col-span-2 space-y-3">
              {announcements.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-xs font-semibold text-slate-500 dark:border-zinc-800 dark:bg-zinc-900">
                  No announcements created yet.
                </div>
              ) : (
                announcements.map((a) => (
                  <div
                    key={a.id}
                    className="rounded-xl border border-slate-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 flex flex-wrap items-start justify-between gap-3"
                  >
                    <div className="space-y-1 flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                            a.active
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
                              : 'bg-slate-200 text-slate-600 dark:bg-zinc-800 dark:text-zinc-400'
                          }`}
                        >
                          {a.active ? 'Live' : 'Paused'}
                        </span>
                        <span className="rounded-full border border-slate-200 px-2 py-0.5 font-mono text-[10px] uppercase text-slate-500 dark:border-zinc-700">
                          {a.type}
                        </span>
                        <span className="font-mono text-[11px] text-slate-400">
                          {new Date(a.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-slate-950 dark:text-white">{a.title}</h3>
                      <p className="text-xs text-slate-600 dark:text-zinc-300">{a.message}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleToggleAnnouncement(a)}
                        className="h-8 rounded-lg border border-slate-200 px-3 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:text-zinc-200"
                      >
                        {a.active ? 'Pause' : 'Activate'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteAnnouncement(a.id)}
                        className="h-8 rounded-lg border border-rose-200 px-3 text-xs font-bold text-rose-600 hover:bg-rose-50 dark:border-rose-900/50 dark:text-rose-400"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 6: AUDIT LOG & SECURITY */}
        {activeTab === 'audit' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900 h-fit">
              <h2 className="text-sm font-bold text-slate-950 dark:text-white">Change Admin Password</h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">
                Updates the scrypt-hashed password in PostgreSQL for {admin?.email}.
              </p>
              <form onSubmit={handleChangePassword} className="mt-4 space-y-3">
                <div>
                  <label className="block text-[11px] font-bold mb-1">Current Password</label>
                  <input
                    type="password"
                    required
                    value={curPwd}
                    onChange={(e) => setCurPwd(e.target.value)}
                    className="w-full h-9 rounded-lg border border-slate-300 bg-slate-50 px-3 text-xs dark:border-zinc-700 dark:bg-zinc-950"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold mb-1">New Password (min 6 chars)</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPwd}
                    onChange={(e) => setNewPwd(e.target.value)}
                    className="w-full h-9 rounded-lg border border-slate-300 bg-slate-50 px-3 text-xs dark:border-zinc-700 dark:bg-zinc-950"
                  />
                </div>
                {pwdMsg && <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">{pwdMsg}</p>}
                <button
                  type="submit"
                  className="h-9 rounded-lg bg-blue-600 px-4 text-xs font-bold text-white hover:bg-blue-700"
                >
                  Update Password
                </button>
              </form>
            </div>

            <div className="lg:col-span-2 overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
              <div className="border-b border-slate-200 bg-slate-50 px-4 py-3 text-xs font-bold text-slate-800 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200">
                Admin Activity Audit Log ({auditLogs.length})
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50/70 text-[11px] uppercase text-slate-500 dark:border-zinc-800 dark:bg-zinc-950/50 dark:text-zinc-400">
                    <tr>
                      <th className="px-4 py-2 font-bold">Time</th>
                      <th className="px-4 py-2 font-bold">Admin</th>
                      <th className="px-4 py-2 font-bold">Action</th>
                      <th className="px-4 py-2 font-bold">Target</th>
                      <th className="px-4 py-2 font-bold">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                    {auditLogs.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                          No admin actions recorded yet.
                        </td>
                      </tr>
                    ) : (
                      auditLogs.map((a) => (
                        <tr key={a.id} className="hover:bg-slate-50/70 dark:hover:bg-zinc-800/40">
                          <td className="px-4 py-2 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                            {new Date(a.createdAt).toLocaleString()}
                          </td>
                          <td className="px-4 py-2 font-mono text-[11px]">{a.adminEmail}</td>
                          <td className="px-4 py-2">
                            <span className="rounded bg-blue-50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
                              {a.action}
                            </span>
                          </td>
                          <td className="px-4 py-2 font-medium text-slate-800 dark:text-zinc-200">{a.target || '—'}</td>
                          <td className="px-4 py-2 font-mono text-[11px] text-slate-500">{a.details || '—'}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default AdminPanel;
