'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Layers,
  Search,
  Plus,
  Calendar,
  HardDrive,
  Music,
  User as UserIcon,
  X,
  Sparkles,
  Disc,
} from 'lucide-react';
import { Multi } from '@/types';
import { useAuth } from '@/context/AuthContext';
import { UploadMultiModal } from '@/components/UploadMultiModal';
import { Header } from '@/components/Header';
import { FluidOrb } from '@/components/ui/fluid-orb';
import { AnimatedCounter } from '@/components/ui/animated-counter';
import { GlassButton, GlassCard, GlassTabs } from '@/components/liquid-glass';

export default function MultisPage() {
  const { user } = useAuth();
  const [multis, setMultis] = useState<Multi[]>([]);
  const [search, setSearch] = useState('');
  const [proFilter, setProFilter] = useState<'all' | 'pro'>('all');
  const [loading, setLoading] = useState(true);
  const [uploadOpen, setUploadOpen] = useState(false);

  const fetchMultis = async (query: string = '', proOnly: boolean = false) => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (query.trim()) params.set('q', query.trim());
      if (proOnly) params.set('pro', 'true');
      const url = params.toString() ? `/api/multis?${params.toString()}` : '/api/multis';
      const res = await fetch(url);
      const data = await res.json();
      setMultis(data.multis || []);
    } catch (e) {
      console.warn('Error fetching multis:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMultis(search, proFilter === 'pro');
  }, [search, proFilter]);

  const formatSize = (bytes?: number) => {
    if (!bytes) return '0 MB';
    if (bytes >= 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const totalStems = multis.reduce((acc, m) => acc + (m.track_count || 0), 0);

  return (
    <div className="min-h-screen text-neutral-100 pb-24">
      <Header />

      {/* Liquid Glass Hero Canvas */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 pt-6">
        <GlassCard className="relative overflow-hidden p-8 sm:p-12">
          <div className="absolute -right-16 -top-16 opacity-35 blur-2xl pointer-events-none">
            <FluidOrb size={380} color="#1e3a5f" />
          </div>

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-8">
            <div className="space-y-3 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.06] border border-white/[0.12] text-xs font-mono text-neutral-300">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <span>MULTITRACK STEM ARCHIVE</span>
              </div>

              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white flex items-center gap-3">
                <Disc className="w-8 h-8 text-sky-300 shrink-0" />
                <span>Live Multitrack Sessions</span>
              </h1>

              <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
                Download pristine, unmixed multitrack stem sessions recorded live or preview isolated stems directly in your browser. Plus members get the full community vault; Premium unlocks Pro Multitracks.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-3 text-xs font-mono">
                <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.06] border border-white/[0.12]">
                  <span className="text-neutral-400">Multitracks:</span>
                  <AnimatedCounter value={multis.length} className="text-white font-semibold" />
                </div>
                <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.06] border border-white/[0.12]">
                  <span className="text-neutral-400">Stems:</span>
                  <AnimatedCounter value={totalStems} className="text-white font-semibold" />
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 shrink-0">
              {user ? (
                <GlassButton
                  material="tinted"
                  size="lg"
                  onClick={() => setUploadOpen(true)}
                  icon={<Plus className="w-4 h-4" />}
                  iconPosition="start"
                  className="bg-white text-black shadow-lg"
                >
                  Upload Multi (ZIP)
                </GlassButton>
              ) : (
                <div className="text-xs text-neutral-300 bg-white/[0.06] border border-white/[0.12] px-4 py-2.5 rounded-full backdrop-blur-md">
                  Connect Discord to upload
                </div>
              )}
            </div>
          </div>
        </GlassCard>
      </div>

      {/* Main Content Area */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 pt-8 space-y-6">
        {/* Search Bar & Liquid Glass Filter Tabs */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search multitracks by song, church, or key..."
              className="liquid-input w-full rounded-full pl-11 pr-10 py-2.5 text-xs text-white placeholder-neutral-400"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white transition-colors"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <GlassTabs
            aria-label="Multitrack Filter"
            value={proFilter}
            onValueChange={setProFilter}
            size="md"
            highlightClassName="bg-white/20 border border-white/25"
            className="border border-white/15 bg-black/35 backdrop-blur-2xl shrink-0"
            options={[
              { value: 'all', label: 'All Multitracks' },
              {
                value: 'pro',
                label: 'Pro Multitracks',
                icon: <Sparkles className="w-3.5 h-3.5 text-amber-300" />,
              },
            ]}
          />
        </div>

        {/* Liquid Glass Grid Layout */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-48 rounded-[28px] bg-white/[0.04] border border-white/[0.1] animate-pulse"
              />
            ))}
          </div>
        ) : multis.length === 0 ? (
          <GlassCard className="p-16 text-center">
            <Layers className="w-10 h-10 text-neutral-500 mx-auto mb-3" />
            <h3 className="text-sm font-semibold text-white">No Multitracks Found</h3>
            <p className="text-xs text-neutral-300 mt-1 max-w-md mx-auto">
              {search
                ? `Could not find any sessions matching "${search}".`
                : proFilter === 'pro'
                ? 'No Pro Multitracks published yet. Check back soon for sessions recorded by industry pros.'
                : 'Be the first to upload a multitrack stem pack ZIP archive.'}
            </p>
            {user && proFilter !== 'pro' && (
              <div className="mt-5 flex justify-center">
                <GlassButton
                  material="tinted"
                  size="sm"
                  onClick={() => setUploadOpen(true)}
                  icon={<Plus className="w-3.5 h-3.5" />}
                  iconPosition="start"
                  className="bg-white text-black"
                >
                  Upload First Session
                </GlassButton>
              </div>
            )}
          </GlassCard>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {multis.map((m) => (
              <Link key={m.id} href={`/multis/${m.id}`} className="group block h-full">
                <GlassCard className="h-full p-5 flex flex-col justify-between transition-transform duration-200 group-hover:-translate-y-1">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <h3 className="text-sm font-semibold text-white group-hover:text-sky-200 transition-colors line-clamp-1">
                          {m.title}
                        </h3>
                        {m.church && (
                          <div className="text-xs font-medium text-emerald-300 truncate mt-0.5">
                            {m.church}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {m.is_pro && (
                          <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded-full bg-amber-400/15 text-amber-200 border border-amber-400/35">
                            PRO
                          </span>
                        )}
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/[0.08] text-neutral-200 border border-white/[0.14] flex items-center gap-1">
                          <Music className="w-3 h-3 text-neutral-300" />
                          <span>{m.track_count || 0} stems</span>
                        </span>
                      </div>
                    </div>

                    {(m.song_key || m.bpm) && (
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                        {m.song_key && (
                          <span className="px-2 py-0.5 rounded-full bg-white/[0.06] border border-white/[0.1] text-neutral-200">
                            Key: {m.song_key}
                          </span>
                        )}
                        {m.bpm && (
                          <span className="px-2 py-0.5 rounded-full bg-white/[0.06] border border-white/[0.1] text-neutral-200">
                            {m.bpm} BPM
                          </span>
                        )}
                      </div>
                    )}

                    {m.description && (
                      <p className="text-xs text-neutral-300 line-clamp-2 leading-relaxed">
                        {m.description}
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-white/[0.1] flex items-center justify-between text-[11px] text-neutral-400 font-mono mt-4">
                    <div className="flex items-center gap-1.5 text-neutral-300 truncate max-w-[140px]">
                      <UserIcon className="w-3 h-3 text-neutral-400 shrink-0" />
                      <span className="truncate">{m.uploader_name || 'Member'}</span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="flex items-center gap-1">
                        <HardDrive className="w-3 h-3 text-neutral-400" />
                        <span>{formatSize(m.total_size_bytes)}</span>
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-neutral-400" />
                        <span>{new Date(m.created_at).toLocaleDateString()}</span>
                      </span>
                    </div>
                  </div>
                </GlassCard>
              </Link>
            ))}
          </div>
        )}
      </div>

      <UploadMultiModal
        isOpen={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onSuccess={() => fetchMultis(search, proFilter === 'pro')}
      />
    </div>
  );
}
