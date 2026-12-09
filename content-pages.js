import { getSupabase } from './supabase-client.js';
const supabase = await getSupabase();
const isArabic = document.documentElement.lang === 'ar';
const blogBase = isArabic ? '/ar/blog/' : '/blog/';
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const target = document.querySelector('[data-post-list]');
if (target) {
  if (!supabase) target.innerHTML = '<p>Blog updates will appear here once the site database is configured.</p>';
  else {
    const {data,error} = await supabase.from('posts').select('title,slug,excerpt,cover_image,published_at').eq('status','published').order('published_at',{ascending:false});
    if (error) target.textContent = 'Unable to load posts right now.';
    else target.innerHTML = (data || []).map(post => `<article class="post-card">${post.cover_image ? `<img src="${escapeHtml(post.cover_image)}" alt="${escapeHtml(post.title)}" loading="lazy">` : ''}<h2><a href="${blogBase}${encodeURIComponent(post.slug)}">${escapeHtml(post.title)}</a></h2><p>${escapeHtml(post.excerpt || '')}</p><small>${post.published_at ? new Date(post.published_at).toLocaleDateString() : ''}</small></article>`).join('') || '<p>No updates published yet.</p>';
  }
}
const article = document.querySelector('[data-post]');
if (article) {
  const slug = new URLSearchParams(location.search).get('slug') || (location.pathname.match(/^\/(?:ar\/)?blog\/([^/]+)\/?$/)?.[1] || null);
  if (!supabase || !slug) article.textContent = 'Article unavailable.';
  else {
    const {data,error} = await supabase.from('posts').select('title,body,cover_image,published_at,seo_title,seo_description').eq('slug',slug).eq('status','published').maybeSingle();
    if (error || !data) article.innerHTML = '<h1>Post not found</h1>';
    else {
      document.title = `${data.seo_title || data.title} | Ayan Movers & Packers`;
      if (data.seo_description) { let meta = document.querySelector('meta[name="description"]'); if(!meta){meta=document.createElement('meta');meta.name='description';document.head.appendChild(meta);} meta.content=data.seo_description; }
      const setOg=(property,content)=>{let tag=document.querySelector(`meta[property=\"${property}\"]`);if(!tag){tag=document.createElement('meta');tag.setAttribute('property',property);document.head.appendChild(tag);}tag.content=content;};
      setOg('og:title',data.seo_title||data.title);setOg('og:description',data.seo_description||data.title);if(data.cover_image)setOg('og:image',data.cover_image);
      article.innerHTML = `<h1>${escapeHtml(data.title)}</h1>${data.cover_image ? `<img class="article-cover" src="${escapeHtml(data.cover_image)}" alt="${escapeHtml(data.title)}">` : ''}<small>${data.published_at ? new Date(data.published_at).toLocaleDateString() : ''}</small><div class="article-body">${escapeHtml(data.body).replace(/\r?\n/g,'<br>')}</div><div class="share-actions"><button type="button" class="btn btn-outline" data-share-article>${isArabic ? 'مشاركة المقال' : 'Share article'}</button></div>`;
      article.querySelector('[data-share-article]').addEventListener('click',async()=>{const shareData={title:data.seo_title||data.title,text:data.seo_description||data.title,url:location.href};try{if(navigator.share)await navigator.share(shareData);else{await navigator.clipboard.writeText(location.href);article.querySelector('[data-share-article]').textContent=isArabic?'تم نسخ الرابط':'Link copied';}}catch(error){if(error.name!=='AbortError')console.warn('Share unavailable',error);}});
    }
  }
}
