import { getSupabaseAdmin } from '@/lib/supabaseAdmin';
import {
  DEFAULT_HERO_CONFIG,
  HOME_HERO_SETTING_KEY,
  HeroConfig,
  normalizeHeroConfig,
} from './heroConfig';

export interface HeroConfigLookupResult {
  config: HeroConfig;
  isDefault: boolean;
  tableReady: boolean;
}

export async function getHeroConfigWithMeta(): Promise<HeroConfigLookupResult> {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('site_settings')
      .select('value')
      .eq('key', HOME_HERO_SETTING_KEY)
      .maybeSingle();

    if (error) {
      const msg = String(error.message || '');
      const tableMissing =
        error.code === '42P01' ||
        error.code === 'PGRST205' ||
        msg.includes('site_settings');
      return {
        config: { ...DEFAULT_HERO_CONFIG },
        isDefault: true,
        tableReady: !tableMissing,
      };
    }

    if (!data?.value) {
      return {
        config: { ...DEFAULT_HERO_CONFIG },
        isDefault: true,
        tableReady: true,
      };
    }

    return {
      config: normalizeHeroConfig(data.value),
      isDefault: false,
      tableReady: true,
    };
  } catch {
    return {
      config: { ...DEFAULT_HERO_CONFIG },
      isDefault: true,
      tableReady: false,
    };
  }
}

export async function getHeroConfig(): Promise<HeroConfig> {
  const { config } = await getHeroConfigWithMeta();
  return config;
}
