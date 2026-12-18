import {after,test} from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import faculty from '../netlify/functions/faculty.mjs';
const origin='https://example.invalid';
const url=origin+'/api/faculty';
const testSecret=randomBytes(24).toString('base64url');
process.env.ADMIN_PASSWORD=testSecret;
after(()=>delete process.env.ADMIN_PASSWORD);
const send=(body,cookie,host=origin)=>faculty(new Request(url,{
  method:body?'POST':'GET',
  headers:{...(cookie?{Cookie:cookie}:{}),...(body?{Origin:host,'Content-Type':'application/json'}:{})},
  ...(body?{body:JSON.stringify(body)}:{})
}));
const b={chapters:[1,2],levels:['Apply','Understand'],slo:'',count:6,mixed:true,balanced:true};
test('faculty routes require a server-verified session; no cached CSV',async()=>{
  const state=await send();assert.deepEqual(await state.json(),{signedIn:false});
  assert.equal((await send({action:'login',password:'not the faculty password'})).status,401);
  for(const action of ['generate','replace','download'])assert.equal((await send({action,blueprint:b})).status,401);
  assert.equal((await send({action:'login',password:testSecret},null,'https://outside.invalid')).status,403);
  const login=await send({action:'login',password:testSecret});
  assert.equal(login.status,200);
  const setCookie=login.headers.get('set-cookie');
  for(const label of ['HttpOnly','Secure','SameSite=Strict','Max-Age=7200'])assert(setCookie.includes(label));
  const cookie=setCookie.split(';')[0];
  const st=await send(null,cookie);assert.equal((await st.json()).signedIn,true);
  const bogus=cookie.replace(/.$/,c=>c==='A'?'B':'A');
  assert.equal((await send({action:'generate',blueprint:b},bogus)).status,401);
  const generated=await send({action:'generate',blueprint:b},cookie);
  assert.equal(generated.status,200);
  const {paper}=await generated.json();
  assert.equal(paper.length,6);assert.equal(new Set(paper.map(x=>x.id)).size,6);
  assert(paper.every(x=>/^CH0[12]-Q\d{3}$/.test(x.id)&&x.order.length===4));
  const changed=await send({action:'replace',blueprint:b,paper,position:0},cookie);
  assert.equal(changed.status,200);assert(!(await changed.json()).item?.id?.includes(paper[0].id));
  const dl=await send({action:'download',kind:'d2l',paper,feedback:true},cookie);
  assert.equal(dl.status,200); assert.match(dl.headers.get('cache-control'),/no-store/);
  const csv=await dl.text();
  assert.equal((csv.match(/NewQuestion,MC/g)||[]).length,6);assert.equal((csv.match(/Option,100,/g)||[]).length,6);
  assert.equal((csv.match(/Feedback,/g)||[]).length,6);
  const audit=await send({action:'download',kind:'audit',paper},cookie);
  assert.match(await audit.text(),/Correct option,Rationale,Course slide/);
  assert.equal((await send({action:'download',kind:'audit',paper:[paper[0],paper[0]]},cookie)).status,400);
  assert.match((await send({action:'logout'},cookie)).headers.get('set-cookie'),/Max-Age=0/);
  process.env.ADMIN_PASSWORD='rotated-test-password';
  assert.equal((await send({action:'generate',blueprint:b},cookie)).status,401);
  delete process.env.ADMIN_PASSWORD;
  assert.equal((await send()).status,503);
});
