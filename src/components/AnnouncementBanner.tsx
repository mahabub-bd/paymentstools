import { useEffect, useState } from 'react';
import { API_BASE_URL as API_BASE } from '../utils/apiBase';

interface ActiveAnnouncement {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'success' | 'maintenance';
  linkUrl: string | null;
  linkLabel: string | null;
}

const STYLE_MAP: Record<string, string> = {
  info: 'border-blue-200 bg-blue-50/90 text-blue-900 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-200',
  success: 'border-emerald-200 bg-emerald-50/90 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200',
  warning: 'border-amber-200 bg-amber-50/90 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200',
  maintenance: 'border-rose-200 bg-rose-50/90 text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200',
};

export const AnnouncementBanner = () => {
  const [items, setItems] = useState<ActiveAnnouncement[]>([]);
  const [dismissed, setDismissed] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    let mounted = true;
    fetch(`${API_BASE}/api/announcements/active`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (mounted && data?.items?.length) setItems(data.items);
      })
      .catch(() => {
        // Silently ignore if backend is offline
      });
    return () => {
      mounted = false;
    };
  }, []);

  const visible = items.filter((i) => !dismissed.has(i.id));
  if (visible.length === 0) return null;

  return (
    <div className="space-y-1">
      {visible.map((ann) => (
        <div key={ann.id} className={`border-b ${STYLE_MAP[ann.type] || STYLE_MAP.info}`}>
          <div className="mx-auto flex w-full max-w-400 items-center justify-between gap-3 px-3 py-2 text-xs sm:px-6 lg:px-8 xl:px-10">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <span className="font-bold">{ann.title}</span>
              <span className="opacity-90">{ann.message}</span>
              {ann.linkUrl && (
                <a
                  href={ann.linkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold underline underline-offset-2"
                >
                  {ann.linkLabel || 'Learn more →'}
                </a>
              )}
            </div>
            <button
              type="button"
              onClick={() => setDismissed((prev) => new Set(prev).add(ann.id))}
              className="shrink-0 rounded px-1.5 py-0.5 text-xs font-bold opacity-70 hover:opacity-100"
              aria-label="Dismiss announcement"
            >
              ✕
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};
