const isArabic = document.documentElement.lang === 'ar' || document.documentElement.dir === 'rtl' || location.pathname.startsWith('/ar/');
const t = isArabic ? {
  home:'الرئيسية',about:'من نحن',services:'خدماتنا',gallery:'معرض الصور',blog:'المدونة',contact:'اتصل بنا',quote:'اطلب عرض سعر',
  tagline:'انتقالك مسؤوليتنا',coverage:'نخدم جميع أنحاء الإمارات',availability:'متاحون 24/7',
  call:'اتصل بنا',email:'البريد الإلكتروني',address:'الراشدية 2، عجمان، الإمارات العربية المتحدة',
  privacy:'سياسة الخصوصية',terms:'الشروط والأحكام',rights:'جميع الحقوق محفوظة.'
} : {
  home:'Home',about:'About',services:'Services',gallery:'Gallery',blog:'Blog',contact:'Contact',quote:'Get a quote',
  tagline:'Your Move, Our Responsibility.',coverage:'Serving all UAE',availability:'Available 24/7',
  call:'Call / WhatsApp',email:'Email',address:'Al Rashidiya 2, Ajman, United Arab Emirates',
  privacy:'Privacy Policy',terms:'Terms & Conditions',rights:'All rights reserved.'
};
const links = isArabic ? [
  ['/ar/index.html',t.home],['/ar/about.html',t.about],['/ar/services.html',t.services],['/ar/gallery.html',t.gallery],['/ar/blog/index.html',t.blog],['/ar/contact.html',t.contact]
] : [
  ['/','Home'],['/about.html','About'],['/services.html','Services'],['/gallery.html','Gallery'],['/blog/','Blog'],['/contact.html','Contact']
];
const header = document.createElement('header');
header.className = 'site-header';
header.innerHTML = `<div class="container nav-wrap"><a class="brand" href="${isArabic?'/ar/index.html':'/'}"><span class="brand-mark">A</span><span class="brand-text"><strong>AYAN</strong><small>MOVERS &amp; PACKERS</small></span></a><button class="menu-toggle" type="button" aria-label="${isArabic?'فتح القائمة':'Toggle navigation'}" aria-expanded="false">☰</button><nav class="nav-links" aria-label="${isArabic?'التنقل الرئيسي':'Main navigation'}">${links.map(([href,label])=>`<a href="${href}">${label}</a>`).join('')}<a href="${isArabic?'/':'/ar/index.html'}" lang="${isArabic?'en':'ar'}">${isArabic?'English':'العربية'}</a><a class="btn btn-small" href="${isArabic?'/ar/quote.html':'/quote.html'}">${t.quote} ↗</a></nav></div>`;
const oldHeader = document.querySelector('.site-header');
if (oldHeader) oldHeader.replaceWith(header); else document.body.insertBefore(header,document.body.firstChild);
header.querySelector('.menu-toggle').addEventListener('click',()=>{const nav=header.querySelector('.nav-links');const open=nav.classList.toggle('open');header.querySelector('.menu-toggle').setAttribute('aria-expanded',String(open));});
const footer = document.createElement('footer');
footer.className='site-footer';
footer.innerHTML=`<div class="container"><div class="footer-grid"><div><a class="brand" href="${isArabic?'/ar/index.html':'/'}"><span class="brand-mark">A</span><span class="brand-text"><strong>AYAN</strong><small>MOVERS &amp; PACKERS</small></span></a><p>${t.tagline}</p><span>${t.address}</span><p>${t.coverage} · ${t.availability}</p></div><div><h3>${t.call}</h3><p><a href="tel:+971563312936">056 331 2936</a></p><p><a href="https://wa.me/971563312936" target="_blank" rel="noopener">WhatsApp: +971 56 331 2936</a></p></div><div><h3>${t.email}</h3><p><a href="mailto:ayanmovers99@gmail.com">ayanmovers99@gmail.com</a></p><p><a href="${isArabic?'/ar/privacy.html':'/privacy.html'}">${t.privacy}</a></p><p><a href="${isArabic?'/ar/terms.html':'/terms.html'}">${t.terms}</a></p></div></div><div class="footer-bottom"><span>© <span data-year></span> Ayan Movers &amp; Packers. ${t.rights}</span><span>${t.coverage}</span></div></div>`;
document.body.appendChild(footer);
footer.querySelector('[data-year]').textContent=new Date().getFullYear();
const wa=document.createElement('a');wa.className='floating-whatsapp';wa.href='https://wa.me/971563312936';wa.target='_blank';wa.rel='noopener';wa.setAttribute('aria-label',isArabic?'تواصل معنا عبر واتساب':'Chat with Ayan Movers on WhatsApp');wa.textContent='◉';document.body.appendChild(wa);
