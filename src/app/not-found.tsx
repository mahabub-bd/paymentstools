import Link from 'next/link';
import { BrandLogo } from '../components/BrandLogo';

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 px-4 text-center text-slate-900 dark:bg-zinc-950 dark:text-zinc-100">
      <BrandLogo className="h-9 w-auto mb-6" />
      <p className="font-mono text-xs font-bold uppercase tracking-widest text-blue-600 dark:text-cyan-400">
        404 · Page Not Found
      </p>
      <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight">
        This payment tool route does not exist
      </h1>
      <p className="mt-2 max-w-md text-sm text-slate-600 dark:text-zinc-400">
        Return to the homepage or open the ISO 8583 &amp; EMV workbench to browse all 53 tools.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="inline-flex h-10 items-center rounded-full bg-blue-600 px-5 text-sm font-bold text-white hover:bg-blue-700"
        >
          Back to Homepage
        </Link>
        <Link
          href="/app/bitmap"
          className="inline-flex h-10 items-center rounded-full border border-slate-200 bg-white px-5 text-sm font-bold text-slate-800 hover:bg-slate-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
        >
          Open Workbench
        </Link>
      </div>
    </div>
  );
}
