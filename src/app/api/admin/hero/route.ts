import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';
import { adminHeroMessages } from '@/messages/adminHeroMessages';
import {
  HOME_HERO_SETTING_KEY,
  validateHeroPayload,
} from '@/lib/hero/heroConfig';
import { getHeroConfigWithMeta } from '@/lib/hero/getHeroConfig';

export const dynamic = 'force-dynamic';

function json(status: number, body: unknown) {
  return NextResponse.json(body, { status });
}

function getBearerToken(req: Request) {
  const h = req.headers.get('authorization') || '';
  if (!h.toLowerCase().startsWith('bearer ')) return null;
  return h.slice(7).trim();
}

async function requireAdmin(req: Request) {
  const { auth } = adminHeroMessages;
  const token = getBearerToken(req);
  if (!token) return { ok: false as const, res: json(401, { error: auth.missingToken }) };

  const supabase = getSupabaseAdmin();
  const { data: userData, error: uErr } = await supabase.auth.getUser(token);
  const user = userData?.user;
  if (uErr || !user) return { ok: false as const, res: json(401, { error: auth.invalidToken }) };

  const { data: profile, error: pErr } = await supabase
    .from('user_profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (pErr || !profile || profile.role !== 'admin') {
    return { ok: false as const, res: json(403, { error: auth.adminRequired }) };
  }

  return { ok: true as const, supabase };
}

export async function GET(req: Request) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return gate.res;

  const result = await getHeroConfigWithMeta();
  return json(200, result);
}

export async function PATCH(req: Request) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return gate.res;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json(400, { error: adminHeroMessages.validation.invalidBody });
  }

  const parsed = validateHeroPayload(body);
  if (!parsed.ok) {
    return json(400, { error: (parsed as { ok: false; error: string }).error });
  }

  const { error } = await gate.supabase
    .from('site_settings')
    .upsert(
      {
        key: HOME_HERO_SETTING_KEY,
        value: parsed.value,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' }
    );

  if (error) {
    const msg = String(error.message || '');
    const tableMissing =
      error.code === '42P01' ||
      error.code === 'PGRST205' ||
      msg.includes('site_settings');

    if (tableMissing) {
      return json(503, { error: adminHeroMessages.persistence.tableMissing });
    }

    return json(500, {
      error: adminHeroMessages.persistence.saveError,
      details: error.message,
    });
  }

  return json(200, { ok: true, config: parsed.value });
}
