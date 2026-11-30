import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_MARQUEE_CONFIG, DEFAULT_SHOWCASE_CONFIG } from '@/lib/hero/heroConfig';
import { GET, PATCH } from './route';

const mockGetUser = vi.fn();
const mockProfileSingle = vi.fn();
const mockSettingsMaybeSingle = vi.fn();
const mockSettingsUpsert = vi.fn();

vi.mock('@/lib/supabaseAdmin', () => ({
  getSupabaseAdmin: () => ({
    auth: {
      getUser: mockGetUser,
    },
    from: (table: string) => {
      if (table === 'user_profiles') {
        return {
          select: () => ({
            eq: () => ({
              single: mockProfileSingle,
            }),
          }),
        };
      }
      if (table === 'site_settings') {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: mockSettingsMaybeSingle,
            }),
          }),
          upsert: mockSettingsUpsert,
        };
      }
      throw new Error(`Unexpected table ${table}`);
    },
  }),
}));

describe('/api/admin/hero', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rechaza GET sin token con 401', async () => {
    const res = await GET(new Request('http://localhost:4028/api/admin/hero'));
    expect(res.status).toBe(401);
  });

  it('rechaza PATCH de usuario no-admin con 403', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'u1' } }, error: null });
    mockProfileSingle.mockResolvedValue({ data: { role: 'customer' }, error: null });

    const res = await PATCH(
      new Request('http://localhost:4028/api/admin/hero', {
        method: 'PATCH',
        headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      })
    );
    expect(res.status).toBe(403);
  });

  it('guarda configuración válida con 200', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'admin-1' } }, error: null });
    mockProfileSingle.mockResolvedValue({ data: { role: 'admin' }, error: null });
    mockSettingsUpsert.mockResolvedValue({ error: null });

    const payload = {
      mediaType: 'image',
      mediaUrl:
        'https://kdzhyalorvjqxhybtdil.supabase.co/storage/v1/object/public/media/hero/123.jpg',
      title: 'VERANO EN POV',
      subtitle: 'Llevá tu cámara a todos lados',
      ctaLabel: 'VER PROMOS',
      overlayOpacity: 0.5,
    };

    const res = await PATCH(
      new Request('http://localhost:4028/api/admin/hero', {
        method: 'PATCH',
        headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
    );

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.ok).toBe(true);
    expect(json.config).toMatchObject({
      ...payload,
      marquee: DEFAULT_MARQUEE_CONFIG,
      showcase: DEFAULT_SHOWCASE_CONFIG,
    });
    expect(json.config.slides).toHaveLength(1);
    expect(mockSettingsUpsert).toHaveBeenCalledTimes(1);
  });
});
