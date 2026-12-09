import { getSupabase } from './supabase-client.js';
const container=document.querySelector('[data-offers-list]');
if(container){
  const db=await getSupabase();
  if(db){
    const {data,error}=await db.from('offers').select('title,description,badge,cta_text,cta_url').eq('active',true).order('sort_order');
    if(!error&&data?.length){
      const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
      const safeHref=value=>{try{const u=new URL(value,location.origin);return ['https:','http:'].includes(u.protocol)?u.href:'/quote.html'}catch{return '/quote.html'}};
      container.innerHTML=data.map(item=>`<article class="offer-card">${item.badge?`<span class="offer-badge">${esc(item.badge)}</span>`:''}<h3>${esc(item.title)}</h3><p>${esc(item.description||'')}</p><a class="btn btn-small" href="${esc(safeHref(item.cta_url))}">${esc(item.cta_text||'Get a quote')} →</a></article>`).join('');
      container.hidden=false;
    }
  }
}
