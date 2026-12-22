// Monetary values are integer rupees. Date comparisons use local calendar days.
export function day(offset=0){
  const d=new Date()
  d.setDate(d.getDate()+offset)
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
}
export const status=r=>r.paid?'Paid':r.due<day()?'Overdue':'Pending'
export const money=n=>'₹'+n.toLocaleString('en-IN')
export const total=rows=>rows.reduce((n,r)=>n+r.amount,0)
export const actions=['list','draft','summary','help']
export const filters=['all','unpaid','overdue','pending','paid']
export const instructions='Interpret one invoice request. Return ONLY JSON with action (list, draft, summary, help) and filter (all, unpaid, overdue, pending, paid). draft means prepare payment reminders, never send. Pending excludes overdue. Unsupported tasks use help. Use all for overall reports. No other keys.'
export function validate(plan){
  if(!actions.includes(plan?.action)||!filters.includes(plan?.filter)) throw Error('Invalid model response')
  return {action:plan.action,filter:plan.filter}
}
export function parse(q){
  const s=q.toLowerCase()
  const filter=/overdue|past due|\blate\b/.test(s)?'overdue':/unpaid|outstanding|not paid/.test(s)?'unpaid':/pending|upcoming/.test(s)?'pending':/paid|collected/.test(s)?'paid':'all'
  const action=/delete|remove|mark |cancel|refund/.test(s)?'help':/remind|draft|email|chase/.test(s)?'draft':/summary|summar|revenue|report|total|how much/.test(s)?'summary':/list|show|find|invoice|who|due|unpaid/.test(s)?'list':'help'
  return {action,filter}
}
export function select(rows,plan,q=''){
  validate(plan)
  const named=rows.filter(r=>q.toLowerCase().includes(r.name.toLowerCase()))
  const ids=q.match(/INV-\d+/gi)?.map(id=>id.toUpperCase())
  return rows.filter(r=>(!ids||ids.includes(r.id))&&(!named.length||named.includes(r))&&
    (plan.filter==='all'||(plan.filter==='unpaid'?!r.paid:status(r).toLowerCase()===plan.filter))&&
    (plan.action!=='draft'||(!r.paid&&!r.draft&&!r.next)))
}
export function reminder(r){
  return 'Hi '+r.name+',\n\nA quick reminder about invoice '+r.id+' for '+r.service+'. The balance of '+money(r.amount)+(r.due<day()?' was':' is')+' due on '+r.due+'. Could you confirm the payment date? If you have already paid, please disregard this note.\n\nThank you,\nFrame Studio'
}
export function seed(){
  const rows=[['Ananya Rao','Wedding photography',32000,-7],['Kabir Shah','Product shoot',18500,4],['Riya Kapoor','Portrait session',12000,-3],['Arjun Mehta','Engagement shoot',24000,-1,true],['Neha Joshi','Brand shoot',15500,-2],['Isha Patil','Event coverage',22000,8],['Dev Sen','Studio session',9000,-5,true]]
  return {rows:rows.map(([name,service,amount,offset,paid=false],i)=>({id:'INV-'+(1048-i),name,service,amount,due:day(offset),paid,email:name.split(' ')[0].toLowerCase()+'@example.com'})),log:[
    ['Payment recorded','Arjun Mehta · ₹24,000',45],['Invoice created','Kabir Shah · INV-1047',122],['Follow-up completed','Dev Sen · INV-1042',230]
  ].map(([title,detail,min])=>({title,detail,time:Date.now()-min*60000}))}
}
