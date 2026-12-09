import { createClient } from '@supabase/supabase-js';
const staticPaths = [
  '/', '/about.html', '/services.html', '/services/house-moving.html',
  '/services/apartment-moving.html', '/services/villa-moving.html',
  '/services/office-relocation.html', '/services/packing.html',
  '/services/loading.html', '/services/truck-rental.html', '/gallery.html',
  '/blog/', '/contact.html', '/quote.html', '/privacy.html', '/terms.html',
  '/ar/index.html', '/ar/about.html', '/ar/services.html', '/ar/gallery.html',
  '/ar/blog/index.html', '/ar/contact.html', '/ar/quote.html', '/ar/privacy.html',
  '/ar/terms.html', '/ar/services/house-moving.html', '/ar/services/apartment-moving.html',
  '/ar/services/villa-moving.html', '/ar/services/office-relocation.html',
  '/ar/services/packing.html', '/ar/services/loading.html', '/ar/services/truck-rental.html'
];
const xmlEscape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
export default async () => {
  const base = (process.env.SITE_URL || process.env.URL || 'https://YOUR-DOMAIN').replace(/\/$/,'');
  const urls = new Set(staticPaths.map(path => `${base}${path}`));
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (url && key) {
    try {
      const db = createClient(url,key);
      const {data} = await db.from('posts').select('slug,updated_at,published_at').eq('status','published').limit(5000);
      for (const post of data || []) {
        urls.add(`${base}/blog/${encodeURIComponent(post.slug)}`);
        urls.add(`${base}/ar/blog/${encodeURIComponent(post.slug)}`);
      }
    } catch (error) { console.error('Sitemap blog query failed:',error); }
  }
  const body = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${[...urls].map(loc=>`<url><loc>${xmlEscape(loc)}</loc></url>`).join('')}</urlset>`;
  return new Response(body,{status:200,headers:{'Content-Type':'application/xml; charset=utf-8','Cache-Control':'public, max-age=900','X-Content-Type-Options':'nosniff'}});
};
