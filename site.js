import { getSupabase } from './supabase-client.js';
const supabase = await getSupabase();
const $ = (selector, root = document) => root.querySelector(selector);
const cfg = window.AYAN_CONFIG || {};
const phone = cfg.WHATSAPP_NUMBER || '971563312936';
const isArabic = document.documentElement.lang === 'ar';
const messages = isArabic ? {required:'يرجى تعبئة جميع الحقول المطلوبة.',notConfigured:'لم يتم إعداد حفظ الطلبات عبر الموقع بعد. تم تجهيز طلبك لإرساله عبر واتساب.',success:'شكراً لك. تم استلام طلبك وسيتواصل معك فريقنا.',failed:'تعذر حفظ طلبك. يرجى التواصل معنا عبر الهاتف أو واتساب.'} : {required:'Please complete all required fields.',notConfigured:'Online enquiry storage is not configured yet. Your request has been prepared for WhatsApp.',success:'Thank you. Your enquiry has been received. Our team will contact you.',failed:'We could not save your enquiry. Please contact us by phone or WhatsApp.'};

$('#year') && ($('#year').textContent = new Date().getFullYear());

// Moving estimate calculator. Prices are indicative starting estimates only.
const rates = {1:{base:699,crew:'2–3 movers + driver',truck:'3-ton truck'},2:{base:1099,crew:'4 movers + driver',truck:'5-ton truck'},3:{base:1799,crew:'5 movers + driver',truck:'7-ton truck'},4:{base:2399,crew:'6 movers + driver',truck:'10-ton truck'}};
const byId = id => document.getElementById(id);
function estimate() {
  if (!byId('homeSize')) return;
  const home = rates[byId('homeSize').value];
  if (!home) return;
  let low = home.base;
  low += ({none:0,partial:120,full:260})[byId('packing')?.value] || 0;
  if (byId('access')?.value === 'stairs') low += 150;
  low += ({same:0,near:150,long:350})[byId('distance')?.value] || 0;
  if (byId('dismantle')?.checked) low += 100;
  if (byId('cleaning')?.checked) low += 180;
  if (byId('priceRange')) byId('priceRange').textContent = `AED ${low.toLocaleString('en-US')} – ${Math.round(low*1.2).toLocaleString('en-US')}`;
  if (byId('truckInfo')) byId('truckInfo').textContent = `${home.crew} · ${home.truck}`;
}
['homeSize','packing','access','distance','dismantle','cleaning'].forEach(id => byId(id)?.addEventListener('change', estimate));
estimate();

const quoteForm = $('#quoteForm');
quoteForm?.addEventListener('submit', async event => {
  event.preventDefault();
  const form = new FormData(quoteForm);
  const data = Object.fromEntries(form.entries());
  data.required_services = [...quoteForm.querySelectorAll('[name="required_services"]:checked')].map(el => el.value);
  data.moving_date = data.moving_date || null; // PostgreSQL date fields require NULL, not an empty string.
  data.email = data.email?.trim() || null;
  data.message = data.message?.trim() || null;
  data.status = 'pending';
  const message = $('#formMessage');
  const submit = quoteForm.querySelector('[type="submit"]');
  if (!data.customer_name?.trim() || !data.phone?.trim() || !data.moving_from?.trim() || !data.moving_to?.trim()) {
    message.textContent = messages.required; return;
  }
  if (!supabase) {
    const text = `Quote request\nName: ${data.customer_name}\nPhone: ${data.phone}\nEmail: ${data.email || '-'}\nFrom: ${data.moving_from}\nTo: ${data.moving_to}\nDate: ${data.moving_date || '-'}\nProperty: ${data.property_type || '-'}\nServices: ${data.required_services.join(', ') || '-'}\nMessage: ${data.message || '-'}`;
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
    message.textContent = messages.notConfigured;
    return;
  }
  submit.disabled = true;
  try {
    const { data: saved, error } = await supabase.from('enquiries').insert(data).select('id').single();
    if (error) throw error;
    message.textContent = messages.success;
    try {
      await fetch('/.netlify/functions/notify-enquiry', {
        method: 'POST', headers: {'Content-Type':'application/json'},
        body: JSON.stringify({ enquiry_id: saved.id })
      });
    } catch (notifyError) { console.warn('Enquiry was saved; email notification was unavailable.', notifyError); }
    window.ayanTrackLead?.();
    quoteForm.reset();
  } catch (error) {
    console.error('Enquiry submission failed:', error);
    message.textContent = messages.failed;
  } finally { submit.disabled = false; }
});

const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
async function loadLatestPosts() {
  const box = $('#latestPosts');
  if (!box || !supabase) return;
  const {data, error} = await supabase.from('posts').select('title,slug,excerpt,cover_image,published_at').eq('status','published').order('published_at',{ascending:false}).limit(3);
  if (error) { console.warn(error); return; }
  if (!data?.length) { box.innerHTML = '<p class="muted">No updates have been published yet.</p>'; return; }
  box.innerHTML = data.map(post => `<article class="post-card">${post.cover_image ? `<img src="${escapeHtml(post.cover_image)}" alt="${escapeHtml(post.title)}" loading="lazy">` : ''}<div><small>${post.published_at ? new Date(post.published_at).toLocaleDateString() : ''}</small><h3><a href="/blog/${encodeURIComponent(post.slug)}">${escapeHtml(post.title)}</a></h3><p>${escapeHtml(post.excerpt || '')}</p></div></article>`).join('');
}
loadLatestPosts();

// Optional tracking is only loaded after explicit analytics consent.
(function consentAndTracking() {
  const ids = window.AYAN_PUBLIC_CONFIG || {};
  const consentKey = 'ayan_cookie_consent';
  const accepted = localStorage.getItem(consentKey) === 'accepted';
  if (!localStorage.getItem(consentKey)) {
    const banner = document.createElement('aside');
    banner.className = 'cookie-banner';
    banner.setAttribute('aria-label', 'Cookie preferences');
    banner.innerHTML = '<span>Optional analytics and advertising cookies are used only with your consent.</span><button type="button" data-accept>Accept</button><button type="button" class="cookie-reject" data-reject>Reject</button>';
    document.body.appendChild(banner);
    banner.querySelector('[data-accept]').onclick = () => { localStorage.setItem(consentKey,'accepted'); banner.remove(); loadTags(); };
    banner.querySelector('[data-reject]').onclick = () => { localStorage.setItem(consentKey,'rejected'); banner.remove(); };
  } else if (accepted) loadTags();
  function loadTags() {
    if ((ids.analyticsId || ids.googleAdsId) && !window.gtag) {
      const primaryId = ids.analyticsId || ids.googleAdsId;
      const script = document.createElement('script'); script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(primaryId)}`;
      document.head.appendChild(script); window.dataLayer = window.dataLayer || [];
      window.gtag = function(){window.dataLayer.push(arguments)};
      window.gtag('js', new Date());
      if (ids.analyticsId) window.gtag('config', ids.analyticsId);
      if (ids.googleAdsId) window.gtag('config', ids.googleAdsId);
    }
    if (ids.metaPixelId && !window.fbq) {
      !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
      window.fbq('init', ids.metaPixelId); window.fbq('track','PageView');
    }
    if (ids.googleAdsId && window.gtag) window.gtag('config', ids.googleAdsId);
  }
  window.ayanTrackLead = () => {
    if (window.gtag && ids.googleAdsId && ids.googleAdsConversionLabel) window.gtag('event','conversion',{send_to:`${ids.googleAdsId}/${ids.googleAdsConversionLabel}`});
    if (window.fbq) window.fbq('track','Lead');
  };
})();
