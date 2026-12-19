import os
os.environ['DB']=':memory:'
import server as s
def call(key,op,**d):
 with s.lock,s.db:
  s.maintenance()
  out=[]
  data=s.api(dict(op=op,**d),key,out)
  return out[0] if out else data
def reject(*a,**d):
 try:call(*a,**d)
 except (ValueError,s.sqlite3.IntegrityError):return
 raise AssertionError(a[1])
def account(n):
 data=dict(name=n,phone='912345678',email=n+'@example.org',pw='abcdefghijk',accept=True)
 call('','register',**data)
 reject('','login',**data)
 token=s.one('select body from notices order by rowid desc')['body'].split('/')[-1]
 call('','verify',id=token)
 reject('','verify',id=token)
 return call('','login',**data)
a,b,c=map(account,'abc')
s.q("update users set admin=1 where name='a'")
s.db.commit()
t=s.now()
def iso(t):return s.datetime.fromtimestamp(t,s.tz).isoformat()[:16]
window=dict(a=iso(t+600),b=iso(t+7200),weeks=2)
reject(b,'window',**window)
call(a,'window',**window)
service=call(b,'home')['services'][0]
def book(key):
 slots=call(key,'slots',service=service['id'])
 start,r=slots[0]
 params=dict(service=service['id'],a=start,reader=r,price=service['cents'])
 reject(key,'book',**dict(params,price=0))
 call(key,'book',**params)
 reject(c,'book',**params)
 return call(key,'panel')['bookings'][-1]
v=book(b);i=v['id']
for k in [b,c]:reject(k,'paid',id=i,cents=v['cents'],reference='abc')
reject(a,'paid',id=i,cents=1,reference='abc')
call(a,'paid',id=i,cents=v['cents'],reference='abc')
reject(b,'room',id=i)
s.now=lambda:v['a']
reject(c,'room',id=i)
call(a,'shuffle',id=i,count=3,layout='Três cartas')
for k in [a,b,a]:
 board=call(k,'room',id=i)['board']
 assert 'deck' not in board
 call(k,'draw',id=i,rev=board['rev'],pos=0)
 reject(k,'draw',id=i,rev=board['rev'],pos=0)
call(a,'chat',id=i,body='Olá')
assert call(b,'room',id=i)['messages'][0]['body']=='Olá'
call(b,'consent',id=i,yes=True)
call(a,'end',id=i)
reject(b,'room',id=i)
assert not s.rows('select * from messages')
assert call(b,'panel')['bookings'][0]['result']
call(b,'consent',id=i,yes=False)
assert not call(b,'panel')['bookings'][0]['result']
v2=book(b)
reject(a,'paid',id=v2['id'],cents=v2['cents'],reference='abc')
s.now=lambda:v2['expiry']+1
assert call(b,'panel')['bookings'][-1]['status']=='Expirada'
call(b,'delete',pw='abcdefghijk')
reject(b,'panel')
print('OK')
v=book(c)
i=v['id']
call(a,'paid',id=i,cents=v['cents'],reference='segunda')
slots=call(a,'slots',id=i)
start,reader=slots[1]
call(a,'move',id=i,a=start,reader=reader)
s.now=lambda:start
call(a,'extend',id=i,minutes=5)
call(a,'shuffle',id=i,manual=True,layout='Uma carta',count=1)
rev=call(c,'room',id=i)['board']['rev']
reject(c,'draw',id=i,rev=rev,card=77)
call(a,'draw',id=i,rev=rev,card=77,inv=True)
assert call(c,'room',id=i)['board']['cards']==[[77,True]]
call(c,'end',id=i)
assert not call(c,'panel')['bookings'][-1]['result']
call('','recover',email='c@example.org')
k=s.one('select body from notices order by rowid desc')['body'].split('/')[-1]
call('','reset',id=k,pw='palavrasecreta')
reject(c,'panel')
assert call('','login',email='c@example.org',pw='palavrasecreta')
print('OK · reagendamento, extensão, seleção física, privacidade e recuperação')
