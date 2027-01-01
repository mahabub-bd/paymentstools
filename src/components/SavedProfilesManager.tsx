'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  DEFAULT_PROFILES,
  parseImportedProfiles,
  PROFILES_STORAGE_KEY,
  saveWebHandoff,
  serializeProfiles,
  type SavedTestProfile,
} from '../utils/toolChaining';

function loadProfiles(): SavedTestProfile[] {
  if (typeof window === 'undefined') return DEFAULT_PROFILES;
  try {
    const raw = localStorage.getItem(PROFILES_STORAGE_KEY);
    if (!raw) return DEFAULT_PROFILES;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_PROFILES;
  } catch {
    return DEFAULT_PROFILES;
  }
}

const SavedProfilesManager = ({ className = '' }: { className?: string }) => {
  const router = useRouter();
  const [profiles, setProfiles] = useState<SavedTestProfile[]>(DEFAULT_PROFILES);
  const [hydrated, setHydrated] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [pan, setPan] = useState('4532015112830366');
  const [expiry, setExpiry] = useState('12/29');
  const [pin, setPin] = useState('1234');
  const [zpkHex, setZpkHex] = useState('0123456789ABCDEFFEDCBA9876543210');
  const [de55Hex, setDe55Hex] = useState('');
  const [importText, setImportText] = useState('');
  const [showImport, setShowImport] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    setProfiles(loadProfiles());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(profiles));
    } catch {
      // ignore
    }
  }, [profiles, hydrated]);

  const notify = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(''), 2500);
  };

  const handleCreate = () => {
    if (!name.trim()) {
      notify('Enter a profile name first');
      return;
    }
    const next: SavedTestProfile = {
      id: `profile-${Date.now()}`,
      name: name.trim(),
      description: description.trim() || 'Custom payment test profile',
      createdAt: new Date().toISOString(),
      pan: pan.trim() || undefined,
      expiry: expiry.trim() || undefined,
      pin: pin.trim() || undefined,
      zpkHex: zpkHex.trim() || undefined,
      de55Hex: de55Hex.trim() || undefined,
    };
    setProfiles((prev) => [next, ...prev]);
    setName('');
    setDescription('');
    notify(`Saved profile "${next.name}"`);
  };

  const handleDelete = (id: string) => {
    setProfiles((prev) => prev.filter((p) => p.id !== id));
    notify('Profile deleted');
  };

  const handleExportJson = () => {
    const json = serializeProfiles(profiles);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'payment-tools-profiles.json';
    a.click();
    URL.revokeObjectURL(url);
    notify('Exported profiles JSON');
  };

  const handleImportJson = () => {
    try {
      const imported = parseImportedProfiles(importText);
      if (imported.length === 0) throw new Error('No valid profiles found');
      setProfiles((prev) => [...imported, ...prev]);
      setImportText('');
      setShowImport(false);
      notify(`Imported ${imported.length} profile(s)`);
    } catch (e) {
      notify(`Import failed: ${(e as Error).message}`);
    }
  };

  const handleLaunch = (p: SavedTestProfile, toolId: string) => {
    saveWebHandoff({
      sourceTool: 'profiles',
      timestamp: Date.now(),
      pan: p.pan,
      expiry: p.expiry,
      serviceCode: p.serviceCode,
      pin: p.pin,
      keyHex: p.zpkHex || p.bdkHex,
      tlvHex: p.de55Hex,
      isoHex: p.isoSampleHex,
      qrPayload: p.qrPayload,
    });
    router.push(`/app/${toolId}`);
  };

  return (
    <div className={`w-full bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-xs p-4 sm:p-5 ${className}`}>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            Saved Test Profiles (JSON Import / Export)
          </h2>
          <p className="text-xs font-medium text-slate-600 dark:text-zinc-400 mt-1">
            Store reusable sandbox PANs, test keys, and DE 55 payloads locally, share via JSON, and launch tools pre-filled in 1 click.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportJson}
            className="px-3 py-1.5 text-xs font-bold rounded-lg bg-blue-600 text-white hover:bg-blue-700"
          >
            Export JSON
          </button>
          <button
            type="button"
            onClick={() => setShowImport((v) => !v)}
            className="px-3 py-1.5 text-xs font-bold rounded-lg border border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
          >
            Import JSON
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300">
          {statusMsg}
        </div>
      )}

      {showImport && (
        <div className="mb-5 rounded-xl border border-blue-200 bg-blue-50/40 p-4 dark:border-blue-900/50 dark:bg-blue-950/20">
          <label className="block text-xs font-bold text-slate-800 dark:text-zinc-200 mb-1.5">
            Paste Profiles JSON
          </label>
          <textarea
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            rows={4}
            placeholder='{"profiles":[{"name":"Sandbox Visa","pan":"4532015112830366","pin":"1234"}]}'
            className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-white dark:bg-zinc-950 text-slate-900 dark:text-white mb-2"
          />
          <button
            type="button"
            onClick={handleImportJson}
            className="px-4 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-bold"
          >
            Import Now
          </button>
        </div>
      )}

      {/* Create New Profile Form */}
      <div className="mb-4 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/40 p-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-zinc-300 mb-3">
          Save New Test Profile
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-3">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Profile Name (e.g. NPSB ATM Auth)"
            className="px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg text-xs font-medium bg-white dark:bg-zinc-950 text-slate-900 dark:text-white"
          />
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short description"
            className="px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg text-xs font-medium bg-white dark:bg-zinc-950 text-slate-900 dark:text-white"
          />
          <input
            type="text"
            value={pan}
            onChange={(e) => setPan(e.target.value)}
            placeholder="Test PAN"
            className="px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-white dark:bg-zinc-950 text-slate-900 dark:text-white"
          />
          <input
            type="text"
            value={expiry}
            onChange={(e) => setExpiry(e.target.value)}
            placeholder="Expiry (MM/YY)"
            className="px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-white dark:bg-zinc-950 text-slate-900 dark:text-white"
          />
          <input
            type="text"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            placeholder="Test PIN (e.g. 1234)"
            className="px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-white dark:bg-zinc-950 text-slate-900 dark:text-white"
          />
          <input
            type="text"
            value={zpkHex}
            onChange={(e) => setZpkHex(e.target.value.toUpperCase())}
            placeholder="Test ZPK / Key Hex"
            className="px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-white dark:bg-zinc-950 text-slate-900 dark:text-white"
          />
        </div>
        <input
          type="text"
          value={de55Hex}
          onChange={(e) => setDe55Hex(e.target.value.toUpperCase())}
          placeholder="Optional DE 55 / EMV TLV Hex"
          className="w-full px-3 py-2 border border-slate-300 dark:border-zinc-700 rounded-lg font-mono text-xs bg-white dark:bg-zinc-950 text-slate-900 dark:text-white mb-3"
        />
        <button
          type="button"
          onClick={handleCreate}
          className="px-4 py-1.5 rounded-full bg-blue-600 hover:bg-blue-700 transition-colors text-white text-xs font-bold"
        >
          + Save Profile
        </button>
      </div>

      {/* Profiles List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
        {profiles.map((p) => (
          <div
            key={p.id}
            className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/40 dark:bg-zinc-900/40 p-4 flex flex-col justify-between gap-3"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="text-sm font-bold text-slate-950 dark:text-white">{p.name}</h4>
                  <p className="text-xs text-slate-600 dark:text-zinc-400">{p.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(p.id)}
                  className="text-[11px] font-semibold text-rose-600 hover:underline dark:text-rose-400"
                >
                  Delete
                </button>
              </div>
              <div className="mt-2.5 space-y-1 font-mono text-[11px] text-slate-700 dark:text-zinc-300">
                {p.pan && <div>PAN: {p.pan} {p.expiry ? `· Exp ${p.expiry}` : ''} {p.pin ? `· PIN ${p.pin}` : ''}</div>}
                {p.zpkHex && <div className="truncate">ZPK: {p.zpkHex}</div>}
                {p.de55Hex && <div className="truncate">DE55: {p.de55Hex}</div>}
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-200/70 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => handleLaunch(p, 'pinblock')}
                className="rounded-full bg-blue-50 border border-blue-200 px-2.5 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-600 hover:text-white dark:bg-blue-950/40 dark:border-blue-800 dark:text-blue-300"
              >
                → PIN Block
              </button>
              <button
                type="button"
                onClick={() => handleLaunch(p, 'panbin')}
                className="rounded-full bg-violet-50 border border-violet-200 px-2.5 py-1 text-[11px] font-semibold text-violet-700 hover:bg-violet-600 hover:text-white dark:bg-violet-950/40 dark:border-violet-800 dark:text-violet-300"
              >
                → PAN/BIN
              </button>
              {p.de55Hex && (
                <button
                  type="button"
                  onClick={() => handleLaunch(p, 'de55inspector')}
                  className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-600 hover:text-white dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-300"
                >
                  → DE 55 Inspector
                </button>
              )}
              {p.bdkHex && (
                <button
                  type="button"
                  onClick={() => handleLaunch(p, 'dukpt')}
                  className="rounded-full bg-cyan-50 border border-cyan-200 px-2.5 py-1 text-[11px] font-semibold text-cyan-700 hover:bg-cyan-600 hover:text-white dark:bg-cyan-950/40 dark:border-cyan-800 dark:text-cyan-300"
                >
                  → DUKPT
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SavedProfilesManager;
