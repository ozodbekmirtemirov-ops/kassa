// Связь с базой: вход, чтение и запись, распознавание фото, скачивание.
(()=>{
const sb=supabase.createClient('https://snvanpqpevlygbhsevsa.supabase.co','sb_publishable_g5tqHYgSmSHeMCTUUYfClQ_OYv4RVZu',{auth:{storageKey:'kassa-auth'}});
const T='kassa_docs',subs=new Map,must=r=>{if(r.error)throw r.error;return r.data};
const snap=c=>({metadata:{fromCache:false},docs:c.map(r=>({id:r.id,data:()=>r.data}))});
const pull=async()=>{const all=must(await sb.from(T).select('col,id,data').order('id').limit(1000));
for(const[k,s]of subs){const[c,id]=k.split('/');const rows=all.filter(r=>r.col===c);
const key=JSON.stringify(id?rows.filter(r=>r.id===id):rows);if(s.key===key)continue;s.key=key;
const r=rows.find(r=>r.id===id);s.cb(id?{metadata:{fromCache:false},exists:!!r,data:()=>r?.data}:snap(rows))}};
let first=null;const listen=k=>(cb,bad)=>{subs.set(k,{cb,key:null});first??=Promise.resolve().then(()=>{first=null;return pull()}).catch(bad)};
const merge=(a,b)=>{const o={...a};for(const[k,v]of Object.entries(b))o[k]=v&&typeof v==='object'&&!Array.isArray(v)?merge(o[k]||{},v):v;return o};
const refresh=()=>pull().catch(console.error);
const doc=p=>{const[col,id]=p.split('/'),put=async data=>{must(await sb.from(T).upsert({col,id,data,updated_at:new Date().toISOString()}));await refresh()};
return{set:put,onSnapshot:listen(p),
update:async d=>{const r=must(await sb.from(T).select('data').eq('col',col).eq('id',id).single());await put(merge(r.data,d))},
delete:async()=>{must(await sb.from(T).delete().eq('col',col).eq('id',id));await refresh()}}};
const db={doc,collection:c=>({onSnapshot:listen(c)})};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&subs.size)refresh()});
const isAdmin=async()=>must(await sb.rpc('is_admin'))===true;
const form=()=>new Promise(ok=>{const d=document.createElement('div');d.id='login';
d.innerHTML=`<form><img src="icon-192.png" alt="" width="96" height="96"><h2>Касса и остатки</h2><p>Вход администратора, тот же, что в ADA</p><label>Логин<input name="u" autocomplete="username" autocapitalize="none" autocorrect="off" value="admin" required></label><label>Пароль<input name="p" type="password" autocomplete="current-password" required></label><p class="e" role="alert"></p><button class="btn">Войти</button></form>`;
document.body.append(d);const f=d.firstChild,e=f.querySelector('.e'),b=f.querySelector('button');
f.onsubmit=async v=>{v.preventDefault();b.disabled=true;e.textContent='';
try{const u=f.u.value.trim(),r=await sb.auth.signInWithPassword({email:u.includes('@')?u:u+'@ada.local',password:f.p.value});
if(r.error)throw r.error;
if(!await isAdmin()){await sb.auth.signOut({scope:'local'});throw{message:'role'}}
d.remove();ok()}
catch(x){console.error(x);e.textContent=x.message==='role'?'У этого логина нет доступа. Войдите как администратор.':x.code==='invalid_credentials'||x.status===400?'Неверный логин или пароль.':'Нет связи. Проверьте интернет и попробуйте ещё раз.';b.disabled=false}}});
const b64=f=>new Promise((ok,no)=>{const r=new FileReader;r.onload=()=>ok(r.result.split(',')[1]);r.onerror=no;r.readAsDataURL(f)});
window.backend={
async login(){const{data:{session}}=await sb.auth.getSession();if(!session)await form();return db},
async logout(){await sb.auth.signOut({scope:'local'});location.reload()},
async json(prompt,{images,signal}){const{data:{session}}=await sb.auth.getSession();
const r=await fetch('https://snvanpqpevlygbhsevsa.supabase.co/functions/v1/kassa-photo',{method:'POST',signal,headers:{'content-type':'application/json',apikey:'sb_publishable_g5tqHYgSmSHeMCTUUYfClQ_OYv4RVZu',authorization:'Bearer '+session?.access_token},body:JSON.stringify({prompt,image:await b64(images[0])})});
const j=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(Error(j.error||r.status),{code:j.error});return j.result},
async save({filename,data}){const f=new File([data],filename,{type:data.type});
if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]});return}catch(e){if(e.name==='AbortError')return}}
const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)}};
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js');
})();
