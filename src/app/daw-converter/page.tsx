'use client';

import { useState } from 'react';
import { Header } from '@/components/Header';
import {
  Sliders,
  Download,
  FileAudio,
  Plus,
  Trash2,
  Sparkles,
  CheckCircle2,
  FolderArchive,
} from 'lucide-react';
import { detectTrackCategory } from '@/lib/daw/colorMap';
import { FluidOrb } from '@/components/ui/fluid-orb';
import { GlassButton, GlassCard } from '@/components/liquid-glass';

interface TrackItem {
  id: string;
  name: string;
  filename: string;
}

export default function DawConverterPage() {
  const [title, setTitle] = useState('');
  const [bpm, setBpm] = useState<number | ''>(120);
  const [targetFormat, setTargetFormat] = useState<'reaper' | 'ableton' | 'dawproject'>('reaper');
  const [tracks, setTracks] = useState<TrackItem[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFilesDropped = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const newTracks: TrackItem[] = Array.from(files).map((f) => {
      const cleanName = f.name.replace(/\.[a-zA-Z0-9]+$/, '').replace(/[-_]/g, ' ');
      return {
        id: Math.random().toString(36).slice(2),
        name: cleanName,
        filename: f.name,
      };
    });

    setTracks((prev) => [...prev, ...newTracks]);
    if (!title && files[0]) {
      setTitle(files[0].name.replace(/\.[a-zA-Z0-9]+$/, '').replace(/[-_]/g, ' '));
    }
  };

  const handleAddManualTrack = () => {
    const num = tracks.length + 1;
    setTracks((prev) => [
      ...prev,
      {
        id: Math.random().toString(36).slice(2),
        name: `Track ${num}`,
        filename: `Track_${num}.wav`,
      },
    ]);
  };

  const handleRemoveTrack = (id: string) => {
    setTracks((prev) => prev.filter((t) => t.id !== id));
  };

  const handleTrackChange = (id: string, field: 'name' | 'filename', val: string) => {
    setTracks((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        const updated = { ...t, [field]: val };
        if (field === 'name' && !t.filename.endsWith('.wav')) {
          updated.filename = `${val.replace(/\s+/g, '_')}.wav`;
        }
        return updated;
      })
    );
  };

  const handleGenerate = async () => {
    if (!title.trim()) {
      setError('Please provide a project title.');
      return;
    }
    if (tracks.length === 0) {
      setError('Please add or drop at least one track.');
      return;
    }

    setError(null);
    setIsGenerating(true);

    try {
      const res = await fetch('/api/daw/convert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          bpm: bpm || 120,
          targetFormat,
          tracks,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error || `Server returned HTTP ${res.status}`);
      }

      const blob = await res.blob();
      const safeTitle = title.trim().replace(/[^a-zA-Z0-9_-]/g, '_');
      const ext = targetFormat === 'reaper' ? 'rpp' : targetFormat === 'ableton' ? 'als' : 'dawproject';
      const filename = `${safeTitle}.${ext}`;

      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      setError(err.message || 'Failed to generate DAW project.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="min-h-screen text-neutral-100 flex flex-col font-sans pb-16">
      <Header />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6">
        {/* Liquid Glass Hero Canvas */}
        <GlassCard className="relative overflow-hidden p-8 sm:p-10 mb-8">
          <div className="absolute -right-20 -top-20 opacity-25 blur-2xl pointer-events-none">
            <FluidOrb size={320} color="#1f3b5c" />
          </div>

          <div className="relative z-10 space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.06] border border-white/[0.12] text-xs font-mono text-neutral-300">
              <span className="w-1.5 h-1.5 rounded-full bg-sky-400" />
              <span>THE MIXING VAULT / DAW UTILITIES</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white flex items-center gap-2.5">
              <Sliders className="w-6 h-6 text-sky-300" />
              <span>DAW Session Generator &amp; Converter</span>
            </h1>
            <p className="text-xs sm:text-sm text-neutral-300 max-w-3xl leading-relaxed">
              Convert multitrack stems or project structures into native, color-coded, ready-to-open session files for your digital audio workstation. No source DAW software required.
            </p>
          </div>
        </GlassCard>

        {error && (
          <div className="mb-6 p-4 rounded-2xl bg-red-950/50 border border-red-500/40 text-red-200 text-xs flex items-center justify-between backdrop-blur-md">
            <span>{error}</span>
            <button onClick={() => setError(null)} className="underline hover:text-white">
              Dismiss
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column: Settings & Target DAW */}
          <div className="space-y-6">
            <GlassCard className="p-6 space-y-4">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-neutral-200 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-cyan-400" />
                <span>Project Parameters</span>
              </h2>

              <div>
                <label className="block text-xs font-medium text-neutral-300 mb-1">
                  Song / Session Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Sunday Service Worship Mix"
                  className="liquid-input w-full rounded-xl px-3 py-2 text-sm text-white placeholder-neutral-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-300 mb-1">
                  Tempo (BPM)
                </label>
                <input
                  type="number"
                  value={bpm}
                  onChange={(e) => setBpm(e.target.value ? Number(e.target.value) : '')}
                  placeholder="120"
                  min="20"
                  max="300"
                  className="liquid-input w-full rounded-xl px-3 py-2 text-sm text-white placeholder-neutral-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-300 mb-2">
                  Target Destination DAW
                </label>
                <div className="space-y-2">
                  <label
                    className={`flex items-center gap-3 p-3 rounded-2xl border cursor-pointer transition-all ${
                      targetFormat === 'reaper'
                        ? 'bg-white/15 border-cyan-400/60 text-white shadow-md'
                        : 'bg-white/[0.04] border-white/[0.1] text-neutral-300 hover:bg-white/[0.08]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="format"
                      checked={targetFormat === 'reaper'}
                      onChange={() => setTargetFormat('reaper')}
                      className="sr-only"
                    />
                    <div className="w-2.5 h-2.5 rounded-full bg-cyan-400 shrink-0" />
                    <div>
                      <div className="text-xs font-medium">REAPER (.rpp)</div>
                      <div className="text-[10px] text-neutral-400">
                        Tracks, color grouping, aligned timeline items
                      </div>
                    </div>
                  </label>

                  <label
                    className={`flex items-center gap-3 p-3 rounded-2xl border cursor-pointer transition-all ${
                      targetFormat === 'ableton'
                        ? 'bg-white/15 border-amber-400/60 text-white shadow-md'
                        : 'bg-white/[0.04] border-white/[0.1] text-neutral-300 hover:bg-white/[0.08]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="format"
                      checked={targetFormat === 'ableton'}
                      onChange={() => setTargetFormat('ableton')}
                      className="sr-only"
                    />
                    <div className="w-2.5 h-2.5 rounded-full bg-amber-400 shrink-0" />
                    <div>
                      <div className="text-xs font-medium">Ableton Live (.als)</div>
                      <div className="text-[10px] text-neutral-400">
                        Arranger audio tracks, clip timeline, auto-coloring
                      </div>
                    </div>
                  </label>

                  <label
                    className={`flex items-center gap-3 p-3 rounded-2xl border cursor-pointer transition-all ${
                      targetFormat === 'dawproject'
                        ? 'bg-white/15 border-purple-400/60 text-white shadow-md'
                        : 'bg-white/[0.04] border-white/[0.1] text-neutral-300 hover:bg-white/[0.08]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="format"
                      checked={targetFormat === 'dawproject'}
                      onChange={() => setTargetFormat('dawproject')}
                      className="sr-only"
                    />
                    <div className="w-2.5 h-2.5 rounded-full bg-purple-400 shrink-0" />
                    <div>
                      <div className="text-xs font-medium">DAWproject (.dawproject)</div>
                      <div className="text-[10px] text-neutral-400">
                        Universal standard (Studio One, Bitwig Studio)
                      </div>
                    </div>
                  </label>
                </div>
              </div>

              <GlassButton
                material="tinted"
                size="md"
                onClick={handleGenerate}
                disabled={isGenerating || tracks.length === 0}
                icon={<Download className="w-4 h-4" />}
                iconPosition="start"
                className="w-full bg-white text-black shadow-md"
              >
                {isGenerating ? 'Packaging Session...' : 'Generate Project File'}
              </GlassButton>
            </GlassCard>

            <GlassCard className="p-5 text-xs text-neutral-300 space-y-2">
              <div className="font-semibold text-white flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>How to use:</span>
              </div>
              <ol className="list-decimal list-inside space-y-1 text-neutral-300 leading-relaxed">
                <li>Add your stem filenames or drop audio tracks.</li>
                <li>Pick your DAW format (REAPER, Ableton, or DAWproject).</li>
                <li>Click Generate to download the project file.</li>
                <li>Place the project file in the same folder as your audio stems and double click to open!</li>
              </ol>
            </GlassCard>
          </div>

          {/* Right Column: Track List & Dropzone */}
          <div className="lg:col-span-2 space-y-6">
            <GlassCard className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-neutral-200 flex items-center gap-2">
                  <FileAudio className="w-4 h-4 text-neutral-300" />
                  <span>Session Tracks ({tracks.length})</span>
                </h2>
                <GlassButton
                  material="clear"
                  size="sm"
                  onClick={handleAddManualTrack}
                  icon={<Plus className="w-3.5 h-3.5" />}
                  iconPosition="start"
                >
                  Add Track
                </GlassButton>
              </div>

              {/* Drag and Drop Zone */}
              <label className="block border-2 border-dashed border-white/[0.15] hover:border-cyan-400/50 rounded-2xl p-6 text-center cursor-pointer transition-colors mb-4 group bg-white/[0.02]">
                <input
                  type="file"
                  multiple
                  accept="audio/*,.wav,.flac,.mp3,.aiff,.ogg"
                  onChange={handleFilesDropped}
                  className="hidden"
                />
                <FolderArchive className="w-8 h-8 text-neutral-400 group-hover:text-cyan-400 mx-auto mb-2 transition-colors" />
                <div className="text-xs font-medium text-white mb-1">
                  Drop audio stem files here to auto-populate track names
                </div>
                <div className="text-[11px] text-neutral-400">
                  WAV, FLAC, MP3, AIFF - audio files are not uploaded to any server; metadata is parsed locally
                </div>
              </label>

              {tracks.length === 0 ? (
                <div className="text-center py-8 text-xs text-neutral-400">
                  No tracks added yet. Drop files above or click &quot;Add Track&quot;.
                </div>
              ) : (
                <div className="space-y-2 max-h-[480px] overflow-y-auto pr-1">
                  {tracks.map((t, idx) => {
                    const cat = detectTrackCategory(t.name);
                    return (
                      <div
                        key={t.id}
                        className="flex items-center gap-3 p-2.5 rounded-xl bg-white/[0.04] border border-white/[0.1] text-xs"
                      >
                        <div
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: cat.colorHex }}
                          title={`Detected instrument: ${cat.category}`}
                        />
                        <span className="font-mono text-neutral-400 w-6 text-right shrink-0">
                          {idx + 1}
                        </span>
                        <input
                          type="text"
                          value={t.name}
                          onChange={(e) => handleTrackChange(t.id, 'name', e.target.value)}
                          placeholder="Track name"
                          className="flex-1 bg-transparent border-b border-transparent hover:border-white/20 focus:border-cyan-400 text-white px-1 py-0.5 focus:outline-none"
                        />
                        <input
                          type="text"
                          value={t.filename}
                          onChange={(e) => handleTrackChange(t.id, 'filename', e.target.value)}
                          placeholder="filename.wav"
                          className="w-36 sm:w-48 liquid-input rounded-lg px-2 py-1 text-neutral-200 text-[11px] font-mono"
                        />
                        <button
                          onClick={() => handleRemoveTrack(t.id)}
                          className="text-neutral-400 hover:text-red-300 p-1 transition-colors"
                          title="Remove track"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </GlassCard>
          </div>
        </div>
      </main>
    </div>
  );
}
