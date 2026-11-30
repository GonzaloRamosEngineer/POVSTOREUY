-- Configuración editable del Hero de la Home (y futuras configuraciones del sitio).
-- Ejecutar en Supabase Studio. Idempotente.

CREATE TABLE IF NOT EXISTS public.site_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_read_home_hero" ON public.site_settings;
CREATE POLICY "public_read_home_hero"
  ON public.site_settings
  FOR SELECT
  TO anon, authenticated
  USING (key = 'home_hero');

DROP POLICY IF EXISTS "admins_manage_site_settings" ON public.site_settings;
CREATE POLICY "admins_manage_site_settings"
  ON public.site_settings
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

INSERT INTO public.site_settings (key, value)
VALUES (
  'home_hero',
  '{
    "mediaType": "video",
    "mediaUrl": "https://kdzhyalorvjqxhybtdil.supabase.co/storage/v1/object/public/media/BannerVideo.mp4",
    "title": "GRABÁ TU VIDA EN POV",
    "subtitle": "Cámaras y kits para capturar cada momento",
    "ctaLabel": "VER KITS",
    "overlayOpacity": 0.65
  }'::jsonb
)
ON CONFLICT (key) DO NOTHING;
