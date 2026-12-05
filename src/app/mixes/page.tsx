'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Music2,
  Search,
  X,
  Plus,
  Calendar,
  HardDrive,
  User,
  Trash2,
  Loader2,
  Layers,
  Sparkles,
  Pencil,
} from 'lucide-react';
import { Mix } from '@/types';
import { useAuth } from '@/context/AuthContext';
import { AudioPlayer } from '@/components/AudioPlayer';
import { UploadMixModal } from '@/components/UploadMixModal';
import { EditMixModal } from '@/components/EditMixModal';
import { Header } from '@/components/Header';
import { FluidOrb } from '@/components/ui/fluid-orb';
import { AnimatedCounter } from '@/components/ui/animated-counter';
import { GlassButton, GlassCard, GlassTabs } from '@/components/liquid-glass';

export default function MixesPage() {
  const { user, profile } = useAuth();
  const [mixes, setMixes] = useState<Mix[]>([]);
  const [search, setSearch] = useState('');
  const [reviewFilter, setReviewFilter] = useState<'all' | 'sunday'>('all');
  const [loading, setLoading] = useState(true);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [editingMix, setEditingMix] = useState<Mix | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchMixes = async (q: string = '', sundayOnly: boolean = false) => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (q.trim()) params.set('q', q.trim());
      if (sundayOnly) params.set('sunday_review', 'true');
      const url = params.toString() ? `/api/mixes?${params.toString()}` : '/api/mixes';
      const res = await fetch(url);
      const data = await res.json();
      setMixes(data.mixes || []);
    } catch (e) {
      console.warn('Error fetching mixes:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMixes(search, reviewFilter === 'sunday');
  }, [search, reviewFilter]);

  const handleDeleteMix = async (mixId: string, title: string) => {
    if (!confirm(`Delete mix "${title}"?`)) return;

    setDeletingId(mixId);
    try {
      const res = await fetch(`/api/mixes/${mixId}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to delete mix');
      }
      fetchMixes(search, reviewFilter === 'sunday');
    } catch (err: any) {
      alert(err.message || 'Error deleting mix.');
    } finally {
      setDeletingId(null);
    }
  };

  const formatSize = (bytes?: number) => {
    if (!bytes) return '0 MB';
    if (bytes >= 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="min-h-screen text-neutral-100 pb-24">
      <Header />

      {/* Liquid Glass Hero Canvas */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 pt-6">
        <GlassCard className="relative overflow-hidden p-8 sm:p-12">
          <div className="absolute -right-16 -top-16 opacity-35 blur-2xl pointer-events-none">
            <FluidOrb size={360} color="#3b2654" />
          </div>

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-8">
            <div className="space-y-3 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.06] border border-white/[0.12] text-xs font-mono text-neutral-300">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <span>COMMUNITY MIX GALLERY</span>
              </div>

              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white flex items-center gap-3">
                <Music2 className="w-8 h-8 text-violet-300 shrink-0" />
                <span>Finished Mixes &amp; Critiques</span>
              </h1>

              <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
                Stream finished community mixes natively in high definition. Plus and Premium members can upload their own takes, compare processing chains, and get feedback.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-3 text-xs font-mono">
                <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.06] border border-white/[0.12]">
                  <span className="text-neutral-400">Total Mixes:</span>
                  <AnimatedCounter value={mixes.length} className="text-white font-semibold" />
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
                  Upload a Mix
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

      {/* Main Container */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 pt-8 space-y-6">
        {/* Search Bar & Liquid Glass Filter Tabs */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by mix or song name..."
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
            aria-label="Mix Review Filter"
            value={reviewFilter}
            onValueChange={setReviewFilter}
            size="md"
            highlightClassName="bg-white/20 border border-white/25"
            className="border border-white/15 bg-black/35 backdrop-blur-2xl shrink-0"
            options={[
              { value: 'all', label: 'All Mixes' },
              {
                value: 'sunday',
                label: 'Sunday Reviews',
                icon: <Sparkles className="w-3.5 h-3.5 text-amber-300" />,
              },
            ]}
          />
        </div>

        {/* Mixes List */}
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-28 rounded-[28px] bg-white/[0.04] border border-white/[0.1] animate-pulse"
              />
            ))}
          </div>
        ) : mixes.length === 0 ? (
          <GlassCard className="p-16 text-center">
            <Music2 className="w-10 h-10 text-neutral-500 mx-auto mb-3" />
            <h3 className="text-sm font-semibold text-white">No Mixes Found</h3>
            <p className="text-xs text-neutral-300 mt-1 max-w-md mx-auto">
              {search
                ? 'Try adjusting your search criteria.'
                : reviewFilter === 'sunday'
                ? 'No Sunday Mix Reviews submitted yet. Premium members can flag mixes for pro review.'
                : 'Be the first to share a mix.'}
            </p>
            {user && (
              <div className="mt-5 flex justify-center">
                <GlassButton
                  material="tinted"
                  size="sm"
                  onClick={() => setUploadOpen(true)}
                  icon={<Plus className="w-3.5 h-3.5" />}
                  iconPosition="start"
                  className="bg-white text-black"
                >
                  Upload First Mix
                </GlassButton>
              </div>
            )}
          </GlassCard>
        ) : (
          <div className="space-y-4">
            {mixes.map((mix: Mix) => {
              const isOwner = user && user.id === mix.owner_id;
              const isAdmin = profile?.role === 'admin';
              const canDelete = isOwner || isAdmin;

              return (
                <GlassCard key={mix.id} className="p-5 flex flex-col gap-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="text-sm font-semibold text-white">{mix.title}</span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/[0.08] text-neutral-200 border border-white/[0.14]">
                        {mix.format}
                      </span>
                      {mix.is_sunday_review && (
                        <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded-full bg-amber-400/15 text-amber-200 border border-amber-400/35">
                          SUNDAY REVIEW
                        </span>
                      )}
                      {mix.multi_id && (
                        <Link
                          href={`/multis/${mix.multi_id}`}
                          className="text-[11px] font-mono text-neutral-300 hover:text-white bg-white/[0.06] border border-white/[0.1] px-2.5 py-0.5 rounded-full flex items-center gap-1 transition-colors"
                        >
                          <Layers className="w-3 h-3 text-neutral-400" />
                          <span>Multi: {mix.multi_title || 'View Song'}</span>
                        </Link>
                      )}
                    </div>

                    <div className="flex items-center gap-3 text-[11px] font-mono text-neutral-300 shrink-0">
                      <span className="flex items-center gap-1">
                        <User className="w-3 h-3 text-neutral-400" />
                        <span>{mix.uploader_name || 'Member'}</span>
                      </span>
                      <span className="flex items-center gap-1 text-neutral-400">
                        <Calendar className="w-3 h-3 text-neutral-500" />
                        <span>{new Date(mix.created_at).toLocaleDateString()}</span>
                      </span>
                      <span className="flex items-center gap-1 text-neutral-400">
                        <HardDrive className="w-3 h-3 text-neutral-500" />
                        <span>{formatSize(mix.size_bytes)}</span>
                      </span>

                      {canDelete && (
                        <div className="flex items-center gap-1 pl-2 border-l border-white/[0.1]">
                          <button
                            onClick={() => setEditingMix(mix)}
                            className="p-1.5 rounded-full text-neutral-300 hover:text-white hover:bg-white/[0.1] transition-colors"
                            title="Edit Mix Details"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteMix(mix.id, mix.title)}
                            disabled={deletingId === mix.id}
                            className="p-1.5 rounded-full text-neutral-400 hover:text-red-300 hover:bg-red-500/20 transition-colors disabled:opacity-50"
                            title="Delete Mix"
                          >
                            {deletingId === mix.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <AudioPlayer
                    src={mix.public_url}
                    title={mix.title}
                    downloadFilename={`${mix.title}.${mix.format.toLowerCase()}`}
                    format={mix.format}
                    sizeBytes={mix.size_bytes}
                  />
                </GlassCard>
              );
            })}
          </div>
        )}
      </div>

      <UploadMixModal
        isOpen={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onSuccess={() => fetchMixes(search, reviewFilter === 'sunday')}
      />

      {editingMix && (
        <EditMixModal
          isOpen={Boolean(editingMix)}
          onClose={() => setEditingMix(null)}
          mix={editingMix}
          onSuccess={() => {
            setEditingMix(null);
            fetchMixes(search, reviewFilter === 'sunday');
          }}
        />
      )}
    </div>
  );
}
