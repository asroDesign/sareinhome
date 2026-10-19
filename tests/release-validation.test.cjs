const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const vm = require('node:vm');
function load(path,env={}) { const source=fs.readFileSync(path,'utf8'); const code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText; const exports={};vm.runInNewContext(code,{exports,process:{env},require,URL});return exports; }
const {validateManualEntry,validISODate}=load('src/lib/finance-validation.ts');
const {blogInput}=load('src/lib/blog-input.ts');
const entry=()=>({description:'هزینه جاری',documentDate:'2026-10-18',documentType:'expense',idempotencyKey:'test-token-123456789',lines:[{code:'5101',debit:100,credit:0},{code:'1101',debit:0,credit:100}]});
test('balanced manual journal accepted',()=>assert.equal(validateManualEntry(entry()).lines.length,2));
test('unbalanced journal rejected',()=>{const d=entry();d.lines[1].credit=90;assert.throws(()=>validateManualEntry(d));});
test('negative, fractional, dual-sided and unsafe amounts rejected',()=>{for(const amount of [-1,0.1,Number.MAX_SAFE_INTEGER+1]){const d=entry();d.lines[0].debit=amount;assert.throws(()=>validateManualEntry(d));}const d=entry();d.lines[0].credit=10;assert.throws(()=>validateManualEntry(d));});
test('summed integer overflow rejected',()=>{const d=entry();d.lines=[{code:'5101',debit:Number.MAX_SAFE_INTEGER,credit:0},{code:'5102',debit:2,credit:0},{code:'1101',debit:0,credit:Number.MAX_SAFE_INTEGER},{code:'1102',debit:0,credit:2}];assert.throws(()=>validateManualEntry(d));});
test('booking wallet accounts protected from manual journals',()=>{const d=entry();d.lines[0].code='2102';assert.throws(()=>validateManualEntry(d));});
test('dates validated including leap year',()=>{assert.ok(validISODate('2024-02-29'));assert.equal(validISODate('2026-02-29'),false);assert.equal(validISODate('2026-13-01'),false);});
test('blog ignores arbitrary privileged fields and normalizes blank SEO',()=>{const d=blogInput({title:'عنوان',slug:'عنوان-مقاله',body:'متن',metaTitle:' ',metaDescription:'',id:1,viewsCount:999});assert.equal(d.metaTitle,null);assert.equal(d.id,undefined);assert.equal(d.viewsCount,undefined);});
test('blog rejects unsafe URLs and invalid slugs',()=>{for(const update of [{canonical:'javascript:alert(1)'},{coverImage:'data:text/html,unsafe'},{slug:'../admin'}])assert.throws(()=>blogInput({title:'عنوان',slug:'post',body:'text',...update}));});
test('blog partial status update preserves other fields',()=>assert.equal(Object.keys(blogInput({isPublished:false},true)).length,1));
test('demo is disabled unless explicitly enabled',()=>{for(const env of [{},{DEMO_MODE:'false'},{DEMO_MODE:'1'}])assert.equal(load('src/lib/demo.ts',env).isDemoMode(),false);assert.equal(load('src/lib/demo.ts',{DEMO_MODE:'true'}).isDemoMode(),true);});
const j=load('src/lib/jalali.ts');
test('Jalali date round trips across Nowruz and leap day',()=>{for(const [y,m,d] of [[2024,3,20],[2025,3,20],[2025,3,21],[2026,10,18]]){const v=j.gregorianToJalali(y,m,d),g=j.jalaliToGregorian(v.jy,v.jm,v.jd);assert.equal(g.gy,y);assert.equal(g.gm,m);assert.equal(g.gd,d);}});

test("blog permits HTTPS and local images",()=>{assert.equal(blogInput({coverImage:"/api/site-logo",canonical:"https://sareinhome.ir/blog/test"},true).coverImage,"/api/site-logo");});
