import { useState } from 'react';
import { getToolTheory } from '../data/toolTheory';

interface ToolTheoryCardProps {
  toolId: string;
  toolLabel?: string;
  category?: string;
}

export const ToolTheoryCard = ({ toolId, toolLabel, category }: ToolTheoryCardProps) => {
  const [expanded, setExpanded] = useState(true);
  const theory = getToolTheory(toolId, category);
  if (!theory) return null;

  return (
    <section className="mt-4 w-full bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl overflow-hidden shadow-2xs">
      <div className="px-4 py-2.5 border-b border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/50 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-zinc-200 truncate">
            {toolLabel ? `${toolLabel} — Engineering Reference` : 'Engineering Reference'}
          </h2>
          <span className="hidden sm:inline text-slate-300 dark:text-zinc-700">·</span>
          <span className="hidden sm:inline text-[11px] font-mono text-slate-500 dark:text-zinc-400 truncate">
            {theory.standard}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="text-[11px] font-mono font-medium text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white transition-colors"
        >
          {expanded ? '▲ Hide' : '▼ Show'}
        </button>
      </div>

      {expanded && (
        <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-zinc-800 text-xs">
          {theory.columns.map((col) => (
            <div key={col.heading} className="p-4 space-y-2">
              <h3 className="text-xs font-bold text-slate-900 dark:text-white">{col.heading}</h3>
              <p className="text-slate-600 dark:text-zinc-400 leading-relaxed">{col.body}</p>
              {col.highlights && col.highlights.length > 0 && (
                <ul className="space-y-1 pt-1">
                  {col.highlights.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-1.5 text-[11px] font-mono text-slate-600 dark:text-zinc-400"
                    >
                      <span className="text-blue-600 dark:text-blue-400 mt-0.5 shrink-0">›</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
