import { getSupabase } from './supabase-client.js';
const container=document.querySelector('[data-media-gallery]');
if(container){
  const db=await getSupabase();
  if(db){
    const {data,error}=await db.storage.from('site-media').list('',{limit:100,sortBy:{column:'created_at',order:'desc'}});
    if(!error){
      const items=(data||[]).filter(item=>item.id&&item.name);
      const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
      const cards=items.map(item=>{
        const {data:publicData}=db.storage.from('site-media').getPublicUrl(item.name);
        const url=esc(publicData.publicUrl);const type=item.metadata?.mimetype||'';
        if(type.startsWith('video/'))return `<article class="gallery-media"><video controls preload="metadata" src="${url}"></video><p>${esc(item.name)}</p></article>`;
        if(type.startsWith('image/'))return `<article class="gallery-media"><img src="${url}" alt="Ayan Movers & Packers gallery media" loading="lazy"><p>${esc(item.name)}</p></article>`;
        return '';
      }).join('');
      if(cards)container.innerHTML=cards;
    }
  }
}
