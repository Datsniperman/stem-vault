import { NextRequest, NextResponse } from 'next/server';
import { createDbServerClient } from '@/lib/db/server';
import { isUserAdmin } from '@/lib/auth/admin';
import { deleteBlob, getR2ConfigStatus } from '@/lib/storage';
import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3';
import { Upload } from '@aws-sdk/lib-storage';
import { execFile } from 'child_process';
import { promisify } from 'util';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { Readable } from 'stream';
import { pipeline } from 'stream/promises';

export const dynamic = 'force-dynamic';

const execFileAsync = promisify(execFile);

interface ConversionJob {
  jobId: string;
  status: 'converting' | 'done' | 'error';
  stage: string;
  publicUrl?: string;
  key?: string;
  durationSeconds?: number | null;
  error?: string;
  createdAt: number;
}

const JOBS_KEY = '__mvMp4ConversionJobs';
function getJobMap(): Map<string, ConversionJob> {
  const g = globalThis as any;
  if (!g[JOBS_KEY]) {
    g[JOBS_KEY] = new Map<string, ConversionJob>();
  }
  return g[JOBS_KEY];
}

function getFfmpegPaths() {
  const jellyfinDir = 'C:\\Program Files\\Jellyfin\\Server';
  const ffmpegPath = fs.existsSync(path.join(jellyfinDir, 'ffmpeg.exe'))
    ? path.join(jellyfinDir, 'ffmpeg.exe')
    : 'ffmpeg';
  const ffprobePath = fs.existsSync(path.join(jellyfinDir, 'ffprobe.exe'))
    ? path.join(jellyfinDir, 'ffprobe.exe')
    : 'ffprobe';
  return { ffmpegPath, ffprobePath };
}

function getS3Client(): S3Client | null {
  const status = getR2ConfigStatus();
  if (!status.isConfigured) return null;
  return new S3Client({
    region: 'auto',
    endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: process.env.R2_ACCESS_KEY_ID!,
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
    },
  });
}

async function runConversionJob(jobId: string, rawKey: string, rawPublicUrl: string, userId: string) {
  const jobs = getJobMap();
  const updateJob = (patch: Partial<ConversionJob>) => {
    const existing = jobs.get(jobId);
    if (existing) {
      jobs.set(jobId, { ...existing, ...patch });
    }
  };

  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mv_mp4_'));
  const rawExt = path.extname(rawKey) || '.mkv';
  const baseName = path.basename(rawKey, rawExt).replace(/[^a-zA-Z0-9._-]/g, '_');
  const tmpIn = path.join(tempDir, `input${rawExt}`);
  const tmpOut = path.join(tempDir, `${baseName}.mp4`);

  try {
    // 1. Download source video from R2 (or publicUrl) to temp disk
    updateJob({ stage: 'Downloading source video for MP4 conversion...' });
    const s3 = getS3Client();

    if (s3 && process.env.R2_BUCKET_NAME) {
      const obj = await s3.send(
        new GetObjectCommand({
          Bucket: process.env.R2_BUCKET_NAME,
          Key: rawKey,
        })
      );
      if (!obj.Body) {
        throw new Error('Source video body was empty in storage.');
      }
      await pipeline(obj.Body as Readable, fs.createWriteStream(tmpIn));
    } else {
      const res = await fetch(rawPublicUrl);
      if (!res.ok || !res.body) {
        throw new Error(`Failed to fetch source video (HTTP ${res.status})`);
      }
      await pipeline(Readable.fromWeb(res.body as any), fs.createWriteStream(tmpIn));
    }

    // 2. Inspect codecs and duration with ffprobe
    updateJob({ stage: 'Inspecting video codecs...' });
    const { ffmpegPath, ffprobePath } = getFfmpegPaths();
    let videoCodec = '';
    let audioCodec = '';
    let hasAudio = false;
    let durationSeconds: number | null = null;

    try {
      const { stdout } = await execFileAsync(ffprobePath, [
        '-v', 'error',
        '-show_entries', 'stream=codec_type,codec_name',
        '-show_entries', 'format=duration',
        '-of', 'json',
        tmpIn,
      ]);
      const probe = JSON.parse(stdout);
      const streams: any[] = Array.isArray(probe?.streams) ? probe.streams : [];
      const vStream = streams.find((s) => s.codec_type === 'video');
      const aStream = streams.find((s) => s.codec_type === 'audio');
      videoCodec = (vStream?.codec_name || '').toLowerCase();
      audioCodec = (aStream?.codec_name || '').toLowerCase();
      hasAudio = Boolean(aStream);
      const rawDur = Number(probe?.format?.duration);
      if (Number.isFinite(rawDur) && rawDur > 0) {
        durationSeconds = Math.round(rawDur);
      }
    } catch (probeErr: any) {
      console.warn('[sessions/convert-mp4] ffprobe warning:', probeErr?.message);
    }

    // 3. Convert / Remux to MP4
    let ffmpegArgs: string[];
    if (videoCodec === 'h264' && (!hasAudio || audioCodec === 'aac')) {
      updateJob({ stage: 'Remuxing video to MP4 (lossless fast copy)...' });
      ffmpegArgs = ['-y', '-i', tmpIn, '-c', 'copy', '-movflags', '+faststart', tmpOut];
    } else if (videoCodec === 'h264') {
      updateJob({ stage: 'Converting audio to AAC and packaging MP4...' });
      ffmpegArgs = ['-y', '-i', tmpIn, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', tmpOut];
    } else {
      updateJob({ stage: 'Transcoding video to H.264 MP4 (this may take a few minutes)...' });
      ffmpegArgs = [
        '-y',
        '-i', tmpIn,
        '-c:v', 'libx264',
        '-preset', 'veryfast',
        '-crf', '20',
        '-pix_fmt', 'yuv420p',
        '-c:a', 'aac',
        '-b:a', '192k',
        '-movflags', '+faststart',
        tmpOut,
      ];
    }

    await execFileAsync(ffmpegPath, ffmpegArgs, { maxBuffer: 1024 * 1024 * 10 });

    if (!fs.existsSync(tmpOut)) {
      throw new Error('Converted MP4 output file was not created.');
    }

    // 4. Upload converted MP4 to R2
    updateJob({ stage: 'Uploading converted MP4 to Cloudflare storage...' });
    const mp4Key = `sessions/${userId}/${Date.now()}_${baseName}.mp4`;
    let publicUrl = '';

    if (s3 && process.env.R2_BUCKET_NAME) {
      const parallelUpload = new Upload({
        client: s3,
        params: {
          Bucket: process.env.R2_BUCKET_NAME,
          Key: mp4Key,
          Body: fs.createReadStream(tmpOut),
          ContentType: 'video/mp4',
        },
        queueSize: 4,
        partSize: 10 * 1024 * 1024,
      });

      parallelUpload.on('httpUploadProgress', (p) => {
        if (p.total) {
          const pct = Math.round(((p.loaded || 0) / p.total) * 100);
          updateJob({ stage: `Uploading converted MP4: ${pct}%` });
        }
      });

      await parallelUpload.done();
      const publicBase = (process.env.R2_PUBLIC_URL || '').replace(/\/+$/, '');
      publicUrl = `${publicBase}/${mp4Key}`;
    } else {
      const fallbackDir = path.join(process.cwd(), '.storage-beta-fallback', path.dirname(mp4Key));
      fs.mkdirSync(fallbackDir, { recursive: true });
      fs.copyFileSync(tmpOut, path.join(process.cwd(), '.storage-beta-fallback', mp4Key));
      publicUrl = `/api/storage/raw/${encodeURI(mp4Key)}`;
    }

    // 5. Delete temporary raw non-MP4 upload
    await deleteBlob(rawKey).catch(() => null);

    updateJob({
      status: 'done',
      stage: 'MP4 conversion complete!',
      publicUrl,
      key: mp4Key,
      durationSeconds,
    });
  } catch (err: any) {
    console.error('[sessions/convert-mp4] Job failed:', err);
    updateJob({
      status: 'error',
      stage: 'Conversion failed',
      error: err?.message || 'Failed to convert video to MP4.',
    });
  } finally {
    try { if (fs.existsSync(tmpIn)) fs.unlinkSync(tmpIn); } catch {}
    try { if (fs.existsSync(tmpOut)) fs.unlinkSync(tmpOut); } catch {}
    try { if (fs.existsSync(tempDir)) fs.rmdirSync(tempDir); } catch {}
  }
}

export async function POST(request: NextRequest) {
  try {
    const db = await createDbServerClient();
    const { data: { user } } = await db.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const isAdmin = isUserAdmin({
      email: user.email,
      discordId: user.user_metadata?.discord_id || user.user_metadata?.provider_id || user.id,
      username: user.user_metadata?.display_name,
      role: user.role,
      userMetadata: user.user_metadata,
      roles: user.user_metadata?.roles,
    });

    if (!isAdmin) {
      return NextResponse.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
    }

    const { key, publicUrl } = await request.json();
    if (!key || !publicUrl) {
      return NextResponse.json({ error: 'key and publicUrl are required.' }, { status: 400 });
    }

    const jobs = getJobMap();
    const now = Date.now();
    // Prune jobs older than 30 minutes
    for (const [id, j] of jobs.entries()) {
      if (now - j.createdAt > 30 * 60 * 1000) {
        jobs.delete(id);
      }
    }

    const jobId = (await import('crypto')).randomUUID();
    jobs.set(jobId, {
      jobId,
      status: 'converting',
      stage: 'Preparing MP4 converter...',
      createdAt: now,
    });

    // Run conversion asynchronously so HTTP request returns immediately (no Cloudflare 524 timeout)
    runConversionJob(jobId, key, publicUrl, user.id).catch((err) => {
      console.error('[sessions/convert-mp4] Unhandled job error:', err);
    });

    return NextResponse.json({ jobId, status: 'converting' });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Failed to start conversion.' }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const jobId = searchParams.get('jobId');
  if (!jobId) {
    return NextResponse.json({ error: 'jobId is required.' }, { status: 400 });
  }

  const job = getJobMap().get(jobId);
  if (!job) {
    return NextResponse.json({ error: 'Conversion job not found or expired.' }, { status: 404 });
  }

  return NextResponse.json(job);
}
