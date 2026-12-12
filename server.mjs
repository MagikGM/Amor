import http from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { randomBytes, randomInt, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import { mkdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { questions } from './questions.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));
const data = resolve(process.env.DATA_DIR || join(root, 'data'));
mkdirSync(data, { recursive: true });
const db = new DatabaseSync(join(data, 'diario.sqlite'));
db.exec(`PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS users(name TEXT PRIMARY KEY CHECK(name IN ('Marcos','Fany')),salt TEXT,hash BLOB);
CREATE TABLE IF NOT EXISTS turnos(day TEXT PRIMARY KEY,question TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sobres(day TEXT,name TEXT,body TEXT,enviado TEXT NOT NULL,PRIMARY KEY(day,name));
CREATE TABLE IF NOT EXISTS sessions(hash TEXT PRIMARY KEY,name TEXT,expires INTEGER);
CREATE TABLE IF NOT EXISTS days(day TEXT PRIMARY KEY,question TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS answers(day TEXT,name TEXT,body TEXT,PRIMARY KEY(day,name));
CREATE TABLE IF NOT EXISTS plans(id INTEGER PRIMARY KEY,title TEXT,done INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS photos(id INTEGER PRIMARY KEY,title TEXT,image BLOB,plan INTEGER UNIQUE);
CREATE TABLE IF NOT EXISTS paws(photo INTEGER,name TEXT,PRIMARY KEY(photo,name));`);
const run = (sql,...args) => db.prepare(sql).run(...args);
const one = (sql,...args) => db.prepare(sql).get(...args);
const all = (sql,...args) => db.prepare(sql).all(...args);
const dateFormat = new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Mexico_City',year:'numeric',month:'2-digit',day:'2-digit'});
const today = () => dateFormat.format(new Date());
const digest = value => createHash('sha256').update(value).digest('hex');
function atomic(work) {
  db.exec('BEGIN IMMEDIATE');
  try { const value = work(); db.exec('COMMIT'); return value; }
  catch (error) { db.exec('ROLLBACK'); throw error; }
}
function fail(status, message) { throw Object.assign(new Error(message), {status}); }
if (process.argv.includes('--setup')) {
  if (one('SELECT name FROM users')) throw Error('Las cuentas ya están creadas en esta carpeta de datos.');
  const initial = atomic(() => {
    const logins = ['Marcos','Fany'].map(name => {
      const password = randomBytes(15).toString('base64url');
      const salt = randomBytes(16).toString('hex');
      run('INSERT INTO users VALUES(?,?,?)',name,salt,scryptSync(password,salt,64));
      return {name,password};
    });
    for (const plan of ['Un helado y una caminata','Noche de pizza hecha por nosotros','Volver al lugar de nuestra primera foto']) run('INSERT INTO plans(title) VALUES(?)',plan);
    return logins;
  });
  console.log('Guarden estas claves por separado. Solo se muestran esta vez.');
  for (const {name,password} of initial) console.log(name + ': ' + password);
  db.close();
  process.exit();
}
if (!one('SELECT name FROM users')) throw Error('Primero ejecuta node server.mjs --setup.');
function openTurn(day) {
  const count=one('SELECT count(*) AS n FROM turnos').n;
  const inRound=count%questions.length;
  const previous=all('SELECT question FROM turnos ORDER BY day DESC LIMIT ?',inRound || 1);
  const choices=questions.filter(q=>!previous.some(row=>row.question===q));
  run('INSERT INTO turnos VALUES(?,?)',day,choices[randomInt(choices.length)]);
}
function ensureDays() {
  atomic(()=>{
    const last=one('SELECT day FROM turnos ORDER BY day DESC LIMIT 1');
    if(!last || last.day>=today())return;
    const completed=one('SELECT count(*) AS n,max(enviado) AS last FROM sobres WHERE day=?',last.day);
    if(completed.n===2 && completed.last<today())openTurn(today());
  });
}
function diary(name,legacy=false) {
  const rows = all(legacy?'SELECT day,name,body FROM answers':'SELECT day,name,body FROM sobres');
  const entries = new Map();
  for (const row of rows) {
    if (!entries.has(row.day)) entries.set(row.day,[]);
    entries.get(row.day).push({name:row.name,body:row.body});
  }
  const days=legacy?'SELECT * FROM days WHERE day<=? AND EXISTS (SELECT 1 FROM answers WHERE answers.day=days.day) ORDER BY day DESC':'SELECT * FROM turnos WHERE day<=? ORDER BY day DESC';
  return all(days,today()).map(d => {
    const a = entries.get(d.day) || [];
    return {...d, mine:a.some(r=>r.name===name), partner:a.some(r=>r.name!==name),
      answers:a.filter(r=>a.length===2 || r.name===name)};
  });
}
function state(name) {
  ensureDays();
  const photos = all('SELECT id,title,plan FROM photos ORDER BY id DESC');
  const paws = all('SELECT * FROM paws');
  return {name,today:today(),days:diary(name),legacy:diary(name,true),plans:all('SELECT * FROM plans ORDER BY id DESC'),
    photos:photos.map(p=>({...p,paws:paws.filter(r=>r.photo===p.id).map(r=>r.name)}))};
}
const allowedOrigin = process.env.FRONTEND_ORIGIN || '';
const staticFiles = new Map([
  ['/', ['index.html','text/html']],['/index.html',['index.html','text/html']],
  ['/style.css',['style.css','text/css']],['/cats.js',['cats.js','text/javascript']],
  ['/config.js',['config.js','text/javascript']],['/app.js',['app.js','text/javascript']]
]);
async function json(req,max=10000) {
  if (!req.headers['content-type']?.startsWith('application/json')) fail(415,'Se requiere JSON.');
  let size=0; const parts=[];
  for await (const chunk of req) {
    size+=chunk.length;
    if (size>max) fail(413,'El archivo es demasiado grande.');
    parts.push(chunk);
  }
  try { const value=JSON.parse(Buffer.concat(parts)); if (value && typeof value==='object' && !Array.isArray(value)) return value; }
  catch {}
  fail(400,'Solicitud inválida.');
}
function field(value, max) {
  if (typeof value!=='string' || !value.trim() || value.trim().length>max) fail(400,'Revisa el texto e inténtalo de nuevo.');
  return value.trim();
}
const attempts = new Map();
const sweep = setInterval(()=>{
  for (const [key,row] of attempts) if (row.until<Date.now()) attempts.delete(key);
  run('DELETE FROM sessions WHERE expires<=?',Date.now());
},60000);
sweep.unref();
const server = http.createServer(async(req,res)=>{
  try {
    const path=new URL(req.url,'http://localhost').pathname;
    const method=req.method;
    res.setHeader('X-Content-Type-Options','nosniff');
    if (method==='GET' && staticFiles.has(path)) {
      const [file,type]=staticFiles.get(path);
      res.writeHead(200,{'Content-Type':type+'; charset=utf-8'});
      return res.end(readFileSync(join(root,'docs',file)));
    }
    res.setHeader('Cache-Control','no-store');
    if (allowedOrigin && req.headers.origin===allowedOrigin) {
      res.setHeader('Access-Control-Allow-Origin',allowedOrigin); res.setHeader('Vary','Origin');
      res.setHeader('Access-Control-Allow-Headers','Authorization, Content-Type');
      res.setHeader('Access-Control-Allow-Methods','GET, POST, OPTIONS');
    }
    if (method==='OPTIONS') {res.writeHead(204);return res.end();}
    const send = value => {res.setHeader('Content-Type','application/json; charset=utf-8');res.end(JSON.stringify(value));};
    if (path==='/api/login' && method==='POST') {
      const b=await json(req);
      const key=req.socket.remoteAddress;
      const now=Date.now();
      let row=attempts.get(key);
      if (!row || row.until<=now) {row={n:0,until:now+300000};attempts.set(key,row);}
      if (row.n>=15) fail(429,'Espera unos minutos antes de volver a intentar.');
      const user=one('SELECT * FROM users WHERE name=?',field(b.name,16));
      const password=field(b.password,256);
      if (!user || !timingSafeEqual(scryptSync(password,user.salt,64),Buffer.from(user.hash))) {
        row.n++; fail(401,'Cuenta o contraseña incorrecta.');
      }
      attempts.delete(key);
      const token=randomBytes(32).toString('base64url');
      run('INSERT INTO sessions VALUES(?,?,?)',digest(token),user.name,now+7*86400000);
      return send({token,name:user.name});
    }
    const token=req.headers.authorization?.match(/^Bearer ([A-Za-z0-9_-]{43})$/)?.[1];
    const user=token && one('SELECT name FROM sessions WHERE hash=? AND expires>?',digest(token),Date.now());
    if (!user) fail(401,'Inicia sesión para entrar.');
    const name=user.name;
    if (method==='GET' && path==='/api/state') return send(state(name));
    const img=path.match(/^\/api\/photos\/(\d+)$/);
    if (method==='GET' && img) {
      const photo=one('SELECT image FROM photos WHERE id=?',img[1]);
      if (!photo) fail(404,'Foto no disponible.');
      res.setHeader('Content-Type','image/jpeg');return res.end(Buffer.from(photo.image));
    }
    if (method!=='POST') fail(404,'No encontramos esa página.');
    if (path==='/api/logout') {run('DELETE FROM sessions WHERE hash=?',digest(token));return send({ok:true});}
    const b=await json(req,path==='/api/photos'?3000000:10000);
    if (path==='/api/start-diary') {
      if(name!=='Marcos')fail(403,'Marcos puede abrir el diario.');
      atomic(()=>{if(!one('SELECT day FROM turnos LIMIT 1'))openTurn(today());});
    } else if (path==='/api/answer') {
      ensureDays();
      if (!one('SELECT day FROM turnos WHERE day=? AND day<=?',field(b.day,10),today())) fail(400,'Esa pregunta aún no está disponible.');
      const body=b.skip===true ? null : field(b.body,1600);
      if (!run('INSERT OR IGNORE INTO sobres VALUES(?,?,?,?)',b.day,name,body,today()).changes) fail(409,'Ya guardaste tu respuesta.');
    } else if (path==='/api/plans') {
      run('INSERT INTO plans(title) VALUES(?)',field(b.title,100));
    } else if (path==='/api/done') {
      if (!run('UPDATE plans SET done=1 WHERE id=?',Number(b.id)).changes) fail(404,'Plan no disponible.');
    } else if (path==='/api/photos') {
      const title=field(b.title,100);
      if (typeof b.image!=='string' || !b.image.startsWith('data:image/jpeg;base64,')) fail(400,'Selecciona una foto JPEG.');
      const bytes=Buffer.from(b.image.slice(23),'base64');
      if (bytes.length<4 || bytes.length>2000000 || bytes.readUInt16BE(0)!==0xffd8 || bytes.readUInt16BE(bytes.length-2)!==0xffd9) fail(400,'La foto no se pudo leer.');
      const plan=b.plan==null?null:Number(b.plan);
      if (plan!==null && !one('SELECT id FROM plans WHERE id=? AND done=1',plan)) fail(400,'Selecciona una cita que ya hicieron.');
      if (plan!==null && one('SELECT id FROM photos WHERE plan=?',plan)) fail(409,'Esta cita ya tiene una foto.');
      run('INSERT INTO photos(title,image,plan) VALUES(?,?,?)',title,bytes,plan);
    } else if (path==='/api/paw') {
      if (!one('SELECT id FROM photos WHERE id=?',Number(b.id))) fail(404,'Foto no disponible.');
      if (b.on===true) run('INSERT OR IGNORE INTO paws VALUES(?,?)',b.id,name);
      else run('DELETE FROM paws WHERE photo=? AND name=?',b.id,name);
    } else fail(404,'Acción desconocida.');
    send(state(name));
  } catch(error) {
    if (!error.status) console.error(error.message);
    res.writeHead(error.status || 500,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
    res.end(JSON.stringify({error:error.status?error.message:'Hubo un problema al guardar.'}));
  }
});
server.listen(Number(process.env.PORT || 3000),process.env.HOST || '127.0.0.1',()=>console.log('Para Fany en el puerto '+server.address().port));

