import {createHmac, randomBytes, scryptSync, timingSafeEqual, createHash} from 'node:crypto';
import {data,E} from './lib/runtime.mjs';

  // RFC 4180 quoting plus UTF-8 BOM (matches the instructor's existing import sample).
  const csvCell = v => {
    const s = String(v ?? '');
    return /["\r\n,]/.test(s) || s.trim() !== s ? '"' + s.replace(/"/g,'""') + '"' : s;
  };
  function csv(rows) { return '\ufeff' + rows.map(r => r.map(csvCell).join(',')).join('\r\n') + '\r\n'; }
  function brightspace(paper, includeFeedback = true) {
    const rows = [];
    function row(...vals) { rows.push(Array.from({length:5},(_,i)=>vals[i] ?? '')); }
    for (const {q,order} of paper) {
      row('NewQuestion','MC'); row('ID',q.id); row('Title',q.id + ' | SLO ' + q.slo);
      row('QuestionText',q.stem); row('Points',1);
      order.forEach(i => row('Option', i===q.answer ? 100 : 0, q.options[i]));
      if (includeFeedback) row('Feedback',q.rationale + ' Course review: ' + E.source(q));
      row();
    }
    return csv(rows);
  }
  // Instructor audit sheet; protect leading formula characters in spreadsheet programs.
  const cellSafe = v => /^[\s]*[=+@\-]/.test(String(v)) ? "'" + v : v;
  function reviewCsv(paper) {
    return csv([
      ['ID','Chapter','SLO','Bloom','Stem','A','B','C','D','Correct option','Rationale','Course slide'],
      ...paper.map(({q,order}) => [q.id,q.chapter,q.slo,q.bloom,q.stem,
        ...order.map(i=>q.options[i]),'ABCD'[order.indexOf(q.answer)],q.rationale,E.source(q)].map(cellSafe))
    ]);
  }

const COOKIE='__Host-biol2401-faculty';
const SESSION_SECONDS=7200;
const MAX_BODY=160_000;
const chapters=new Set(data.chapters.map(c=>c.n));
const questionById=new Map(data.questions.map(q=>[q.id,q]));
const settings=()=>{
  // Netlify supplies this at function runtime only, never in the static build.
  const password=process.env.ADMIN_PASSWORD;
  return password && Buffer.byteLength(password)<=256 ? password : null;
};
const header={ 'Cache-Control':'private, no-store', 'X-Content-Type-Options':'nosniff' };
const digest=s=>createHash('sha256').update(s,'utf8').digest();
const compare=(a,b)=>timingSafeEqual(digest(a),digest(b));
let cached=null;
function signature(payload,password,origin) {
  if(!cached||cached.password!==password||cached.origin!==origin){
    cached={password,origin,key:scryptSync(password,'biol2401 faculty session v1 '+origin,32)};
  }
  return createHmac('sha256',cached.key).update(payload).digest('base64url');
}
function token(password,origin) {
  const expires=Math.floor(Date.now()/1000)+SESSION_SECONDS;
  const payload=expires+'.'+randomBytes(24).toString('base64url');
  return payload+'.'+signature(payload,password,origin);
}
function permitted(request,password,origin) {
  const cookie=request.headers.get('cookie')?.split(';').map(s=>s.trim()).find(s=>s.startsWith(COOKIE+'='));
  if(!cookie)return false;
  const value=cookie.slice(COOKIE.length+1);
  const [exp,nonce,mac]=value.split('.');
  if(!/^\d{10}$/.test(exp)||!/^[A-Za-z0-9_-]{32}$/.test(nonce??'')||!/^[A-Za-z0-9_-]{43}$/.test(mac??'')||value!==[exp,nonce,mac].join('.'))return false;
  const now=Math.floor(Date.now()/1000);
  return +exp>now && +exp<=now+SESSION_SECONDS && compare(mac,signature(exp+'.'+nonce,password,origin));
}
function sessionCookie(value, seconds) {
  return COOKIE+'='+value+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age='+seconds;
}
const json=(body,status=200,headers={})=>Response.json(body,{status,headers:{...header,...headers}});
async function requestJson(request) {
  if(!request.headers.get('content-type')?.toLowerCase().startsWith('application/json'))throw Error('Use JSON.');
  if(Number(request.headers.get('content-length'))>MAX_BODY)throw Error('Request is too large.');
  const raw=await request.text();
  if(raw.length>MAX_BODY)throw Error('Request is too large.');
  const value=JSON.parse(raw);
  if(!value||Array.isArray(value)||typeof value!=='object')throw Error('Invalid request.');
  return value;
}
function blueprint(b) {
  if(!b||!Array.isArray(b.chapters)||!Array.isArray(b.levels)||!b.chapters.length||!b.levels.length||
    !b.chapters.every(c=>chapters.has(c))||!b.levels.every(x=>E.BLOOM.includes(x))||
    !Number.isInteger(b.count)||b.count<1||b.count>data.questions.length||
    (b.slo!==''&&(!/^\d\d$/.test(b.slo)||b.chapters.length!==1)))throw Error('Invalid blueprint.');
  return {chapters:b.chapters,levels:b.levels,slo:b.slo,count:b.count,mixed:b.mixed!==false,balanced:b.balanced!==false};
}
function readPaper(raw) {
  if(!Array.isArray(raw)||!raw.length||raw.length>data.questions.length)throw Error('Invalid exam.');
  const ids=new Set();
  return raw.map(row=>{
    const q=questionById.get(row?.id), order=row?.order;
    if(!q||ids.has(q.id)||!Array.isArray(order)||order.length!==4||
      new Set(order).size!==4||!order.every(i=>Number.isInteger(i)&&i>=0&&i<4))throw Error('Invalid exam item.');
    ids.add(q.id); return {q,order};
  });
}
const row=(q,mixed)=>({id:q.id,order:E.choices(q,mixed)});
export default async function faculty(request) {
  const origin=new URL(request.url).origin;
  if(!['GET','POST'].includes(request.method))return json({error:'Method not allowed.'},405,{Allow:'GET, POST'});
  if(request.method==='POST'&&request.headers.get('origin')!==origin)return json({error:'Same-origin requests only.'},403);
  const password=settings();
  if(!password)return json({error:'Faculty access is not configured on this deployment.'},503);
  if(request.method==='GET')return json({signedIn:permitted(request,password,origin)});
  let req;
  try{ req=await requestJson(request); }catch(err){return json({error:err instanceof SyntaxError?'Invalid JSON.':err.message},400);}
  if(req.action==='login') {
    if(typeof req.password!=='string'||Buffer.byteLength(req.password)>256||!compare(req.password,password))
      return json({error:'Incorrect faculty password.'},401);
    return json({signedIn:true},200,{'Set-Cookie':sessionCookie(token(password,origin),SESSION_SECONDS)});
  }
  if(req.action==='logout')return json({signedIn:false},200,{'Set-Cookie':sessionCookie('',0)});
  if(!permitted(request,password,origin))return json({error:'Sign in to use Exam Builder.'},401);
  try{
    if(req.action==='generate'){
      const b=blueprint(req.blueprint);
      return json({paper:E.sample(E.select(data.questions,b),b.count,b.balanced).map(q=>row(q,b.mixed))});
    }
    if(req.action==='replace'){
      const paper=readPaper(req.paper), b=blueprint(req.blueprint), at=req.position;
      if(!Number.isInteger(at)||at<0||at>=paper.length)throw Error('Invalid position.');
      const original=paper[at].q, used=new Set(paper.map(x=>x.q.id));
      const spare=E.select(data.questions,b).filter(q=>!used.has(q.id)&&q.chapter===original.chapter&&q.bloom===original.bloom);
      return json({item:spare.length?row(E.shuffle(spare)[0],b.mixed):null});
    }
    if(req.action==='download'){
      const paper=readPaper(req.paper);
      const audit=req.kind==='audit';
      if(!audit&&req.kind!=='d2l')throw Error('Invalid export type.');
      const filename='BIOL-2401-exam-'+(audit?'audit':'brightspace')+'.csv';
      return new Response(audit?reviewCsv(paper):brightspace(paper,req.feedback===true),{
        headers:{...header,'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="'+filename+'"'}
      });
    }
    return json({error:'Unknown faculty action.'},400);
  }catch(err){return json({error:err.message},400);}
}
export const config={path:'/api/faculty',rateLimit:{windowLimit:18,windowSize:60,aggregateBy:['ip','domain']}};
