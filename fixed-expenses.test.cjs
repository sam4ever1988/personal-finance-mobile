const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require(process.env.FINANCE_TEST_PLAYWRIGHT||'playwright');
test('private planner: recurring items, per-month income and dashboard, without accounting writes',async()=>{
 const browser=await chromium.launch({executablePath:process.env.FINANCE_TEST_CHROMIUM,args:['--no-sandbox']});
 try{
  const ctx=await browser.newContext({viewport:{width:390,height:844}});
  const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.setContent('<style>'+fs.readFileSync(__dirname+'/fixed-expenses.css','utf8')+'</style><section id="executive" class="active"><div class="execShell">Old dashboard</div><div class="pf-simple" id="simpleFinanceOverview" hidden></div></section><section id="fixedexpenses" hidden><div class="pf-simple" id="fixedPlanContent"></div></section>');
  await page.addScriptTag({content:`
   window.financeActiveUserId='owner';window.financeWorkspaceUserId='owner';window.financeIsOwner=true;window.financeSharedWorkspace=false;
   let isSimple=true;window.financeGetAppearance=()=>({simpleDashboard:isSimple});window.__financeStateInitialized=true;
   let accounts=[{id:'bank',type:'bank',balance:12345.67}],transactions=[{_id:'tx',date:'2026-12-01',description:'<Latest>',amount:-25}],
       transactionActions={},txOverrides={},legacy=0;
   function renderExecutiveDashboard(){legacy++;}function balanceMoney(x){return String(x)}function signed(x){return String(x)}
   function adjustedBankBalance(a){return a.balance}function isMisassignedNbdPaymentExpense(){return false}
   window.nav=page=>{for(const section of document.querySelectorAll('section')){section.hidden=section.id!==page;section.classList.toggle('active',!section.hidden)}
      if(page==='fixedexpenses')window.financeRenderFixedPlan();if(page==='executive')renderExecutiveDashboard();};
   const rows=[],writes=[];
   window.financeSupabaseClient={from(table){if(table!=='personal_fixed_expenses')throw Error('Unexpected table '+table);
     let filters=[],values=null,op='read',sort=false,limit=10;
     const q={select(){return q},eq(k,v){filters.push(r=>r[k]===v);return q},lte(k,v){filters.push(r=>r[k]<=v);return q},order(){sort=true;return q},limit(n){limit=n;return q},
      insert(v){op='insert';values=v;return q},update(v){op='update';values=v;return q},
      async maybeSingle(){let found=rows.filter(r=>filters.every(f=>f(r)));if(sort)found=found.sort((a,b)=>b.period.localeCompare(a.period));
       if(op==='insert'){rows.push({...values});writes.push({table,op,values});return {data:{...values}}}
       if(op==='update'&&found[0]){Object.assign(found[0],values);writes.push({table,op,values});return {data:{...found[0]}}}
       return {data:found.slice(0,limit)[0]??null};
     }};return q;}
   };
  `});
  await page.addScriptTag({path:__dirname+'/app-14.js'});
  await page.evaluate(()=>nav('executive'));
  assert.match(await page.locator('#simpleFinanceOverview').innerText(),/12345\.67/);
  assert.match(await page.locator('#simpleFinanceOverview').innerHTML(),/&lt;Latest&gt;/);
  await page.getByRole('button',{name:'مصاريفي الثابتة'}).click();
  const starting=await page.locator('#pfFixedMonth').inputValue();
  await page.locator('#pfFixedIncome [name=income]').fill('25000');
  await page.getByRole('button',{name:'حفظ الدخل'}).click();
  await page.locator('#pfFixedItem [name=itemName]').fill('إيجار وأقساط');
  await page.locator('#pfFixedItem [name=itemAmount]').fill('20000');
  await page.getByRole('button',{name:'إضافة بند'}).click();
  await page.locator('section.active .pf-simple-accent strong').filter({hasText:/^SAR\s+5,000\.00$/}).waitFor();
  await page.locator('#pfFixedMonth').fill('2099-11');
  await page.locator('#fixedPlanContent .pf-simple-grid article').filter({has:page.getByText('المصاريف الثابتة',{exact:true})}).locator('strong').filter({hasText:/^SAR\s+20,000\.00$/}).waitFor();
  assert.equal(await page.locator('#pfFixedIncome [name=income]').inputValue(),'');
  await page.locator('#pfFixedIncome [name=income]').fill('18000.05');
  await page.getByRole('button',{name:'حفظ الدخل'}).click();
  await page.getByText(/1,999\.95/).waitFor();
  await page.getByRole('button',{name:'تعديل',exact:true}).click();
  await page.locator('#pfFixedItem [name=itemAmount]').fill('19999');
  await page.getByRole('button',{name:'حفظ التعديل'}).click();
  await page.getByText(/1,998\.95/).waitFor();
  await page.locator('#pfFixedMonth').fill(starting);
  await page.locator('section.active .pf-simple-accent strong').filter({hasText:/^SAR\s+5,000\.00$/}).waitFor();
  await page.evaluate(()=>nav('executive'));
  await page.locator('section.active .pf-simple-accent strong').filter({hasText:/^SAR\s+5,000\.00$/}).waitFor();
  assert.deepEqual(await page.evaluate(()=>[accounts[0].balance,transactions[0].amount,writes.length,new Set(writes.map(w=>w.table)).size]),[12345.67,-25,4,1]);
  assert.equal(await page.evaluate(()=>{isSimple=false;renderExecutiveDashboard();return legacy;}),1);
  assert.equal(await page.locator('#simpleFinanceOverview').isVisible(),false);
  assert.equal(await page.locator('.execShell').isVisible(),true);
  await page.evaluate(()=>{financeSharedWorkspace=true;nav('fixedexpenses')});
  assert.equal(await page.locator('#fixedPlanContent').textContent(),'');
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});
