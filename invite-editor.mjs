import { createClient } from '@supabase/supabase-js';
export default async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', {status:405});
  const auth = req.headers.get('authorization') || '';
  const token = auth.replace(/^Bearer\s+/i,'');
  const url=process.env.SUPABASE_URL, anon=process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY, service=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!anon||!service) return Response.json({error:'Server is not configured.'},{status:500});
  const userClient=createClient(url,anon,{global:{headers:{Authorization:`Bearer ${token}`}}});
  const {data:{user},error:uerr}=await userClient.auth.getUser();
  if(uerr||!user) return Response.json({error:'Authentication required.'},{status:401});
  const admin=createClient(url,service);
  const {data:profile}=await admin.from('profiles').select('role').eq('id',user.id).single();
  if(profile?.role!=='owner') return Response.json({error:'Owner permission required.'},{status:403});
  let body;try{body=await req.json()}catch{return Response.json({error:'Invalid JSON.'},{status:400})}
  const email=String(body.email||'').trim().toLowerCase();
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return Response.json({error:'Enter a valid email address.'},{status:400});
  const {data,error}=await admin.auth.admin.inviteUserByEmail(email,{data:{display_name:'Ayan Editor'}});
  if(error)return Response.json({error:error.message},{status:400});
  if(data.user){await admin.from('profiles').upsert({id:data.user.id,email,display_name:'Ayan Editor',role:'editor'});}
  return Response.json({ok:true,message:'Editor invitation sent.'});
};
