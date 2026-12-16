import React, { useState } from 'react';
import { Globe, RefreshCw, X } from 'lucide-react';
import type { AudioSourceMode } from '../../lib/types.ts';
import { usePlayerStore } from '../store/usePlayerStore.ts';
import { apiUrl, getApiBaseUrl, setStoredApiBaseUrl } from '../utils/api.ts';

interface MirrorSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onMirrorUpdated: () => void;
}

const KNOWN_MIRRORS = [
  'https://isaimini.mobail',
  'https://isaimini.com.es',
  'https://isaimini.com.de',
];

const SOURCE_OPTIONS: Array<{
  id: AudioSourceMode;
  label: string;
  desc: string;
}> = [
  {
    id: 'auto',
    label: 'Auto (Original Full Songs + Isaimini)',
    desc: 'Plays full original Tamil songs via JioSaavn with Isaimini & iTunes fallback.',
  },
  {
    id: 'saavn',
    label: 'JioSaavn Original (320kbps Full Tracks)',
    desc: 'Direct full-length studio Tamil tracks and official movie albums.',
  },
  {
    id: 'itunes',
    label: 'Apple iTunes (Official 30s Previews)',
    desc: 'Official Apple Music AAC previews when full streams are restricted.',
  },
  {
    id: 'isaimini',
    label: 'Isaimini Mirror Only',
    desc: 'Scrapes MP3 pages strictly from your configured Isaimini domain.',
  },
];

export const MirrorSettingsModal: React.FC<MirrorSettingsModalProps> = ({
  isOpen,
  onClose,
  onMirrorUpdated,
}) => {
  const mirrorUrl = usePlayerStore((s) => s.mirrorUrl);
  const sourceMode = usePlayerStore((s) => s.sourceMode);
  const preferredQuality = usePlayerStore((s) => s.preferredQuality);
  const setMirrorUrlState = usePlayerStore((s) => s.setMirrorUrlState);
  const setSourceModeState = usePlayerStore((s) => s.setSourceModeState);
  const setPreferredQuality = usePlayerStore((s) => s.setPreferredQuality);

  const [inputUrl, setInputUrl] = useState(mirrorUrl);
  const [backendUrl, setBackendUrl] = useState(() => getApiBaseUrl());
  const [selectedMode, setSelectedMode] = useState<AudioSourceMode>(sourceMode);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      setStoredApiBaseUrl(backendUrl);
      const res = await fetch(apiUrl('/api/isaimini/config'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mirrorUrl: inputUrl.trim(),
          sourceMode: selectedMode,
        }),
      });
      const data = (await res.json()) as {
        mirrorUrl?: string;
        sourceMode?: AudioSourceMode;
        error?: string;
      };
      if (!res.ok || !data.mirrorUrl) {
        setError(data.error || 'Could not update audio source settings.');
        setSaving(false);
        return;
      }
      setMirrorUrlState(data.mirrorUrl);
      if (data.sourceMode) {
        setSourceModeState(data.sourceMode);
      }
      onMirrorUpdated();
      onClose();
    } catch {
      setError('Network error while updating audio source configuration.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Audio source settings"
        className="w-full sm:max-w-md max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-[#181818] border border-white/10 p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <Globe className="w-5 h-5 text-[#1DB954]" />
            <h2 className="text-lg font-bold text-white">Audio Source & Quality</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-[#B3B3B3] hover:text-white hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-5">
          <div>
            <span className="block text-xs font-semibold text-[#B3B3B3] mb-2">
              Original Song Source
            </span>
            <div className="space-y-2">
              {SOURCE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSelectedMode(opt.id)}
                  className={`w-full text-left p-3 rounded-xl border transition-colors ${
                    selectedMode === opt.id
                      ? 'bg-[#1DB954]/15 border-[#1DB954] text-white'
                      : 'bg-[#242424] border-white/5 text-[#D4D4D4] hover:bg-[#2C2C2C]'
                  }`}
                >
                  <p className="text-sm font-semibold">{opt.label}</p>
                  <p className="text-xs text-[#B3B3B3] mt-0.5">{opt.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="mirror-url-input" className="block text-xs font-semibold text-[#B3B3B3] mb-2">
              Isaimini Mirror Base URL
            </label>
            <input
              id="mirror-url-input"
              type="url"
              value={inputUrl}
              onChange={(e) => setInputUrl(e.target.value)}
              placeholder="https://isaimini.mobail"
              required
              className="w-full rounded-lg bg-[#282828] px-3.5 py-2.5 text-sm text-white border border-white/10 focus:outline-none focus:border-[#1DB954]"
            />
            <div className="mt-2.5 flex flex-wrap gap-2">
              {KNOWN_MIRRORS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setInputUrl(m)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                    inputUrl === m
                      ? 'bg-[#1DB954] text-black font-semibold'
                      : 'bg-[#282828] text-[#B3B3B3] hover:text-white'
                  }`}
                >
                  {m.replace('https://', '')}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="backend-url-input" className="block text-xs font-semibold text-[#B3B3B3] mb-2">
              Backend Server URL (APK / Custom Host)
            </label>
            <input
              id="backend-url-input"
              type="url"
              value={backendUrl}
              onChange={(e) => setBackendUrl(e.target.value)}
              placeholder="Leave empty for same-origin web"
              className="w-full rounded-lg bg-[#282828] px-3.5 py-2.5 text-sm text-white border border-white/10 focus:outline-none focus:border-[#1DB954]"
            />
          </div>

          <div>
            <span className="block text-xs font-semibold text-[#B3B3B3] mb-2">
              Preferred Audio Bitrate
            </span>
            <div className="grid grid-cols-2 gap-2">
              {(['320kbps', '128kbps'] as const).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setPreferredQuality(q)}
                  className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors ${
                    preferredQuality === q
                      ? 'bg-[#1DB954] text-black'
                      : 'bg-[#282828] text-white hover:bg-[#333333]'
                  }`}
                >
                  {q === '320kbps' ? '320kbps · High' : '128kbps · Data Saver'}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <p role="alert" className="text-xs text-rose-400">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 rounded-full text-sm font-semibold text-[#B3B3B3] hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-6 rounded-full bg-[#1DB954] text-sm font-bold text-black hover:bg-[#1ED760] disabled:opacity-60 flex items-center gap-2"
            >
              <RefreshCw className={`w-4 h-4 ${saving ? 'animate-spin' : ''}`} />
              Save & Refresh
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
