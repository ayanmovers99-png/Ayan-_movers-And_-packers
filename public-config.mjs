// This endpoint exposes only browser-safe values. The Supabase anon/publishable
// key is designed for public clients and must be protected by RLS. Never return
// SUPABASE_SERVICE_ROLE_KEY or any other server secret from this function.
export default async () => {
  const supabaseUrl = process.env.SUPABASE_URL || '';
  const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY || '';
  const body = {
    supabaseUrl,
    supabaseAnonKey,
    analyticsId: process.env.GOOGLE_ANALYTICS_ID || '',
    metaPixelId: process.env.META_PIXEL_ID || '',
    googleAdsId: process.env.GOOGLE_ADS_ID || '',
    googleAdsConversionLabel: process.env.GOOGLE_ADS_CONVERSION_LABEL || '',
    facebookUrl: process.env.FACEBOOK_URL || '',
    instagramUrl: process.env.INSTAGRAM_URL || ''
  };
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff'
    }
  });
};
