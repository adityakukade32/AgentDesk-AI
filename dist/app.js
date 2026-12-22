import {day,status,money,total,parse,select,seed,reminder,instructions,validate} from './core.js'
const $=s=>document.querySelector(s)
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const paths={
 Overview:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 Invoices:'M5 21V3h14v18l-3-2-4 2-4-2z M9 8h6M9 12h5',
 Approvals:'M20 12v8H4V4h12M9 11l3 3 9-10',
 'Follow-ups':'M3 5h18v16H3z M3 10h18M8 3v4M16 3v4M8 15h3',
 Activity:'M2 12h5l3-8 4 16 3-8h5',
 overdue:'M12 3a9 9 0 1 0 .01 0M12 7v6l4 2',
 money:'M3 6h17v14H3z M3 6l14-3v3M21 11h-6v4h6z'
}
const icon=k=>'<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg>'
for(let j=0;j<66;j++){
 $('#art').innerHTML+='<path fill="none" stroke="#7effd1" opacity="'+(.13+j*.005)+'" stroke-width=".9" d="M0 '+(240+j)+' C240 '+(210-j*4)+' 300 '+(-125+j*6)+' 520 '+(96+j*1.6)+' S720 '+(-85+j*5)+' 850 '+(10+j*2.4)+'"/>'
}
const key='agentdesk.studio.v1'
let db=JSON.parse(localStorage.getItem(key)||'null')||seed(), page='Overview',filter='all',mode='Rules',token='',browserAI,timer
const active=r=>!r.paid&&!!r.draft
const pending=()=>db.rows.filter(active)
const follow=()=>db.rows.filter(r=>r.next&&!r.paid).sort((a,b)=>a.next.localeCompare(b.next))
function toast(msg){clearTimeout(timer);$('#toast').textContent=msg;timer=setTimeout(()=>$('#toast').textContent='',3400)}
function save(title,detail){
 db.log.unshift({title,detail,time:Date.now()})
 db.log.length=Math.min(300,db.log.length)
 localStorage.setItem(key,JSON.stringify(db))
 $('#output').innerHTML=''
 render()
}
const btn=(text,action,id='',cls='')=>'<button class="'+cls+'" data-action="'+action+'" data-id="'+id+'">'+text+'</button>'
function table(rows){
 return rows.length?'<div class="scroll"><table><thead><tr><th>Client</th><th>Amount</th><th>Due date</th><th>Status</th></tr></thead><tbody>'+rows.map(r=>`<tr><td>${btn('<div class="flex"><i>'+esc(r.name.split(/\s+/).map(x=>x[0]).join('').slice(0,2))+'</i><div>'+esc(r.name)+'<small>'+r.id+'</small></div></div>','open',r.id)}</td><td>${money(r.amount)}</td><td>${new Date(r.due+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})}</td><td><span class="tag ${status(r)}">${status(r)}</span></td></tr>`).join('')+'</tbody></table></div>':'<p>No matching invoices.</p>'
}
function events(n){
 return db.log.slice(0,n).map(e=>`<div class="event">${icon(e.title.includes('Payment')?'money':e.title.includes('Invoice')?'Invoices':'Activity')}<div><strong>${esc(e.title)}</strong><small>${esc(e.detail)}</small><small>${new Date(e.time).toLocaleString('en-IN',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'})}</small></div></div>`).join('')
}
function render(){
 const home=page==='Overview',rows=db.rows,open=rows.filter(r=>!r.paid),late=open.filter(r=>status(r)==='Overdue')
 $('h1').textContent=page
 $('nav').innerHTML=Object.keys(paths).slice(0,5).map(k=>btn(icon(k)+k+(k==='Approvals'&&pending().length?'<em>'+pending().length+'</em>':''),'page',k,k===page?'on':'')).join('')
 $('#hero').hidden=$('#metrics').hidden=!home
 $('#metrics').innerHTML=[['money','Outstanding',money(total(open)),open.length+' unpaid invoices'],['overdue','Overdue',money(total(late)),late.length+' past due'],['Follow-ups','Follow-ups',follow().length,follow().filter(r=>r.next<=day()).length+' due today or earlier']].map(([k,t,v,s])=>`<div class="metric"><div>${icon(k)}${t}</div><b>${v}</b><small>${s}</small></div>`).join('')
 const heading=(t,b='')=>'<div class="row"><h3>'+t+'</h3>'+b+'</div>'
 const all=k=>btn('View all','page',k,'link')
 let html=''
 if(home) html='<div class="columns"><article>'+heading('Recent invoices',all('Invoices'))+table(rows.slice(0,5))+'</article><article>'+heading('Recent activity',all('Activity'))+events(4)+'</article></div>'
 else if(page==='Invoices')html='<article>'+heading('Invoice ledger',btn('Export CSV','csv'))+'<div class="flex wrap">'+['all','unpaid','overdue','pending','paid'].map(k=>btn(k[0].toUpperCase()+k.slice(1),'filter',k,k===filter?'primary':'')).join('')+'</div><br>'+table(select(rows,{action:'list',filter}))+'</article>'
 else if(page==='Activity')html='<article>'+heading('Workspace history')+events(300)+'</article>'
 else{
 const review=page==='Approvals',list=review?pending():follow()
 html='<article>'+heading(review?'Reminders to review':'Follow-up calendar')+(list.map(r=>`<div class="event row"><div><strong>${esc(r.name)}</strong><small>${r.id} · ${money(r.amount)} · ${review?'Draft':r.next}</small></div>${btn(review?'Review':'Details','open',r.id)}</div>`).join('')||'<p>'+(review?'Run “Draft overdue reminders” on Overview to prepare drafts.':'Approve a reminder to add a follow-up here.')+'</p>')+'</article>'
 }
 $('#view').innerHTML=html
}
const dialog=$('dialog')
function modal(title,html){$('dialog h2').textContent=title;$('#body').innerHTML=html;dialog.showModal()}
$('#close').onclick=()=>dialog.close()
function go(k){page=k;filter='all';$('#output').innerHTML='';render();window.scrollTo(0,0)}
function details(r){
 const id=r.id
 modal(id+' · '+status(r),`<div class="stack"><p><strong>${esc(r.name)} · ${money(r.amount)}</strong><br>${esc(r.service)} · Due ${r.due}<small>${esc(r.email)}</small></p>${r.paid?'Payment recorded.':r.draft?`<form class="stack" id="approve"><label>Reminder<textarea required maxlength="2500">${esc(r.draft)}</textarea></label><label>Follow up on<input required type="date" min="${day()}" value="${day(3)}"></label><small>Approval saves a reminder locally. No email is sent.</small><button class="primary">Approve & schedule</button></form>${btn('Discard draft','discard',id)}`:r.next?`<p>Follow up on ${r.next}</p><pre>${esc(r.approved)}</pre>${btn('Open email draft','mail',id,'primary')+btn('Download calendar event','ics',id)+btn('Complete follow-up','done',id)}`:btn('Draft reminder','draft',id,'primary')}${r.paid?'':btn('Mark paid','paid',id)}</div>`)
 if($('#approve'))$('#approve').onsubmit=e=>{
  e.preventDefault()
  const [body,date]=e.target.elements
  if(!body.value.trim())return
  r.approved=body.value.trim();r.next=date.value;delete r.draft
  save('Reminder approved',id+' · Follow up '+r.next);details(r)
 }
}
function download(name,content,type){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-action]');if(!b)return
 const {action:a,id}=b.dataset,r=db.rows.find(x=>x.id===id)
 if(a==='page')go(id)
 if(a==='filter'){filter=id;render()}
 if(a==='open')details(r)
 if(a==='draft'){r.draft=reminder(r);save('Reminder drafted',id);details(r)}
 if(a==='discard'){delete r.draft;dialog.close();save('Draft discarded',id)}
 if(a==='paid'||a==='done'){
  if(a==='paid')r.paid=true
  delete r.next;delete r.draft
  dialog.close();save(a==='paid'?'Payment recorded':'Follow-up completed',id+' · '+r.name)
 }
 if(a==='mail')location.href='mailto:'+encodeURIComponent(r.email)+'?subject='+encodeURIComponent('Payment reminder '+id)+'&body='+encodeURIComponent(r.approved)
 if(a==='ics')download(id+'.ics',['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//AgentDesk//Studio//EN','BEGIN:VEVENT','UID:'+id+'-'+r.next+'@agentdesk.example','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').split('.')[0]+'Z','DTSTART;VALUE=DATE:'+r.next.replaceAll('-',''),'SUMMARY:Follow up on '+id,'END:VEVENT','END:VCALENDAR',''].join('\r\n'),'text/calendar')
 if(a==='csv'){
 const cell=v=>'"'+String(v).replace(/^[\s]*[=+@-]/,m=>"'"+m).replaceAll('"','""')+'"'
 download('invoices.csv',[['ID','Client','Email','Service','INR','Due','Status','Follow-up'],...select(db.rows,{action:'list',filter}).map(x=>[x.id,x.name,x.email,x.service,x.amount,x.due,status(x),x.next||''])].map(row=>row.map(cell).join(',')).join('\r\n'),'text/csv')
 }
})
$('#new').onclick=()=>{
 modal('New invoice','<form class="stack" id="add">'+[['Client name','text',''],['Email','email',''],['Service','text',''],['Amount in ₹','number','min="1" max="99999999"'],['Due date','date','value="'+day(7)+'"']].map(([t,type,attr])=>'<label>'+t+'<input required maxlength="90" type="'+type+'" '+attr+'></label>').join('')+'<small>Use sample details only. Records stay in this browser.</small><button class="primary">Create invoice</button></form>')
 $('#add').onsubmit=e=>{
 e.preventDefault()
 const [name,email,service,amount,due]=Array.from(e.target.elements,x=>x.value.trim())
 if(!name||!service)return
 const id='INV-'+(1042+db.rows.length)
 db.rows.unshift({name,email,service,amount:Number(amount),due,id,paid:false})
 dialog.close();go('Invoices');save('Invoice created',name+' · '+id)
 }
}
$('#reset').onclick=()=>{modal('Reset demo?','<div class="stack"><p>This replaces this browser’s invoices, approvals and activity with sample data.</p><button class="primary" id="confirm">Reset workspace</button></div>');$('#confirm').onclick=()=>{db=seed();localStorage.removeItem(key);dialog.close();go('Overview')}}
$('#engine').onclick=()=>{
 modal('Command engine',`<div class="stack"><p>Current engine: ${mode}. Rules work offline with common invoice commands. AI interprets your request, while the app checks the records and calculates totals.</p><button id="rules">Use local rules</button><button id="local">Enable on-device AI</button><small>Requires a browser with the built-in LanguageModel API. The browser may download a model.</small><form class="stack" id="server"><label>Private server access code<input type="password" autocomplete="off" required></label><small>Only for the self-hosted Node edition. Commands are sent to the configured AI provider. Never paste a provider API key here.</small><button>Connect private server</button></form><p id="error" role="alert"></p></div>`)
 function enable(s){mode=s;$('#engine').textContent=s+' mode';dialog.close()}
 $('#rules').onclick=()=>{token='';enable('Rules')}
 $('#local').onclick=async e=>{
 const b=e.target;b.disabled=true;b.textContent='Checking browser…'
 try{
 if(!window.LanguageModel||await LanguageModel.availability()==='unavailable')throw Error()
 b.textContent='Loading model…'
 browserAI=await LanguageModel.create({initialPrompts:[{role:'system',content:instructions}]})
 if(b.isConnected&&dialog.open)enable('Device AI')
 }catch{if($('#error'))$('#error').textContent='On-device AI is unavailable here. Use local rules or a supported desktop browser.'}
 finally{b.disabled=false;b.textContent='Enable on-device AI'}
 }
 $('#server').onsubmit=async e=>{
 e.preventDefault()
 const code=e.target.elements[0].value
 try{
 const res=await fetch('/api/check',{method:'POST',headers:{Authorization:'Bearer '+code}})
 if(res.status!==204)throw Error()
 token=code;enable('Server AI')
 }catch{if($('#error'))$('#error').textContent='Private server unavailable or incorrect code. The public demo has no server key.'}
 }
}
async function planTask(q){
 if(mode==='Rules')return parse(q)
 if(mode==='Device AI'){
 const session=await browserAI.clone()
 try{return validate(JSON.parse(await session.prompt(q)))}finally{session.destroy()}
 }
 const res=await fetch('/api/plan',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({q}),signal:AbortSignal.timeout(25000)})
 if(!res.ok)throw Error()
 return validate(await res.json())
}
const commands=['Find overdue invoices','Draft overdue reminders','Revenue summary']
$('#suggestions').innerHTML=commands.map(c=>'<button>'+c+'</button>').join('')
$('#suggestions').onclick=e=>{if(e.target.matches('button')){$('#ask input').value=e.target.textContent;$('#ask').requestSubmit()}}
let busy=false
$('#ask').onsubmit=async e=>{
 e.preventDefault()
 const q=$('#ask input').value.trim(),out=$('#output'),button=$('#ask button')
 if(busy||!q)return
 busy=true;button.disabled=true;button.textContent='Running…'
 const start=performance.now(),snapshot=db,engine=mode
 try{
 const plan=await planTask(q)
 if(page!=='Overview'||snapshot!==db||mode!==engine)return
 if(plan.action==='help'){out.textContent='Try “Show unpaid invoices”, “Draft reminders for INV-1048” or “Revenue summary”. Use invoice details to record payments.';return}
 const rows=select(db.rows,plan,q)
 const report=plan.action==='summary',draft=plan.action==='draft'
 if(draft)for(const r of rows)r.draft=reminder(r)
 const title=draft?rows.length+' new drafts for review':report?'Revenue summary':rows.length+' matching invoices'
 const trace=engine+' · '+plan.action+' / '+plan.filter+' · '+Math.round(performance.now()-start)+' ms'
 save(title,trace)
 out.innerHTML='<div class="row"><h3>'+title+'</h3>'+btn('Dismiss','dismiss','','link')+'</div><small>'+trace+'</small>'+(report?'<p>Billed '+money(total(rows))+' · Collected '+money(total(rows.filter(r=>r.paid)))+' · Outstanding '+money(total(rows.filter(r=>!r.paid)))+'</p>':draft?'<p>Paid invoices and existing reminders were skipped. Nothing was sent.</p>'+btn('Review drafts','page','Approvals','primary'):'<p>Combined amount '+money(total(rows))+'</p>'+table(rows))
 out.querySelector('[data-action=dismiss]').onclick=()=>out.innerHTML=''
 }catch{out.textContent='Task failed. Check your engine or browser storage settings and try again.'}
 finally{busy=false;button.disabled=false;button.textContent='Run task'}
}
window.addEventListener('storage',e=>{if(e.key===key){dialog.close();db=JSON.parse(e.newValue||'null')||seed();go('Overview');toast('Updated from another tab')}})
render()
