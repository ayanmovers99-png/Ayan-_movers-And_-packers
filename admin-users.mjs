import { createClient } from '@supabase/supabase-js';
export default async (req) => {
  if (!['GET','DELETE'].includes(req.method)) return Response.json({error:'Method not allowed'},{status:405,headers:{Allow:'GET, DELETE'}});
  const token=(req.headers.get('authorization')||'').replace(/^Bearer\s+/i,'');
  const {SUPABASE_URL:url,SUPABASE_ANON_KEY:anon,SUPABASE_PUBLISHABLE_KEY:publishable,SUPABASE_SERVICE_ROLE_KEY:key}=process.env;
  if(!url||!(anon||publishable)||!key) return Response.json({error:'Server is not configured.'},{status:500});
  const userClient=createClient(url,anon||publishable,{global:{headers:{Authorization:`Bearer ${token}`}}});
  const {data:{user},error}=await userClient.auth.getUser();
  if(error||!user) return Response.json({error:'Authentication required.'},{status:401});
  const admin=createClient(url,key);
  const {data:profile}=await admin.from('profiles').select('role').eq('id',user.id).maybeSingle();
  if(profile?.role!=='owner') return Response.json({error:'Owner permission required.'},{status:403});
  if(req.method==='DELETE'){
    let body;try{body=await req.json()}catch{return Response.json({error:'Invalid JSON.'},{status:400})}
    const target=String(body.user_id||'');
    if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(target))return Response.json({error:'Invalid user reference.'},{status:400});
    if(target===user.id)return Response.json({error:'You cannot remove your own account.'},{status:400});
    const {data:targetProfile,error:targetError}=await admin.from('profiles').select('role').eq('id',target).maybeSingle();
    if(targetError||!targetProfile)return Response.json({error:'User profile not found.'},{status:404});
    if(targetProfile.role!=='editor')return Response.json({error:'Only Editor accounts can be removed from this dashboard.'},{status:403});
    const {error:deleteError}=await admin.auth.admin.deleteUser(target);
    if(deleteError)return Response.json({error:deleteError.message},{status:400});
    return Response.json({ok:true});
  }
  const {data:profiles,error:profileError}=await admin.from('profiles').select('id,email,display_name,role,created_at').order('created_at',{ascending:false});
  if(profileError) return Response.json({error:profileError.message},{status:500});
  return Response.json({users:profiles||[]});
};
