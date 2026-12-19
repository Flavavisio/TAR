import os,json,time,secrets,hashlib,hmac,sqlite3,threading,smtplib,ssl,re,sys
from email.message import EmailMessage
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from http.cookies import SimpleCookie
from datetime import datetime,timedelta
from zoneinfo import ZoneInfo
from pathlib import Path
os.umask(0o077)
env=os.getenv
base=env('URL','http://localhost:8000').rstrip('/')
tz=ZoneInfo('Europe/Lisbon')
db=sqlite3.connect(env('DB','lume.db'),check_same_thread=False)
db.row_factory=sqlite3.Row
lock=threading.RLock()
q=db.execute
def rows(*a):return list(map(dict,q(*a)))
def one(*a):return next(iter(rows(*a)),{})
def uid():return secrets.token_urlsafe(24)
def now():return int(time.time())
def stamp(t):return datetime.fromtimestamp(t,tz).strftime('%d/%m/%Y às %H:%M')
def hashkey(k):return hashlib.sha256(k.encode()).hexdigest()
class UserError(ValueError):pass
def check(ok,msg='Operação indisponível.'):
 if not ok:raise UserError(msg)
def password(p,s):
 check(10<=len(p)<=256,'Use entre 10 e 256 caracteres.')
 return hashlib.scrypt(p.encode(),salt=s.encode(),n=32768,r=8,p=1,maxmem=67108864).hex()
db.executescript("""
pragma journal_mode=WAL;
create table if not exists users(id text primary key,name,email unique,phone,salt,pw,verified,admin,accepted,notes);
create table if not exists tokens(k primary key,u,kind,expiry);
create table if not exists settings(data);
create table if not exists services(id primary key,title,descr,minutes,cents,discount,active);
create table if not exists windows(id primary key,a,b,blocked,reader);
create table if not exists bookings(id primary key,u,reader,title,a,b,cents,status,expiry,paid,reference,consent,board,notes,summary);
create unique index if not exists payment on bookings(reference) where reference!='';
create table if not exists messages(id integer primary key,bid,author,body,t);
create table if not exists notices(id primary key,u,subject,body,t,sent);
create table if not exists audit(t,u,action,target);
""")
if not one('select * from settings'):
 q('insert into settings values(?)',(json.dumps(dict(name='Lume',logo='',accent='#efce94',reader='Leonor',bio='Acompanho cada leitura com perguntas abertas e tempo para refletir. Escolhemos as cartas em conjunto e exploramos o que cada símbolo sugere para a sua situação.',gap=10,limit=24,first=1440,second=15,keep=90,terms='Consultas para maiores de 18 anos. Combine o pagamento com o responsável. Contacte-o para tratar de reembolsos.',privacy='Os dados de contacto servem para gerir a conta e as consultas.',reviews='',payment='Contacte o tarólogo para combinar o pagamento.')),))
 for n,d,m,c in [('Uma pergunta','Uma leitura breve para uma questão concreta.',15,1500),('Amor e relações','Explore a dinâmica de uma relação e os seus limites.',30,3000),('Leitura completa','Um olhar sobre relações, trabalho e projetos pessoais.',60,5000)]:
  q('insert into services values(?,?,?,?,?,0,1)',(uid(),n,d,m,c))
 db.commit()
def config():return json.loads(one('select * from settings')['data'])
def notify(u,title,body,key=None):
 q('insert or ignore into notices values(?,?,?,?,?,0)',(key or uid(),u,title,body,now()))
def token(u,kind,seconds):
 k=uid()
 q('insert into tokens values(?,?,?,?)',(hashkey(k),u,kind,now()+seconds))
 return k
def maintenance():
 t=now()
 q("delete from tokens where expiry<=?",(t,))
 q("update bookings set status='Expirada' where status='Pendente' and (expiry<=? or a<=?)",(t,t))
 c=config()
 for b in rows("select * from bookings where status='Confirmada'"):
  i=b['id'];diff=b['a']-t
  if b['b']<=t:finish(b);continue
  for key in ('first','second'):
   if 0<diff<=c[key]*60 and b['paid']<b['a']-c[key]*60:
    notify(b['u'],'Lembrete de consulta',stamp(b['a']),i+key+str(b['a']))
  if diff<=0:notify(b['u'],'A sua sala está disponível',base+'/#sala/'+i,i+'start'+str(b['a']))
 q("update bookings set board=null where status='Concluída' and b<?",(t-c['keep']*86400,))
 q('delete from notices where t<?',(t-90*86400,))
 q("delete from notices where subject in ('Confirmar registo','Recuperar palavra-passe') and (sent=1 or t<?)",(t-1800,))
 for key in list(presence):
  if presence[key][0]<t-30:presence.pop(key)
def finish(b):
 q("update bookings set status='Concluída',b=min(b,?),board=case when consent then board end where id=?",(now(),b['id']))
 q('delete from messages where bid=?',(b['id'],))
 notify(b['u'],'Obrigado pela sua consulta',b['title']+' · '+stamp(b['a']))
def worker():
 while True:
  try:
   with lock,db:
    maintenance()
    mail=rows('select n.*,email from notices n join users on u=users.id where sent=0 order by t limit 20')
   for m in mail:
    if env('SMTP_HOST'):
     msg=EmailMessage();msg['From']=env('FROM');msg['To']=m['email'];msg['Subject']=m['subject'];msg.set_content(m['body'])
     with smtplib.SMTP_SSL(env('SMTP_HOST'),int(env('SMTP_PORT','465')),context=ssl.create_default_context(),timeout=10) as smtp:
      smtp.login(env('SMTP_USER'),env('SMTP_PASSWORD'));smtp.send_message(msg)
    elif env('DEV')=='1':print(m['email'],m['subject'],m['body'],flush=True)
    else:break
    with lock,db:q('update notices set sent=1 where id=?',(m['id'],))
  except Exception as e:print('Envio pendente',type(e).__name__,flush=True)
  time.sleep(3)
def available(a,b,r,skip=''):
 g=config()['gap']*60
 return a>now() and one('select id from windows where reader=? and blocked=0 and a<=? and b>=?',(r,a,b)) and not one('select id from windows where reader=? and blocked=1 and a<? and b>?',(r,b,a)) and not one("select id from bookings where reader=? and id!=? and status in ('Confirmada','Pendente') and a<? and b>?",(r,skip,b+g,a-g))
presence={}
def api(d,k,out):
 x=d['op'];i=d.get('id','');t=now();c=config()
 def val(key,n=200,required=True):
  s=str(d.get(key,'')).strip();check(len(s)<=n and (s or not required),'Verifique o campo '+key);return s
 def num(key,lo,hi):
  v=int(d[key]);check(lo<=v<=hi,'Valor inválido em '+key);return v
 u=one("select users.* from users join tokens on users.id=u where k=? and kind='session' and expiry>?",(hashkey(k),t))
 me=u.get('id');admin=u.get('admin')
 if x=='home':
  return dict(config=c,services=rows('select * from services where active=1'),user=me,admin=admin)
 if x in ('register','login','recover','resend'):
  email=val('email').lower();check(re.fullmatch(r'[^\s@<>;,]+@[^\s@<>;,]+\.[^\s@<>;,]+',email),'E-mail inválido.')
  a=one('select * from users where email=?',(email,))
  if x=='login':
   check(a and hmac.compare_digest(password(d['pw'],a['salt']),a['pw']),'Credenciais inválidas.')
   check(a['verified'],'Confirme o e-mail primeiro.')
   out.append(token(a['id'],'session',43200));return
  if x=='register' and not a:
   check(d.get('accept') and re.fullmatch(r'\+?[0-9 ]{9,19}',val('phone')),'Verifique o telemóvel e os termos.')
   s=uid();a={'id':uid(),'verified':0}
   q("insert into users values(?,?,?,?,?,?,0,0,?,'')",(a['id'],val('name'),email,val('phone'),s,password(d['pw'],s),t))
  if a and (x=='recover' or not a['verified']):
   kind='reset' if x=='recover' else 'verify'
   notify(a['id'],'Recuperar palavra-passe' if kind=='reset' else 'Confirmar registo',base+'/#'+kind+'/'+token(a['id'],kind,1800))
  return
 if x in ('verify','reset'):
  a=one('select u from tokens where k=? and kind=? and expiry>?',(hashkey(i),x,t));check(a,'Ligação inválida ou expirada.')
  if x=='reset':
   s=uid();q('update users set salt=?,pw=? where id=?',(s,password(d['pw'],s),a['u']))
   q('delete from tokens where u=?',(a['u'],))
  else:
   q('update users set verified=1 where id=?',(a['u'],));q("delete from tokens where u=? and kind='verify'",(a['u'],))
  return
 check(me,'Inicie sessão.')
 if x=='logout':q('delete from tokens where k=?',(hashkey(k),));out.append('');return
 if admin and x not in ('panel','room','slots','pulse'):q('insert into audit values(?,?,?,?)',(t,me,x,i))
 if x in ('panel','export'):
  data=dict(profile={z:u[z] for z in ('name','phone','email','accepted')},bookings=rows('select id,u,title,a,b,cents,status,expiry,paid,consent,summary,case when consent and status="Concluída" then board end as result from bookings where u=? order by a',(me,)),notices=rows('select subject,body,t from notices where u=? and subject not in ("Confirmar registo","Recuperar palavra-passe") order by t desc',(me,)))
  if admin and x=='panel':data.update(clients=rows('select id,name,email,phone,notes from users where admin=0'),bookings=rows('select * from bookings where reader=? order by a',(me,)),windows=rows('select * from windows where reader=? and b>? order by a',(me,t)),services=rows('select * from services'),audit=rows('select * from audit order by t desc limit 60'))
  return data
 if x=='delete':
  check(not admin and password(d['pw'],u['salt'])==u['pw'])
  check(not one("select id from bookings where u=? and status in ('Pendente','Confirmada')",(me,)),'Cancele primeiro as reservas ativas.')
  for table in ('tokens','notices'):q('delete from '+table+' where u=?',(me,))
  q("update bookings set u='',board=null,summary='',notes='',reference=case when reference='' then '' else lower(hex(randomblob(20))) end where u=?",(me,))
  q('delete from users where id=?',(me,));out.append('');return
 if x in ('settings','service','window','remove','client'):
  check(admin)
  if x=='settings':
   for z in c:
    c[z]=num(z,0,10080) if isinstance(c[z],int) else val(z,5000,z not in ('logo','reviews'))
   check(re.fullmatch('#[0-9a-fA-F]{6}',c['accent']) and (not c['logo'] or c['logo'].startswith('https://')))
   q('update settings set data=?',(json.dumps(c),))
  if x=='service':q('insert or replace into services values(?,?,?,?,?,?,?)',(i or uid(),val('title'),val('descr',1000),num('minutes',5,480),num('cents',1,10000000),num('discount',0,99),int(bool(d.get('active')))))
  if x=='window':
   a=datetime.fromisoformat(d['a']).replace(tzinfo=tz);b=datetime.fromisoformat(d['b']).replace(tzinfo=tz)
   check(a<b and (d.get('blocked') or b-a<=timedelta(days=1)))
   for j in range(num('weeks',1,52)):
    delta=timedelta(weeks=j)
    q('insert into windows values(?,?,?,?,?)',(uid(),int((a+delta).timestamp()),int((b+delta).timestamp()),int(bool(d.get('blocked'))),me))
  if x=='remove':q('delete from windows where id=? and reader=?',(i,me))
  if x=='client':q('update users set notes=? where id=?',(val('notes',5000,False),i))
  return
 b=one('select * from bookings where id=? and (u=? or reader=?)',(i,me,me))
 if x in ('slots','book','move'):
  if i:
   check(b and b['status']=='Confirmada' and b['a']>t and (admin or b['a']-t>=c['limit']*3600))
   length=b['b']-b['a']
  else:
   s=one('select * from services where id=? and active=1',(d['service'],));check(s and not admin)
   length=s['minutes']*60
  if x=='slots':
   options=set()
   for w in rows('select * from windows where blocked=0 and b>?',(t,)):
    r=w['reader']
    if i and r!=b['reader']:continue
    for a in range(w['a'],w['b']-length+1,900):
     if available(a,a+length,r,i):options.add((a,r))
   return sorted(options)
  a=int(d['a']);r=d['reader']
  check(available(a,a+length,r,i) and one('select id from windows where reader=? and not blocked and a<=? and b>=? and (?-a)%900=0',(r,a,a+length,a)),'Horário indisponível.')
  if x=='book':
   check(not i and not one("select id from bookings where u=? and status='Pendente'",(me,)),'Já tem uma reserva pendente.')
   price=max(1,(s['cents']*(100-s['discount'])+50)//100)
   check(price==int(d['price']),'Preço alterado. Atualize a página.')
   q("insert into bookings values(?,?,?,?,?,?,?,'Pendente',?,0,'',0,null,'','')",(uid(),me,r,s['title'],a,a+length,price,min(a,t+900)))
   notify(me,'A aguardar pagamento',stamp(a)+' · '+c['payment']);return
  check(i and r==b['reader'])
  q('update bookings set a=?,b=? where id=?',(a,a+length,i));notify(b['u'],'Consulta reagendada',stamp(a));return
 check(b,'Consulta indisponível.')
 if x=='cancel':
  check(b['status'] in ('Pendente','Confirmada') and b['a']>t and (admin or not b['paid'] or b['a']-t>=c['limit']*3600))
  q("update bookings set status='Cancelada' where id=?",(i,));notify(b['u'],'Consulta cancelada',stamp(b['a']));return
 if x=='paid':
  check(admin and b['status']=='Pendente' and b['expiry']>t and num('cents',1,10000000)==b['cents'],'Verifique o valor e a validade da reserva.')
  q("update bookings set status='Confirmada',paid=?,reference=? where id=?",(t,hashkey(val('reference')),i))
  notify(b['u'],'Pagamento confirmado','%.2f €'%(b['cents']/100));notify(b['u'],'Consulta confirmada',stamp(b['a'])+' · '+base+'/#conta');return
 if x=='notes':
  check(admin);q('update bookings set notes=? where id=?',(val('notes',5000,False),i));return
 if x=='summary':
  check(admin and b['paid'] and b['u']);q('update bookings set summary=? where id=?',(val('summary',5000),i));notify(b['u'],'Resumo disponível',base+'/#conta');return
 if x=='consent':
  check(not admin and b['paid'] and (not d.get('yes') or b['status']=='Confirmada'))
  q('update bookings set consent=?,board=case when status="Concluída" then null else board end where id=?',(int(bool(d.get('yes'))),i));return
 check(b['status']=='Confirmada' and b['a']<=t<b['b'],'A sala está fechada.')
 if x=='end':finish(b);return
 if x=='extend':
  end=b['b']+num('minutes',1,120)*60
  check(admin and not one("select id from bookings where reader=? and id!=? and status in ('Pendente','Confirmada') and a<? and b>?",(me,i,end+c['gap']*60,b['b'])) and not one('select id from windows where reader=? and blocked and a<? and b>?',(me,end,b['b'])))
  q('update bookings set b=? where id=?',(end,i));return
 board=json.loads(b['board'] or '{}')
 if x=='room':
  presence[i,bool(admin)]=(t,d.get('typing'))
  last,typing=presence.get((i,not admin),(0,False))
  return dict(end=b['b'],consent=b['consent'],online=t-last<5,typing=t-last<4 and typing,board={z:v for z,v in board.items() if z!='deck'},messages=rows('select * from messages where bid=? and id>? order by id',(i,int(d.get('after',0)))))
 if x=='chat':q('insert into messages(bid,author,body,t) values(?,?,?,?)',(i,me,val('body',3000),t));return
 if x=='shuffle':
  check(admin)
  deck=list(range(78));secrets.SystemRandom().shuffle(deck)
  board=dict(deck=deck,layout=val('layout'),count=num('count',1,78),manual=bool(d.get('manual')),cards=[],rev=uid())
 elif x=='draw':
  check(board and d['rev']==board['rev'] and len(board['cards'])<board['count'],'A mesa mudou.')
  if board['manual']:
   check(admin);card=num('card',0,77);board['deck'].remove(card);inv=bool(d.get('inv'))
  else:card=board['deck'].pop(num('pos',0,len(board['deck'])-1));inv=bool(secrets.randbelow(2))
  board['cards'].append([card,inv]);board['rev']=uid()
 else:check(False)
 q('update bookings set board=? where id=?',(json.dumps(board),i))
rates={}
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*args):super().__init__(*args,directory='public')
 def end_headers(self):
  self.send_header('Cache-Control','no-store')
  self.send_header('Referrer-Policy','no-referrer')
  self.send_header('X-Content-Type-Options','nosniff')
  self.send_header('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' https:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
  super().end_headers()
 def do_POST(self):
  out=[]
  try:
   check(self.path=='/api' and self.headers.get('Origin')==base and self.headers.get('Content-Type')=='application/json')
   n=int(self.headers['Content-Length']);check(0<n<60000)
   d=json.loads(self.rfile.read(n));cookie=SimpleCookie(self.headers.get('Cookie',''))
   with lock,db:
    if d['op'] in ('register','login','recover','resend','reset'):
     key=(self.client_address[0],now()//60)
     rates[key]=rates.get(key,0)+1;check(rates[key]<=25,'Tente novamente dentro de um minuto.')
    maintenance()
    result={'data':api(d,cookie['sid'].value if 'sid' in cookie else '',out)}
  except Exception as e:
   result={'error':str(e) if type(e)==UserError else 'Dados inválidos ou referência repetida.'};out=[]
  self.send_response(200)
  if out:self.send_header('Set-Cookie','sid='+out[0]+'; Path=/; HttpOnly; SameSite=Lax; Max-Age='+('43200' if out[0] else '0')+('; Secure' if base.startswith('https') else ''))
  self.send_header('Content-Type','application/json');self.end_headers();self.wfile.write(json.dumps(result).encode())
if __name__=='__main__':
 if len(sys.argv)>1:
  with db:
   if sys.argv[1]=='admin':
    check(q('update users set admin=1 where email=? and verified=1',(sys.argv[2].lower(),)).rowcount,'Confirme a conta primeiro')
  sys.exit()
 threading.Thread(target=worker,daemon=True).start()
 ThreadingHTTPServer(('127.0.0.1',int(env('PORT','8000'))),Handler).serve_forever()
