import { createClient } from '@supabase/supabase-js';

// Public endpoint: it accepts only an enquiry UUID and fetches the saved record server-side.
// Add RESEND_API_KEY and ENQUIRY_NOTIFICATION_EMAIL in Netlify environment variables.
export default async (req) => {
  if (req.method !== 'POST') return Response.json({error:'Method not allowed'},{status:405});
  const {SUPABASE_URL:url,SUPABASE_SERVICE_ROLE_KEY:key,RESEND_API_KEY:mailKey,ENQUIRY_NOTIFICATION_EMAIL:to='ayanmovers99@gmail.com'}=process.env;
  if(!url||!key||!mailKey) return Response.json({error:'Email notification is not configured.'},{status:503});
  let body; try { body=await req.json(); } catch { return Response.json({error:'Invalid request.'},{status:400}); }
  const id=String(body.enquiry_id||'');
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) return Response.json({error:'Invalid enquiry reference.'},{status:400});
  const db=createClient(url,key);
  const {data,error}=await db.from('enquiries').select('customer_name,phone,email,moving_from,moving_to,moving_date,property_type,required_services,message,created_at').eq('id',id).maybeSingle();
  if(error||!data) return Response.json({error:'Enquiry not found.'},{status:404});
  const esc=s=>String(s??'—').replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
  const html=`<h2>New Ayan Movers enquiry</h2><p><b>Name:</b> ${esc(data.customer_name)}</p><p><b>Phone:</b> ${esc(data.phone)}</p><p><b>Email:</b> ${esc(data.email)}</p><p><b>From:</b> ${esc(data.moving_from)}</p><p><b>To:</b> ${esc(data.moving_to)}</p><p><b>Date:</b> ${esc(data.moving_date)}</p><p><b>Property:</b> ${esc(data.property_type)}</p><p><b>Services:</b> ${esc((data.required_services||[]).join(', '))}</p><p><b>Message:</b> ${esc(data.message)}</p>`;
  const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${mailKey}`,'Content-Type':'application/json'},body:JSON.stringify({from:process.env.RESEND_FROM_EMAIL||'Ayan Website <onboarding@resend.dev>',to:[to],subject:'New moving quotation enquiry',html})});
  if(!response.ok){const detail=await response.text();console.error('Email provider error',response.status,detail.slice(0,500));return Response.json({error:'Enquiry saved, but notification email could not be sent.'},{status:502});}
  return Response.json({ok:true});
};
