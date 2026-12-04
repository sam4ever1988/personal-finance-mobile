/* Personal planning only. No mutations to accounting data or workspace sync. */
(function(){
 'use strict';
 const id=x=>document.getElementById(x);
 const monthPattern=/^20\d{2}-(0[1-9]|1[0-2])$/;
 const maxCents=9999999999;
 const table='personal_fixed_expenses';
 const columns='period,kind,income_cents,items,revision';
 const fmt=new Intl.NumberFormat('en-SA',{style:'currency',currency:'SAR',minimumFractionDigits:2,maximumFractionDigits:2});
 const amount=cents=>fmt.format(cents/100);
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const periodNow=()=>new Intl.DateTimeFormat('en',{timeZone:'Asia/Riyadh',year:'numeric',month:'2-digit'}).formatToParts().filter(p=>p.type==='year'||p.type==='month').sort((a,b)=>a.type===b.type?0:a.type==='year'?-1:1).map(p=>p.value).join('-');
 const monthName=m=>new Intl.DateTimeFormat('ar-SA-u-ca-gregory',{dateStyle:'long',timeZone:'UTC'}).format(new Date(m+'-01T00:00:00Z')).replace(/^\S+\s+/,'');
 const own=()=>Boolean(window.financeActiveUserId&&window.financeIsOwner===true&&!window.financeSharedWorkspace&&window.financeWorkspaceUserId===window.financeActiveUserId);
 const simple=()=>own()&&window.financeGetAppearance?.().simpleDashboard!==false;
 const client=()=>window.financeSupabaseClient;
 const scopes=new Map();
 let selected='',editing=null,notice='',error='',saving=false;
 window.financeCanOpenFixed=own;
 window.financeSimpleDashboardEnabled=simple;
 const allow=p=>!window.financeCanViewPage||window.financeCanViewPage(p);
 function parseCents(raw,allowZero=false){
  if(!/^\d{1,8}(?:\.\d{1,2})?$/.test(raw))return null;
  const [whole,fraction='']=raw.split('.');
  const n=Number(whole)*100+Number(fraction.padEnd(2,'0'));
  return n<=maxCents&&(allowZero||n>0)?n:null;
 }
 function sanitize(items){
  return Array.isArray(items)?items.filter(i=>typeof i?.name==='string'&&i.name.trim()&&i.name.length<=80&&Number.isSafeInteger(i.cents)&&i.cents>0&&i.cents<=maxCents).slice(0,100).map(i=>({name:i.name,cents:i.cents})):[];
 }
 function summarize(data){
  const income=data?.income?.income_cents??null,items=sanitize(data?.items?.items);
  const total=items.reduce((acc,row)=>acc+row.cents,0);
  return {income,total,items,remaining:income===null?null:income-total};
 }
 function scope(){
  const actor=window.financeActiveUserId;
  if(!scopes.has(actor))scopes.set(actor,new Map());
  return scopes.get(actor);
 }
 async function lookup(month, force=false){
  if(!own()||!monthPattern.test(month)||!client())return null;
  const actor=window.financeActiveUserId,cache=scope(),prev=cache.get(month);
  if(!force&&(prev?.pending||prev?.data))return prev.pending||prev.data;
  const first=month+'-01';
  const entry={data:prev?.data,pending:null,error:null};
  cache.set(month,entry);
  entry.pending=(async()=>{
   try{
    const [income,items]=await Promise.all([
      client().from(table).select(columns).eq('owner_id',actor).eq('kind','income').eq('period',first).maybeSingle(),
      client().from(table).select(columns).eq('owner_id',actor).eq('kind','items').lte('period',first).order('period',{ascending:false}).limit(1).maybeSingle(),
    ]);
    if(income.error||items.error)throw Error('تعذّر جلب خطة الشهر.');
    entry.data={income:income.data,items:items.data};
    return entry.data;
   }catch(_){entry.error='تعذّر جلب خطة الشهر. حاول مرة ثانية.';return null;}
   finally{entry.pending=null;if(own()&&window.financeActiveUserId===actor){if(id('fixedexpenses')?.classList.contains('active')&&selected===month)renderPlan();if(id('executive')?.classList.contains('active'))window.financeRenderSimpleOverview();}}
  })();
  return entry.pending;
 }
 function state(month,auto=true){
  const cache=scope();
  if(auto&&!cache.has(month))void lookup(month);
  return cache.get(month);
 }
 async function savePart(kind,payload){
  if(saving||!own()||!monthPattern.test(selected))return;
  const actor=window.financeActiveUserId,month=selected,first=month+'-01';
  const current=state(month,false);
  if(!current?.data||current.pending||current.error)return;
  const old=current.data[kind],existing=old?.period===first?old:null;
  const row={...payload,revision:existing?existing.revision+1:1};
  saving=true;notice='';error='';renderPlan();
  try{
   const source=client().from(table);
   const result=existing
    ? await source.update(row).eq('owner_id',actor).eq('period',first).eq('kind',kind).eq('revision',existing.revision).select(columns).maybeSingle()
    : await source.insert({...row,owner_id:actor,period:first,kind}).select(columns).maybeSingle();
   if(result.error?.code==='23505'||(!result.error&&!result.data)){
    await lookup(month,true);throw Error('تغيّرت الخطة من جهاز آخر. راجع آخر نسخة وأعد التعديل.');
   }
   if(result.error)throw Error('ما انحفظ التعديل. حاول مرة ثانية.');
   if(own()&&window.financeActiveUserId===actor){
    const cache=scope();cache.clear();cache.set(month,{data:{...current.data,[kind]:result.data}});
    editing=null;notice='تم الحفظ.';
   }
  }catch(e){error=e.message;}
  finally{saving=false;if(own()&&window.financeActiveUserId===actor)renderPlan();}
 }
 function renderPlan(){
  const host=id('fixedPlanContent');if(!host)return;
  if(!own()){host.replaceChildren();return;}
  if(!selected)selected=periodNow();
  const entry=state(selected),s=summarize(entry?.data),edit=s.items[editing],ready=entry?.data&&!entry.pending&&!entry.error&&!saving;
  const inherited=entry?.data?.items?.period?.slice(0,7);
  host.innerHTML=`<div class="pf-simple-header"><div><h1 class="sectionTitle">مصاريفي الثابتة</h1><p>للتخطيط فقط. الحفظ هنا ما بيغيّر الأرصدة ولا بيسجّل حركات.</p></div><label class="pf-fixed-month">الشهر <input class="control" type="month" id="pfFixedMonth" value="${selected}" min="2000-01" max="2099-12" ${saving?'disabled':''}></label></div>
   <div class="pf-simple-grid"><article class="panel"><small>الدخل المستلم</small><strong>${s.income===null?'—':esc(amount(s.income))}</strong></article><article class="panel"><small>المصاريف الثابتة</small><strong>${entry?.data?esc(amount(s.total)):'—'}</strong></article><article class="panel pf-simple-accent"><small>${s.remaining!==null&&s.remaining<0?'العجز بعد الثابت':'المتاح بعد الثابت'}</small><strong>${s.remaining===null?'—':esc(amount(Math.abs(s.remaining)))}</strong></article></div>
   <div class="pf-fixed-status" role="status">${esc(error||notice||(entry?.pending?'جاري جلب خطة الشهر…':entry?.error||''))}${entry?.error?'<button type="button" class="btn" id="pfFixedRetry">إعادة المحاولة</button>':''}</div>
   <div class="pf-plan-grid"><article class="panel"><h2 class="panelTitle">الدخل المستلم</h2><form id="pfFixedIncome"><label>المبلغ بالريال <input class="control" name="income" inputmode="decimal" required type="number" min="0" max="99999999.99" step=".01" value="${s.income===null?'':(s.income/100).toFixed(2)}" ${ready?'':'disabled'}></label><button class="btn primary" ${ready?'':'disabled'}>حفظ الدخل</button></form></article>
   <article class="panel"><h2 class="panelTitle">بنود المصاريف</h2>${inherited&&inherited!==selected?`<p>مرحّلة من ${esc(monthName(inherited))}. التعديل يبدأ من الشهر المحدد.</p>`:''}<form id="pfFixedItem" class="pf-plan-form"><label>اسم المصروف <input class="control" name="itemName" placeholder="مثل: إيجار" maxlength="80" required value="${esc(edit?.name||'')}" ${ready?'':'disabled'}></label><label>المبلغ بالريال <input class="control" name="itemAmount" inputmode="decimal" required type="number" min=".01" max="99999999.99" step=".01" value="${edit?(edit.cents/100).toFixed(2):''}" ${ready?'':'disabled'}></label><button class="btn primary" ${ready?'':'disabled'}>${edit?'حفظ التعديل':'إضافة بند'}</button>${edit?'<button type="button" class="btn" id="pfFixedCancel">إلغاء</button>':''}</form><ul>${s.items.map((item,i)=>`<li><span>${esc(item.name)}</span><b dir="ltr">${esc(amount(item.cents))}</b><div><button type="button" class="btn" data-fixed-edit="${i}" ${ready?'':'disabled'}>تعديل</button> <button type="button" class="btn" data-fixed-remove="${i}" ${ready?'':'disabled'}>إزالة</button></div></li>`).join('')|| (entry?.data?'<li>ما في بنود ثابتة لهذا الشهر.</li>':'')}</ul></article></div>`;
  id('pfFixedMonth').onchange=e=>{if(!monthPattern.test(e.target.value))return;selected=e.target.value;editing=null;error='';notice='';renderPlan();};
  if(id('pfFixedRetry'))id('pfFixedRetry').onclick=()=>{void lookup(selected,true);renderPlan();};
  if(id('pfFixedCancel'))id('pfFixedCancel').onclick=()=>{editing=null;renderPlan();};
  id('pfFixedIncome').onsubmit=e=>{e.preventDefault();const n=parseCents(e.target.elements.income.value,true);if(n===null){error='أدخل مبلغًا صحيحًا بمنزلتين عشريتين كحد أقصى.';renderPlan();return;}void savePart('income',{income_cents:n});};
  id('pfFixedItem').onsubmit=e=>{e.preventDefault();const name=e.target.elements.itemName.value.trim(),cents=parseCents(e.target.elements.itemAmount.value);
   if(!name||cents===null){error='أدخل اسم المصروف ومبلغًا صحيحًا.';renderPlan();return;}
   if(!edit&&s.items.length>=100){error='الحد ١٠٠ بند في الشهر.';renderPlan();return;}
   const items=s.items.slice();if(edit)items[editing]={name,cents};else items.push({name,cents});void savePart('items',{items});
  };
  host.querySelectorAll('[data-fixed-edit]').forEach(b=>b.onclick=()=>{editing=Number(b.dataset.fixedEdit);error='';notice='';renderPlan();id('pfFixedItem').elements.itemName.focus();});
  host.querySelectorAll('[data-fixed-remove]').forEach(b=>b.onclick=()=>{if(!window.confirm('إزالة البند من خطة هذا الشهر ومن الشهور التالية التي تعتمد عليها؟'))return;const items=s.items.slice();items.splice(Number(b.dataset.fixedRemove),1);void savePart('items',{items});});
 }
 window.financeRenderFixedPlan=renderPlan;

 window.financeRenderSimpleOverview=function(){
  const host=id('simpleFinanceOverview'),screen=id('executive');if(!host||!screen)return false;
  const useSimple=simple();host.hidden=!useSimple;screen.classList.toggle('pf-simple-active',useSimple);
  if(!useSimple){host.replaceChildren();return false;}
  if(!screen.classList.contains('active'))return true;
  const m=periodNow(),entry=state(m),s=summarize(entry?.data),initialized=window.__financeStateInitialized===true;
  const balances=initialized&&allow('accounts')?accounts.filter(a=>a.type==='bank').reduce((sum,a)=>sum+adjustedBankBalance(a),0):null;
  const recent=initialized&&allow('transactions')?transactions.reduce((rows,original)=>{
   if(['excluded-duplicate','deleted'].includes(transactionActions[original._id]?.status))return rows;
   const row=txOverrides[original._id]?{...original,...txOverrides[original._id]}:original;
   if(isMisassignedNbdPaymentExpense(row))return rows;
   const date=String(row.date||'').slice(0,10);
   if(!/^\d{4}-\d{2}-\d{2}$/.test(date))return rows;
   const position=rows.findIndex(r=>String(r.date||'').slice(0,10)<date);
   if(position<0){if(rows.length<5)rows.push(row);}else{rows.splice(position,0,row);if(rows.length>5)rows.pop();}
   return rows;
  },[]):[];
  host.innerHTML=`<div class="pf-simple-header"><div><h1>نظرة على أموالك</h1><p>${esc(monthName(m))}</p></div><div class="pf-simple-actions">${allow('transactions')?'<button type="button" class="btn primary" id="pfQuickAdd">إضافة حركة</button>':''}${allow('importstatements')?'<button type="button" class="btn" id="pfQuickImport">استيراد كشف</button>':''}</div></div>
   <div class="pf-simple-grid"><article><small>إجمالي أرصدة الحسابات النقدية</small><strong>${balances===null?'—':esc(balanceMoney(balances))}</strong>${allow('accounts')?'<button class="btn" id="pfQuickAccounts">الحسابات والبطاقات</button>':''}</article><article class="pf-simple-accent"><small>${s.remaining!==null&&s.remaining<0?'العجز بعد الثابت':'المتاح بعد الثابت'}</small><strong>${s.remaining===null?'—':esc(amount(Math.abs(s.remaining)))}</strong><button class="btn" id="pfQuickPlan">مصاريفي الثابتة</button></article></div>
   ${allow('transactions')?`<article class="pf-simple-recent"><div class="pf-simple-header"><h2>آخر الحركات</h2><button class="btn" id="pfQuickTx">كل الحركات</button></div><ul>${recent.map(row=>`<li><span>${esc(row.description||row.merchant||'حركة مالية')}</span><time dir="ltr">${esc(String(row.date).slice(0,10))}</time><b dir="ltr">${esc(signed(Number(row.amount)))}</b></li>`).join('')||`<li>${initialized?'ما في حركات للعرض.':'جاري تحميل الحركات…'}</li>`}</ul></article>`:''}`;
  if(id('pfQuickAdd'))id('pfQuickAdd').onclick=()=>openManualTransaction();
  for(const [button,page] of [['pfQuickImport','importstatements'],['pfQuickAccounts','accounts'],['pfQuickPlan','fixedexpenses'],['pfQuickTx','transactions']])if(id(button))id(button).onclick=()=>nav(page);
  return true;
 };
 const full=renderExecutiveDashboard;
 renderExecutiveDashboard=function(){if(!window.financeRenderSimpleOverview())return full.apply(this,arguments);};
 window.financeRefreshSimpleLayout=function(){
  if(id('executive')?.classList.contains('active')&&window.__financeStateInitialized===true)renderExecutiveDashboard();
 };
 document.addEventListener('visibilitychange',()=>{
  if(document.visibilityState!=='visible'||!own()||saving)return;
  if(id('fixedexpenses')?.classList.contains('active'))return; // do not reset an open form
  if(id('executive')?.classList.contains('active')&&simple())void lookup(periodNow(),true);
 });
})();
