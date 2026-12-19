const art='public/art.webp',art2='public/art2.webp'
const $=s=>document.querySelector(s),main=$('main'),dialog=$('dialog'),e=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),money=c=>(c/100).toLocaleString('pt-PT',{style:'currency',currency:'EUR'}),date=(t,opt={dateStyle:'medium',timeStyle:'short'})=>new Date(t*1000).toLocaleString('pt-PT',{timeZone:'Europe/Lisbon',...opt}),day=t=>date(t,{dateStyle:'full'}),now=()=>Math.floor(Date.now()/1000)
let H,C,A,P,roomId,timer,toast,opts,selection,last,typing,rev,route
async function api(op){if(op==='home')return {"config": {"name": "Lume", "logo": "", "accent": "#efce94", "reader": "Leonor", "bio": "Acompanho cada leitura com perguntas abertas e tempo para refletir. Escolhemos as cartas em conjunto e exploramos o que cada s\u00edmbolo sugere para a sua situa\u00e7\u00e3o.", "gap": 10, "limit": 24, "first": 1440, "second": 15, "keep": 90, "terms": "Consultas para maiores de 18 anos. Combine o pagamento com o respons\u00e1vel. Contacte-o para tratar de reembolsos.", "privacy": "Os dados de contacto servem para gerir a conta e as consultas.", "reviews": "", "payment": "Contacte o tar\u00f3logo para combinar o pagamento."}, "services": [{"id": "P1LqcrdSmv2zIUaiwqtZysjNs-rRqvsQ", "title": "Uma pergunta", "descr": "Uma leitura breve para uma quest\u00e3o concreta.", "minutes": 15, "cents": 1500, "discount": 0, "active": 1}, {"id": "3laAd4J4HVKRhjgrq0HpHq9RhYAArsoR", "title": "Amor e rela\u00e7\u00f5es", "descr": "Explore a din\u00e2mica de uma rela\u00e7\u00e3o e os seus limites.", "minutes": 30, "cents": 3000, "discount": 0, "active": 1}, {"id": "OkP-OfJT0jY0GPaNjAj5eSx1EzT63mgC", "title": "Leitura completa", "descr": "Um olhar sobre rela\u00e7\u00f5es, trabalho e projetos pessoais.", "minutes": 60, "cents": 5000, "discount": 0, "active": 1}], "user": null, "admin": null};throw Error('Esta opção requer o servidor da plataforma.')}
function warn(m){if(dialog.open){$('#err').textContent=m;return}const el=$('[role=alert]');el.textContent=m;clearTimeout(toast);toast=setTimeout(()=>el.textContent='',5000)}
window.onunhandledrejection=ev=>warn(ev.reason.message)
const btn=(label,action,id='',primary=false)=>`<button class="${primary?'primary':''}" data-do="${action}" data-id="${e(id)}">${label}</button>`
const field=(key,label,value='',type='text',required=true)=>`<label>${type==='checkbox'?`<input type="checkbox" name="${key}" ${value?'checked':''}> ${label}`:label+(type==='area'?`<textarea name="${key}" ${required?'required':''}>${e(value)}</textarea>`:`<input name="${key}" type="${type}" value="${e(value)}" ${required?'required':''} ${type==='password'?'minlength="10"':''}>`)}</label>`
const form=(op,html,title='Guardar',id='')=>`<form data-op="${op}" data-id="${e(id)}">${html}<button class="primary">${title}</button></form>`
function popup(title,html){$('#modal').innerHTML=`<h3>${e(title)}</h3>${html}<p id="err" role="status"></p>`;dialog.showModal();dialog.scrollTop=0}
const price=s=>Math.max(1,Math.floor((s.cents*(100-s.discount)+50)/100))
function home(){
main.innerHTML=`<div class="hero"><small>✦ &nbsp; Tarot online com ${e(C.reader)}</small><h1>As cartas falam.<br><em>O caminho é seu.</em></h1><p>Encontre um momento de clareza numa consulta privada de Tarot, em tempo real e ao seu ritmo.</p><div class="row"><a class="btn primary" href="#consultas">Marcar consulta &nbsp; →</a><a href="#como">Como funciona &nbsp; ↓</a></div></div>
<section class="center"><small>Pré-visualização · sem ligação ao servidor</small><h2>Experimente a mesa</h2><div id="sample"></div></section><section id="consultas"><div class="center"><small>— &nbsp; ✦ &nbsp; —</small><h2>Escolha a sua leitura</h2></div><div class="grid">${H.services.map((s,j)=>`<article class="box"><aside>${['☽','♡','☼'][j%3]}</aside><h3>${e(s.title)}</h3><p>${e(s.descr)}</p><b>${s.minutes} min &nbsp; · &nbsp; ${money(price(s))} ${s.discount?'(−'+s.discount+'%)':''}</b><br><br>${btn('Marcar consulta →','book',s.id)}</article>`).join('')}</div></section>
<section id="como"><small>A sua primeira consulta</small><h2>Como funciona</h2><div class="grid">${['Escolha a leitura|Crie a sua conta e escolha uma data e hora disponíveis.','Confirme a reserva|Siga as instruções de pagamento. Receberá a confirmação por e-mail.','Entre na sala|Abra o link à hora marcada. Converse por chat e veja as cartas a virar, uma a uma.'].map((s,j)=>`<div><small>0${j+1}</small><h3>${s.split('|')[0]}</h3><p>${s.split('|')[1]}</p></div>`).join('')}</div></section>
<section id="sobre" class="box"><small>Quem lê as cartas</small><h2>${e(C.reader)}</h2><p>${e(C.bio)}</p></section>
${C.reviews?`<section><h2>Testemunhos</h2><p>${e(C.reviews)}</p></section>`:''}
<section id="faq"><h2>Perguntas frequentes</h2>${[['Preciso de instalar alguma aplicação?','Basta abrir a sala no navegador e iniciar sessão.'],['Posso reagendar?',`Sim, até ${C.limit} horas antes, na sua área pessoal. Os horários seguem a hora de Lisboa.`],['A leitura fica guardada?',`O chat é eliminado ao terminar. As cartas só ficam disponíveis com autorização, durante até ${C.keep} dias.`],['Como pago?',C.payment]].map(([a,b])=>`<details><summary>${a}</summary><p>${e(b)}</p></details>`).join('')}</section>`
}
const pw=field('pw','Palavra-passe · mínimo de 10 caracteres','','password'),email=field('email','E-mail','','email')
function auth(x,id=''){return popup('Pré-visualização','O registo e as marcações estarão disponíveis quando o servidor estiver ligado. Pode experimentar a mesa de Tarot nesta página.')

 const label={login:'Iniciar sessão',register:'Criar conta',recover:'Recuperar palavra-passe',resend:'Reenviar confirmação',verify:'Confirmar e-mail',reset:'Definir nova palavra-passe'}
 popup(label[x],form(x,(x==='register'?field('name','Nome completo')+field('phone','Telemóvel','','tel'):'')+(!['reset','verify'].includes(x)?email:'')+(['register','login','reset'].includes(x)?pw:'')+(x==='register'?`<details><summary>Termos e privacidade</summary>${legal()}</details>`+field('accept','Li e aceito os termos e a política de privacidade',false,'checkbox'):''),label[x],id)+(x==='login'?btn('Criar conta','register')+btn('Esqueci-me da palavra-passe','recover')+btn('Reenviar confirmação','resend'):btn('Iniciar sessão','login')))
}
const legal=()=>`<p>${e(C.terms)}</p><p>${e(C.privacy)}</p><p>O chat é apagado ao fechar a sessão. Tiragens autorizadas ficam disponíveis até ${C.keep} dias e notificações durante 90 dias. Pode exportar os dados e eliminar a conta na sua área.</p>`
async function render(){
 clearTimeout(timer);roomId=null;dialog.close()
 H=await api('home');C=H.config;A=H.admin;document.title=C.name+' · Tarot online';document.documentElement.style.setProperty('--gold',C.accent)
 $('header').innerHTML=`<a class="brand" href="#">${C.logo?`<img src="${e(C.logo)}" alt="">`:'☽'} ${e(C.name)}</a><nav><a href="#consultas">Consultas</a><a href="#como">Como funciona</a><a href="#sobre">Sobre mim</a><a href="#faq">Perguntas frequentes</a></nav><div class="row">${H.user?`<a class="btn" href="#conta">${A?'Administração':'A minha área'}</a>${btn('Sair','logout')}`:'<a href="#entrar">Entrar</a><a class="btn" href="#registo">Criar conta</a>'}</div>`
 const [x,id]=location.hash.slice(1).split('/');route=x
 if(['conta','sala'].includes(x)&&H.user){
  P=await api('panel')
  if(x==='sala')return openRoom(id)
  return panel(id)
 }
 home();sample(true)
 if(['conta','sala','entrar'].includes(x))auth('login')
 else if(x==='registo')auth('register')
 else if(['verify','reset'].includes(x))auth(x,id)
 else if(x==='termos')popup('Termos e privacidade',legal())
 else if(['consultas','como','faq','sobre'].includes(x))document.getElementById(x).scrollIntoView()
 else scrollTo(0,0)
}
const go=hash=>location.hash==='#'+hash?render():location.hash=hash
window.onhashchange=render
function service(s={}){
 popup(s.id?'Editar consulta':'Nova consulta',form('service',field('title','Serviço',s.title)+field('descr','Descrição',s.descr,'area')+field('minutes','Duração em minutos',s.minutes||30,'number')+field('cents','Preço em cêntimos',s.cents||3000,'number')+field('discount','Campanha · desconto (%)',s.discount||0,'number')+field('active','Disponível',s.active??true,'checkbox'),'Guardar',s.id))
}
function summary(b){
 const person=A?P.clients.find(v=>v.id===b.u):P.profile
 const live=b.status==='Confirmada',pending=b.status==='Pendente',can=live&&b.a>now()&&(A||b.a-now()>=C.limit*3600)
 return `<article class="box"><small>${e(b.status)}</small><h3>${e(b.title)}</h3>${e(person?.name)} · ${date(b.a)} · ${money(b.cents)}<p>${b.paid?'Pago em '+date(b.paid):''}</p>
 ${pending?`<p>Reserva válida por <b data-time="${b.expiry}"></b></p>`+(A?btn('Validar recebimento','paid',b.id):`<p>${e(C.payment)}</p>`):''}
 ${live?`<p data-time="${b.a}"></p><a class="btn primary" href="#sala/${b.id}">Entrar na consulta</a>`:''}
 ${can?btn('Reagendar','move',b.id):''}${pending||can?btn('Cancelar','cancel',b.id):''}
 ${A?btn('Observações','notes',b.id)+(b.paid&&b.u?btn('Enviar resumo','summary',b.id):''):''}
 <p>${e(b.summary)}</p>${b.result?table(JSON.parse(b.result))+btn('Apagar tiragem','forget',b.id):''}</article>`
}
function panel(tab='agenda'){
 const list=P.bookings,B=s=>list.filter(b=>b.status===s),sum=l=>money(l.reduce((v,b)=>v+b.cents,0)),paid=list.filter(b=>b.paid),month=t=>date(t,{year:'numeric',month:'numeric'})
 const tabs=A?{agenda:'Consultas',windows:'Calendário',services:'Serviços',clients:'Clientes',settings:'Definições',audit:'Registo'}:{agenda:'Consultas',payments:'Pagamentos',alerts:'Notificações',privacy:'Dados pessoais'}
 let html=''
 if(tab==='agenda'){
 const active=B('Confirmada'),pending=B('Pendente')
 if(A)html=`<div class="grid">${Object.entries({'Hoje':active.filter(b=>day(b.a)===day(now())).length,'Agendadas':active.length,'Concluídas':B('Concluída').length,'Canceladas':B('Cancelada').length,'Clientes':P.clients.length,'Recebido':sum(paid),'Pendente':sum(pending),'Recebido este mês':sum(paid.filter(b=>month(b.paid)===month(now())))}).map(([k,v])=>`<div class="box">${k} &nbsp; <b>${v}</b></div>`).join('')}</div>`
 html+=`<h3>${A?'Próximas consultas':'Próxima consulta'}</h3>${active.length?'':'<p>Sem consultas confirmadas.</p>'}${active.map(summary).join('')}${pending.map(summary).join('')}<h3>Histórico</h3>${list.filter(b=>!active.includes(b)&&!pending.includes(b)).reverse().map(summary).join('')}`
 }
 if(tab==='payments')html=paid.map(summary).join('')||'Sem pagamentos.'
 if(tab==='alerts')html=P.notices.map(n=>`<div class="box">${date(n.t)} · ${e(n.subject)}<p>${e(n.body)}</p></div>`).join('')
 if(tab==='privacy')html=legal()+btn('Exportar dados','export')+btn('Eliminar conta','delete')
 if(A){
 if(tab==='windows')html=form('window',field('a','Início · Lisboa','','datetime-local')+field('b','Fim · Lisboa','','datetime-local')+field('weeks','Repetir semanalmente · semanas incluindo a primeira',1,'number')+field('blocked','Bloqueio / férias',false,'checkbox'),'Adicionar período')+P.windows.map(w=>`<p>${w.blocked?'Bloqueado':'Disponível'} · ${date(w.a)} — ${date(w.b)} ${btn('Remover','remove',w.id)}</p>`).join('')
 if(tab==='services')html=btn('Novo serviço','service')+P.services.map(s=>`<p>${e(s.title)} · ${money(price(s))} ${s.active?'':'· Inativo'} ${btn('Editar','service',s.id)}</p>`).join('')
 if(tab==='clients')html=P.clients.map(v=>`<details><summary>${e(v.name)} · ${e(v.email)}</summary>${e(v.phone)}${form('client',field('notes','Notas privadas',v.notes,'area',false),'Guardar',v.id)}${list.filter(b=>b.u===v.id).map(summary).join('')}</details>`).join('')
 if(tab==='audit')html=P.audit.map(v=>`<p>${date(v.t)} · ${e(v.action)} · ${e(v.target)}</p>`).join('')
 if(tab==='settings'){
 const labels={name:'Marca',logo:'Logótipo (URL HTTPS)',accent:'Cor de destaque',reader:'Tarólogo',bio:'Apresentação',gap:'Intervalo entre sessões (min)',limit:'Antecedência para cancelar ou reagendar (h)',first:'Primeiro lembrete (min)',second:'Segundo lembrete (min)',keep:'Conservar tiragens (dias)',terms:'Termos',privacy:'Privacidade',reviews:'Testemunhos autorizados',payment:'Instruções de pagamento'}
 html=form('settings',Object.entries(C).map(([k,v])=>field(k,labels[k],v,typeof v==='number'?'number':k==='accent'?'color':['name','logo','reader'].includes(k)?'text':'area',!['reviews','logo'].includes(k))).join(''))
 }}
 main.innerHTML=`<section><small>${A?'Administração':'Área pessoal'} · Hora de Lisboa</small><h2>Olá, ${e(P.profile.name)}</h2><div class="tabs">${Object.entries(tabs).map(([k,v])=>`<a href="#conta/${k}">${v}</a>`).join('')}</div>${btn('Atualizar','reload')}${!A?'<a class="btn" href="#consultas">Marcar consulta</a>':''}${html}</section>`
}

const names='O Louco|O Mago|A Sacerdotisa|A Imperatriz|O Imperador|O Hierofante|Os Enamorados|O Carro|A Força|O Eremita|A Roda da Fortuna|A Justiça|O Enforcado|A Morte|A Temperança|O Diabo|A Torre|A Estrela|A Lua|O Sol|O Julgamento|O Mundo'.split('|')
const ranks='Ás Dois Três Quatro Cinco Seis Sete Oito Nove Dez Valete Cavaleiro Rainha Rei'.split(' ')
for(const suit of ['Copas','Paus','Espadas','Ouros'])for(const rank of ranks)names.push(rank+' de '+suit)
function face(n,inv=false){
 const j=n<0?22:n,cls='face '+(inv?'inverse':'')
 if(n<22)return `<div class="${cls}" style="background-image:url(${j>=12?art2:art});background-position:${j%3*50}% ${Math.floor(j%12/3)*100/3}%"></div>`
 const r=(n-22)%14,s=Math.floor((n-22)/14),path=['M-8 -8H8Q8 2 0 3V8H5V9H-5V8H0V3Q-8 2 -8 -8','M-5 10L4 -11L6 -10L-3 10ZM1 -1Q10 -7 8 -2Z','M0 -12L2 -6V4H6V5H1V11H-1V5H-6V4H-2V-6Z','M0 -10L6 8L-10 -3H10L-6 8Z'][s]
 const count=r<10?r+1:1
 return `<div class="${cls}" style="background:radial-gradient(${['#254266','#65244f','#413469','#654624'][s]},#110c25)"><svg viewBox="0 0 100 146" fill="#efce94"><rect x="4" y="4" width="92" height="138" rx="4" fill="none" stroke="#efce94"/><text x="50" y="19" text-anchor="middle" font-family="Georgia" font-size="10">${ranks[r]}</text>${Array.from({length:count},(_,i)=>`<g transform="translate(${count%2&&i===count-1?50:i%2?70:30} ${34+Math.floor(i/2)*20+10*(5-Math.ceil(count/2))}) scale(${count===1?2:0.87})">${s===3?'<circle r="11" fill="none" stroke="#efce94"/>':''}<path d="${path}"/></g>`).join('')}<text x="50" y="135" text-anchor="middle" font-size="14">${r<10?'✦':['♙','♞','♛','♚'][r-10]}</text></svg></div>`
}
const layouts={'Uma carta':['Foco'],'Três cartas':['Situação','Desafio','Conselho'],'Passado, presente e futuro':['Passado','Presente','Futuro'],'Amor e relacionamentos':['Eu','Outra pessoa','Ligação','Desafio','Caminho'],'Trabalho e carreira':['Presente','Talento','Obstáculo','Oportunidade','Próximo passo'],'Cruz Celta':['Situação','Desafio','Raiz','Passado','Objetivo','Futuro próximo','Atitude','Ambiente','Esperanças e receios','Desfecho'],'Personalizada':[]}
function table(b){return `<b>${e(b.layout)}</b><div class="cards">${b.cards.map(([n,v],j)=>btn(face(n,v)+`<br>${e(layouts[b.layout]?.[j]||j+1)}<br>${names[n]}${v?' ↓':''}`,'zoom',n+(v?'i':''))).join('')}</div>`}
function openRoom(id){
 roomId=id;last=0;rev=null;typing=0
 main.innerHTML=`<section><div class="row"><small>Sala privada</small><b id="online"></b><span id="clock"></span>${btn('Terminar consulta','end',id)}${A?btn('Prolongar','extend',id):'<span id="consent"></span>'}</div><div class="grid"><div class="box">${A?form('shuffle',`<select name="layout">${Object.keys(layouts).map(x=>'<option>'+x+'</option>').join('')}</select>`+field('count','N.º de cartas para tiragem personalizada',3,'number')+field('manual','Selecionar cartas de uma tiragem física',false,'checkbox'),'Baralhar e iniciar',id):''}<div id="board">A aguardar a tiragem…</div></div><div class="box"><h3>Conversa</h3><div id="messages" aria-live="polite"></div>${form('chat',field('body','Mensagem'),'Enviar',id)}</div></div></section>`
 $('[name=body]').oninput=()=>typing=now()+3
 poll(id)
}
async function poll(id){
 try{
 const r=await api('room',{id,after:last,typing:typing>now()})
 if(roomId!==id)return
 $('#clock').dataset.time=r.end
 $('#online').textContent=r.typing?'A escrever…':r.online?'● Online':'A aguardar a outra pessoa'
 if(!A&&!$('#save'))$('#consent').innerHTML=`<label><input id="save" type="checkbox" ${r.consent?'checked':''}> Guardar a última tiragem por ${C.keep} dias</label>`
 for(const m of r.messages){
 const el=$('#messages');el.insertAdjacentHTML('beforeend',`<div class="${m.author===H.user?'mine':''}">${e(m.body)}</div>`);el.scrollTop=el.scrollHeight;last=m.id
 }
 const b=r.board
 if(b.rev&&rev!==b.rev){
 rev=b.rev
 let html=table(b)
 if(b.cards.length<b.count){
 html+=`<p>Consulta · carta ${b.cards.length+1} de ${b.count}</p>`
 if(b.manual)html+=A?form('draw',`<select name="card">${names.map((n,j)=>b.cards.some(a=>a[0]===j)?'':`<option value="${j}">${n}</option>`).join('')}</select>`+field('inv','Invertida',false,'checkbox'),'Revelar',id):'A aguardar a carta…'
 else html+=`<p>Escolha uma carta</p><div class="fan">${Array.from({length:Math.min(16,78-b.cards.length)},(_,j)=>btn(face(-1),'draw',j)).join('')}</div>`
 }
 $('#board').innerHTML=html
 }
 }catch(err){if(roomId!==id)return;if(err.message.includes('fechada')||err.message.includes('indisponível')||err.message.includes('sessão')){go('conta');warn(err.message);return}warn('A restabelecer a ligação…')}
 if(roomId===id)timer=setTimeout(()=>poll(id),850)
}
document.onchange=async ev=>{if(ev.target.id==='save')await api('consent',{id:roomId,yes:ev.target.checked})}
document.onclick=async ev=>{
 const b=ev.target.closest('[data-do]');if(!b)return
 ev.preventDefault()
 const {do:x,id}=b.dataset
 if(x==='close'){dialog.close();sessionStorage.removeItem('wanted');if(['entrar','registo','termos','verify','reset'].includes(route))go('');return}
 if(['register','login','recover','resend'].includes(x))return auth(x)
 if(x==='reload')return render()
 if(x==='service')return service(P.services.find(s=>s.id===id))
 if(['book','move'].includes(x)){
 if(!H.user){sessionStorage.setItem('wanted',id);return auth('login')}
 if(A&&x==='book')return warn('Use uma conta de cliente.')
 selection=x==='book'?{service:id,id:'',price:price(H.services.find(s=>s.id===id))}:{id}
 const s=x==='book'?H.services.find(s=>s.id===id):P.bookings.find(s=>s.id===id)
 selection.label=s.title+' · '+money(selection.price||s.cents)
 opts=await api('slots',selection)
 
 popup(selection.label,'<p>Escolha o dia e a hora · Lisboa</p><div id="calendar"></div><div id="times"></div>')
 calendar(0)
 return
 }
 if(x==='month')return calendar(Number(id))
 if(x==='day'){
 document.querySelectorAll('#calendar button').forEach(el=>el.classList.toggle('primary',el.dataset.do==='day'&&el.dataset.id===id))
 $('#times').innerHTML='<p>'+e(id)+'</p>'+opts.map(([a],j)=>day(a)===id?btn(date(a,{timeStyle:'short'}),'pick',j):'').join('')
 return
 }
 if(x==='pick'){
 const [a,reader]=opts[id];Object.assign(selection,{a,reader})
 return popup(selection.label,`<p>${date(a)} · Lisboa</p><p>${selection.id?'A consulta será transferida para esta data.':'O horário fica reservado até 15 minutos, no máximo até ao início da consulta. '+e(C.payment)}</p>`+btn(selection.id?'Confirmar alteração':'Reservar e ver pagamento','confirm','',true))
 }
 if(x==='confirm'){await api(selection.id?'move':'book',selection);dialog.close();return go('conta')}
 if(x==='sample')return sample(false);if(x==='again')return sample(true);if(x==='zoom')return popup(names[parseInt(id)],`<div class="large">${face(parseInt(id),id.endsWith('i'))}</div>`)
 if(x==='draw')return api('draw',{id:roomId,pos:id,rev})
 if(x==='export'){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(await api('export'),null,2)],{type:'application/json'}));a.download='dados.json';a.click();return
 }
 const v=P?.bookings.find(r=>r.id===id)
 if(x==='paid')return popup('Confirmar recebimento',form(x,`<p>Confirme o crédito de ${money(v.cents)} na sua conta antes de validar.</p>`+field('reference','Referência única da transação')+field('cents','Valor recebido em cêntimos','','number'),'Recebimento verificado',id))
 if(x==='notes'||x==='summary')return popup(x==='notes'?'Observações privadas':'Resumo para o cliente',form(x,field(x,'Texto',v[x],'area'),x==='notes'?'Guardar':'Enviar',id))
 if(x==='extend')return popup('Prolongar',form(x,field('minutes','Minutos adicionais',10,'number'),'Prolongar',id))
 if(x==='delete')return popup('Eliminar definitivamente a conta',form(x,pw,'Eliminar conta'))
 if(['cancel','end','remove','forget'].includes(x)&&!confirm('Confirmar esta ação? '+b.textContent))return
 await api(x==='forget'?'consent':x,{id})
 if(x==='logout'){sessionStorage.removeItem('wanted');history.replaceState(null,'','/');return render()}
 if(x==='end')return go('conta')
 render()
}
document.onsubmit=async ev=>{
 ev.preventDefault();const f=ev.target,x=f.dataset.op,d={...Object.fromEntries(new FormData(f)),id:f.dataset.id}
 if(x==='shuffle')d.count=layouts[d.layout].length||d.count
 if(x==='draw')d.rev=rev
 const submit=f.querySelector('button');submit.disabled=true
 try{await api(x,d)}finally{submit.disabled=false}
 if(x==='chat'){f.reset();typing=0;return}
 if(['shuffle','draw','extend'].includes(x)){dialog.close();return}
 if(['register','recover','resend'].includes(x))return popup('Verifique o seu e-mail','<p>Se o pedido for válido, receberá uma ligação com validade de 30 minutos.</p>'+btn('Iniciar sessão','login'))
 if(['verify','reset'].includes(x)){history.replaceState(null,'','#entrar');return render()}
 if(x==='login'){
 const wanted=sessionStorage.getItem('wanted');sessionStorage.removeItem('wanted')
 if(wanted){history.replaceState(null,'','#consultas');await render();document.querySelector('[data-do=book][data-id="'+CSS.escape(wanted)+'"]')?.click();return}
 return route==='sala'?render():go('conta')
 }
 if(x==='delete'){history.replaceState(null,'','/');return render()}
 await render();warn('Guardado.')
}
setInterval(()=>document.querySelectorAll('[data-time]').forEach(el=>{
 const s=Math.max(0,el.dataset.time-now())
 el.textContent=s?[Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(n=>String(n).padStart(2,'0')).join(':'):'00:00:00'
}),500)

render()

function calendar(idx){
 const month=a=>date(a,{month:'long',year:'numeric'})
 const months=[...new Set(opts.map(([a])=>month(a)))]
 if(!months.length){$('#calendar').textContent='Não há horários disponíveis.';return}
 const starts=opts.filter(([a])=>month(a)===months[idx]).map(([a])=>a)
 const days=[...new Set(starts.map(day))]
 const first=starts[0],number=a=>Number(date(a,{day:'numeric'}))
 const offset=(new Date(Date.UTC(Number(date(first,{year:'numeric'})),Number(date(first,{month:'numeric'}))-1,1)).getUTCDay()+6)%7
 $('#times').innerHTML=''
 $('#calendar').innerHTML='<div class="row">'+(idx?btn('‹','month',idx-1):'')+'<b>'+months[idx]+'</b>'+(idx<months.length-1?btn('›','month',idx+1):'')+'</div><div class="week">'+['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'].map(t=>'<span>'+t+'</span>').join('')+days.map(d=>{
 const n=number(starts.find(a=>day(a)===d))
 return btn(n,'day',d).replace('<button','<button style="grid-area:'+ (2+Math.floor((offset+n-1)/7))+' / '+(1+(offset+n-1)%7)+'"')
 }).join('')+'</div>'
}

var spread
function sample(reset){
 if(reset)spread=[]
 else if(spread.length<3){let n;do{n=Math.floor(Math.random()*78)}while(spread.some(v=>v[0]===n));spread.push([n,Math.random()<0.5])}
 $('#sample').innerHTML=table({layout:'Passado, presente e futuro',cards:spread})+(spread.length<3?'<div class="fan">'+Array.from({length:16},()=>btn(face(-1),'sample')).join('')+'</div>Escolha uma carta.':btn('Baralhar de novo','again'))
}
