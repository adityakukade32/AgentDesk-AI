import test from 'node:test'
import assert from 'node:assert/strict'
import {seed,parse,select,validate,total,reminder} from '../dist/core.js'
import {server} from '../server.js'
const rows=seed().rows
for(const [q,n] of [['Find overdue invoices',3],['Show unpaid invoices',5],['List paid invoices',2],['Show invoices INV-9999',0],['Draft reminders for INV-1045',0],['Draft overdue reminders',3],['Show Ananya Rao invoices',1]]){
 test(q,()=>assert.equal(select(rows,parse(q),q).length,n))
}
test('ledger totals',()=>assert.equal(total(rows.filter(r=>!r.paid)),100000))
test('duplicate suppression',()=>{
 const local=seed().rows
 local[0].draft=reminder(local[0]);local[2].next='2030-01-01'
 assert.equal(select(local,parse('Draft overdue reminders')).length,1)
})
test('unsupported tool rejected',()=>assert.throws(()=>validate({action:'send',filter:'all'})))
test('relay authentication, provider contract and invalid output',async t=>{
 const code='0123456789abcdef'
 let answer='{"action":"list","filter":"overdue"}'
 const app=server({ACCESS_CODE:code,OPENAI_API_KEY:'dummy'},async(url,options)=>{
  assert.equal(JSON.parse(options.body).messages[1].content,'overdue')
  return Response.json({choices:[{message:{content:answer}}]})
 })
 await new Promise(resolve=>app.listen(0,'127.0.0.1',resolve))
 t.after(()=>app.close())
 const ask=(token,q='overdue')=>fetch('http://127.0.0.1:'+app.address().port+'/api/plan',{method:'POST',headers:{Authorization:'Bearer '+token},body:JSON.stringify({q})})
 assert.equal((await ask('wrong')).status,401)
 assert.equal((await ask(code,'')).status,400)
 assert.deepEqual(await (await ask(code)).json(),JSON.parse(answer))
 answer='{"action":"pay","filter":"all"}'
 assert.equal((await ask(code)).status,502)
})
