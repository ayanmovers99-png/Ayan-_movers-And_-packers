import { createClient } from '@supabase/supabase-js';
// Netlify Scheduled Function: runs hourly. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Netlify.
export default async () => {
  const {SUPABASE_URL:url,SUPABASE_SERVICE_ROLE_KEY:key}=process.env;
  if(!url||!key) return {statusCode:500,body:'Missing server environment variables'};
  const db=createClient(url,key);
  const now=new Date().toISOString();
  const {data,error}=await db.from('posts').update({status:'published',published_at:now}).eq('status','scheduled').lte('scheduled_at',now).select('id,title');
  if(error){console.error(error);return {statusCode:500,body:'Scheduled publishing failed'};}
  console.log(`Published ${data.length} scheduled post(s)`);
  return {statusCode:200,body:`Published ${data.length} scheduled post(s)`};
};
export const config={schedule:'0 * * * *'};
