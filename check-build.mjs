import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
const root=process.cwd();const pub=path.join(root,'public');
const walk=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(item=>item.isDirectory()?walk(path.join(dir,item.name)):[path.join(dir,item.name)]);
const files=walk(pub);const html=files.filter(file=>file.endsWith('.html'));
const failures=[];
for(const file of html){
  const source=fs.readFileSync(file,'utf8');
  for(const match of source.matchAll(/(?:href|src)=["']([^"']+)["']/g)){
    const value=match[1];if(!value||/^(https?:|mailto:|tel:|data:|javascript:|#)/i.test(value))continue;
    const clean=decodeURIComponent(value.split(/[?#]/)[0]);
    if(!clean.startsWith('/'))continue;
    let target=path.join(pub,clean.replace(/^\//,''));
    if(clean.endsWith('/'))target=path.join(target,'index.html');
    if(!fs.existsSync(target))failures.push(`${path.relative(root,file)} -> ${value}`);
  }
}
for(const file of files.filter(file=>/\.(mjs|js)$/.test(file))){
  try{execFileSync(process.execPath,['--check',file],{stdio:'pipe'});}catch(error){failures.push(`JavaScript syntax: ${path.relative(root,file)}\n${error.stderr?.toString()||error.message}`);}
}
const required=['public/index.html','public/quote.html','public/admin/login.html','public/admin/dashboard.html','public/assets/js/supabase-client.js','netlify/functions/public-config.mjs','netlify/functions/scheduled-publish.mjs','supabase/schema.sql','supabase/migrations/002_offers.sql'];
for(const item of required)if(!fs.existsSync(path.join(root,item)))failures.push(`Missing required file: ${item}`);
if(failures.length){console.error('BUILD CHECK FAILED');for(const failure of failures)console.error(`- ${failure}`);process.exit(1);}
console.log(`Build checks passed: ${html.length} HTML pages, local links, JavaScript syntax, required backend files.`);
