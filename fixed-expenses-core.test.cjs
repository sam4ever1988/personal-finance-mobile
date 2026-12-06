const {test}=require('node:test'),fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const file=name=>fs.readFileSync(__dirname+'/'+name,'utf8');
test('planner only accesses its own planning store; monthly carry, cents, negative, and Classic fallback',async()=>{
 const nodes=new Map(),rows=[],writes=[];
 function make(key){return {id:key,hidden:false,innerHTML:'',elements:{},classList:{toggle(){},contains(k){return k==='active'&&key===active;}},replaceChildren(){this.innerHTML='';},querySelectorAll(){return [];}};}
 const element=key=>{if(!nodes.has(key))nodes.set(key,make(key));return nodes.get(key);};
 let active='fixedexpenses';
 const ctx=vm.createContext({window:{financeActiveUserId:'owner',financeWorkspaceUserId:'owner',financeIsOwner:true,financeSharedWorkspace:false,financeGetAppearance:()=>({simpleDashboard:true}),__financeStateInitialized:true},document:{getElementById:element,addEventListener(){}},accounts:[],transactions:[],transactionActions:{},txOverrides:{},adjustedBankBalance:x=>x.balance,balanceMoney:String,signed:String,isMisassignedNbdPaymentExpense:()=>false,renderExecutiveDashboard:()=>writes.push({oldLayout:true}),nav(){},openManualTransaction(){}});
 ctx.window.financeSupabaseClient={from(table){assert.equal(table,'personal_fixed_expenses');let filters=[],op='get',v,sort=false;
  const q={select(){return q;},eq(k,x){filters.push(r=>r[k]===x);return q;},lte(k,x){filters.push(r=>r[k]<=x);return q;},order(){sort=true;return q;},limit(){return q;},insert(x){op='add';v=x;return q;},update(x){op='edit';v=x;return q;},async maybeSingle(){
   let selected=rows.filter(r=>filters.every(f=>f(r)));if(sort)selected.sort((a,b)=>b.period.localeCompare(a.period));
   if(op==='add'){rows.push({...v});writes.push({table,op,v});return {data:{...v}}}
   if(op==='edit'){Object.assign(selected[0],v);writes.push({table,op,v});}
   return {data:selected[0]?{...selected[0]}:null};
  }};return q;}};
 vm.runInContext(file('app-14.js'),ctx);
 const flush=()=>new Promise(resolve=>setImmediate(resolve)),plan=()=>element('fixedPlanContent').innerHTML;
 function enter(id,values){return element(id).onsubmit({preventDefault(){},target:{elements:Object.fromEntries(Object.entries(values).map(([k,v])=>[k,{value:v}]))}});}
 ctx.window.financeRenderFixedPlan();await flush();
 enter('pfFixedIncome',{income:'25000'});await flush();
 enter('pfFixedItem',{itemName:'<إيجار>',itemAmount:'20000'});await flush();
 assert.match(plan(),/5,000\.00/);assert.match(plan(),/&lt;إيجار&gt;/);
 element('pfFixedMonth').onchange({target:{value:'2099-11'}});await flush();
 assert.match(plan(),/20,000\.00/);assert.match(plan(),/name="income"[^>]+value=""/);
 enter('pfFixedIncome',{income:'18000.05'});await flush();
 assert.match(plan(),/1,999\.95/);assert.match(plan(),/العجز/);
 active='executive';ctx.window.financeRenderSimpleOverview();await flush();
 assert.match(element('simpleFinanceOverview').innerHTML,/5,000\.00/);
 ctx.window.financeSharedWorkspace=true;
 assert.equal(ctx.window.financeRenderSimpleOverview(),false);
 ctx.window.financeRenderFixedPlan();assert.equal(plan(),'');
 assert.equal(writes.length,3);assert.equal(rows.every(r=>r.owner_id==='owner'),true);
 assert.deepEqual(ctx.accounts,[]);assert.deepEqual(ctx.transactions,[]);
 ctx.window.financeSharedWorkspace=false;ctx.window.financeGetAppearance=()=>({simpleDashboard:false});
 vm.runInContext('renderExecutiveDashboard()',ctx);
 assert.equal(writes.at(-1).oldLayout,true);
});
