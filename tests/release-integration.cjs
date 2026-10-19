// Only runs against an explicitly named disposable database and localhost app.
const assert=require('node:assert/strict');
const {Pool}=require('pg');
const {randomUUID}=require('node:crypto');
const dbUrl=process.env.TEST_DATABASE_URL,base=process.env.TEST_BASE_URL;
if(!dbUrl||!base)throw new Error('Set TEST_DATABASE_URL and TEST_BASE_URL to an isolated test instance.');
const dbAddress=new URL(dbUrl),appAddress=new URL(base);
if(!['127.0.0.1','localhost'].includes(dbAddress.hostname)||!dbAddress.pathname.includes('release_check')||!['127.0.0.1','localhost'].includes(appAddress.hostname))throw new Error('Refusing to run against a non-disposable database or remote app');
const pool=new Pool({connectionString:dbUrl});
let passed=0;
async function check(name,fn){await fn();passed++;console.log('PASS',name);}
async function main(){
const {rows:[user]}=await pool.query("insert into users(name,phone,role,is_verified) values('Release test admin','09999999881','admin',true) on conflict(phone) do update set role='admin' returning id");
const sid=randomUUID();await pool.query("insert into sessions(id,user_id,role,expires_at) values($1,$2,'admin',now()+interval '1 hour')",[sid,user.id]);
async function call(path,body,method='POST',auth=true){const res=await fetch(base+path,{method,headers:{'Content-Type':'application/json',...(auth?{cookie:`amlak_sid=${sid}`}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});return {status:res.status,data:await res.json()};}
const api='/api/admin/accounting/';
await check('anonymous finance writes forbidden',async()=>assert.equal((await call(api+'accounts',{},'POST',false)).status,403));
const nonce=String(Date.now()).slice(-7),general='8'+nonce,subsidiary=general+'1',detail=subsidiary+'1';
await check('three-level chart and account edit',async()=>{
 for(const [code,level,parentCode]of[[general,'general',null],[subsidiary,'subsidiary',general],[detail,'detail',subsidiary]]){const r=await call(api+'accounts',{code,name:'حساب آزمون',type:'expense',level,parentCode,isActive:true});assert.equal(r.status,200,JSON.stringify(r.data));}
 const {rows:[a]}=await pool.query('select id from finance_accounts where code=$1',[detail]);const r=await call(api+'accounts',{id:a.id,code:detail,name:'هزینه آزمون',type:'expense',level:'detail',parentCode:subsidiary,isActive:true},'PATCH');assert.equal(r.status,200);
});
const make=()=>({description:'سند آزمون ایزوله',documentDate:'2026-10-18',documentType:'expense',idempotencyKey:randomUUID(),lines:[{code:detail,debit:100000,credit:0},{code:'1101',debit:0,credit:100000}]});
await call(api+'period',{date:'',reason:'بازکردن دوره دیتابیس آزمون'});
let entryId;
await check('balanced journal, concurrent duplicate protection',async()=>{const input=make();const results=await Promise.all([call(api+'entries',input),call(api+'entries',input)]);assert.equal(results[0].status,200,JSON.stringify(results[0].data));assert.equal(results[1].status,200);assert.equal(results[0].data.entry.id,results[1].data.entry.id);entryId=results[0].data.entry.id;const {rows:[c]}=await pool.query('select count(*)::int as n from finance_entries where idempotency_key=$1',[input.idempotencyKey]);assert.equal(c.n,1);});
await check('unbalanced and wallet journals rejected',async()=>{const d=make();d.lines[1].credit=1;assert.equal((await call(api+'entries',d)).status,400);d.lines[0].code='2102';d.lines[1].credit=100000;assert.equal((await call(api+'entries',d)).status,400);});
await check('closed manual period rejects posting',async()=>{assert.equal((await call(api+'period',{date:'2026-10-18',reason:'آزمون قفل دوره'})).status,200);assert.equal((await call(api+'entries',make())).status,400);});
await check('reversal is compensating and idempotent',async()=>{const d={documentDate:'2026-10-19',reason:'آزمون برگشت'};const r=await call(api+`entries/${entryId}/reverse`,d);assert.equal(r.status,200,JSON.stringify(r.data));assert.equal((await call(api+`entries/${entryId}/reverse`,d)).data.entry.id,r.data.entry.id);const {rows:[sum]}=await pool.query('select sum(debit-credit)::text as balance from finance_lines where entry_id=any($1::int[])',[ [entryId,r.data.entry.id] ]);assert.equal(sum.balance,'0');});
await check('voucher, full ledger and CSV available',async()=>{for(const path of [`/admin/accounting/entries/${entryId}`,'/admin/accounting?tab=ledger','/api/admin/accounting/export']){const r=await fetch(base+path,{headers:{cookie:`amlak_sid=${sid}`}});assert.equal(r.status,200);const body=await r.text();assert.ok(body.includes(path.includes('export')?'شماره':'سند'));}});
let blogId;const slug='release-test-'+nonce;
await check('draft is hidden and publish updates metadata',async()=>{const r=await call('/api/admin/blog',{title:'مقاله آزمون',slug,body:'## راهنما\n\nمتن مقاله برای بررسی سئو و انتشار.',isPublished:false,noIndex:false,metaDescription:'توضیحات اختصاصی مقاله آزمون',coverAlt:'کاور مقاله'});assert.equal(r.status,200,JSON.stringify(r.data));blogId=r.data.post.id;assert.equal((await fetch(base+'/blog/'+slug)).status,404);assert.equal((await call('/api/admin/blog/'+blogId,{isPublished:true},'PATCH')).status,200);const html=await(await fetch(base+'/blog/'+slug)).text();const head=html.split('</head>')[0];assert.ok(head.includes('name="description"'));assert.ok(head.includes('/blog/'+slug));});
await check('noindex article omitted from sitemap',async()=>{await call('/api/admin/blog/'+blogId,{noIndex:true},'PATCH');const html=await(await fetch(base+'/blog/'+slug)).text();assert.match(html,/<meta name="robots" content="noindex, follow"/);const sitemap=await(await fetch(base+'/sitemap.xml')).text();assert.ok(!sitemap.includes('/blog/'+slug));});
await check('sandbox payment endpoints disabled',async()=>{assert.equal((await call('/api/payment/booking/sandbox-confirm',{orderId:1})).status,404);assert.equal((await call('/api/payment/zarinpal?orderId=1',undefined,'GET')).status,404);});
await check('logo upload and public binary retrieval',async()=>{const form=new FormData();form.append('file',new Blob([Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aD1sAAAAASUVORK5CYII=','base64')],{type:'image/png'}),'test.png');const r=await fetch(base+'/api/admin/logo',{method:'POST',headers:{cookie:`amlak_sid=${sid}`},body:form});assert.equal(r.status,200);const d=await r.json();const image=await fetch(base+d.url);assert.equal(image.headers.get('content-type'),'image/png');assert.equal(image.status,200);});
await check('invalid logo format rejected',async()=>{const form=new FormData();form.append('file',new Blob(['<svg onload="alert(1)"></svg>'],{type:'image/svg+xml'}),'test.svg');assert.equal((await fetch(base+'/api/admin/logo',{method:'POST',headers:{cookie:`amlak_sid=${sid}`},body:form})).status,400);});
await pool.query('delete from sessions where id=$1',[sid]);
console.log(`${passed} integration checks passed; all data confined to ${dbAddress.pathname}`);
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>pool.end());
