import { getSupabase } from './supabase-client.js';
const container=document.querySelector('[data-services-list]');
if(container){
  const db=await getSupabase();
  if(db){
    const {data,error}=await db.from('services').select('name,slug,description,sort_order').eq('active',true).order('sort_order');
    if(!error&&data?.length){
      const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
      const urls={'house-moving':'house-moving','apartment-moving':'apartment-moving','villa-moving':'villa-moving','office-relocation':'office-relocation','packing':'packing','loading':'loading','truck-rental':'truck-rental'};
      container.innerHTML=data.map((s,i)=>`<a class="feature-card" href="/services/${urls[s.slug]||encodeURIComponent(s.slug)}.html"><span>${String(i+1).padStart(2,'0')}</span><h3>${esc(s.name)}</h3><p>${esc(s.description||'Contact us to discuss this service.')}</p></a>`).join('');
    }
  }
}
