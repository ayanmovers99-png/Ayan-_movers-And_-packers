import { getSupabase } from '../assets/js/supabase-client.js';
const db = await getSupabase();
const $ = (selector, root=document) => root.querySelector(selector);
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const setMessage = (selector, text, isError=false) => { const el=$(selector); if(el){el.textContent=text;el.classList.toggle('error-message',isError);} };

const loginForm = $('#loginForm');
if (loginForm) {
  loginForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (!db) return setMessage('#loginMessage','Supabase is not configured. Add the public Supabase URL and anon/publishable key to Netlify environment variables.',true);
    const form = new FormData(loginForm);
    const button = loginForm.querySelector('button[type="submit"]');
    button.disabled = true;
    const {error} = await db.auth.signInWithPassword({email:String(form.get('email')).trim(),password:form.get('password')});
    button.disabled = false;
    if (error) return setMessage('#loginMessage',error.message,true);
    location.replace('/admin/dashboard.html');
  });
}
if ($('#logoutBtn')) startDashboard();

async function startDashboard() {
  if (!db) { location.replace('/admin/login.html'); return; }
  const {data:{session}} = await db.auth.getSession();
  if (!session) { location.replace('/admin/login.html'); return; }
  const {data:profile,error} = await db.from('profiles').select('role,display_name,email').eq('id',session.user.id).single();
  if (error || !profile || !['owner','editor'].includes(profile.role)) {
    alert('Your account profile is missing or does not have an allowed role. Ask the Owner to check Supabase Authentication and profiles.');
    await db.auth.signOut(); location.replace('/admin/login.html'); return;
  }
  window.ayanRole = profile.role;
  $('#whoami').textContent = `Signed in: ${session.user.email} · ${profile.role.toUpperCase()}`;
  if (profile.role !== 'owner') document.querySelectorAll('[data-owner]').forEach(element => element.remove());
  $('#logoutBtn').onclick = async () => { await db.auth.signOut(); location.replace('/admin/login.html'); };
  document.querySelectorAll('[data-tab]').forEach(button => button.addEventListener('click', () => {
    document.querySelectorAll('[data-tab]').forEach(item => item.removeAttribute('aria-current'));
    button.setAttribute('aria-current','true');
    document.querySelectorAll('.admin-section').forEach(section => section.classList.add('hidden'));
    $('#'+button.dataset.tab)?.classList.remove('hidden');
  }));
  $('#saveDraft').onclick = () => savePost('draft');
  $('#publishPost').onclick = () => savePost('published');
  $('#schedulePost').onclick = () => savePost('scheduled');
  $('#postForm').onsubmit = event => {event.preventDefault(); savePost('draft');};
  $('#uploadMedia').onclick = uploadMedia;
  $('#inviteForm').onsubmit = inviteEditor;
  $('#serviceForm').onsubmit = saveService;
  $('#offerForm').onsubmit = saveOffer;
  $('#settingsForm').onsubmit = saveSettings;
  await refreshDashboard();
}

async function refreshDashboard() {
  const [enquiries,posts] = await Promise.all([
    db.from('enquiries').select('id',{count:'exact',head:true}),
    db.from('posts').select('id,status')
  ]);
  $('#mEnquiries').textContent = enquiries.error ? '—' : (enquiries.count ?? 0);
  if (!posts.error) {
    $('#mPublished').textContent = posts.data.filter(post=>post.status==='published').length;
    $('#mDrafts').textContent = posts.data.filter(post=>post.status==='draft').length;
    $('#mScheduled').textContent = posts.data.filter(post=>post.status==='scheduled').length;
  }
  await Promise.all([loadPosts(),loadEnquiries(),loadMedia()]);
  if (window.ayanRole === 'owner') await Promise.all([loadServices(),loadOffers(),loadSettings(),loadUsers()]);
}

async function savePost(status) {
  if (window.ayanRole === 'editor' && status !== 'draft') return setMessage('#postMessage','Editor accounts can save drafts only. An Owner must publish or schedule the post.',true);
  const form=$('#postForm'); const values=new FormData(form);
  const title=String(values.get('title')||'').trim();
  let slug=String(values.get('slug')||'').trim().toLowerCase().replace(/[^a-z0-9-]+/g,'-').replace(/^-+|-+$/g,'');
  if(!title || !slug || !String(values.get('body')||'').trim()) return setMessage('#postMessage','Title, URL slug and article content are required.',true);
  const scheduledAt=values.get('scheduled_at');
  if(status==='scheduled' && (!scheduledAt || new Date(scheduledAt)<=new Date())) return setMessage('#postMessage','Choose a future date and time before scheduling.',true);
  const {data:{user}}=await db.auth.getUser();
  const payload={author_id:user.id,title,slug,category:String(values.get('category')||'').trim()||null,seo_title:String(values.get('seo_title')||'').trim()||null,seo_description:String(values.get('seo_description')||'').trim()||null,cover_image:String(values.get('cover_image')||'').trim()||null,excerpt:String(values.get('excerpt')||'').trim()||null,body:String(values.get('body')||'').trim(),status,scheduled_at:status==='scheduled'?new Date(scheduledAt).toISOString():null,published_at:status==='published'?new Date().toISOString():null};
  const id=values.get('id');
  const query=id?db.from('posts').update(payload).eq('id',id):db.from('posts').insert(payload);
  const {error}=await query;
  if(error) return setMessage('#postMessage',error.message,true);
  setMessage('#postMessage',status==='published'?'Post published.':status==='scheduled'?'Post scheduled.':'Draft saved.');
  form.reset(); form.elements.id.value='';
  await Promise.all([loadPosts(),refreshMetrics()]);
}
async function refreshMetrics(){const {data}=await db.from('posts').select('status');if(data){$('#mPublished').textContent=data.filter(x=>x.status==='published').length;$('#mDrafts').textContent=data.filter(x=>x.status==='draft').length;$('#mScheduled').textContent=data.filter(x=>x.status==='scheduled').length;}}

async function loadPosts(){
  const {data,error}=await db.from('posts').select('id,title,slug,status,scheduled_at,created_at,author_id').order('created_at',{ascending:false}).limit(150);
  if(error){$('#postsTable').textContent=error.message;return;}
  const rows=(data||[]).filter(post=>window.ayanRole==='owner'||post.status==='draft');
  $('#postsTable').innerHTML=`<div class="table-scroll"><table class="admin-table"><thead><tr><th>Title</th><th>Status</th><th>Schedule</th><th>Actions</th></tr></thead><tbody>${rows.map(post=>`<tr><td>${esc(post.title)}</td><td><span class="status status-${esc(post.status)}">${esc(post.status)}</span></td><td>${post.scheduled_at?esc(new Date(post.scheduled_at).toLocaleString()):'—'}</td><td><button type="button" class="admin-button" data-edit-post="${post.id}">Edit</button> ${window.ayanRole==='owner'?`<button type="button" class="admin-button danger" data-delete-post="${post.id}">Delete</button>`:''}</td></tr>`).join('')||'<tr><td colspan="4">No posts found.</td></tr>'}</tbody></table></div>`;
  $('#postsTable').querySelectorAll('[data-edit-post]').forEach(button=>button.onclick=()=>editPost(button.dataset.editPost));
  $('#postsTable').querySelectorAll('[data-delete-post]').forEach(button=>button.onclick=()=>deletePost(button.dataset.deletePost));
}
async function editPost(id){const {data,error}=await db.from('posts').select('*').eq('id',id).single();if(error)return setMessage('#postMessage',error.message,true);const form=$('#postForm');Object.entries(data).forEach(([key,value])=>{if(form.elements[key])form.elements[key].value=key==='scheduled_at'&&value?new Date(value).toISOString().slice(0,16):value??'';});document.querySelector('[data-tab="posts"]').click();setMessage('#postMessage','Editing selected post.');}
async function deletePost(id){if(window.ayanRole!=='owner'||!confirm('Delete this post permanently?'))return;const {error}=await db.from('posts').delete().eq('id',id);if(error)return setMessage('#postMessage',error.message,true);await Promise.all([loadPosts(),refreshMetrics()]);}

async function loadEnquiries(){
  const {data,error}=await db.from('enquiries').select('*').order('created_at',{ascending:false}).limit(200);
  if(error){$('#enquiriesTable').textContent=error.message;return;}
  $('#enquiriesTable').innerHTML=`<div class="table-scroll"><table class="admin-table"><thead><tr><th>Customer</th><th>Contact</th><th>Route</th><th>Moving date</th><th>Property / services</th><th>Status</th></tr></thead><tbody>${(data||[]).map(item=>`<tr><td><strong>${esc(item.customer_name)}</strong><small>${esc(item.email||'No email')}</small><small>${item.created_at?esc(new Date(item.created_at).toLocaleString()):''}</small></td><td><a href="tel:${encodeURIComponent(item.phone)}">${esc(item.phone)}</a><br><a target="_blank" rel="noopener" href="https://wa.me/${String(item.phone).replace(/\D/g,'')}">WhatsApp</a></td><td>${esc(item.moving_from)}<br>↓<br>${esc(item.moving_to)}</td><td>${esc(item.moving_date||'Not specified')}</td><td>${esc(item.property_type||'—')}<small>${esc((item.required_services||[]).join(', '))}</small><small>${esc(item.message||'')}</small></td><td><select aria-label="Enquiry status" data-enquiry-status="${item.id}"><option value="pending" ${item.status==='pending'?'selected':''}>Pending</option><option value="contacted" ${item.status==='contacted'?'selected':''}>Contacted</option><option value="completed" ${item.status==='completed'?'selected':''}>Completed</option></select></td></tr>`).join('')||'<tr><td colspan="6">No customer enquiries yet.</td></tr>'}</tbody></table></div>`;
  $('#enquiriesTable').querySelectorAll('[data-enquiry-status]').forEach(select=>select.onchange=async()=>{const {error}=await db.from('enquiries').update({status:select.value}).eq('id',select.dataset.enquiryStatus);if(error){alert(error.message);await loadEnquiries();}});
}

async function uploadMedia(){
  const file=$('#mediaFile').files[0];
  if(!file)return setMessage('#mediaMessage','Choose an image or video first.',true);
  const allowed=file.type.startsWith('image/')||['video/mp4','video/webm','video/quicktime'].includes(file.type);
  if(!allowed)return setMessage('#mediaMessage','Unsupported file type. Use an image, MP4, WebM or QuickTime video.',true);
  if(file.size>25*1024*1024)return setMessage('#mediaMessage','File exceeds the 25 MB limit.',true);
  const safeName=file.name.normalize('NFKD').replace(/[^a-zA-Z0-9._-]/g,'_').slice(-100);
  const path=`${crypto.randomUUID()}-${safeName}`;
  const button=$('#uploadMedia');button.disabled=true;
  const {error}=await db.storage.from('site-media').upload(path,file,{upsert:false,contentType:file.type,cacheControl:'3600'});
  button.disabled=false;
  if(error)return setMessage('#mediaMessage',error.message,true);
  setMessage('#mediaMessage','Upload complete. Use Copy URL to add this media to a post or gallery.');
  $('#mediaFile').value=''; await loadMedia();
}
async function loadMedia(){
  const {data,error}=await db.storage.from('site-media').list('',{limit:100,sortBy:{column:'created_at',order:'desc'}});
  if(error){$('#mediaList').textContent=error.message;return;}
  const items=(data||[]).filter(item=>item.name&&item.id);
  $('#mediaList').innerHTML=items.map(item=>{const {data:publicData}=db.storage.from('site-media').getPublicUrl(item.name);const url=publicData.publicUrl;const video=(item.metadata?.mimetype||'').startsWith('video/');return `<div class="media-item"><div>${video?'🎬':'🖼️'} <strong>${esc(item.name)}</strong></div><a href="${esc(url)}" target="_blank" rel="noopener">Preview</a><button type="button" class="admin-button" data-copy-media="${esc(url)}">Copy URL</button>${window.ayanRole==='owner'?`<button type="button" class="admin-button danger" data-delete-media="${esc(item.name)}">Delete</button>`:''}</div>`;}).join('')||'<p>No media uploaded yet.</p>';
  $('#mediaList').querySelectorAll('[data-copy-media]').forEach(button=>button.onclick=async()=>{await navigator.clipboard.writeText(button.dataset.copyMedia);setMessage('#mediaMessage','Public media URL copied. Paste it into the post cover image field.');});
  $('#mediaList').querySelectorAll('[data-delete-media]').forEach(button=>button.onclick=async()=>{if(window.ayanRole!=='owner'||!confirm('Delete this media file?'))return;const {error}=await db.storage.from('site-media').remove([button.dataset.deleteMedia]);if(error)setMessage('#mediaMessage',error.message,true);else await loadMedia();});
}

async function inviteEditor(event){
  event.preventDefault(); if(window.ayanRole!=='owner')return;
  const formElement=event.currentTarget;
  const email=String(new FormData(formElement).get('email')||'').trim().toLowerCase();
  const {data:{session}}=await db.auth.getSession();
  const response=await fetch('/.netlify/functions/invite-editor',{method:'POST',headers:{'Content-Type':'application/json','Authorization':`Bearer ${session.access_token}`},body:JSON.stringify({email})});
  const result=await response.json().catch(()=>({}));
  setMessage('#inviteMessage',response.ok?'Editor invitation sent.':(result.error||'Invitation failed.'),!response.ok);
  if(response.ok){formElement.reset();await loadUsers();}
}
async function loadUsers(){
  const {data:{session}}=await db.auth.getSession();
  const response=await fetch('/.netlify/functions/admin-users',{headers:{Authorization:`Bearer ${session.access_token}`}});
  const result=await response.json().catch(()=>({}));
  if(!response.ok){$('#usersTable').textContent=result.error||'Unable to load users.';return;}
  $('#usersTable').innerHTML=`<div class="table-scroll"><table class="admin-table"><thead><tr><th>Email</th><th>Name</th><th>Role</th><th>Created</th><th>Actions</th></tr></thead><tbody>${(result.users||[]).map(user=>`<tr><td>${esc(user.email)}</td><td>${esc(user.display_name||'—')}</td><td>${esc(user.role)}</td><td>${user.created_at?esc(new Date(user.created_at).toLocaleDateString()):'—'}</td><td>${user.role==='editor'?`<button type="button" class="admin-button danger" data-remove-user="${user.id}">Remove</button>`:'—'}</td></tr>`).join('')||'<tr><td colspan="5">No staff profiles found.</td></tr>'}</tbody></table></div>`;  $('#usersTable').querySelectorAll('[data-remove-user]').forEach(button=>button.onclick=()=>removeEditor(button.dataset.removeUser));
}
async function removeEditor(userId){
  if(window.ayanRole!=='owner'||!confirm('Remove this Editor account? They will lose access to the admin dashboard.'))return;
  const {data:{session}}=await db.auth.getSession();
  const response=await fetch('/.netlify/functions/admin-users',{method:'DELETE',headers:{'Content-Type':'application/json','Authorization':`Bearer ${session.access_token}`},body:JSON.stringify({user_id:userId})});
  const result=await response.json().catch(()=>({}));
  if(!response.ok)return setMessage('#inviteMessage',result.error||'Could not remove Editor.',true);
  setMessage('#inviteMessage','Editor account removed.');await loadUsers();
}

async function saveService(event){
  event.preventDefault(); if(window.ayanRole!=='owner')return;
  const formElement=event.currentTarget;const form=new FormData(formElement);const payload={name:String(form.get('name')).trim(),slug:String(form.get('slug')).trim().toLowerCase().replace(/[^a-z0-9-]+/g,'-'),description:String(form.get('description')||'').trim()||null,sort_order:Number(form.get('sort_order')||0),active:form.get('active')==='on'};
  const id=form.get('id');const query=id?db.from('services').update(payload).eq('id',id):db.from('services').insert(payload);const {error}=await query;
  if(error)return setMessage('#servicesMessage',error.message,true);
  setMessage('#servicesMessage','Service saved.');formElement.reset();formElement.elements.id.value='';await loadServices();
}
async function loadServices(){
  const {data,error}=await db.from('services').select('*').order('sort_order');if(error){$('#servicesTable').textContent=error.message;return;}
  $('#servicesTable').innerHTML=`<div class="table-scroll"><table class="admin-table"><thead><tr><th>Service</th><th>Active</th><th>Action</th></tr></thead><tbody>${(data||[]).map(item=>`<tr><td>${esc(item.name)}<small>${esc(item.slug)}</small></td><td>${item.active?'Yes':'No'}</td><td><button type="button" class="admin-button" data-edit-service="${item.id}">Edit</button></td></tr>`).join('')}</tbody></table></div>`;
  $('#servicesTable').querySelectorAll('[data-edit-service]').forEach(button=>button.onclick=()=>{const item=data.find(x=>x.id===button.dataset.editService);const form=$('#serviceForm');Object.entries(item).forEach(([key,value])=>{if(form.elements[key])form.elements[key].value=value??'';});form.elements.active.checked=item.active;});
}
async function saveOffer(event){
  event.preventDefault();if(window.ayanRole!=='owner')return;
  const form=event.currentTarget;const values=new FormData(form);
  const ctaUrl=String(values.get('cta_url')||'/quote.html').trim();
  let parsed;try{parsed=new URL(ctaUrl,location.origin)}catch{return setMessage('#offersMessage','Enter a valid button URL.',true)}
  if(!['https:','http:'].includes(parsed.protocol))return setMessage('#offersMessage','Button URL must use HTTPS or be a relative website path.',true);
  const starts=values.get('starts_at'),ends=values.get('ends_at');
  if(starts&&ends&&new Date(ends)<=new Date(starts))return setMessage('#offersMessage','End date must be later than start date.',true);
  const {data:{user}}=await db.auth.getUser();
  const payload={title:String(values.get('title')||'').trim(),description:String(values.get('description')||'').trim()||null,badge:String(values.get('badge')||'').trim()||null,cta_text:String(values.get('cta_text')||'Get a quote').trim(),cta_url:ctaUrl,active:values.get('active')==='on',starts_at:starts?new Date(starts).toISOString():null,ends_at:ends?new Date(ends).toISOString():null,sort_order:Number(values.get('sort_order')||0),created_by:user.id};
  const id=values.get('id');const query=id?db.from('offers').update(payload).eq('id',id):db.from('offers').insert(payload);const {error}=await query;
  if(error)return setMessage('#offersMessage',error.message,true);
  setMessage('#offersMessage','Offer saved.');form.reset();form.elements.id.value='';form.elements.cta_text.value='Get a quote';form.elements.cta_url.value='/quote.html';form.elements.active.checked=true;await loadOffers();
}
async function loadOffers(){
  const {data,error}=await db.from('offers').select('*').order('sort_order');if(error){$('#offersTable').textContent=error.message;return;}
  $('#offersTable').innerHTML=`<div class="table-scroll"><table class="admin-table"><thead><tr><th>Offer</th><th>Active</th><th>Schedule</th><th>Action</th></tr></thead><tbody>${(data||[]).map(item=>`<tr><td><strong>${esc(item.title)}</strong><small>${esc(item.description||'')}</small></td><td>${item.active?'Yes':'No'}</td><td>${item.starts_at?esc(new Date(item.starts_at).toLocaleString()):'Anytime'}<small>${item.ends_at?`Until ${esc(new Date(item.ends_at).toLocaleString())}`:''}</small></td><td><button type="button" class="admin-button" data-edit-offer="${item.id}">Edit</button> <button type="button" class="admin-button danger" data-delete-offer="${item.id}">Delete</button></td></tr>`).join('')||'<tr><td colspan="4">No offers added yet.</td></tr>'}</tbody></table></div>`;
  $('#offersTable').querySelectorAll('[data-edit-offer]').forEach(button=>button.onclick=()=>{const item=data.find(x=>x.id===button.dataset.editOffer);const form=$('#offerForm');Object.entries(item).forEach(([key,value])=>{if(form.elements[key])form.elements[key].value=['starts_at','ends_at'].includes(key)&&value?new Date(value).toISOString().slice(0,16):value??'';});form.elements.active.checked=item.active;document.querySelector('[data-tab="offers"]').click();});
  $('#offersTable').querySelectorAll('[data-delete-offer]').forEach(button=>button.onclick=async()=>{if(!confirm('Delete this offer?'))return;const {error}=await db.from('offers').delete().eq('id',button.dataset.deleteOffer);if(error)setMessage('#offersMessage',error.message,true);else await loadOffers();});
}

async function loadSettings(){
  const {data,error}=await db.from('site_settings').select('value').eq('key','public_contact').maybeSingle();if(error)return setMessage('#settingsMessage',error.message,true);
  if(data?.value){const form=$('#settingsForm');for(const [key,value] of Object.entries(data.value)){if(form.elements[key])form.elements[key].value=value??'';}}
}
async function saveSettings(event){
  event.preventDefault();if(window.ayanRole!=='owner')return;
  const form=new FormData(event.currentTarget);const {data:{user}}=await db.auth.getUser();
  const value={business_name:String(form.get('business_name')||'').trim(),business_email:String(form.get('business_email')||'').trim(),phone:String(form.get('phone')||'').trim()};
  const {error}=await db.from('site_settings').upsert({key:'public_contact',value,updated_by:user.id});
  setMessage('#settingsMessage',error?.message||'Website contact settings saved.',!!error);
}
