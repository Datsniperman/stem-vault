import { NextRequest, NextResponse } from 'next/server';
import { getDbPool } from '@/lib/db/pool';
import { createDbServerClient } from '@/lib/db/server';
import { isUserAdmin } from '@/lib/auth/admin';
import { announceSession } from '@/lib/discord';

export const dynamic = 'force-dynamic';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const db = await createDbServerClient();
    const {
      data: { user },
    } = await db.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const pool = getDbPool();
    let isDbAdmin = false;
    try {
      const pRes = await pool.query(`SELECT role FROM public.profiles WHERE id = $1`, [user.id]);
      if (pRes.rows[0]?.role === 'admin') isDbAdmin = true;
    } catch {}

    const isAdmin =
      isDbAdmin ||
      user.role === 'admin' ||
      isUserAdmin({
        email: user.email,
        discordId: user.user_metadata?.discord_id || user.user_metadata?.provider_id || (user.identities && user.identities[0]?.id),
        username: user.user_metadata?.server_display_name || user.user_metadata?.display_name,
        role: user.role,
        userMetadata: user.user_metadata,
        roles: (user as any).roles || user.user_metadata?.roles,
      });

    if (!isAdmin) {
      return NextResponse.json({ error: 'Forbidden: Admin access required.' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const force = searchParams.get('force') === 'true';

    const res = await pool.query(
      `SELECT id, title, description, thumbnail_url, duration_seconds, presenter, required_tier, discord_message_id, discord_thread_id
       FROM public.recorded_sessions
       WHERE id = $1
       LIMIT 1`,
      [id]
    );

    if (res.rows.length === 0) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }

    const session = res.rows[0];

    if (session.discord_message_id && session.discord_thread_id && !force) {
      return NextResponse.json({
        success: true,
        alreadyPublished: true,
        messageId: session.discord_message_id,
        threadId: session.discord_thread_id,
      });
    }

    const discordId =
      user.user_metadata?.discord_id ||
      user.user_metadata?.provider_id ||
      (user.identities && user.identities[0]?.id) ||
      null;
    const uploaderHandle =
      user.user_metadata?.server_display_name ||
      user.user_metadata?.display_name ||
      user.email?.split('@')[0] ||
      'Staff';

    const { messageId, threadId } = await announceSession({
      sessionId: session.id,
      title: session.title,
      description: session.description,
      presenter: session.presenter,
      durationSeconds: session.duration_seconds,
      thumbnailUrl: session.thumbnail_url,
      requiredTier: session.required_tier,
      uploaderHandle,
      discordId,
    });

    if (!messageId) {
      return NextResponse.json(
        { error: 'Discord bot failed to publish announcement. Check bot token and channel permissions.' },
        { status: 500 }
      );
    }

    await pool.query(
      `UPDATE public.recorded_sessions
       SET discord_message_id = $1, discord_thread_id = $2, updated_at = now()
       WHERE id = $3`,
      [messageId, threadId, session.id]
    );

    return NextResponse.json({
      success: true,
      messageId,
      threadId,
    });
  } catch (err: any) {
    console.error('[sessions/publish] Error:', err);
    return NextResponse.json({ error: err.message || 'Failed to publish to Discord.' }, { status: 500 });
  }
}
