function financePageVisible(page){
 if(page==='fixedexpenses')return window.financeCanOpenFixed?.()===true;
 if(page==='bankconnections')return window.financeIsOwner===true&&window.financeActiveUserId==='a8b3c116-be0f-4e2c-9d9a-04643c18b689';
 return !window.financeCanViewPage||window.financeCanViewPage(page);
}

/* V283 single-source application shell */
function navIcon(name){
 var paths={
  search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/>',
  dashboard:'<path d="M3 11l9-8 9 8M5 10v10h14V10M9 20v-7h6v7"/>',
  transactions:'<circle cx="4" cy="5" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="19" r="1"/><path d="M9 5h12M9 12h12M9 19h12"/>',
  outgoings:'<path d="M5 19L19 5"/><path d="M10 5h9v9"/>',
  installments:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/><circle cx="12" cy="15" r="2"/><path d="M12 13v2l1 1"/>',
  import:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M12 11v7M9 15l3 3 3-3"/>',
  investments:'<path d="M3 15v6h5v-6M10 10v11h5V10M17 5v16h4V5"/><circle cx="5" cy="9" r="2"/><path d="M12 3v3M10 5h4M18 1l2 2"/>',
  assets:'<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v5c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 10v5c0 1.7 3.6 3 8 3s8-1.3 8-3v-5M4 15v4c0 1.7 3.6 3 8 3s8-1.3 8-3v-4"/>',
  rental:'<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M9 20v-6h6v6"/><circle cx="17" cy="14" r="1"/>',
  reports:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  settings:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6V21h-4v-.1a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H3v-4h.1a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1a1.7 1.7 0 0 0 1.9.3A1.7 1.7 0 0 0 10 3V3h4v.1a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1H21v4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  more:'<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',
  cash:'<rect x="2" y="6" width="20" height="14" rx="2"/><path d="M16 12h6"/><circle cx="16" cy="13" r="1"/><path d="M5 6V4h13v2"/>',
  position:'<path d="M12 3v18M5 7h14"/><path d="M5 7l-3 6h6zM19 7l-3 6h6z"/><path d="M7 21h10"/>',
  strategy:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/><path d="M15 9l6-6M17 3h4v4"/>'
 };
 return '<svg class="navSvg" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+paths[name]+'</svg>';
}
function shellButton(page,icon,label){
 if(!financePageVisible(page))return '';
 return '<button data-page-jump="'+page+'">'+navIcon(icon)+'<span>'+label+'</span></button>';
}
function canonicalTopHTML(){
 const tests=document.getElementById('financeTestingPages');if(tests)tests.hidden=!(window.financeIsOwner===true&&window.financeActiveUserId==='a8b3c116-be0f-4e2c-9d9a-04643c18b689');
 function safeName(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
 function menu(label,icon,mainPage,items){
  const visible=items.filter(x=>financePageVisible(x[0]));
  if(!visible.length)return '';
  const destination=visible.some(x=>x[0]===mainPage)?mainPage:visible[0][0];
  return '<div class="canonicalMenu" data-nav-menu><button class="canonicalMenuTrigger" type="button" data-main-page="'+destination+'" aria-expanded="false">'+navIcon(icon)+'<span>'+label+'</span><span class="navChevron">⌄</span></button><div class="canonicalDropdown">'+visible.map(x=>shellButton(x[0],x[1],x[2])).join('')+'</div></div>';
 }
 return '<div class="canonicalBrand"><span class="canonicalMark">'+navIcon('investments')+'</span><div><b>My Finance</b><small>Control Today • Plan Tomorrow</small></div></div><nav class="canonicalTopNav">'
 +(window.financeSimpleDashboardEnabled?.()?shellButton('executive','dashboard','الرئيسية')+shellButton('accounts','cash','الحسابات')+shellButton('transactions','transactions','الحركات')+shellButton('fixedexpenses','installments','المصاريف الثابتة')+menu('المزيد','more','importstatements',[['importstatements','import','استيراد كشف'],['incomeplan','installments','خطة السداد'],['outgoings','outgoings','دفعات مجدولة'],['installments','installments','أقساط'],['reports','reports','تقارير'],['financialposition','position','المركز المالي'],['strategy','strategy','الخطة المالية'],['investments','investments','استثمارات'],['assets','assets','أصول'],['rental','rental','Airbnb'],['financeSettings','settings','الإعدادات'],['more','more','أدوات أخرى']]):menu('Dashboard','dashboard','executive',[['executive','dashboard','Executive Overview'],['accounts','cash','Cash & Credit'],['financialposition','position','Financial Position'],['strategy','strategy','Financial Strategy']])
 +menu('Transactions','transactions','transactions',[['transactions','transactions','Transactions'],['incomeplan','cash','Monthly Income & Payment Plan'],['fixedexpenses','installments','المصاريف الثابتة'],['outgoings','outgoings','Cash & Other Outgoings'],['installments','installments','Installments']])
 +shellButton('investments','investments','Investments')
 +shellButton('assets','assets','Personal Assets')
 +shellButton('rental','rental','Airbnb / Rental')
 +shellButton('reports','reports','Reports')
 +menu('Settings','settings','financeSettings',[['financeSettings','settings','Settings'],['importstatements','import','Import Statements'],['more','more','More']]))
 +'</nav>'+(financePageVisible('transactions')?'<form class="canonicalSearch" id="canonicalSearchForm" role="search"><button type="button" id="canonicalSearchToggle" aria-label="Search transactions">'+navIcon('search')+'</button><input id="canonicalSearchInput" type="search" placeholder="Search transactions…" aria-label="Search transactions"></form>':'')+(window.financeWorkspaceChoices?.length>0?'<label class="canonicalWorkspace"><span class="canonicalWorkspaceLabel">Workspace</span> <select id="financeWorkspaceSwitch" aria-label="Finance workspace">'+window.financeWorkspaceChoices.map(w=>'<option value="'+safeName(w.id)+'"'+(w.id===window.financeWorkspaceUserId?' selected':'')+'>'+safeName(window.financeWorkspaceLabel?.(w)||w.name)+'</option>').join('')+'</select></label>':'')+'<div class="canonicalDate" id="canonicalDate"></div><div class="canonicalProfile" data-profile-menu><button class="canonicalAvatar" type="button" aria-label="Open profile menu" aria-expanded="false"><span>HA</span><span class="profileChevron">⌄</span></button><div class="canonicalProfileMenu"><div class="profileIdentity"><b>HA</b><span>My Finance profile</span></div><button type="button" data-profile-action="account"><span>Account</span></button><button type="button" data-profile-action="sync"><span>Cloud / Sync</span></button><button type="button" data-profile-action="preferences"><span>Appearance</span></button><button type="button" data-profile-action="signout"><span>Sign out</span></button></div></div>';
}
function closeCanonicalMobileSheet(top){
 var sheet=document.getElementById('canonicalMobileNavSheet');if(sheet)sheet.remove();
 (top||document).querySelectorAll('[data-nav-menu]').forEach(m=>{
  m.classList.remove('open','mobile-sheet-open');
  var trigger=m.querySelector('.canonicalMenuTrigger');if(trigger)trigger.setAttribute('aria-expanded','false');
 });
}
function openCanonicalMobileSheet(top,m,b){
 var key=b.dataset.mainPage||'menu',existing=document.getElementById('canonicalMobileNavSheet');
 if(existing&&existing.dataset.owner===key){closeCanonicalMobileSheet(top);return;}
 closeCanonicalMobileSheet(top);
 m.classList.add('mobile-sheet-open');b.setAttribute('aria-expanded','true');
 var source=m.querySelector('.canonicalDropdown'),label=b.querySelector('span:not(.navChevron)')?.textContent||'Menu';
 var sheet=document.createElement('section');
 sheet.id='canonicalMobileNavSheet';sheet.className='canonicalMobileNavSheet';sheet.dataset.owner=key;
 sheet.setAttribute('role','dialog');sheet.setAttribute('aria-modal','false');sheet.setAttribute('aria-label',label+' navigation');
 sheet.innerHTML='<div class="canonicalMobileSheetHead"><b>'+label+'</b><button type="button" aria-label="Close menu">×</button></div><div class="canonicalMobileSheetList"></div>';
 var list=sheet.querySelector('.canonicalMobileSheetList');
 source.querySelectorAll('[data-page-jump]').forEach(item=>{
  var copy=item.cloneNode(true);
  copy.onclick=(e)=>{e.preventDefault();e.stopPropagation();var page=copy.dataset.pageJump;closeCanonicalMobileSheet(top);if(page)nav(page);};
  list.appendChild(copy);
 });
 sheet.querySelector('.canonicalMobileSheetHead button').onclick=(e)=>{e.preventDefault();e.stopPropagation();closeCanonicalMobileSheet(top);};
 sheet.onclick=e=>e.stopPropagation();
 document.body.appendChild(sheet);
 requestAnimationFrame(()=>sheet.classList.add('visible'));
}
function closeCanonicalProfile(){
 document.querySelectorAll('[data-profile-menu]').forEach(profile=>{
  profile.classList.remove('open');
  profile.querySelector('.canonicalAvatar')?.setAttribute('aria-expanded','false');
 });
}
function dismissCanonicalMenus(event){
 const target=event.target;
 if(!target?.closest?.('[data-profile-menu]'))closeCanonicalProfile();
 if(target?.closest?.('#canonicalMobileNavSheet,.canonicalMenuTrigger'))return;
 closeCanonicalMobileSheet(document.getElementById('canonicalAppTop'));
 document.querySelectorAll('[data-nav-menu]').forEach(menu=>{
  menu.classList.remove('open');
  menu.querySelector('.canonicalMenuTrigger')?.setAttribute('aria-expanded','false');
 });
}
function ensureCanonicalShell(){
 var app=document.querySelector('body>.app'),main=app?.querySelector(':scope>.main');if(!app||!main)return;
 closeCanonicalMobileSheet(document.getElementById('canonicalAppTop'));
 var content=main.querySelector(':scope>.content');if(!content)return;
 if(!window.financeCanonicalCleanupDone){
  app.querySelectorAll('.sidebar,.unifiedSide,#canonicalAppSide').forEach(x=>x.remove());
  main.querySelectorAll('.topbar').forEach(x=>x.remove());
  content.querySelectorAll('.modernModuleTop').forEach(x=>x.remove());
  window.financeCanonicalCleanupDone=true;
 }
 var top=document.getElementById('canonicalAppTop');
 if(!top){top=document.createElement('header');top.id='canonicalAppTop';top.className='canonicalAppTop';app.insertBefore(top,main);}
 const markup=canonicalTopHTML();
 if(top.financeCanonicalMarkup===markup&&top.childElementCount)return;
 top.innerHTML=markup;top.financeCanonicalMarkup=markup;
 top.classList.toggle('hasWorkspace',!!top.querySelector('.canonicalWorkspace'));
 const workspaceSelect=top.querySelector('#financeWorkspaceSwitch');
 if(workspaceSelect)workspaceSelect.title=window.financeWorkspaceName||workspaceSelect.selectedOptions?.[0]?.textContent||'';
 top.querySelector('#financeWorkspaceSwitch')?.addEventListener('change',e=>window.financeChooseWorkspace?.(e.target.value));
 if(typeof renderAccountProfile==='function')renderAccountProfile();
 const searchForm=top.querySelector('#canonicalSearchForm'),searchInput=top.querySelector('#canonicalSearchInput');
 if(searchForm)searchForm.onsubmit=e=>{e.preventDefault();const query=searchInput.value.trim();nav('transactions');if(!document.getElementById('transactions')?.classList.contains('active'))return;const field=document.getElementById('txSearch');if(field){field.value=query;renderTransactions();}};
 top.querySelector('#canonicalSearchToggle')?.addEventListener('click',()=>{searchForm.classList.toggle('searchOpen');searchInput.focus();});

 top.querySelectorAll('[data-page-jump]').forEach(b=>b.onclick=(e)=>{e.stopPropagation();closeCanonicalMobileSheet(top);top.querySelectorAll('[data-nav-menu]').forEach(m=>m.classList.remove('open'));nav(b.dataset.pageJump)});
 top.querySelectorAll('.canonicalMenuTrigger').forEach(b=>{
  var m=b.closest('[data-nav-menu]');
  b.onmouseenter=()=>{if(window.matchMedia('(max-width:900px)').matches)return;top.querySelectorAll('[data-nav-menu]').forEach(x=>{if(x!==m)x.classList.remove('open')});m.classList.add('open');b.setAttribute('aria-expanded','true')};
  b.onclick=(e)=>{
   e.preventDefault();e.stopPropagation();
   if(window.matchMedia('(max-width:900px)').matches){openCanonicalMobileSheet(top,m,b);return;}
   var target=b.dataset.mainPage;if(target)nav(target);
  };
 });
 top.querySelectorAll('[data-nav-menu]').forEach(m=>{m.onmouseleave=()=>{if(window.matchMedia('(max-width:900px)').matches)return;m.classList.remove('open');var b=m.querySelector('.canonicalMenuTrigger');if(b)b.setAttribute('aria-expanded','false')}});
 var profile=top.querySelector('[data-profile-menu]'),avatar=profile?.querySelector('.canonicalAvatar');
 if(avatar)avatar.onclick=(e)=>{e.preventDefault();e.stopPropagation();closeCanonicalMobileSheet(top);var open=profile.classList.toggle('open');avatar.setAttribute('aria-expanded',open?'true':'false')};
 top.querySelectorAll('[data-profile-action]').forEach(b=>b.onclick=(e)=>{e.stopPropagation();closeCanonicalProfile();var a=b.dataset.profileAction;if(a==='sync')nav('cloudSync');else if(a==='preferences')nav('preferences');else if(a==='account')nav('accountprofile');else if(a==='signout'){profile.classList.remove('open');avatar?.setAttribute('aria-expanded','false');if(typeof financeSignOutCurrentDevice==='function')financeSignOutCurrentDevice();else alert('Secure sign out is still loading. Please try again in a moment.')}});
 if(!window.__canonicalMenuOutside){
  window.__canonicalMenuOutside=true;
  // Capture outside taps before page controls can stop event propagation.
  document.addEventListener('pointerdown',dismissCanonicalMenus,true);
  document.addEventListener('click',dismissCanonicalMenus,true);
  document.addEventListener('keydown',event=>{if(event.key==='Escape'){closeCanonicalProfile();closeCanonicalMobileSheet(document.getElementById('canonicalAppTop'));}});
  window.addEventListener('resize',()=>{closeCanonicalProfile();closeCanonicalMobileSheet(document.getElementById('canonicalAppTop'));});
 }
}
function syncCanonicalShell(page){
 ensureCanonicalShell();
 window.financeSyncExperienceNav?.(page);
 window.financeApplyAvatar?.();
 var locked=document.body.classList.contains('financeAccessLocked');
 var shellAvatar=document.querySelector('#canonicalAppTop .canonicalAvatar');
 var shellProfile=document.querySelector('#canonicalAppTop [data-profile-menu]');
 if(shellAvatar){
  shellAvatar.disabled=locked;
  shellAvatar.setAttribute('aria-disabled',locked?'true':'false');
  shellAvatar.title=locked?'Profile is available after sign in':'Open profile menu';
 }
 if(shellProfile&&locked){shellProfile.classList.remove('open');shellAvatar?.setAttribute('aria-expanded','false');}
 var date=document.getElementById('canonicalDate');if(date){date.innerHTML='<span>'+new Date().toLocaleDateString('en-GB',{weekday:'short',day:'2-digit',month:'short',year:'numeric'})+'</span><small class="canonicalVersion">'+(window.APP_BUILD_VERSION||'3.60')+'</small>';}
 document.querySelectorAll('.execVer,.cashVer,.txExecVer,.strategySideVer').forEach(el=>el.textContent=window.APP_BUILD_VERSION||'3.60');
 document.querySelectorAll('#canonicalAppTop [data-page-jump]').forEach(b=>b.classList.toggle('active',b.dataset.pageJump===page));
 var groups={Dashboard:['executive','accounts','financialposition','strategy'],Transactions:['transactions','incomeplan','outgoings','installments'],Settings:['financeSettings','bankconnections','importstatements','statementCardReview','more']};
 document.querySelectorAll('#canonicalAppTop [data-nav-menu]').forEach(m=>{var label=m.querySelector('.canonicalMenuTrigger span')?.textContent||'';m.classList.toggle('active',groups[label]?.includes(page)||false)});
}

function rebuildTransactions(){
 // V155: embedded BASE transactions never enter the live finance database.
 transactions=[
  ...importedTransactions.map((t,i)=>({...t,manual:false,imported:true,_id:t._id||('import'+i)})),
  ...manualTransactions.map((t,i)=>({...t,manual:true,_id:t._id||('manual'+i)}))
 ];
}
let transactions=[];let resetCardIds=new Set(JSON.parse(localStorage.getItem('pf_reset_card_ids')||'[]'));
let cardResetHistory=JSON.parse(localStorage.getItem('pf_card_reset_history')||'[]')||[];

rebuildTransactions();
if(window.financeActiveUserId&&(!window.financeIsOwner||window.financeAdditionalWorkspace))BASE.accounts=[];
const accounts=BASE.accounts;
let customCreditCards=JSON.parse(localStorage.getItem('pf_custom_credit_cards')||'[]');
if(!Array.isArray(customCreditCards))customCreditCards=[];
customCreditCards.forEach(c=>{if(!c?.id)return;const i=accounts.findIndex(a=>a.id===c.id);if(i>=0)accounts[i]=c;else accounts.push(c)});
normalizeCardPaymentPlan();
removeUnbackedOfficialStatementRows();
if(resetCardIds.has('meem-7102')){
 cardPaymentPlan=cardPaymentPlan.filter(p=>p.id!=='p-meem-sep');
 // Startup-safe persistence only. Do NOT call saveCardPaymentPlan()/saveLocal here:
 // later state variables (duplicateDecisions, statementRule, transactionActions, etc.)
 // have not been initialized yet.
 localStorage.setItem('pf_card_payment_plan',JSON.stringify(cardPaymentPlan));
}

if(!accounts.some(a=>a.id==='cash-wallet')){
 accounts.push({
  id:'cash-wallet',
  bank:'Cash',
  name:'Cash / Wallet',
  ending:'',
  type:'bank',
  balance:0,
  balanceLabel:'Cash Balance',
  extra:{},
  logo:null
 });
}
window.__financeAccountsReady=true;
let transactionActions=JSON.parse(localStorage.getItem('pf_transaction_actions')||'{}');
let bankBalanceOverrides=JSON.parse(localStorage.getItem('pf_bank_balance_overrides')||'{}')||{};

let duplicateDecisions=JSON.parse(localStorage.getItem('pf_duplicate_decisions')||'{}');
let statementRule=JSON.parse(localStorage.getItem('pf_statement_rule')||'{"cutoffDay":24}');
let reportDrill={type:'',value:''};
let selectedCategory=Object.keys(categories)[0]||'';
let editingTxId=null, simpleMode=null;
window.__financeStateInitialized=true;
repairStatementMonthOverrides();
purgeAr0955JulyTestStatement();
startCloudAutoSyncWatchers();

// V103 startup-order fix:
// normalizedTx() needs statementRule + transactionActions, so the date-driven
// meem planner rebuild must happen only after the complete finance state exists.
rebuildResetCardPlannerRows('meem-7102');
ensureLedgerBackedPlannerRows();
rebuildAllPlannerPaymentsFromLedger();



function updateDbStatus(ok,savedAt=''){
 const el=$('dbStatus');if(!el)return;
 el.innerHTML=`<span class="dbDot" style="${ok?'':'background:#d43b4f'}"></span>${ok?'Database active':'Database unavailable'}${savedAt?` • Last saved ${new Date(savedAt).toLocaleString()}`:''}`;
}

function saveLocal(){
 if(window.__financeStateInitialized!==true){
  try{
   localStorage.setItem('pf_finance_settings',JSON.stringify(financeSettings));
 localStorage.setItem('pf_categories',JSON.stringify(categories));
   localStorage.setItem('pf_installments',JSON.stringify(installments));
   localStorage.setItem('pf_merchant_rules',JSON.stringify(merchantRules));
   localStorage.setItem('pf_tx_overrides',JSON.stringify(txOverrides));
   localStorage.setItem('pf_income_plan',JSON.stringify(incomePlan));
   localStorage.setItem('pf_manual_transactions',JSON.stringify(manualTransactions));
   localStorage.setItem('pf_imported_transactions',JSON.stringify(importedTransactions));
   localStorage.setItem('pf_import_history',JSON.stringify(importHistory));
   localStorage.setItem('pf_card_payment_plan',JSON.stringify(cardPaymentPlan));
   localStorage.setItem('pf_cash_flow_ledger',JSON.stringify(cashFlowLedger));
   localStorage.setItem('pf_outgoings',JSON.stringify(outgoings));
   localStorage.setItem('pf_duplicate_decisions',JSON.stringify(duplicateDecisions));
   localStorage.setItem('pf_statement_rule',JSON.stringify(statementRule));
   localStorage.setItem('pf_transaction_actions',JSON.stringify(transactionActions));
   localStorage.setItem('pf_bank_balance_overrides',JSON.stringify(bankBalanceOverrides));
  }catch(_){}
  return;
 }
 localStorage.setItem('pf_finance_settings',JSON.stringify(financeSettings));
 localStorage.setItem('pf_categories',JSON.stringify(categories));
 localStorage.setItem('pf_installments',JSON.stringify(installments));
 localStorage.setItem('pf_merchant_rules',JSON.stringify(merchantRules));
 localStorage.setItem('pf_tx_overrides',JSON.stringify(txOverrides));
 localStorage.setItem('pf_income_plan',JSON.stringify(incomePlan));
 localStorage.setItem('pf_manual_transactions',JSON.stringify(manualTransactions));
 localStorage.setItem('pf_imported_transactions',JSON.stringify(importedTransactions));
 localStorage.setItem('pf_import_history',JSON.stringify(importHistory));localStorage.setItem('pf_card_payment_plan',JSON.stringify(cardPaymentPlan));
 localStorage.setItem('pf_cash_flow_ledger',JSON.stringify(cashFlowLedger));
 localStorage.setItem('pf_outgoings',JSON.stringify(outgoings));
 localStorage.setItem('pf_duplicate_decisions',JSON.stringify(duplicateDecisions));
 localStorage.setItem('pf_statement_rule',JSON.stringify(statementRule));
 localStorage.setItem('pf_transaction_actions',JSON.stringify(transactionActions));
 localStorage.setItem('pf_bank_balance_overrides',JSON.stringify(bankBalanceOverrides));
 const localSavedAt=new Date().toISOString();
 setCloudMeta({pending:true,lastLocalSavedAt:localSavedAt});
 financeDB.save();
 scheduleCloudAutoSave();
}
function money(n){return Number.isFinite(Number(n))?financeBaseCurrency()+' '+financeFormatAmount(Math.abs(Number(n||0))):'— (exchange rate unavailable)';}
function balanceMoney(n){return (Number(n)<0?'-':'')+money(n);}
function signed(n){return (n<0?'-':n>0?'+':'')+money(n);}
function account(id){return accounts.find(a=>a.id===id)}
function isCreditCardAccountId(id){
 const a=account(id);
 return !!(a && a.type==='card');
}
function purgeNonCardPaymentPlannerRows(){
 const before=cardPaymentPlan.length;
 cardPaymentPlan=cardPaymentPlan.filter(p=>isCreditCardAccountId(p.accountId));
 if(cardPaymentPlan.length!==before){
  try{localStorage.setItem('pf_card_payment_plan',JSON.stringify(cardPaymentPlan));}catch(e){}
 }
 return before-cardPaymentPlan.length;
}

function accountPhysicalCards(accountId){
 const a=account(accountId); if(!a||a.type!=='card')return [];
 const configured=Array.isArray(a.extra?.['Physical Cards'])?a.extra['Physical Cards'].map(x=>String(x).replace(/\D/g,'')).filter(Boolean):[];
 const primary=String(a.ending||'').replace(/\D/g,'');
 return [...new Set([primary,...configured].filter(Boolean))];
}
function physicalCardRole(accountId,ending){
 const a=account(accountId); return a&&String(ending||'')===String(a.ending||'')?'Primary':'Supplementary';
}
function transactionPhysicalCardEnding(t){
 if(!t)return '';
 const explicit=String(t.physicalCardEnding||'').replace(/\D/g,'');
 if(explicit)return explicit;
 const a=account(t.account); return a?.type==='card'?String(a.ending||''):'';
}
function physicalCardLabelFor(accountId,ending){
 const e=String(ending||'').replace(/\D/g,''); if(!e)return 'Unassigned';
 const label=account(accountId)?.extra?.['Physical Card Names']?.[e];return `${physicalCardRole(accountId,e)}${label?' · '+label:''} •${e}`;
}
function allPhysicalCardOptions(){
 const out=[];
 accounts.filter(a=>a.type==='card').forEach(a=>accountPhysicalCards(a.id).forEach(ending=>out.push({accountId:a.id,ending,label:`${a.bank} • ${physicalCardLabelFor(a.id,ending)}`})));
 return out;
}
function fillPhysicalCardSelect(sel,accountId,includeAll=false,keepValue=''){
 if(!sel)return; const cards=accountPhysicalCards(accountId);
 sel.innerHTML=(includeAll?'<option value="">All Physical Cards</option>':'')+cards.map(e=>`<option value="${e}">${escapeHtml(physicalCardLabelFor(accountId,e))}</option>`).join('');
 const wanted=String(keepValue||'').replace(/\D/g,'');
 if(wanted&&cards.includes(wanted))sel.value=wanted; else if(!includeAll&&cards.length)sel.value=cards[0];
}
function fillGlobalPhysicalCardFilter(sel,includeAll=true){
 if(!sel)return; const keep=sel.value,options=allPhysicalCardOptions();
 sel.innerHTML=(includeAll?'<option value="">All Physical Cards</option>':'')+options.map(o=>`<option value="${o.accountId}|${o.ending}">${escapeHtml(o.label)}</option>`).join('');
 if(options.some(o=>`${o.accountId}|${o.ending}`===keep))sel.value=keep;
}
function txMatchesPhysicalCardFilter(t,filterValue){
 if(!filterValue)return true; const [accountId,ending]=String(filterValue).split('|');
 return t.account===accountId&&transactionPhysicalCardEnding(t)===ending;
}
function detectPhysicalCardEndingFromRaw(raw,accountId){
 if(!raw||!accountId)return ''; const low={};Object.keys(raw||{}).forEach(k=>low[String(k).toLowerCase().trim()]=raw[k]);
 const keys=['physical card','physical card ending','card number','card no','card no.','masked card number','supplementary card','supplementary card number','card ending','card last 4','last 4'];
 let text=''; for(const k of keys){if(k in low&&low[k]!=null&&low[k]!==''){text=String(low[k]);break;}}
 const digits=text.replace(/\D/g,''); if(digits.length<4)return ''; const ending=digits.slice(-4);
 return accountPhysicalCards(accountId).includes(ending)?ending:'';
}

function accountName(id){
 if(id==='cash-outgoing')return 'Cash / Other Outgoing';
 const a=account(id);
 if(!a)return 'Unknown';
 return `${a.bank} • ${a.name}${a.ending?` •${a.ending}`:''}`;
}

// Identify the manual source-card entry linked to the NBD payment ledger.
// The entry belongs in Al Rajhi history as a transfer, never as a purchase.
function isNbdPaymentOnSourceCard(t){
 if(!t?.manual || t.account!=='ar-0955' || Math.abs(Math.abs(Number(t.amount||0))-11025)>0.01)return false;
 const description=String(t.description||'').toLowerCase();
 if(!/nbd|emirates|4411|card payment|credit card payment/.test(description) && !isCreditCardPaymentTx(t))return false;
 return (cashFlowLedger||[]).some(x=>x.type==='card-payment' && x.status!=='reversed' && x.targetId==='nbd-infinite-4411' && Math.abs(Number(x.amount||0)-11025)<0.01 && String(x.date||'').slice(0,10)===String(t.date||'').slice(0,10));
}
function isMisassignedNbdPaymentExpense(t){
 return !!t?.manual && t.account==='nbd-infinite-4411' && t._id==='manual-1789405640602' &&
  Math.abs(Number(t.amount||0)+11025)<0.01 &&
  (cashFlowLedger||[]).some(x=>x.type==='card-payment' && x.status!=='reversed' &&
   x.sourceId==='ar-0955' && x.targetId==='nbd-infinite-4411' && Math.abs(Number(x.amount||0)-11025)<0.01);
}

function financeMerchantRuleIndex(){
 return Object.keys(merchantRules||{}).filter(k=>k.trim()).sort((a,b)=>b.length-a.length).map(key=>({key,text:key.toLowerCase()}));
}
function rememberedMerchantCategory(description,ruleIndex){
 const text=String(description||'').trim().toLowerCase();
 const match=(ruleIndex||financeMerchantRuleIndex()).find(rule=>text.includes(rule.text));
 return match?merchantRules[match.key]:null;
}
function applyRememberedTransactionCategory(out,override,ruleIndex){
 if(Object.prototype.hasOwnProperty.call(override||{},'category')||Object.prototype.hasOwnProperty.call(override||{},'subcategory'))return out;
 const rule=rememberedMerchantCategory(out.description,ruleIndex);
 // Import-review rules classify new entries at creation, not saved history.
 if(rule?.futureOnly)return out;
 // Date, amount and physical-card overrides must not disable merchant memory.
 // Explicit categorization of a transaction still takes precedence.
 if(rule&&!Object.prototype.hasOwnProperty.call(override||{},'category')&&!Object.prototype.hasOwnProperty.call(override||{},'subcategory')){
  out.category=rule.category;out.subcategory=rule.subcategory||'';
 }
 return out;
}
function liveCardTransactions(includeInactive=false){
 const ruleIndex=financeMerchantRuleIndex();
 const rows=[
  ...importedTransactions.map((t,i)=>({...t,manual:false,imported:true,_id:t._id||('import'+i)})),
  ...manualTransactions.map((t,i)=>({...t,manual:true,_id:t._id||('manual'+i)}))
 ];
 return rows.map(t=>{
  let out={...t};
  // A stored paymentMonth from statement import is authoritative for the imported row.
  out.paymentMonth=out.paymentMonth||paymentMonthForTransaction(out.account,out.date);
  out.statementMonth=out.statementMonth||out.paymentMonth||statementMonthByRule(out.date,statementRule.cutoffDay);
  if(txOverrides[t._id])Object.assign(out,txOverrides[t._id]);
  applyRememberedTransactionCategory(out,txOverrides[t._id],ruleIndex);
  out.txAction=transactionActions[t._id]||null;
  if(isNbdPaymentOnSourceCard(out)){
   out.kind='transfer';out.category='Financial Obligations';out.subcategory='Credit Card Payments';
  }
  return out;
 }).filter(t=>!isMisassignedNbdPaymentExpense(t) && (includeInactive||!t.txAction||!['excluded-duplicate','deleted'].includes(t.txAction.status)));
}

function normalizedTx(includeInactive=false){
 const ruleIndex=financeMerchantRuleIndex();
 return transactions.map(t=>{
   let out={...t};
   out.statementMonth=out.statementMonth||statementMonthByRule(out.date,statementRule.cutoffDay);
   if(txOverrides[t._id]) Object.assign(out,txOverrides[t._id]);
   out.statementMonth=out.statementMonth||statementMonthByRule(out.date,statementRule.cutoffDay);
   applyRememberedTransactionCategory(out,txOverrides[t._id],ruleIndex);
   out.txAction=transactionActions[t._id]||null;
  if(isNbdPaymentOnSourceCard(out)){
   out.kind='transfer';out.category='Financial Obligations';out.subcategory='Credit Card Payments';
  }
   return out;
 }).filter(t=>!isMisassignedNbdPaymentExpense(t) && (includeInactive||!t.txAction||!['excluded-duplicate','deleted'].includes(t.txAction.status)));
}
function isTransfer(t){
 // Explicit transaction type always wins.
 // A manual Expense / Purchase must remain spending even if the user categorizes it
 // under Financial Obligations → Credit Card Payments.
 if(t?.kind)return t.kind==='transfer';

 // Legacy/imported rows without an explicit kind may still be recognized by category.
 return t?.category==='Financial Obligations'&&t?.subcategory==='Credit Card Payments';
}
function isSpend(t){
 return Number(t?.amount||0)<0 &&
  !['transfer','fee','obligation','income'].includes(String(t?.kind||'')) &&
  !isTransfer(t);
}
function txType(t){
 if(isTransfer(t))return'transfer';
 if(t?.kind==='income'||Number(t?.amount||0)>0&&!isTransfer(t))return'income';
 if(t?.kind==='fee')return'fee';
 if(t?.kind==='obligation')return'obligation';
 return'spend';
}
function cardCurrentBalance(a){
 if(a.type==='card' && a.balance!==null && a.balance!==undefined)return Number(a.balance||0);
 if(a.type==='card')return Number(a.periodEstimatedBalance||0);
 return Number(a.balance||0);
}
function planMonthly(p){
 // Use normal currency rounding for the recurring amount and place only the
 // unavoidable rounding remainder in the final installment.
 const base=financeRoundMoney((p.fullAmount/p.months));
 const arr=Array(p.months).fill(base);
 arr[arr.length-1]=financeRoundMoney((p.fullAmount-base*(p.months-1)));
 return arr;
}
function monthIndex(ym){
 const [y,m]=String(ym||'').split('-').map(Number);
 return Number.isFinite(y)&&Number.isFinite(m)?y*12+(m-1):null;
}
function currentYearMonth(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;}
function elapsedMonths(fromMonth,toMonth=currentYearMonth()){
 const a=monthIndex(fromMonth),b=monthIndex(toMonth);return a===null||b===null?0:Math.max(0,b-a);
}
function installmentReferenceMonth(p){return p.referenceMonth||p.startMonth||currentYearMonth();}
function cardCycleHasRecordedPayment(cardId,month){
 return cardPaymentPlan.some(row=>
  row.accountId===cardId &&
  row.month===month &&
  !row.upcomingOnly &&
  row.paid===true && Number(paymentPaidAmount(row)||0)>0.005
 );
}
function installmentCycleReleasedByDate(cardId,month,asOfDate=new Date()){
 if(account(cardId)?.type!=='card'||!/^\d{4}-\d{2}$/.test(String(month)))return false;
 const cycle=cardCycleSetting(cardId),day=Math.max(1,Math.min(31,Number(cycle.statementDay)||1)),due=Math.max(1,Math.min(31,Number(cycle.dueDay)||25));
 const index=monthIndex(month)-(due<day?1:0),year=Math.floor(index/12),mon=index%12,last=new Date(year,mon+1,0).getDate();
 const release=new Date(year,mon,Math.min(day,last));
 return Number.isFinite(asOfDate.getTime())&&asOfDate>=release;
}
function installmentPaidThroughReleasedStatement(p){
 if(!p||p.completedConfirmed)return 0;
 const ref=installmentReferenceMonth(p);
 const start=monthIndex(ref);
 if(start===null)return 0;
 let paidThrough=0;
 const remainingMode=p.scheduleMode==='remaining-principal'||p.remainingMonthsOverride!=null;
 for(let i=0;i<Math.max(0,Number(remainingMode?(p.remainingMonthsOverride??(Number(p.months||0)-Number(p.paidInstallments||0))):p.months));i++){
  const idx=start+i, y=Math.floor(idx/12), m=(idx%12)+1;
  const ym=`${y}-${String(m).padStart(2,'0')}`;
  // A confirmed statement moves the installment into that statement. A fully
  // paid calculated cycle also advances it; a partial payment never does.
  if(cardCycleHasStatement(p.cardId,ym)||cardCycleHasRecordedPayment(p.cardId,ym)||installmentCycleReleasedByDate(p.cardId,ym)) paidThrough=i+1;
  else break;
 }
 return paidThrough;
}
function installmentRemainingSchedule(p){
 const count=Math.max(0,Number(p.remainingMonthsOverride||0)),paid=Math.max(0,Number(p.paidInstallments||0));
 if(!Number.isFinite(Number(p.fullAmount))||Number(p.fullAmount)<=0||Number(p.months)<=0)return null;
 const schedule=planMonthly(p).slice(paid,paid+count);
 const total=financeRoundMoney(schedule.reduce((sum,value)=>sum+value,0));
 return schedule.length===count&&Math.abs(total-Number(p.manualRemaining||0))<0.005?schedule:null;
}
function installmentReleasedSlices(p){
 const slices=Array.isArray(p.statementBilledHistory)?p.statementBilledHistory.map(row=>({...row})):[];
 // Older plans recorded billed counts before per-month history existed.
 // Preserve those slices too: reopening a previously paid cycle must restore
 // its installment debt alongside its purchases and recorded payments.
 const original=planMonthly(p),billedStart=p.startMonth||installmentReferenceMonth(p);
 const legacyBilled=Math.max(0,Number(p.statementBilledInstallments||0)-slices.length);
 for(let i=0;i<Math.min(original.length,legacyBilled);i++){
  const month=addMonthsToYM(billedStart,i);
  if(!slices.some(row=>row.month===month))slices.push({month,amount:Number(original[i]||0)});
 }
 if(p.scheduleMode!=='remaining-principal'&&p.remainingMonthsOverride==null){
  const schedule=planMonthly(p),start=installmentReferenceMonth(p);
  const billed=installmentPaidThroughReleasedStatement(p);
  for(let i=Math.max(0,Number(p.paidInstallments||0));i<billed;i++){
   const month=addMonthsToYM(start,i);
   if(!slices.some(row=>row.month===month))slices.push({month,amount:Number(schedule[i]||0)});
  }
  return slices;
 }
 let remaining=Math.max(0,Number(p.manualRemaining||0)),count=Math.max(0,Number(p.remainingMonthsOverride||0));
 const released=Math.min(count,installmentPaidThroughReleasedStatement(p)),ref=installmentReferenceMonth(p),schedule=installmentRemainingSchedule(p);
 for(let i=0;i<released&&count>0;i++){
  const amount=count===1?financeRoundMoney(remaining):(schedule?.[i]??financeRoundMoney(remaining/count)),month=addMonthsToYM(ref,i);
  if(!slices.some(row=>row.month===month))slices.push({month,amount});
  remaining=Math.max(0,financeRoundMoney(remaining-amount));count--;
 }
 return slices;
}
function reduceRemainingPrincipalByReleasedStatements(remaining,remainingCount,releasedCount,schedule=null){
 let rem=Math.max(0,financeRoundMoney(Number(remaining||0)));
 let count=Math.max(0,Number(remainingCount||0));
 const billed=Math.min(count,Math.max(0,Number(releasedCount||0)));
 for(let i=0;i<billed&&count>0;i++){
  const installment=count===1?rem:(schedule?.[i]??financeRoundMoney((rem/count)));
  rem=Math.max(0,financeRoundMoney((rem-installment)));
  count=Math.max(0,count-1);
 }
 return {remaining:rem,remainingCount:count,billed};
}
function planCalc(p){
 if(p.scheduleMode==='remaining-principal-review'){
  return {schedule:[],paid:Number(p.paidInstallments||0),scheduledPaid:Number(p.paidInstallments||0),basePaid:Number(p.paidInstallments||0),autoElapsed:0,remaining:0,scheduledRemaining:0,monthly:0,remainingCount:0,scheduledRemainingCount:0,status:p.completedConfirmed?'Completed':'Review',completionCandidate:true};
 }
 if(p.scheduleMode==='remaining-principal' || p.remainingMonthsOverride!=null){
  const savedRemaining=Math.max(0,financeRoundMoney(Number(p.manualRemaining||0)));
  const savedRemainingCount=Math.max(0,Number(p.remainingMonthsOverride||0));
  const releasedStatementPaid=installmentPaidThroughReleasedStatement(p);
  const advanced=reduceRemainingPrincipalByReleasedStatements(savedRemaining,savedRemainingCount,releasedStatementPaid,installmentRemainingSchedule(p));
  const remaining=advanced.remaining;
  const remainingCount=advanced.remainingCount;
  const paid=Math.max(0,Number(p.paidInstallments||0))+advanced.billed;
  const completed=p.completedConfirmed===true || remaining<=0.005 || remainingCount<=0;
  const status=completed?'Completed':'Active';
  const monthly=completed?0:financeRoundMoney((remaining/remainingCount));
  const schedule=remainingCount>0?Array(remainingCount).fill(monthly):[];
  if(schedule.length)schedule[schedule.length-1]=financeRoundMoney((remaining-monthly*(remainingCount-1)));
  return {schedule,paid,scheduledPaid:paid,basePaid:Number(p.paidInstallments||0),autoElapsed:0,releasedStatementPaid:advanced.billed,remaining:completed?0:remaining,scheduledRemaining:completed?0:remaining,monthly,remainingCount:completed?0:remainingCount,scheduledRemainingCount:completed?0:remainingCount,status,completionCandidate:completed,completionReason:completed?(p.completedConfirmed?'confirmed':'fully-billed'):''};
 }
 const schedule=planMonthly(p);
 const basePaid=Math.min(Math.max(Number(p.paidInstallments||0),0),p.months);
 const autoElapsed=elapsedMonths(installmentReferenceMonth(p));
 const releasedStatementPaid=installmentPaidThroughReleasedStatement(p);
 // Calendar passage alone does NOT advance an installment. A released statement
 // does: that month's installment has moved from future reserve into the released
 // statement balance. Statement payment remains tracked independently.
 const scheduledPaid=Math.min(p.months,Math.max(basePaid,releasedStatementPaid));
 const scheduledRemainingCount=Math.max(p.months-scheduledPaid,0);
 let scheduledRemaining=schedule.slice(scheduledPaid).reduce((sum,v)=>sum+v,0);
 if(p.manualRemaining!==undefined&&p.manualRemaining!==null&&autoElapsed===0&&releasedStatementPaid<=basePaid)scheduledRemaining=Number(p.manualRemaining);
 scheduledRemaining=Math.max(0,financeRoundMoney(scheduledRemaining));
 const completionCandidate=(scheduledRemainingCount===0||scheduledRemaining<=0.005);
 const confirmedCompleted=!!p.completedConfirmed;
 const status=(confirmedCompleted||completionCandidate)?'Completed':'Active';
 let calcPaid=scheduledPaid,remaining=scheduledRemaining,remainingCount=scheduledRemainingCount;
 let monthly=status==='Active'?(schedule[Math.min(scheduledPaid,p.months-1)]||0):0;
 if(status==='Completed'){calcPaid=p.months;remainingCount=0;remaining=0;monthly=0;}
 return {schedule,paid:calcPaid,scheduledPaid,basePaid,autoElapsed,releasedStatementPaid,remaining,scheduledRemaining,monthly,remainingCount,scheduledRemainingCount,status,completionCandidate,completionReason:status==='Completed'?(confirmedCompleted?'confirmed':'fully-billed'):''};
}
function reconcileRemainingPrincipalPlans(){
 let changed=false;
 installments.forEach(p=>{
  if(p.scheduleMode!=='remaining-principal' || p.completedConfirmed)return;
  const ref=p.referenceMonth||p.startMonth||currentYearMonth();
  const released=installmentPaidThroughReleasedStatement(p);
  if(released<=0)return;
  const slices=installmentReleasedSlices(p);
  const advanced=reduceRemainingPrincipalByReleasedStatements(p.manualRemaining,p.remainingMonthsOverride,released,installmentRemainingSchedule(p));
  p.statementBilledHistory=slices;
  p.manualRemaining=advanced.remaining;
  p.remainingMonthsOverride=advanced.remainingCount;
  p.paidInstallments=Math.max(0,Number(p.paidInstallments||0))+advanced.billed;
  p.referenceMonth=addMonthsToYM(ref,advanced.billed);
  p.statementBilledInstallments=Math.max(0,Number(p.statementBilledInstallments||0))+advanced.billed;
  p.lastStatementBilledAt=new Date().toISOString();
  changed=true;
 });
 if(changed){
  localStorage.setItem('pf_installments',JSON.stringify(installments));
  if(window.__financeStateInitialized===true&&typeof scheduleRecordPush==='function')scheduleRecordPush('installment-statement-release');
 }
}

function activeInstallmentPlans(cardId=null){return installments.filter(p=>(!cardId||p.cardId===cardId)&&['Active','Review'].includes(planCalc(p).status));}
function completedInstallmentPlans(cardId=null){return installments.filter(p=>(!cardId||p.cardId===cardId)&&planCalc(p).status==='Completed');}
function cardInstallmentRemaining(cardId){return activeInstallmentPlans(cardId).reduce((sum,p)=>sum+planCalc(p).remaining,0)}
function linkedActiveInstallment(txId){
 return installments.find(p=>p.linkedTransactionId===txId &&
  (['Active','Review'].includes(planCalc(p).status)||planCalc(p).completionReason==='fully-billed'))||null;
}
function isTransactionMovedToInstallment(txId){return !!linkedActiveInstallment(txId)}

function linkedInstallmentPrincipalForCard(cardId){
 return activeInstallmentPlans(cardId)
  .filter(p=>p.linkedTransactionId)
  .reduce((sum,p)=>sum+Math.max(0,Number(planCalc(p).remaining||0)),0);
}
function cardMonthlyCommitment(cardId){return activeInstallmentPlans(cardId).reduce((sum,p)=>sum+planCalc(p).monthly,0)}



function normalizeSabInstallmentPlan(){return false;}
function sabInstallmentPosition(){
 const plans=installments.filter(p=>p.cardId==='sab-440880'&&!p.completedConfirmed);
 let monthly=0,totalPrincipal=0,remainingPrincipal=0,paidPrincipal=0,remainingMonths=0;
 plans.forEach(p=>{const c=planCalc(p);totalPrincipal+=Number(p.fullAmount||0);remainingPrincipal+=Math.max(0,Number(c.remaining||0));remainingMonths+=Math.max(0,Number(c.remainingCount||0));monthly+=Number(c.monthly||0);paidPrincipal+=Math.max(0,Number(p.fullAmount||0)-Number(c.remaining||0));});
 return {monthly:financeRoundMoney(monthly),totalPrincipal:financeRoundMoney(totalPrincipal),remainingPrincipal:financeRoundMoney(remainingPrincipal),paidPrincipal:financeRoundMoney(paidPrincipal),remainingMonths};
}

function sabManualBalanceAdjustment(){
 // V117: legacy SAB static/manual anchor is retired.
 // Live SAB balance is calculated only from transactions, released statements,
 // active installment commitments/reserves, and credits/payments.
 return 0;
}


function installmentPaidPrincipal(p){
 const schedule=planMonthly(p);
 const c=planCalc(p);
 if(p.completedConfirmed)return financeRoundMoney(schedule.reduce((sum,v)=>sum+Number(v||0),0));
 const paidCount=Math.min(Math.max(Number(c.paid||0),0),schedule.length);
 return financeRoundMoney(schedule.slice(0,paidCount).reduce((sum,v)=>sum+Number(v||0),0));
}
function cardInstallmentPaidPrincipal(cardId){
 return installments
  .filter(p=>p.cardId===cardId)
  .reduce((sum,p)=>sum+installmentPaidPrincipal(p),0);
}
function cardOriginalActiveInstallmentPrincipal(cardId){
 return installments
  .filter(p=>p.cardId===cardId && !p.completedConfirmed && ['Active','Review'].includes(planCalc(p).status))
  .reduce((sum,p)=>sum+Number(p.fullAmount||0),0);
}
function installmentOriginalPrincipalForCard(cardId){
 // Original principal is the amount that was moved out of normal card usage into installment tracking.
 // Keep completed plans in this baseline until the user deletes them; their current reserve becomes zero.
 return installments.filter(p=>p.cardId===cardId)
  .reduce((sum,p)=>sum+Math.max(0,Number(p.fullAmount||0)),0);
}

function activeManualCardBalanceDelta(cardId){
 // User-entered card transactions after the baseline statement/bank position:
 // negative amount = purchase/fee -> increases utilization
 // positive amount = payment/credit -> decreases utilization / increases available credit
 // Transactions moved into active installments are excluded to avoid double counting.
 return normalizedTx()
  .filter(t=>t.account===cardId && t.manual && !linkedActiveInstallment(t._id))
  .reduce((sum,t)=>sum-Number(t.amount||0),0);
}

function recordedCardPaymentCredit(cardId){
 let credit=0;
 const transferCoverageByMonth={};
 const transferUsageByMonth={};
 cardFundedPaymentBreakdown(cardId).forEach(row=>{
  const month=row.effectivePaymentMonth;
  transferCoverageByMonth[month]=financeRoundMoney((transferCoverageByMonth[month]||0)+Number(row.coveredBySourcePayment||0));
  if(row.sourceCycleStillOpen&&!row.matchedInTransactionFeed)
   transferUsageByMonth[month]=financeRoundMoney((transferUsageByMonth[month]||0)+Number(row.amount||0));
 });

 // V228: a payment against an unreleased/current calculated card cycle must
 // immediately restore available credit. Once a genuine statement already nets
 // the payment, or the transaction cycle is no longer live, it is not credited
 // again. Explicit overpayments continue to carry forward separately.
 const liveUsageByMonth={};
 liveUnreleasedTransactionRows(cardId).forEach(t=>{
  const month=assignedTransactionPaymentMonth(cardId,t);
  liveUsageByMonth[month]=financeRoundMoney(((liveUsageByMonth[month]||0)+Math.abs(Number(t.amount||0))));
 });
 cardPaymentPlan
  .filter(p=>p.accountId===cardId)
  .forEach(p=>{
   const released=isGenuineReleasedStatementRow(p)||importedOfficialPlannerRow(p.accountId,p.month);
   if(!released){
    const liveUsage=Math.max(0,Number(liveUsageByMonth[p.month]||0));
    // A calculated cycle may consist solely of an installment. Its paid
    // installment still occupies the plan's remaining principal until a
    // released statement advances that principal, so keep the payment credit
    // across subsequent open cycles. Cap this path to the installment due;
    // explicit overpayments are carried by extraCredit below.
    const installmentDue=Math.max(0,Number(installmentAmountForPaymentMonth(cardId,p.month)||0));
    const paid=Math.max(0,Number(typeof paymentActualAmount==='function'?paymentActualAmount(p):paymentPaidAmount(p)||0));
    const due=typeof plannerAmountForRow==='function'?Math.max(0,Number(plannerAmountForRow(p)||0)):paid;
    const appliedPayment=Math.min(paid,due);
    const cycleSettled=typeof cardPaymentCarryForward==='function'?due>0&&paid>=due-0.005:p.paid===true;
    // Once a paid cycle advances installment principal, crediting that same
    // installment payment again would inflate available credit.
    // Source-card transfer usage already subtracts this payment's coverage.
    // Applying the full payment again would restore that credit twice.
    if(liveUsage>0)credit+=cycleSettled?Math.min(liveUsage,paid):Math.max(0,appliedPayment-Number(transferCoverageByMonth[p.month]||0));
    else if(installmentDue>0 && !cycleSettled)credit+=Math.min(installmentDue,paid);
    // A later transfer can consume a payment previously recorded as surplus.
    // Carry-forward then reduces that surplus, while the transfer still occupies
    // credit in the ledger. Restore the applied payment exactly once here, unless
    // live purchases already received it above or transfer coverage removed it.
    if(liveUsage<=0&&Number(transferUsageByMonth[p.month]||0)>0){
     const ordinaryDue=Math.max(0,Number(transactionAmountForPaymentMonthAll(cardId,p.month)||0))+installmentDue;
     const transferApplied=Math.min(Number(transferUsageByMonth[p.month]||0),Math.max(0,appliedPayment-ordinaryDue));
     credit+=Math.max(0,transferApplied-Number(transferCoverageByMonth[p.month]||0));
    }
   }
   if(typeof cardPaymentCarryForward!=='function')(p.paymentHistory||[]).filter(h=>!h.mirrored).forEach(h=>{credit+=Math.max(0,Number(h.extraCredit??h.extraPortion??0));});
  });

 if(typeof cardPaymentCarryForward==='function'){
  const rows=cardPaymentPlan.filter(p=>p.accountId===cardId&&!p.upcomingOnly).sort((a,b)=>String(b.month).localeCompare(String(a.month)));
  if(rows.length)credit+=cardPaymentCarryForward(rows[0]).balanceCredit;
 }
 return financeRoundMoney(credit);
}

function transferInstallmentPlan(ledgerId){
 return installments.find(p=>p.linkedLedgerId===ledgerId)||null;
}
function eligiblePaymentInstallment(row){
 return !!row && row.status!=='reversed' && Number(row.amount)>0 && account(row.sourceId)?.type==='card' && row.sourceId!==row.targetId &&
  ((row.type==='card-bank-transfer' && account(row.targetId)?.type==='bank') || (row.type==='card-payment' && account(row.targetId)?.type==='card'));
}
function canManageTransferInstallments(){
 return !window.financeSectionPermission||['cash_flow_ledger','installments'].every(s=>window.financeSectionPermission(s)==='edit');
}
function cardFundedPaymentBreakdown(cardId){
 const activeCycle=cardActiveCycleMonth(cardId);
 const liveRows=liveCardTransactions();
 const excessPaidByMonth=new Map();
 const coveredByOtherTransfers=new Map();

 // The ledger is the durable record of an actual transfer. A payment-plan row
 // may be removed while its ledger entry is still active; that must not erase
 // utilization on the funding card.
 return (cashFlowLedger||[])
  .filter(h=>['card-payment','card-bank-transfer'].includes(h.type) && h.status!=='reversed' && h.sourceId===cardId && h.targetId!==cardId && !transferInstallmentPlan(h.id))
  .map(h=>{
   const amount=Math.max(0,Number(h.amount||0));
   const date=String(h.date||'').slice(0,10);
   const month=h.sourcePaymentMonth||paymentMonthForTransaction(cardId,date);
   const isCurrentOrFuture=!!month && month>=activeCycle;
   // A calculated source cycle contains purchases and installments, but not
   // ledger-only transfers. Paying that calculated due must not release this
   // separate card-funded transfer. Only payment above that due covers it.
   const sourceCycleStillOpen=!!month && !cardCycleHasStatement(cardId,month);
   if(!excessPaidByMonth.has(month)){
    const plans=cardPaymentPlan.filter(p=>p.accountId===cardId && p.month===month && p.upcomingOnly!==true);
    // Excess over ordinary purchases + installments is the amount that can
    // release card-funded transfers. Planner due also contains the transfers.
    const due=Math.max(0,Number(transactionAmountForPaymentMonthAll(cardId,month)||0)+Number(installmentAmountForPaymentMonth(cardId,month)||0));
    const paid=Math.max(0,...plans.map(p=>Number(paymentPaidAmount(p)||0)));
    excessPaidByMonth.set(month,Math.max(0,financeRoundMoney((paid-due))));
   }

   // If the bank/import/manual feed already contains this outgoing card-funded
   // payment, that transaction already consumes the source card limit.
   const matchedTransaction=liveRows.find(t=>{
    if(t.account!==cardId)return false;
    if(Number(t.amount||0)>=0)return false;
    if(Math.abs(Math.abs(Number(t.amount||0))-amount)>0.01)return false;
    if(String(t.date||'').slice(0,10)!==date)return false;
    const desc=String(t.description||'').toLowerCase();
    return /card payment|credit card payment|payment|transfer/.test(desc);
   })||null;

   const matchedInLiveUsage=!!matchedTransaction && liveUnreleasedTransactionRows(cardId).some(t=>t._id===matchedTransaction._id);
   const canCount=sourceCycleStillOpen && !matchedInLiveUsage;
   const availableExcess=excessPaidByMonth.get(month)||0;
   const alreadyCovered=coveredByOtherTransfers.get(month)||0;
   const covered=canCount?Math.min(amount,Math.max(0,availableExcess-alreadyCovered)):0;
   if(canCount)coveredByOtherTransfers.set(month,alreadyCovered+covered);
   return {
    ...h,
    amount,
    effectivePaymentMonth:month,
    currentOrFuture:isCurrentOrFuture,
    matchedTransactionId:matchedTransaction?matchedTransaction._id:'',
    matchedInTransactionFeed:!!matchedTransaction,
    sourceCycleStillOpen,
    countsSeparately:canCount && amount-covered>0.005,
    uncoveredAmount:canCount?Math.max(0,financeRoundMoney((amount-covered))):0,
    coveredBySourcePayment:covered
   };
  });
}

function cardFundedPaymentUsage(cardId){
 return financeRoundMoney(cardFundedPaymentBreakdown(cardId)
   .filter(x=>x.countsSeparately)
   .reduce((sum,h)=>sum+h.uncoveredAmount,0));
}

function cardCreditBreakdown(cardId){
 return {
  manualCredits:Math.max(0,activeManualCardCredits(cardId)),
  recordedPaymentCredits:Math.max(0,recordedCardPaymentCredit(cardId)),
  cardFundedPayments:Math.max(0,cardFundedPaymentUsage(cardId))
 };
}

function activeManualCardCredits(cardId){
 return normalizedTx()
  .filter(t=>t.account===cardId && t.manual && Number(t.amount||0)>0)
  .reduce((sum,t)=>sum+Number(t.amount||0),0);
}



function cardCycleHasStatement(cardId,month){
 return cardPaymentPlan.some(p=>
  p.accountId===cardId &&
  p.month===month &&
  (
   (p.statementOfficial===true && officialStatementImportMatches(p)) ||
   p.source==='confirmed' ||
   (p.source==='manual' && p.autoGenerated!==true && p.autoReleasedCycle!==true) ||
   p.userConfirmedStatement===true ||
   p.statementConfirmedByUser===true
  )
 );
}


function isLegacySeedTransaction(t){
 if(!t)return false;
 // Built-in BASE rows have IDs like tx123 and no manual/imported flag.
 // They are retained for historical reference but must not drive a live card
 // balance unless the user explicitly restored/confirmed them through a real
 // manual/imported transaction record.
 return /^tx\d+$/.test(String(t._id||'')) && !t.manual && !t.imported;
}

function isUserLiveTransaction(t){
 if(!t)return false;
 // Only real user-entered or statement-imported activity drives live utilization.
 return t.manual===true || t.imported===true;
}


function isCreditCardPaymentTx(t){
 if(!t)return false;
 const cat=String(t.category||'').toLowerCase();
 const sub=String(t.subcategory||'').toLowerCase();
 const desc=String(t.description||'').toLowerCase();
 return (
  sub.includes('credit card payment') ||
  (cat.includes('financial obligations') && /card payment|credit card|visa|master|sadad bill payment/.test(desc))
 );
}

function matchedCardPaymentLedgerRowForTx(t){
 if(!t || !isCreditCardPaymentTx(t) || Number(t.amount||0)>=0)return null;
 const amt=Math.abs(Number(t.amount||0));
 const date=String(t.date||'').slice(0,10);
 return (cashFlowLedger||[]).find(x=>{
  if(x.type!=='card-payment' || x.status==='reversed')return false;
  if(x.sourceId!==t.account)return false;
  if(Math.abs(Number(x.amount||0)-amt)>0.01)return false;
  if(String(x.date||'').slice(0,10)!==date)return false;
  return true;
 })||null;
}

function linkedPaymentCycleClosedForTx(t){
 const ledger=matchedCardPaymentLedgerRowForTx(t);
 if(!ledger)return false;

 const targetPlan=cardPaymentPlan.find(p=>
  p.accountId===ledger.targetId &&
  (
   (ledger.targetPaymentMonth && p.month===ledger.targetPaymentMonth) ||
   String(ledger.referenceId||'').startsWith(`payment:${p.id}:`)
  )
 );

 if(!targetPlan)return true;
 return paymentRemainingAmount(targetPlan)<=0.005 || targetPlan.paid===true;
}

function cardCycleFullyPaid(cardId,month){
 if(!cardId || !month)return false;

 // V193 PAID-CYCLE CREDIT RELEASE:
 // A planner cycle that has been fully settled must stop consuming card credit
 // even when its historical transaction rows remain visible for audit/history.
 // This is intentionally separate from cardCycleHasStatement(): a user can pay
 // a calculated cycle before an official imported statement exists.
 const rows=cardPaymentPlan
  .filter(p=>p.accountId===cardId && p.month===month && p.upcomingOnly!==true)
  .filter(p=>{
   const due=Number(plannerAmountForRow(p));
   return Number.isFinite(due) && due>0.005;
  })
  .sort((a,b)=>releasedPaymentRowPriority(b)-releasedPaymentRowPriority(a));

 if(!rows.length)return false;
 const canonical=rows[0];
 return Number(typeof paymentActualAmount==='function'?paymentActualAmount(canonical):paymentPaidAmount(canonical)||0)>=Number(plannerAmountForRow(canonical))-0.005;
}

function liveUnreleasedTransactionRows(cardId){
 const activeCycle=cardActiveCycleMonth(cardId);

 return liveCardTransactions().filter(t=>{
  if(t.account!==cardId)return false;

  // V143: all cards use the same rule. Historical built-in BASE rows are
  // reference/history only and cannot consume today's available credit.
  if(isLegacySeedTransaction(t))return false;
  if(!isUserLiveTransaction(t))return false;

  const month=assignedTransactionPaymentMonth(cardId,t);
  if(!month)return false;

  // V193:
  // A cycle leaves live utilization when either:
  //   1) a genuine released/confirmed statement replaces its transaction rows, or
  //   2) the cycle's planner obligation has been fully paid.
  // The second rule is critical when payment happens before an official statement
  // import: history stays visible, but a SAR 0.00 remaining cycle cannot continue
  // reducing Available Credit.
  if(cardCycleHasStatement(cardId,month))return false;
  if(month<activeCycle && cardCycleFullyPaid(cardId,month))return false;

  if(Number(t.amount||0)>=0)return false;
  if(['transfer','income'].includes(txType(t)))return false;
  if(linkedActiveInstallment(t._id))return false;

  const d=String(t.description||'').toLowerCase();
  if((/payment received|advance payment|credit card payment|card payment/.test(d)||isTopUpPaymentDescription(d)))return false;

  return true;
 });
}

function liveUnreleasedTransactionUsage(cardId){
 return financeRoundMoney(liveUnreleasedTransactionRows(cardId)
   .reduce((sum,t)=>sum+Math.abs(Number(t.amount||0)),0));
}

function liveTransactionUsageByMonth(cardId){
 const out={};
 liveUnreleasedTransactionRows(cardId).forEach(t=>{
  const month=assignedTransactionPaymentMonth(cardId,t);
  out[month]=financeRoundMoney(((out[month]||0)+Math.abs(Number(t.amount||0))));
 });
 return out;
}

function cardUnrepresentedBilledInstallments(cardId){
 // Releasing a schedule moves debt; it does not pay it. Keep the released
 // slices occupied until a statement represents them or the cycle is paid.
 return financeRoundMoney(installments.filter(p=>p.cardId===cardId)
  .reduce((sum,p)=>sum+installmentReleasedSlices(p).reduce((subtotal,row)=>{
   if(cardCycleHasStatement(cardId,row.month)||cardCycleFullyPaid(cardId,row.month))return subtotal;
   return subtotal+Math.max(0,Number(row.amount||0));
  },0),0));
}

function excelCardAccounting(a){
 const limit=Math.max(0,Number(a.extra?.['Credit Limit']||0));
 if(!limit)return null;

 const activeCycle=cardActiveCycleMonth(a.id);

 // Released/confirmed statement balances remaining to be paid.
 let released=Math.max(0,cardReleasedStatementBalance(a.id));
 if(a.id==='sab-440880'){
  const legacyOnly=canonicalReleasedPaymentRows(a.id).some(p=>
   Math.abs(Number(p.amount||0)-28627.50)<0.01 &&
   p.statementOfficial!==true &&
   p.source==='manual'
  );
  if(legacyOnly)released=0;
 }

 // Current open-cycle breakdown (display / monthly logic).
 const currentTransactions=Math.max(0,
  liveUnreleasedTransactionRows(a.id)
   .filter(t=>assignedTransactionPaymentMonth(a.id,t)===activeCycle)
   .reduce((sum,t)=>sum+Math.abs(Number(t.amount||0)),0)
 );
 const currentInstallment=Math.max(0,installmentAmountForPaymentMonth(a.id,activeCycle));

 // V191: keep prior unreleased cycles visible instead of making the card totals
 // look inconsistent with the selected payment-planner month. Example: if the
 // September cycle is still unreleased and October is already accumulating,
 // Outstanding legitimately contains both. Expose that split explicitly.
 const liveByMonth=liveTransactionUsageByMonth(a.id);
 const priorOpenCycleTransactions=Math.max(0,Object.entries(liveByMonth)
  .filter(([month])=>month && month<activeCycle)
  .reduce((sum,[,amount])=>sum+Number(amount||0),0));
 const futureOpenCycleTransactions=Math.max(0,Object.entries(liveByMonth)
  .filter(([month])=>month && month>activeCycle)
  .reduce((sum,[,amount])=>sum+Number(amount||0),0));

 // All active transaction usage that has NOT yet been replaced by a confirmed
 // statement. This is the key V125 link between Import Statements / manual entry
 // and live card available credit.
 const liveTransactions=Math.max(0,liveUnreleasedTransactionUsage(a.id));

 // Entire remaining installment principal continues to occupy card limit.
 const remainingPrincipal=Math.max(0,activeInstallmentPlans(a.id)
  .reduce((sum,p)=>sum+Math.max(0,Number(planCalc(p).remaining||0)),0));

 // Future principal is independent of the open-cycle installment preview.
 // planCalc already excludes billed installments. The open cycle's next
 // installment is still inside this principal; subtracting it again hides debt.
 const futureReserve=financeRoundMoney(remainingPrincipal);
 const billedInstallments=cardUnrepresentedBilledInstallments(a.id);
 const currentCycle=Math.max(0,financeRoundMoney((currentTransactions+currentInstallment)));

 // Recorded payments must restore available credit on the target card.
 // Do not double-count payments already reflected in a confirmed statement's
 // remaining balance; recordedCardPaymentCredit() handles that distinction.
 const creditBreakdown=cardCreditBreakdown(a.id);
 const manualCredits=creditBreakdown.manualCredits;
 const recordedPaymentCredits=creditBreakdown.recordedPaymentCredits; // explicit extra/overpayment only
 const totalCredits=Math.max(0,manualCredits+recordedPaymentCredits);

 // If this card funded another card payment, that is utilization on this card
 // only when the source-card transaction feed does not already contain it.
 const fundedOtherCards=Math.max(0,creditBreakdown.cardFundedPayments);

 // Count each installment exactly once: future principal plus billed slices
 // not yet represented by a statement. The current-cycle preview is already
 // included in one of those buckets and must not be deducted a second time.
 const grossOccupied=Math.max(0,financeRoundMoney(released+liveTransactions+futureReserve+billedInstallments+fundedOtherCards));
 const occupied=Math.max(0,grossOccupied-totalCredits);
 const overCredit=Math.max(0,totalCredits-grossOccupied);
 const total=occupied;
 const available=financeRoundMoney(Math.max(0,limit-total)+overCredit);
 const utilization=limit?total/limit*100:0;

 return {
  limit,
  currentBalance:currentCycle,
  remainingInstallments:futureReserve,
  totalObligation:total,
  available,
  bankAvailable:available,
  futureReserved:futureReserve,
  fullRemainingInstallmentPrincipal:remainingPrincipal,
  unrepresentedBilledInstallments:billedInstallments,
  availableBeforeInstallments:available,
  bankUtilized:total,
  utilization,
  current:currentCycle,
  inst:futureReserve,
  total,
  util:utilization,
  creditBalance:totalCredits+overCredit,
  manualCardCredits:manualCredits,
  recordedPaymentCredits,
  fundedOtherCards,
  totalCardCredits:totalCredits,
  netPosition:total-overCredit,
  anchorCurrent:currentCycle,
  currentCycleTransactions:currentTransactions,
  currentCycleInstallment:currentInstallment,
  currentCycleUsage:currentCycle,
  liveTransactionUsage:liveTransactions,
  liveTransactionUsageByMonth:liveByMonth,
  priorOpenCycleTransactions,
  futureOpenCycleTransactions,
  releasedStatementBalance:released,
  activeCycleMonth:activeCycle,
  currentMonthlyInstallments:currentInstallment,
  nextInstallmentScheduled:currentInstallment,
  excelAccountingModel:true,
  grossOccupied,
  normalNonInstallmentUtilized:Math.max(0,financeRoundMoney((total-Math.min(total,remainingPrincipal)))),
  installmentIncludedInUtilized:Math.min(total,futureReserve),
  releasedIncludedInLiveUtilization:true,
  creditLimitInvariant:Math.abs((available+total-overCredit)-limit)<0.02
 };
}
// A review disposition is tied to the evidence, never a new charge or hold.
function availabilityEvidenceStillClosed(statement,cardId,limit,observation){
 const r=statement?.bankAvailabilityReview;
 if(!observation||!r||r.kind!=='bank-availability-comparison-review-v1'||r.status!=='closed')return false;
 return r.cardId===cardId&&r.statementEnd===statement.statementEnd&&r.closing===statement.statementClosingBalance&&
  r.limit===limit&&r.observationDate===observation.date&&r.observedOutstanding===observation.outstanding&&
  r.observedAvailable===observation.available&&r.observedHolds===Number(observation.knownHolds||0)&&
  typeof r.confirmedAvailable==='number'&&Number.isFinite(r.confirmedAvailable)&&r.confirmedAvailable>=0&&
  typeof r.reviewedAt==='string'&&Number.isFinite(Date.parse(r.reviewedAt));
}
function verifiedStatementCardPosition(a,asOf=new Date().toISOString().slice(0,10)){
 // A statement's total due is not its total outstanding balance. Only use a
 // closing balance explicitly verified to include the full installment debt.
 // Import evidence survives rebuilding/resetting the monthly planner rows.
 const evidence=(typeof importHistory==='undefined'?[]:importHistory).filter(h=>h.officialStatementConfirmed===true)
  .map(h=>({...h,month:h.officialStatementMonth,statementOfficial:true,statementFileName:h.fileName}));
 const statement=[...evidence,...cardPaymentPlan].filter(p=>p.accountId===a.id &&
  p.statementBalanceVerified===true && officialStatementImportMatches(p) &&
  /^\d{4}-\d{2}-\d{2}$/.test(p.statementEnd||'') && p.statementEnd<=asOf &&
  typeof p.statementClosingBalance==='number' && Number.isFinite(p.statementClosingBalance))
  .sort((x,y)=>y.statementEnd.localeCompare(x.statementEnd))[0];
 if(!statement)return null;
 const after=date=>String(date||'').slice(0,10)>statement.statementEnd && String(date||'').slice(0,10)<=asOf;
 const movements=(cashFlowLedger||[]).filter(h=>h.status!=='reversed' &&
  ['card-payment','card-bank-transfer'].includes(h.type) && after(h.date) &&
  (h.sourceId===a.id||h.targetId===a.id)).map(h=>({
   ...h,signedAmount:(h.targetId===a.id?1:-1)*Number(h.amount||0)
  }));
 const used=new Set();
 const rows=liveCardTransactions().filter(t=>t.account===a.id && after(t.posting||t.postingDate||t.postedDate||t.date));
 let transactionDelta=0;
 rows.forEach(t=>{
  // Match one statement payment row to one ledger movement, never all rows
  // with a coincidentally equal amount. Ordinary purchases remain distinct.
  const index=movements.findIndex((h,i)=>!used.has(i) &&
   Math.abs(Number(t.amount)-h.signedAmount)<0.005 &&
   ((t.linkedLedgerId&&t.linkedLedgerId===h.id)||(t.ledgerId&&t.ledgerId===h.id)||
    (String(t.date).slice(0,10)===String(h.date).slice(0,10) &&
     (txType(t)==='transfer'||/payment received|sadad bill payment|card payment|credit card payment|bank transfer/i.test(t.description||'')))));
  if(index>=0){used.add(index);return;}
  transactionDelta-=Number(t.amount||0);
 });
 const ledgerDelta=-movements.reduce((sum,h)=>sum+h.signedAmount,0);
 const netPosition=financeRoundMoney(statement.statementClosingBalance+transactionDelta+ledgerDelta);
 const limit=Math.max(0,Number(a.extra?.['Credit Limit']||0));
 const observation=statement.bankAvailabilityObservation;
 // This is an observed availability discrepancy, not a fabricated fee or a
 // confirmed hold. Keep it separate from posted debt and known bank holds.
 const comparisonReviewed=availabilityEvidenceStillClosed(statement,a.id,limit,observation);
 const bankAvailabilityDifference=!comparisonReviewed && observation && observation.date>=statement.statementEnd && observation.date<=asOf &&
  typeof observation.outstanding==='number' && typeof observation.available==='number'
  ?Math.max(0,financeRoundMoney(limit-observation.outstanding-observation.available-Number(observation.knownHolds||0))):0;
 return {statementId:statement.id,statementEnd:statement.statementEnd,closingBalance:statement.statementClosingBalance,
  transactionDelta:financeRoundMoney(transactionDelta),ledgerDelta:financeRoundMoney(ledgerDelta),netPosition,
  total:Math.max(0,netPosition),available:Math.max(0,financeRoundMoney(limit-netPosition)),bankAvailabilityDifference};
}
function cardMetricsBeforeBankHolds(a){
 const excel=excelCardAccounting(a);
 if(excel){
  const verified=verifiedStatementCardPosition(a);
  if(!verified)return excel;
  const total=verified.total,available=verified.available,util=excel.limit?total/excel.limit*100:0;
  return {...excel,total,totalObligation:total,bankUtilized:total,netPosition:verified.netPosition,
   available,bankAvailable:available,availableBeforeInstallments:available,util,utilization:util,
   verifiedStatementPosition:verified,bankAvailabilityDifference:verified.bankAvailabilityDifference,
   normalNonInstallmentUtilized:Math.max(0,financeRoundMoney(total-Math.min(total,excel.inst))),
   installmentIncludedInUtilized:Math.min(total,excel.inst),
   creditLimitInvariant:Math.abs(available+verified.netPosition-excel.limit)<0.02};
 }
 const limit=Number(a.extra?.['Credit Limit']||0);
 return {
  limit,currentBalance:0,remainingInstallments:0,totalObligation:0,
  available:limit,bankAvailable:limit,futureReserved:0,availableBeforeInstallments:limit,
  bankUtilized:0,utilization:0,current:0,inst:0,total:0,util:0,
  creditBalance:0,manualCardCredits:0,recordedPaymentCredits:0,fundedOtherCards:0,totalCardCredits:0,netPosition:0,anchorCurrent:0,currentCycleUsage:0,
  releasedStatementBalance:0,activeCycleMonth:cardActiveCycleMonth(a.id),
  currentMonthlyInstallments:0,nextInstallmentScheduled:0,excelAccountingModel:true
 };
}


function cardBankHolds(cardId){return (Array.isArray(financeSettings.bankHolds)?financeSettings.bankHolds:[]).filter(h=>h.cardId===cardId);}
function cardBankReserve(cardId){return financeRoundMoney(cardBankHolds(cardId).filter(h=>h.status==='active').reduce((sum,h)=>sum+(Number.isFinite(Number(h.amount))?Math.max(0,Number(h.amount)):0),0));}
function cardMetrics(a){
 const m=cardMetricsBeforeBankHolds(a),bankReserve=cardBankReserve(a.id);
 const availableBeforeBankHolds=m.available;
 const availabilityDifference=Number(m.bankAvailabilityDifference||0);
 const available=Math.max(0,financeRoundMoney(availableBeforeBankHolds-bankReserve-availabilityDifference));
 // A hold occupies credit but is not posted debt, income, or spending.
 // Keep the liability fields intact for net worth and payment planning.
 return {...m,bankReserve,availableBeforeBankHolds,available,bankAvailable:available,
  availableBeforeInstallments:Math.max(0,financeRoundMoney(m.availableBeforeInstallments-bankReserve-availabilityDifference)),
  creditOccupied:financeRoundMoney(m.total+bankReserve+availabilityDifference),
  creditLimitInvariant:m.creditLimitInvariant!==false&&Math.abs(available-(Math.max(0,availableBeforeBankHolds-bankReserve-availabilityDifference)))<0.02};
}


function ar5867LegacyAudit(){
 return {
  plannerRows:cardPaymentPlan.filter(p=>p.accountId==='ar-5867').map(p=>({
   id:p.id,month:p.month,amount:Number(p.amount||0),label:p.label||'',
   source:p.source||'',official:p.statementOfficial===true
  })),
  visibleTransactions:normalizedTx().filter(t=>t.account==='ar-5867').map(t=>({
   id:t._id,date:t.date,description:t.description,amount:Number(t.amount||0)
  }))
 };
}

function releasedStatementRowAudit(cardId){
 const activeMonth=cardActiveCycleMonth(cardId);
 return cardPaymentPlan
  .filter(p=>p.accountId===cardId && p.month<activeMonth)
  .map(p=>({
   id:p.id,
   month:p.month,
   due:p.due||'',
   amount:Number(paymentRemainingAmount(p)||0),
   source:p.source||'',
   official:p.statementOfficial===true,
   autoGenerated:p.autoGenerated===true,
   autoReleasedCycle:p.autoReleasedCycle===true,
   genuineReleased:isGenuineReleasedStatementRow(p)
  }));
}


function liveCardBalanceAudit(cardId){
 const a=account(cardId);
 if(!a||a.type!=='card')return null;
 const m=cardMetrics(a);
 return {
  card:accountName(cardId),
  limit:m.limit,
  releasedStatementBalance:m.releasedStatementBalance,
  liveTransactionUsage:m.liveTransactionUsage,
  transactionUsageByMonth:m.liveTransactionUsageByMonth,
  remainingInstallmentPrincipal:m.fullRemainingInstallmentPrincipal,
  cardCredits:m.creditBalance,
  manualCardCredits:m.manualCardCredits,
  recordedPaymentCredits:m.recordedPaymentCredits,
  fundedOtherCards:m.fundedOtherCards,
  utilized:m.total,
  available:m.available,
  activeTransactionCount:liveCardTransactions().filter(t=>t.account===cardId).length
 };
}

function releasedBalanceAudit(){
 return accounts.filter(a=>a.type==='card').map(a=>{
  const m=cardMetrics(a);
  return {
   accountId:a.id,
   account:accountName(a.id),
   activeCycle:m.activeCycleMonth,
   releasedAmount:m.releasedStatementBalance,
   currentCycleTransactions:m.currentCycleTransactions,
   currentCycleInstallment:m.currentCycleInstallment,
   currentCycleAmount:m.currentCycleUsage,
   installmentReserve:m.inst,
   fullRemainingInstallmentPrincipal:m.fullRemainingInstallmentPrincipal,
   cardCredits:m.creditBalance,
   manualCardCredits:m.manualCardCredits,
   recordedPaymentCredits:m.recordedPaymentCredits,
   fundedOtherCards:m.fundedOtherCards,
   totalUtilized:m.total,
   available:m.available,
   rows:cardReleasedStatementBreakdown(a.id)
  };
 });
}

function currentBankBalance(){const a=accounts.find(a=>a.id==='ar-current');return a?adjustedBankBalance(a):0}
function summaryData(rows=normalizedTx()){
 const spend=rows.filter(isSpend).reduce((s,t)=>s+Math.abs(t.amount),0);
 const income=rows.filter(t=>txType(t)==='income').reduce((s,t)=>s+Math.abs(t.amount),0);
 const transfers=rows.filter(t=>txType(t)==='transfer').reduce((s,t)=>s+Math.abs(t.amount),0);
 return {spend,income,net:income-spend,count:rows.length,transfers}
}

const UI_REVIEW_STATE_KEY='pf_ui_review_state_v172';

function reportCurrentMonthRange(date=new Date()){
 const day=`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
 return {from:`${day.slice(0,7)}-01`,to:day};
}
function setReportCurrentMonthDates(){
 const range=reportCurrentMonthRange();
 if($('reportFrom'))$('reportFrom').value=range.from;
 if($('reportTo'))$('reportTo').value=range.to;
 window.__reportDefaultRange=range;
}
function refreshReportDatesForNewDay(){
 const range=reportCurrentMonthRange(),previous=window.__reportDefaultRange;
 if(!previous || previous.to===range.to)return;
 if($('reportFrom')?.value===previous.from && $('reportTo')?.value===previous.to){
  $('reportFrom').value=range.from;
  $('reportTo').value=range.to;
 }
 window.__reportDefaultRange=range;
}

function activeViewId(){
 const active=document.querySelector('.view.active');
 return active?.id||'dashboard';
}

function captureReviewState(){
 const page=activeViewId();
 const state={
  page,
  x:window.scrollX,
  y:window.scrollY,
  accountDetailId:currentAccountDetailId||'',
  accountDetailReturnPage:accountDetailReturnPage||'accounts',
  accountDetailTxFilter:{...((accountDetailTxFilter&&typeof accountDetailTxFilter==='object')?accountDetailTxFilter:{})},
  selectedTxIds:(typeof selectedTxIds!=='undefined'&&selectedTxIds instanceof Set)?[...selectedTxIds]:[],
  txFilters:{
   search:$('txSearch')?.value||'',
   account:$('txAccount')?.value||'',
   physicalCard:$('txPhysicalCard')?.value||'',
   category:$('txCategory')?.value||'',
   type:$('txType')?.value||'',
   statementMonth:$('txStatementMonth')?.value||''
  },
  reportFilters:{
   defaultDay:window.__reportDefaultRange?.to||'',
   from:$('reportFrom')?.value||'',
   to:$('reportTo')?.value||'',
   account:$('reportAccount')?.value||'',
   physicalCard:$('reportPhysicalCard')?.value||'',
   category:$('reportCategory')?.value||'',
   subcategory:$('reportSubcategory')?.value||'',
   type:$('reportType')?.value||''
  },
  capturedAt:Date.now()
 };
 try{sessionStorage.setItem(UI_REVIEW_STATE_KEY,JSON.stringify(state));}catch(_){}
 return state;
}

function restoreReviewControls(state){
 if(!state)return;

 if(state.txFilters){
  if($('txSearch'))$('txSearch').value=state.txFilters.search||'';
  if($('txAccount'))$('txAccount').value=state.txFilters.account||'';
  if($('txPhysicalCard'))$('txPhysicalCard').value=state.txFilters.physicalCard||'';
  if($('txCategory'))$('txCategory').value=state.txFilters.category||'';
  if($('txType'))$('txType').value=state.txFilters.type||'';
  if($('txStatementMonth'))$('txStatementMonth').value=state.txFilters.statementMonth||'';
 }

 if(state.reportFilters){
  if(state.reportFilters.defaultDay===reportCurrentMonthRange().to){
   if($('reportFrom'))$('reportFrom').value=state.reportFilters.from||'';
   if($('reportTo'))$('reportTo').value=state.reportFilters.to||'';
  }
  if($('reportAccount'))$('reportAccount').value=state.reportFilters.account||'';
  if($('reportPhysicalCard'))$('reportPhysicalCard').value=state.reportFilters.physicalCard||'';
  if($('reportCategory'))$('reportCategory').value=state.reportFilters.category||'';
  if($('reportSubcategory'))$('reportSubcategory').value=state.reportFilters.subcategory||'';
  if($('reportType'))$('reportType').value=state.reportFilters.type||'';
 }

 if(!(selectedTxIds instanceof Set))selectedTxIds=new Set();
 selectedTxIds.clear();
 (state.selectedTxIds||[]).forEach(id=>selectedTxIds.add(id));

 if(state.accountDetailTxFilter){
  accountDetailTxFilter={...accountDetailTxFilter,...state.accountDetailTxFilter};
 }
 if(state.accountDetailId)currentAccountDetailId=state.accountDetailId;
 if(state.accountDetailReturnPage)accountDetailReturnPage=state.accountDetailReturnPage;
}

function restoreReviewPage(state,{restoreScroll=true}={}){
 ensureCanonicalShell();
 if(!state)return;

 restoreReviewControls(state);

 const page=state.page==='dashboard'?'executive':(state.page||'executive');
 if(!financePageVisible(page)){
  nav(['executive','rental','investments','transactions','accounts','assets','accountprofile']
    .find(p=>financePageVisible(p))||'accountprofile');
  return;
 }

 // Restore the view WITHOUT the normal nav() scroll-to-top side effect.
 document.querySelectorAll('.view').forEach(v=>v.classList.toggle('active',v.id===page));
 document.body.classList.toggle('execMode',page==='executive');
 document.body.classList.toggle('strategyMode',page==='strategy');
 document.body.classList.toggle('txMode',page==='transactions');
 document.body.classList.toggle('accountMode',page==='accounts');
 document.body.classList.toggle('assetsModernMode',page==='assets');
 document.body.classList.toggle('investmentsMode',page==='investments');
 document.body.classList.toggle('cloudMode',page==='cloudSync');
 document.body.classList.toggle('modernMode',['financialposition','reports','installments','importstatements','assets','investments','rental','financeSettings','bankconnections','more','accountDetail','incomeplan','outgoings','categories','paymentDetails','cloudSync'].includes(page));
 if(page==='executive'&&$('execTopDate'))$('execTopDate').textContent=new Date().toLocaleDateString('en-GB',{weekday:'short',day:'2-digit',month:'short',year:'numeric'});
 document.querySelectorAll('.navBtn').forEach(b=>b.classList.toggle('active',b.dataset.page===page));
 document.querySelectorAll('[data-modern-page]').forEach(b=>b.classList.toggle('active',b.dataset.modernPage===page));
 if($('modernModuleDate'))$('modernModuleDate').textContent=new Date().toLocaleDateString('en-GB',{weekday:'short',day:'2-digit',month:'short',year:'numeric'});

 const titles={
  financialposition:'Financial Position',
  executive:'Executive Dashboard',
  accounts:'Accounts & Cards',
  transactions:'Transactions',
  reports:'Reports',
  installments:'Installment Plans',
  categories:'Categories',
  incomeplan:'Income & Payment Plan',
  outgoings:'Outgoings',
  importstatements:'Import Statements',assets:'Personal Assets',investments:'Investments',rental:'Airbnb / Rental',
  financeSettings:'Finance Settings',
  more:'More',
  accountDetail:'Account Details'
 };
 if($('pageTitle'))$('pageTitle').textContent=titles[page]||'Personal Finance';
 if($('pageSub'))$('pageSub').textContent=page==='reports'?'Interactive filters • Current data':'Current data • '+new Date().toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'});

 // Re-render only what the active page needs after controls were restored.
 if(page==='transactions')renderTransactions();
 if(page==='more'&&$('txHistoryBox')?.style.display!=='none')renderTxHistory();
 else if(page==='executive')renderExecutiveDashboard();
 else if(page==='strategy')renderFinancialStrategy();
 else if(page==='assets')renderGoldAssets();
 else if(page==='investments')renderInvestments();
 else if(page==='rental')renderRental();else if(page==='accountprofile'){window.renderAccountProfile?.();}else if(page==='preferences'){window.applyFinancePreferences?.();}
 if(page==='financialposition')renderFinancialPosition();
 if(page==='reports')renderReports();
 else if(page==='installments')renderInstallments();
 else if(page==='categories')renderCategories();
 else if(page==='incomeplan')renderIncomePlan();
 if(page==='fixedexpenses')window.financeRenderFixedPlan?.();
 else if(page==='outgoings')renderOutgoings();
 else if(page==='importstatements')renderImportPage();
 else if(page==='financeSettings'){financeSettingsEditing=true;renderFinanceSettings(true);}
 if(page==='bankconnections'&&typeof renderBankConnections==='function')renderBankConnections();
 else if(page==='accounts')renderAccounts();
 else if(page==='accountDetail' && state.accountDetailId){
  currentAccountDetailId=state.accountDetailId;
  openAccount(state.accountDetailId,state.accountDetailReturnPage||'accounts');
 }

 if(restoreScroll){
  const x=Number(state.x||0),y=Number(state.y||0);
  requestAnimationFrame(()=>{
   window.scrollTo(x,y);
   setTimeout(()=>window.scrollTo(x,y),25);
  });
 }
}

function loadSavedReviewState(){
 try{
  const raw=sessionStorage.getItem(UI_REVIEW_STATE_KEY);
  return raw?JSON.parse(raw):null;
 }catch(_){return null;}
}

function nav(page){
 if(page==='dashboard')page='executive';
 if(page==='adminAccess'&&!window.financeIsOwner)return nav('accountprofile');
 if(!financePageVisible(page)){
  const first=['executive','rental','investments','transactions','accounts','assets','outgoings','installments','incomeplan','reports','accountprofile']
   .find(p=>financePageVisible(p))||'accountprofile';
  if(page!==first)return nav(first);
  return;
 }
 syncCanonicalShell(page);
 const previousPage=activeViewId();
 if(previousPage)captureReviewState();

 const wasFinance=document.getElementById('financeSettings')?.classList.contains('active');
 if(wasFinance && page!=='financeSettings'){
  financeSettingsEditing=false;
  if(financeSettingsDirty)scheduleRecordPush('finance-settings-leave');
 }

 document.querySelectorAll('.view').forEach(v=>v.classList.toggle('active',v.id===page));
 const readOnly=window.financePagePermissions?.[page==='statementCardReview'?'importstatements':page]==='view';
 const currentView=document.getElementById(page);
 window.financeReadOnlyObserver?.disconnect();
 if(readOnly&&currentView){
  const lockControls=()=>currentView.querySelectorAll('button:not([data-page-jump]):not([data-view-control]),input:not([type=search]):not([data-view-control]),textarea:not([data-view-control])')
   .forEach(control=>{if(!control.disabled)control.disabled=true;});
  lockControls();
  window.financeReadOnlyObserver=new MutationObserver(lockControls);
  window.financeReadOnlyObserver.observe(currentView,{childList:true,subtree:true});
 }
 document.body.classList.toggle('execMode',page==='executive');
 document.body.classList.toggle('strategyMode',page==='strategy');
 document.body.classList.toggle('txMode',page==='transactions');
 document.body.classList.toggle('accountMode',page==='accounts');
 document.body.classList.toggle('assetsModernMode',page==='assets');
 document.body.classList.toggle('investmentsMode',page==='investments');
 document.body.classList.toggle('cloudMode',page==='cloudSync');
 document.body.classList.toggle('modernMode',['financialposition','reports','installments','importstatements','assets','investments','rental','financeSettings','more','accountDetail','incomeplan','outgoings','categories','paymentDetails','cloudSync','auditTrail','accountprofile','adminAccess','accessLab','statementCardReview'].includes(page));
 if(page==='executive'&&$('execTopDate'))$('execTopDate').textContent=new Date().toLocaleDateString('en-GB',{weekday:'short',day:'2-digit',month:'short',year:'numeric'});
 document.querySelectorAll('.navBtn').forEach(b=>b.classList.toggle('active',b.dataset.page===page));
 document.querySelectorAll('[data-modern-page]').forEach(b=>b.classList.toggle('active',b.dataset.modernPage===page));
 if($('modernModuleDate'))$('modernModuleDate').textContent=new Date().toLocaleDateString('en-GB',{weekday:'short',day:'2-digit',month:'short',year:'numeric'});

 const titles={fixedexpenses:'مصاريفي الثابتة',financialposition:'Financial Position',executive:'Executive Dashboard',strategy:'Financial Strategy',accounts:'Accounts & Cards',transactions:'Transactions',reports:'Reports',installments:'Installment Plans',categories:'Categories',incomeplan:'Income & Payment Plan',outgoings:'Outgoings',importstatements:'Import Statements',assets:'Personal Assets',investments:'Investments',rental:'Airbnb / Rental',financeSettings:'Finance Settings',bankconnections:'Bank Connections',more:'More',accountDetail:'Account Details',auditTrail:'Audit Trail',adminAccess:'Admin Access',accessLab:'Access Test',statementCardReview:'Statement Comparison & Card Review'};
 if($('pageTitle'))$('pageTitle').textContent=titles[page]||'Personal Finance';
 if($('pageSub'))$('pageSub').textContent=page==='reports'?'Filter and explore your workspace transactions':'Your workspace financial data';

 // Intentional user navigation starts at the top. Realtime restore does NOT use nav().
 window.scrollTo({top:0,behavior:'auto'});

 // Executive preview must render only after the view is active and all saved finance data is loaded.
 if(page==='executive')renderExecutiveDashboard();
 if(page==='strategy')renderFinancialStrategy();
 if(page==='financialposition')renderFinancialPosition();
 if(page==='reports')renderReports();
 if(page==='installments')renderInstallments();
 if(page==='categories')renderCategories();
 if(page==='incomeplan')renderIncomePlan();
 if(page==='fixedexpenses')window.financeRenderFixedPlan?.();
 if(page==='outgoings')renderOutgoings();
 if(page==='importstatements')renderImportPage();
 if(page==='assets')renderGoldAssets();
 else if(page==='investments')renderInvestments();
 else if(page==='rental')renderRental();
 if(page==='financeSettings'){financeSettingsEditing=true;renderFinanceSettings(true);}
 if(page==='bankconnections'&&typeof renderBankConnections==='function')renderBankConnections();
 if(page==='accounts')renderAccounts();
 if(page==='accountprofile'&&typeof renderFinanceSharedWith==='function')renderFinanceSharedWith();
 if(page==='auditTrail'&&typeof renderFinanceAuditTrail==='function')renderFinanceAuditTrail();
 if(page==='adminAccess'&&typeof renderFinanceAdminAccess==='function')renderFinanceAdminAccess();
 if(page==='accessLab'&&typeof renderFinanceAccessLab==='function')renderFinanceAccessLab();
 // V263: Transactions must render on every intentional navigation.
 // It was missing from nav(), leaving the old/empty table in the DOM until another action rebuilt it.
 if(page==='transactions')renderTransactions();

 // Persist the destination as soon as the user moves there.
 requestAnimationFrame(()=>captureReviewState());
}



// V96 startup-order fix: this must run only after statementRule, transactionActions,
// accounts, reset-card state, and mobile navigation state have all been initialized.
rebuildResetCardPlannerRows('meem-7102');
ensureReleasedCyclePlannerRows();
purgeLegacySabAnchorRows();
 normalizeReleasedPaymentAliases();

function mobileNavigate(event,page){
 if(event){
  event.preventDefault();
  event.stopPropagation();
 }
 const now=Date.now();
 if(now-lastMobileNavAt<180)return false;
 lastMobileNavAt=now;

 const target=document.getElementById(page);
 if(!target)return false;

 nav(page);

 // Keep the selected bottom-tab visible on narrow screens.
 const btn=document.querySelector(`.navBtn[data-page="${page}"]`);
 if(btn && window.matchMedia('(max-width:760px)').matches){
  try{btn.scrollIntoView({behavior:'smooth',block:'nearest',inline:'center'})}catch(_){}
 }
 return false;
}

/* V258: sidebar buttons already call mobileNavigate(). A second desktop
   listener caused two nav()/render passes for every desktop click. */
document.querySelectorAll('[data-page-jump]').forEach(b=>{if(!b.closest('#canonicalAppTop'))b.addEventListener('click',()=>nav(b.dataset.pageJump==='dashboard'?'executive':b.dataset.pageJump));});
if($('txHeroAdd'))$('txHeroAdd').addEventListener('click',()=>$('addTransaction')?.click());

const mobileNavBar=document.querySelector('.sidebar');
if(mobileNavBar){
 let touchStartX=0,touchStartY=0;
 mobileNavBar.addEventListener('touchstart',e=>{
  const t=e.touches?.[0];
  if(t){touchStartX=t.clientX;touchStartY=t.clientY;}
 },{passive:true});
 mobileNavBar.addEventListener('touchend',e=>{
  if(!window.matchMedia('(max-width:760px)').matches)return;
  const btn=e.target.closest?.('.navBtn');
  if(!btn)return;
  const t=e.changedTouches?.[0];
  if(t && (Math.abs(t.clientX-touchStartX)>12 || Math.abs(t.clientY-touchStartY)>12))return; // actual swipe
  mobileNavigate(e,btn.dataset.page);
 },{passive:false});
}


function kpiHTML(label,value,sub='',cls=''){return `<div class="kpi"><div class="kpiLabel">${label}</div><div class="kpiValue ${cls}">${value}</div><div class="kpiSub">${sub}</div></div>`}

function isEligibleInstallmentTx(t){
 return !!t && ['ar-0955','ar-5867','sab-440880'].includes(t.account) && isSpend(t) && Math.abs(Number(t.amount||0))>1000;
}
function isTxLinkedToInstallment(t){
 return installments.some(p=>p.linkedTransactionId===t._id);
}
function unclearTransactions(){
 return normalizedTx().filter(t=>isSpend(t) && (t.category==='Miscellaneous'||t.subcategory==='Unexpected Expenses'));
}
function eligibleUnplannedInstallments(){
 return normalizedTx().filter(t=>isEligibleInstallmentTx(t)&&!isTxLinkedToInstallment(t));
}
// Retained for older import handlers; current transaction attention controls own review.
function renderReviewAlerts(){}
function openManualTransaction(prefill={}){
 fillAccountSelect($('manualTxAccount'),true);if(prefill.account)$('manualTxAccount').value=prefill.account;fillPhysicalCardSelect($('manualTxPhysicalCard'),$('manualTxAccount').value,false,prefill.physicalCardEnding||'');
 $('manualTxDate').value=prefill.date||new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Riyadh'});
 $('manualTxDesc').value=prefill.description||'';
 $('manualTxType').value=prefill.kind||'expense';
 $('manualTxAmount').value=prefill.amount?Math.abs(prefill.amount):'';
 fillCategorySelect($('manualTxCategory'),false);
 $('manualTxCategory').value=prefill.category||'Miscellaneous';
 if(!$('manualTxCategory').value)$('manualTxCategory').selectedIndex=0;
 fillSubcategorySelect($('manualTxSubcategory'),$('manualTxCategory').value,prefill.subcategory||'Unexpected Expenses');
 $('manualTxRememberMerchant').checked=true;
 $('manualTxForm').dataset.categoryChosen='';
 if(!prefill.category)prefillManualMerchantCategory();
 $('manualTxInstallment').checked=false;
 updateManualInstallmentEligibility();
 openModal('manualTxModal');
}
function updateManualInstallmentEligibility(){
 const accountId=$('manualTxAccount').value,type=$('manualTxType').value,amount=Number($('manualTxAmount').value||0);
 const ok=['ar-0955','ar-5867','sab-440880','meem-7102'].includes(accountId)&&type==='expense'&&amount>1000;
 $('manualTxInstallment').disabled=!ok;
 if(!ok)$('manualTxInstallment').checked=false;
 $('manualInstallHint').textContent=ok?'Eligible: you can immediately create an installment plan after saving.':'Available for Al Rajhi, SAB and meem credit-card purchases above SAR 1,000.';
}


function monthAdd(ym,offset){
 const [y,m]=String(ym).split('-').map(Number);
 const d=new Date(Date.UTC(y,m-1+offset,1));
 return `${d.getUTCFullYear()}-${String(d.getUTCMonth()+1).padStart(2,'0')}`;
}

function outgoingPaymentRecord(outgoingId,month){
 const o=outgoings.find(x=>x.id===outgoingId);
 return outgoingPaymentEntries(o,month)[0]||null;
}
function outgoingPaymentEntries(o,month){
 const stored=o?.payments?.[month];
 const entries=Array.isArray(stored)?stored:stored?[stored]:[];
 return entries.filter(p=>!p.linkedExisting||liveCardTransactions().some(r=>r._id===p.existingTransactionId&&r.account===p.sourceId&&r.date===p.date&&Math.abs(Number(r.amount)+Number(p.amount))<.005));
}
function outgoingPaidAmount(o,month){
 return financeRoundMoney(outgoingPaymentEntries(o,month).reduce((sum,p)=>sum+Number(p.amount||0),0));
}
function outgoingRemaining(o,month){
 return Math.max(0,financeRoundMoney((Number(o.amountsByMonth?.[month]??o.amount??0)-outgoingPaidAmount(o,month))));
}
function outgoingOccurrencePaid(x){
 const o=outgoings.find(o=>o.id===x.outgoingId);
 return !!o && outgoingRemaining(o,x.month)<=0.005;
}
function outgoingPaymentSourceLabel(p){
 if(!p)return 'Unpaid';
 if(p.sourceId==='cash-source')return 'Monthly Planned Income';
 return accountName(p.sourceId);
}
function outgoingBudgetUsesMonthlyIncome(x){
 const o=outgoings.find(o=>o.id===x.outgoingId);
 return outgoingPaymentEntries(o,x.month).some(p=>p.sourceId==='cash-source');
}

function outgoingPaymentsForMonth(month=currentIncomeMonth()){
 const rows=[];
 outgoings.forEach(o=>{
  outgoingPaymentEntries(o,month).forEach(p=>rows.push({
   outgoingId:o.id,
   description:o.description,
   category:o.category,
   subcategory:o.subcategory,
   amount:Number(p.amount||0),
   sourceId:p.sourceId,
   date:p.date||`${month}-01`,
   month,
   paymentId:p.id,
   generatedTransactionId:p.generatedTransactionId||''
  }));
 });
 return rows.sort((a,b)=>String(a.date).localeCompare(String(b.date)));
}
function outgoingPaidFromMonthlyIncomeTotal(month=currentIncomeMonth()){
 return outgoingPaymentsForMonth(month)
  .filter(x=>x.sourceId==='cash-source')
  .reduce((s,x)=>s+Number(x.amount||0),0);
}

function outgoingPaidTotalForMonth(month){
 return allOutgoingOccurrences(36)
  .filter(x=>x.month===month)
  .reduce((s,x)=>s+outgoingPaidAmount(outgoings.find(o=>o.id===x.outgoingId),month),0);
}
function outgoingUnpaidTotalForMonth(month){
 return allOutgoingOccurrences(36)
  .filter(x=>x.month===month)
  .reduce((s,x)=>s+outgoingRemaining(outgoings.find(o=>o.id===x.outgoingId),month),0);
}

function outgoingOccurrences(o,horizon=120){
 const n=o.forever?Math.max(1,horizon):Math.max(1,Math.min(60,Number(o.months||1)));
 return Array.from({length:n},(_,i)=>{
  const month=monthAdd(o.startMonth,i);
  const payment=outgoingPaymentRecord(o.id,month);
  return {id:`${o.id}-${i+1}`,outgoingId:o.id,month,date:`${month}-${String(Math.min(o.smartRecurring?.dueDay||1,new Date(Number(month.slice(0,4)),Number(month.slice(5,7)),0).getDate())).padStart(2,'0')}`,description:o.description,amount:Number(o.amountsByMonth?.[month]??o.amount??0),category:o.category,subcategory:o.subcategory,method:o.method||'Cash',occurrence:i+1,total:o.forever?null:n,forever:!!o.forever,notes:o.notes||'',payment,paid:outgoingRemaining(o,month)<=0.005};
 });
}
function allOutgoingOccurrences(horizon=120){return outgoings.flatMap(o=>outgoingOccurrences(o,horizon))}
function currentPlanMonth(){return currentIncomeMonth()}
function outgoingForMonth(month){
 return outgoingPaidFromMonthlyIncomeTotal(month);
}
function outgoingThisMonthTotal(){const ym=currentPlanMonth();return outgoingForMonth(ym)}
function foreverOutgoingMonthlyTotal(){return outgoings.filter(o=>o.forever).reduce((a,o)=>a+Number(o.amount||0),0)}
function openOutgoing(o=null){
 const firstCat=Object.keys(categories)[0]||'Miscellaneous';
 const p=o||{description:'',amount:'',method:'Cash',category:firstCat,subcategory:(categories[firstCat]||[])[0]||'',startMonth:'2026-08',months:1,forever:false,notes:''};
 $('outgoingEditId').value=o?.id||'';$('outgoingModalTitle').textContent=o?'Edit Outgoing':'Add Outgoing';
 $('outgoingDesc').value=p.description||'';$('outgoingAmount').value=p.amount||'';$('outgoingMethod').value=p.method||'Cash';
 fillCategorySelect($('outgoingCategory'),false);$('outgoingCategory').value=p.category||firstCat;
 fillSubcategorySelect($('outgoingSubcategory'),$('outgoingCategory').value,p.subcategory||'');
 $('outgoingStart').value=p.startMonth||'2026-08';
 $('outgoingMonths').innerHTML=Array.from({length:60},(_,i)=>`<option value="${i+1}">${i+1} month${i?'s':''}</option>`).join('');
 $('outgoingMonths').value=String(p.months||1);
 $('outgoingForever').checked=!!p.forever;
 $('outgoingMonths').disabled=!!p.forever;
 $('outgoingNotes').value=p.notes||'';
 openModal('outgoingModal');
}

function outgoingPaymentSourceOptions(){
 return [
  ...accounts.map(a=>({
   id:a.id,
   label:`${a.bank} • ${a.name}${a.ending?` •${a.ending}`:''}${a.type==='card'?' (Credit Card)':' (Bank/Cash Account)'}`
  })),
  {id:'cash-source',label:'Monthly Planned Income / Cash Available'}
 ];
}
function openOutgoingPayment(outgoingId,month,paymentId=''){
 const o=outgoings.find(x=>x.id===outgoingId);if(!o)return;
 const existing=outgoingPaymentEntries(o,month).find(p=>p.id===paymentId);
 if(existing?.linkedExisting){alert('This payment is linked to an existing transaction. Edit that transaction on the Transactions page.');return;}
 const remaining=outgoingRemaining(o,month);
 if(!existing && remaining<=0.005)return;
 $('outgoingPaymentOutgoingId').value=outgoingId;
 $('outgoingPaymentMonth').value=month;
 $('outgoingPaymentEditId').value=existing?.id||'';
 $('outgoingPaymentLabel').value=o.description;
 $('outgoingPaymentMonthLabel').value=cardMonthLabel(month);
 $('outgoingPaymentAmount').value=Number(existing?.amount||remaining).toFixed(2);
 $('outgoingPaymentSource').innerHTML=outgoingPaymentSourceOptions().map(x=>`<option value="${x.id}">${x.label}</option>`).join('');
 $('outgoingPaymentSource').value=existing?.sourceId||'cash-source';
 $('outgoingPaymentDate').value=existing?.date||`${month}-01`;
 $('outgoingPaymentRemaining').textContent=`Scheduled ${money(o.amount)} • Paid ${money(outgoingPaidAmount(o,month))} • Remaining ${money(remaining)}${existing?' • Editing an existing payment':''}`;
 updateOutgoingPaymentPreview();
 openModal('outgoingPaymentModal');
}
function updateOutgoingPaymentPreview(){
 const sourceId=$('outgoingPaymentSource')?.value||'cash-source';
 const amount=Number($('outgoingPaymentAmount')?.value||0);
 const month=$('outgoingPaymentMonth')?.value||currentIncomeMonth();
 let text='';
 if(sourceId==='cash-source'){
  text=`Paid from Monthly Planned Income. ${money(amount)} remains part of ${cardMonthLabel(month)} Cash / Other Outgoings and is not deducted twice.`;
 }else{
  const a=account(sourceId);
  if(a?.type==='bank'){
   text=`Paid from ${accountName(sourceId)}. Estimated bank balance after payment: ${balanceMoney(adjustedBankBalance(a)-amount)}. This outgoing will no longer reduce Monthly Planned Income for ${cardMonthLabel(month)}.`;
  }else if(a?.type==='card'){
   const m=cardMetrics(a);
   text=`Paid using ${accountName(sourceId)}. Estimated available credit after payment: ${money(Math.max(0,m.available-amount))}. The card purchase will be added to that card's transactions.`;
  }else{
   text=`Paid from ${accountName(sourceId)}.`;
  }
 }
 $('outgoingPaymentPreview').textContent=text;
}
function refreshAfterOutgoingPayment(){
 const run=(name,fn)=>{try{fn();}catch(error){console.error(`Outgoing payment ${name} refresh failed`,error);}};
 // Refresh the page the user is looking at before unrelated views. An error
 // in a hidden view must not leave the paid status stale on screen.
 run('outgoings',renderOutgoings);
 run('income plan',renderIncomePlan);
 run('transactions',()=>{
  rebuildTransactions();
  ensureImportedTransactionPlannerRows(importedAccountId,importedFresh);
  ensureReleasedCyclePlannerRows();
  normalizeReleasedPaymentAliases();
  ensureMonthlyPlannerRows(currentIncomeMonth());
 });
 [renderDashboard,renderReports,renderAccounts,renderTransactions,renderPaymentPlanner,renderInstallments].forEach((fn,i)=>run(`view ${i+1}`,fn));
 if(document.getElementById('accountDetail')?.classList.contains('active') && currentAccountDetailId){
  run('account detail',()=>openAccount(currentAccountDetailId,accountDetailReturnPage));
 }
 if(typeof captureReviewState==='function')run('review state',captureReviewState);
}
function recordOutgoingPayment(outgoingId,month,amount,sourceId,date,editId=''){
 const o=outgoings.find(x=>x.id===outgoingId);if(!o)return false;
 o.payments=o.payments||{};
 const old=outgoingPaymentEntries(o,month).find(p=>p.id===editId);
 const allowed=outgoingRemaining(o,month)+Number(old?.amount||0);
 if(!Number.isFinite(amount)||amount<=0||amount>allowed+0.005){alert(`Enter an amount up to ${money(allowed)}.`);return false;}
 if(editId && !old){alert('This payment changed. Reopen it before editing.');return false;}
 if(old)undoOutgoingPayment(outgoingId,month,false,editId);

 const paymentId=`outpay-${outgoingId}-${month}-${Date.now()}`;
 const p={id:paymentId,amount:Number(amount),sourceId,date,month,recordedAt:new Date().toISOString()};
 o.payments[month]=[...outgoingPaymentEntries(o,month),p];
 addCashFlowLedgerEntry({
  type:'outgoing-payment',
  date,
  month,
  description:o.description,
  amount:Number(amount),
  sourceId,
  sourceName:sourceId==='cash-source'?'Monthly Planned Income':accountName(sourceId),
  targetId:o.id,
  targetName:o.description,
  deductFromIncome:sourceId==='cash-source',
  referenceId:`outgoing:${paymentId}`,
  referenceType:'outgoing-payment',
  createdAt:p.recordedAt
 });

 const src=sourceId==='cash-source'?null:account(sourceId);
 if(src?.type==='bank'){
  setTrackedBankBalance(src.id,adjustedBankBalance(src)-Number(amount));
 }else if(src?.type==='card'){
  const txId=`outgoing-${paymentId}`;
  const tx={
   _id:txId,
   account:src.id,
   date,
   posting:date,
   description:`Outgoing: ${o.description}`,
   amount:-Math.abs(Number(amount)),
   category:o.category,
   subcategory:o.subcategory,
   kind:'expense',
   currency:financeBaseCurrency(),
   original:null,
   manual:true,
   outgoingPaymentId:paymentId,
   outgoingId,
   outgoingMonth:month,
   notes:`Paid outgoing "${o.description}" from ${accountName(src.id)}`
  };
  manualTransactions.push(tx);
  p.generatedTransactionId=txId;
 }

 saveLocal();
 return true;
}
function undoOutgoingPayment(outgoingId,month,refresh=true,paymentId=''){
 const o=outgoings.find(x=>x.id===outgoingId);if(!o)return false;
 const entries=outgoingPaymentEntries(o,month);
 const p=entries.find(x=>x.id===paymentId)||(!paymentId&&entries.length===1?entries[0]:null);
 if(!p)return false;
 if(p.linkedExisting){
  o.smartUnlinked=[...new Set([...(o.smartUnlinked||[]),p.existingTransactionId])];
  const remaining=entries.filter(x=>x!==p);if(remaining.length)o.payments[month]=remaining;else delete o.payments[month];
  if(o.amountsByMonth)delete o.amountsByMonth[month];
  saveLocal();if(refresh)refreshAfterOutgoingPayment();return true;
 }
 reverseCashFlowLedgerByReference(`outgoing:${p.id}`);
 // Historic single payments used a month-level reference, even after a later
 // partial payment converted the month into a list.
 if((cashFlowLedger||[]).some(x=>x.referenceId===`outgoing:${outgoingId}:${month}` && x.status!=='reversed' && Math.abs(Number(x.amount||0)-Number(p.amount||0))<0.01 && x.sourceId===p.sourceId && x.date===p.date)){
  reverseCashFlowLedgerByReference(`outgoing:${outgoingId}:${month}`);
 }
 const src=p.sourceId==='cash-source'?null:account(p.sourceId);

 if(src?.type==='bank'){
  setTrackedBankBalance(src.id,adjustedBankBalance(src)+Number(p.amount||0));
 }
 if(p.generatedTransactionId){
  manualTransactions=manualTransactions.filter(t=>t._id!==p.generatedTransactionId);
  delete transactionActions[p.generatedTransactionId];
 }

 const survivors=entries.filter(x=>x!==p);
 if(survivors.length)o.payments[month]=survivors;else delete o.payments[month];
 saveLocal();
 if(refresh)refreshAfterOutgoingPayment();
 return true;
}

function renderOutgoings(){
 const grid=$('outgoingGrid'),body=$('outgoingScheduleBody'),k=$('outgoingKpis');if(!grid||!body||!k)return;
 const occ=allOutgoingOccurrences(24),current=outgoingThisMonthTotal(),foreverMonthly=foreverOutgoingMonthlyTotal();
 const activeMonth=currentIncomeMonth();
 const paidMonth=outgoingPaidTotalForMonth(activeMonth),unpaidMonth=outgoingUnpaidTotalForMonth(activeMonth);

 k.innerHTML=[
  kpiHTML('Planned Outgoings',String(outgoings.length),'One-time + recurring','blue'),
  kpiHTML(`${cardMonthLabel(activeMonth)} Cash Impact`,money(paidMonth),`${money(outgoingForMonth(activeMonth))} from Monthly Planned Income • ${money(Math.max(0,paidMonth-outgoingForMonth(activeMonth)))} from bank/card accounts`,'red'),
  kpiHTML('Paid This Month',money(paidMonth),`${money(unpaidMonth)} still unpaid`,'green'),
  kpiHTML('Forever Monthly',money(foreverMonthly),'Repeats every month until deleted','amber')
 ].join('');

 grid.innerHTML=outgoings.map(o=>{
  const thisPay=outgoingPaymentEntries(o,activeMonth);
  const remaining=outgoingRemaining(o,activeMonth);
  return `<div class="outgoingCard">
   <div class="meta">${o.method||'Cash'}</div>
   <div style="font-weight:900">${o.description}</div>
   <div class="outAmount">${money(o.amount)}</div>
   <span class="outgoingBadge">${o.forever?'Forever • Monthly':`${o.months} month${Number(o.months)===1?'':'s'}`}</span>
   <div class="outMeta" style="margin-top:8px">${o.category} → ${o.subcategory}<br>Starts ${o.startMonth}${o.forever?'<br>Continues until you edit or delete it':''}</div>
   ${thisPay.length?`<div class="meta green" style="margin-top:8px"><b>${cardMonthLabel(activeMonth)} ${remaining>0.005?'partially paid':'paid'}</b> • ${money(outgoingPaidAmount(o,activeMonth))} paid • ${money(remaining)} remaining</div>`:''}
   <div class="outActions">
    <button class="btn small" data-edit-outgoing="${o.id}">Edit</button>
    <button type="button" class="btn small danger" data-del-outgoing="${o.id}">Delete</button>
   </div>
  </div>`;
 }).join('')||'<div class="panel"><div class="meta">No cash or recurring outgoings yet.</div></div>';

 body.innerHTML=occ.slice().sort((a,b)=>a.month.localeCompare(b.month)).map(x=>{
  const o=outgoings.find(o=>o.id===x.outgoingId);
  const payments=outgoingPaymentEntries(o,x.month);
  const remaining=outgoingRemaining(o,x.month);
  return `<tr>
   <td>${x.month}</td>
   <td><b>${x.description}</b><div class="meta">${x.method}</div></td>
   <td>${x.category}</td>
   <td>${x.subcategory}</td>
   <td class="red">${money(x.amount)}</td>
   <td>${x.forever?'Monthly • Forever':`#${x.occurrence} of #${x.total}`}</td>
   <td><span class="badge ${remaining<=0.005?'active':'pending'}">${remaining<=0.005?'Paid':payments.length?'Partially paid':'Unpaid'}</span><div class="meta">${payments.map(p=>`${money(p.amount)} • ${outgoingPaymentSourceLabel(p)} • ${paymentFormatDate(p.date)}`).join('<br>')}${remaining>0.005?`<br>${money(remaining)} remaining`:''}</div></td>
   <td>${payments.map(p=>`<div style="margin-bottom:7px"><span class="meta">${money(p.amount)} • ${outgoingPaymentSourceLabel(p)}</span><br><button class="btn small" data-edit-outgoing-pay="${x.outgoingId}" data-pay-month="${x.month}" data-payment-id="${p.id}" aria-label="Edit ${money(p.amount)} payment">Edit</button> <button class="btn small" data-undo-outgoing-pay="${x.outgoingId}" data-pay-month="${x.month}" data-payment-id="${p.id}" aria-label="Undo ${money(p.amount)} payment">Undo</button></div>`).join('')}
    ${remaining>0.005?`<button class="btn small primary" data-pay-outgoing="${x.outgoingId}" data-pay-month="${x.month}">Pay remaining ${money(remaining)}</button>`:''}
   </td>
  </tr>`;
 }).join('')||'<tr><td colspan="8">No scheduled outgoings.</td></tr>';

 document.querySelectorAll('[data-edit-outgoing]').forEach(b=>b.addEventListener('click',()=>openOutgoing(outgoings.find(x=>x.id===b.dataset.editOutgoing))));
 document.querySelectorAll('[data-del-outgoing]').forEach(b=>b.addEventListener('click',()=>{
  const o=outgoings.find(x=>x.id===b.dataset.delOutgoing);
  if(o&&confirm(`Delete "${o.description}" and its whole schedule? Existing payment history for this outgoing will also be removed.`)){
   // Reverse paid source effects before deleting the schedule.
   Object.keys(o.payments||{}).forEach(month=>outgoingPaymentEntries(o,month).slice().forEach(p=>undoOutgoingPayment(o.id,month,false,p.id)));
   if(typeof recordImmediateDelete==='function')recordImmediateDelete('outgoings',o.id,'outgoing-delete');
   outgoings=outgoings.filter(x=>x.id!==o.id);
   saveLocal();refreshAfterOutgoingPayment();renderImportPage();
  }
 }));
 document.querySelectorAll('[data-pay-outgoing]').forEach(b=>b.addEventListener('click',()=>openOutgoingPayment(b.dataset.payOutgoing,b.dataset.payMonth)));
 document.querySelectorAll('[data-edit-outgoing-pay]').forEach(b=>b.addEventListener('click',()=>openOutgoingPayment(b.dataset.editOutgoingPay,b.dataset.payMonth,b.dataset.paymentId)));
 document.querySelectorAll('[data-undo-outgoing-pay]').forEach(b=>b.addEventListener('click',()=>{
  const o=outgoings.find(x=>x.id===b.dataset.undoOutgoingPay);
  if(o&&confirm(`Undo ${cardMonthLabel(b.dataset.payMonth)} payment for "${o.description}"?`)){
   undoOutgoingPayment(o.id,b.dataset.payMonth,true,b.dataset.paymentId);
  }
 }));
}
function dedupeDashboardErrorAlerts(){
 const seen=new Set();
 document.querySelectorAll('#reviewAlerts .alert, #reviewAlerts .reviewAlert, [data-dashboard-error]').forEach(el=>{
  const key=(el.textContent||'').trim();
  if(key&&seen.has(key))el.remove();
  else if(key)seen.add(key);
 });
}

// V194 FEATURE UPGRADE — dashboard balances, early settlement, statement format library,
// personal gold assets and data-driven custom credit cards.
const BUILTIN_STATEMENT_TEMPLATES=[
 {id:'fmt-snb-current',name:'SNB Current Account',accountId:'',fileType:'PDF',parser:'snb-current-pdf',createdAt:'2026-10-08T00:00:00+03:00',newUntil:'2026-12-08T00:00:00+03:00',mapping:'Date · Description · Transaction Type · Credit / Debit · Balance (SAR)',builtIn:true,active:true},
 {id:'fmt-ar-current',name:'Al Rajhi Current Account',accountId:'',fileType:'PDF / Excel',mapping:'Built-in parser',builtIn:true,active:true},
 {id:'fmt-ar-infinite',name:'Al Rajhi Visa Infinite',accountId:'',fileType:'PDF / Excel',mapping:'Built-in parser',builtIn:true,active:true},
 {id:'fmt-ar-platinum',name:'Al Rajhi Visa Platinum',accountId:'',fileType:'PDF / Excel',mapping:'Built-in parser',builtIn:true,active:true},
 {id:'fmt-sab-cashback',name:'SAB Cashback',accountId:'',fileType:'PDF / Excel',mapping:'Built-in parser',builtIn:true,active:true}
];
function sanitizeBuiltinStatementTemplates(formats){
 const legacy={'fmt-ar-current':'fmt-ar-current','fmt-ar-0955':'fmt-ar-infinite','fmt-ar-5867':'fmt-ar-platinum','fmt-sab-440880':'fmt-sab-cashback'};
 const result=new Map();
 (Array.isArray(formats)?formats:BUILTIN_STATEMENT_TEMPLATES).forEach(f=>{
  const generic=BUILTIN_STATEMENT_TEMPLATES.find(t=>t.id===(legacy[f.id]||f.id));
  const safe=generic?{...f,id:generic.id,name:generic.name,accountId:'',builtIn:!f.mappingConfig,...(generic.createdAt?{createdAt:generic.createdAt,newUntil:generic.newUntil}:{})}:f;
  result.set(safe.id,safe);
 });
 if(!result.has('fmt-snb-current'))result.set('fmt-snb-current',{...BUILTIN_STATEMENT_TEMPLATES.find(f=>f.id==='fmt-snb-current')});
 return [...result.values()];
}
let statementFormats=sanitizeBuiltinStatementTemplates(JSON.parse(localStorage.getItem('pf_statement_formats')||'null'));
let goldAssets=JSON.parse(localStorage.getItem('pf_gold_assets')||'[]'); if(!Array.isArray(goldAssets))goldAssets=[];
let goldZakatHistory=JSON.parse(localStorage.getItem('pf_gold_zakat_history')||'[]'); if(!Array.isArray(goldZakatHistory))goldZakatHistory=[];
let goldSaleHistory=JSON.parse(localStorage.getItem('pf_gold_sale_history')||'[]'); if(!Array.isArray(goldSaleHistory))goldSaleHistory=[];
let goldMarket=JSON.parse(localStorage.getItem('pf_gold_market')||'null')||{price24k:0,updatedAt:'',source:'Gold-API',manual:false};
function saveV194Data(){
 localStorage.setItem('pf_statement_formats',JSON.stringify(statementFormats));
 localStorage.setItem('pf_gold_assets',JSON.stringify(goldAssets));
 localStorage.setItem('pf_gold_zakat_history',JSON.stringify(goldZakatHistory));
 localStorage.setItem('pf_gold_sale_history',JSON.stringify(goldSaleHistory));
 localStorage.setItem('pf_gold_market',JSON.stringify(goldMarket));
 localStorage.setItem('pf_custom_credit_cards',JSON.stringify(customCreditCards));
 if(typeof scheduleCloudAutoSave==='function')scheduleCloudAutoSave();
}
function remainingMonthlyCashFlow(){return remainingIncomeAvailable();}
function completeInstallmentEarly(id){
 const p=installments.find(x=>x.id===id); if(!p)return;
 const c=planCalc(p),a=account(p.cardId); const defaultAmt=Math.max(0,Number(c.remaining||0));
 const raw=prompt(`EARLY INSTALLMENT SETTLEMENT\n\n${a?.bank||''} •${a?.ending||''}\n${p.description}\nRemaining principal: ${money(defaultAmt)}\n\nEnter final settlement amount (${financeBaseCurrency()}):`,defaultAmt.toFixed(2)); if(raw===null)return;
 const amt=Number(raw); if(!Number.isFinite(amt)||amt<0){alert('Enter a valid settlement amount.');return;}
 const sources=[{id:'cash-source',name:'Monthly Planned Income'},...accounts.filter(x=>x.type==='bank').map(x=>({id:x.id,name:accountName(x.id)}))];
 const choice=prompt('Paid from:\n'+sources.map((x,i)=>`${i+1}. ${x.name}`).join('\n'),'1'); if(choice===null)return;
 const src=sources[Math.max(0,Math.min(sources.length-1,Number(choice||1)-1))];
 if(!confirm(`Complete this installment early?\n\nSettlement: ${money(amt)}\nPaid from: ${src.name}\n\nFuture installment commitments will stop and history will be retained.`))return;
 p.completedConfirmed=true;p.completedAt=new Date().toISOString().slice(0,10);p.completionType='early-settlement';p.earlySettlementAmount=amt;p.earlySettlementSourceId=src.id;p.earlySettlementSourceName=src.name;
 if(amt>0){
  cashFlowLedger.push({id:`cfl-gold-${Date.now()}`,type:'installment-early-settlement',date:p.completedAt,month:currentIncomeMonth(),amount:amt,direction:'out',description:`Early installment settlement • ${a?.bank||''} •${a?.ending||''} • ${p.description}`,sourceId:src.id,targetId:p.cardId,status:'active'});
  if(src.id!=='cash-source'){const ba=account(src.id);if(ba?.type==='bank')setTrackedBankBalance(ba.id,adjustedBankBalance(ba)-amt);}
 }
 localStorage.setItem('pf_installments',JSON.stringify(installments));localStorage.setItem('pf_cash_flow_ledger',JSON.stringify(cashFlowLedger));saveLocal();
 renderInstallments();renderDashboard();renderPaymentPlanner();renderIncomePlan();renderAccounts();
}
function renderStatementFormats(){
 const b=$('statementFormatsBody');if(!b)return;
 b.innerHTML=statementFormats.map(f=>`<tr><td><b>${escapeHtml(f.name)}</b></td><td>${escapeHtml(accountName(f.accountId)||f.accountId||'Any')}</td><td>${escapeHtml(f.fileType||'')}</td><td>${escapeHtml(f.mapping||'')}</td><td><span class="badge ${f.active!==false?'active':''}">${f.active!==false?'Active':'Inactive'}</span></td><td>${f.builtIn?'<span class="meta">Built-in</span>':`<button class="btn small danger" data-delete-format="${f.id}">Delete</button>`}</td></tr>`).join('');
 document.querySelectorAll('[data-delete-format]').forEach(x=>x.onclick=()=>{statementFormats=statementFormats.filter(f=>f.id!==x.dataset.deleteFormat);saveV194Data();renderStatementFormats();});
}
function addStatementFormat(){
 const name=prompt('Statement format name:');if(!name)return;const acct=prompt('Account/Card ID (leave blank for any account):','')||'';const type=prompt('File type (PDF / XLSX / CSV):','XLSX / CSV')||'XLSX / CSV';const mapping=prompt('Mapping description (example: Date=A, Description=B, Amount=E):','Date / Description / Amount')||'';
 statementFormats.push({id:'fmt-'+Date.now(),name,accountId:acct,fileType:type,mapping,active:true,builtIn:false});saveV194Data();renderStatementFormats();
}
function exportStatementFormats(){const blob=new Blob([JSON.stringify({type:'personal-finance-statement-formats',version:1,formats:statementFormats},null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='statement-formats.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),500);}
function importStatementFormatsFile(file){const r=new FileReader();r.onload=()=>{try{const j=JSON.parse(r.result);const arr=Array.isArray(j)?j:j.formats;if(!Array.isArray(arr))throw Error('No formats found');arr.forEach(f=>{if(!f.id)f.id='fmt-'+Date.now()+'-'+Math.random().toString(36).slice(2,6);const i=statementFormats.findIndex(x=>x.id===f.id);if(i>=0)statementFormats[i]=f;else statementFormats.push(f)});saveV194Data();renderStatementFormats();alert(`${arr.length} statement format(s) imported.`)}catch(e){alert('Could not import format file: '+e.message)}};r.readAsText(file);}
function hijriParts(date){const parts=new Intl.DateTimeFormat('en-u-ca-islamic-umalqura',{day:'numeric',month:'numeric',year:'numeric'}).formatToParts(date);const o={};parts.forEach(p=>{if(['day','month','year'].includes(p.type))o[p.type]=Number(p.value)});return o;}
function nextHijriAnniversary(purchaseDate,lastPaidDate=''){
 const base=new Date((lastPaidDate||purchaseDate)+'T12:00:00');const hp=hijriParts(base);const targetY=hp.year+1;let d=new Date(base);d.setDate(d.getDate()+340);
 for(let i=0;i<40;i++){const h=hijriParts(d);if(h.year===targetY&&h.month===hp.month&&h.day===hp.day)return d.toISOString().slice(0,10);d.setDate(d.getDate()+1)}
 d=new Date(base);d.setDate(d.getDate()+354);return d.toISOString().slice(0,10);
}
function goldPricePerGram(purity){const k=Number(String(purity||'24').replace(/[^0-9.]/g,''))||24;return Number(goldMarket.price24k||0)*(k/24);}
function normalizedGoldAssetName(v){return String(v||'').trim().replace(/\s+/g,' ').toLocaleLowerCase();}
function goldExactDuplicateKey(a){return [normalizedGoldAssetName(a?.name),String(a?.goldType||'Gold').toLocaleLowerCase(),String(a?.purity||'24K').toLocaleUpperCase(),Number(a?.weight||0).toFixed(3),Number(a?.purchasePrice||0).toFixed(2)].join('|');}
function cleanupExactGoldDuplicatesV227(){
 if(localStorage.getItem('pf_gold_duplicate_cleanup_v227')==='1')return 0;
 const historyIds=new Set([...(goldSaleHistory||[]).map(x=>x.assetId),...(goldZakatHistory||[]).map(x=>x.assetId)]);
 const groups=new Map();
 (goldAssets||[]).forEach((a,i)=>{const k=goldExactDuplicateKey(a);if(!groups.has(k))groups.set(k,[]);groups.get(k).push({a,i});});
 const remove=new Set(),recovered=[];
 groups.forEach(items=>{
  if(items.length<2||items.some(x=>historyIds.has(x.a.id)))return;
  items.sort((x,y)=>String(y.a.createdAt||'').localeCompare(String(x.a.createdAt||''))||y.i-x.i);
  items.slice(1).forEach(x=>{remove.add(x.a.id);recovered.push(x.a);});
 });
 if(recovered.length){
  localStorage.setItem('pf_gold_duplicate_recovery_v227',JSON.stringify({createdAt:new Date().toISOString(),removed:recovered}));
  goldAssets=goldAssets.filter(a=>!remove.has(a.id));
  saveV194Data();
 }
 localStorage.setItem('pf_gold_duplicate_cleanup_v227','1');
 return recovered.length;
}
cleanupExactGoldDuplicatesV227();
function activeGoldWeight(a){return Math.max(0,Number(a.weight||0)-goldSaleHistory.filter(s=>s.assetId===a.id).reduce((z,x)=>z+Number(x.weight||0),0));}
function goldAssetValue(a){return activeGoldWeight(a)*goldPricePerGram(a.purity);}
function goldLastZakat(a){return goldZakatHistory.filter(z=>z.assetId===a.id).sort((x,y)=>String(y.paidDate).localeCompare(String(x.paidDate)))[0]||null;}
function goldNextDue(a){const last=goldLastZakat(a);return nextHijriAnniversary(a.purchaseDate,last?.paidDate||'');}
function goldPureWeight(a){const karat=Number(String(a.purity||'24').replace(/[^0-9.]/g,''));return activeGoldWeight(a)*(Number.isFinite(karat)&&karat>0&&karat<=24?karat:24)/24;}
function goldNisabReached(){return goldAssets.reduce((sum,a)=>sum+goldPureWeight(a),0)+1e-9>=85;}
function goldZakatDue(a){return goldNisabReached()&&activeGoldWeight(a)>0.0001&&new Date(goldNextDue(a)+'T00:00:00')<=new Date(new Date().toISOString().slice(0,10)+'T23:59:59');}
function renderGoldAssets(){
 const active=goldAssets.filter(a=>activeGoldWeight(a)>0.0001),totalWeight=active.reduce((z,a)=>z+activeGoldWeight(a),0),value=active.reduce((z,a)=>z+goldAssetValue(a),0),due=active.filter(goldZakatDue).reduce((z,a)=>z+goldAssetValue(a)*.025,0);
 if($('goldKpis'))$('goldKpis').innerHTML=[kpiHTML('Total Gold Weight',`${MONEY.format(totalWeight)} g`,'Active physical gold only'),kpiHTML('Current Market Value',money(value),'Spot-value estimate','green'),kpiHTML('Zakat Due Now',money(due),`${active.filter(goldZakatDue).length} asset(s) due`,due>0?'amber':'green'),kpiHTML('Active Assets',String(active.length),'Each purchase has a unique Asset ID')].join('');
 if($('goldPriceGrid'))$('goldPriceGrid').innerHTML=['24','22','21','18'].map(k=>kpiHTML(`${k}K / gram`,money(goldPricePerGram(k)),k==='24'?'Live base price':'Derived by purity')).join('');
 if($('goldPriceMeta'))$('goldPriceMeta').textContent=`${goldMarket.manual?'Manual override':'Live spot reference'} • ${goldMarket.updatedAt?new Date(goldMarket.updatedAt).toLocaleString():'Not refreshed yet'} • Source: ${goldMarket.source||'Gold-API'}`;
 const b=$('goldAssetsBody');if(b)b.innerHTML=active.length?active.map(a=>{const w=activeGoldWeight(a),v=goldAssetValue(a),cost=Number(a.purchasePrice||0)*(w/Math.max(.0001,Number(a.weight||0))),gain=v-cost,dueDate=goldNextDue(a),dueNow=goldZakatDue(a),zak=goldNisabReached()?v*.025:0;return `<tr><td><b>${escapeHtml(a.name)}</b><div class="meta">${a.id}</div></td><td>${escapeHtml(a.goldType||'Gold')} • ${escapeHtml(a.purity||'24K')}</td><td><b>${MONEY.format(w)} g</b></td><td>${a.purchaseDate}</td><td>${money(cost)}</td><td><b>${money(v)}</b></td><td class="${gain>=0?'green':'red'}">${money(gain)}</td><td>${goldNisabReached()?dueDate:'Below gold Nisab'}<div class="meta">${!goldNisabReached()?'85 g pure-gold equivalent required':new Intl.DateTimeFormat('en-u-ca-islamic-umalqura',{day:'numeric',month:'short',year:'numeric'}).format(new Date(dueDate+'T12:00:00'))}</div></td><td class="${dueNow?'amber':''}"><b>${money(zak)}</b><div class="meta">${!goldNisabReached()?'Below gold Nisab':dueNow?'DUE':'Not due'}</div></td><td><div style="display:flex;gap:5px;flex-wrap:wrap"><button class="btn small" data-edit-gold="${a.id}">Edit</button><button class="btn small" data-sell-gold="${a.id}">Sell</button>${dueNow?`<button class="btn small primary" data-pay-zakat="${a.id}">Pay Zakat</button>`:''}<button class="btn small danger" data-delete-gold="${a.id}">Delete</button></div></td></tr>`}).join(''):'<tr><td colspan="10">No active gold assets yet.</td></tr>';
 const zh=$('goldZakatHistoryBody');if(zh)zh.innerHTML=goldZakatHistory.length?goldZakatHistory.slice().reverse().map(z=>`<tr><td>${escapeHtml(z.assetName)}<div class="meta">${z.assetId}</div></td><td>${escapeHtml(z.hijriCycle||'')}</td><td>${MONEY.format(z.weight)} g</td><td>${money(z.valueUsed)}</td><td><b>${money(z.amount)}</b></td><td>${z.paidDate}</td><td>${escapeHtml(z.sourceName||'')}</td><td><div style="display:flex;gap:5px;flex-wrap:wrap"><button class="btn small" data-edit-zakat="${z.id}">Edit</button><button class="btn small danger" data-delete-zakat="${z.id}">Delete</button></div></td></tr>`).join(''):'<tr><td colspan="8">No Zakat payments recorded yet.</td></tr>';
 const sh=$('goldSaleHistoryBody');if(sh)sh.innerHTML=goldSaleHistory.length?goldSaleHistory.slice().reverse().map(x=>`<tr><td>${escapeHtml(x.assetName)}<div class="meta">${x.assetId}</div></td><td>${x.date}</td><td>${MONEY.format(x.weight)} g</td><td>${money(x.proceeds)}</td><td>${escapeHtml(x.receivedToName||'Monthly Cash')}</td><td class="${x.gainLoss>=0?'green':'red'}">${money(x.gainLoss)}</td></tr>`).join(''):'<tr><td colspan="6">No gold sales recorded yet.</td></tr>';
 document.querySelectorAll('[data-edit-gold]').forEach(x=>x.onclick=()=>editGoldAsset(x.dataset.editGold));document.querySelectorAll('[data-sell-gold]').forEach(x=>x.onclick=()=>sellGoldAsset(x.dataset.sellGold));document.querySelectorAll('[data-delete-gold]').forEach(x=>x.onclick=()=>deleteGoldAsset(x.dataset.deleteGold));document.querySelectorAll('[data-pay-zakat]').forEach(x=>x.onclick=()=>payGoldZakat(x.dataset.payZakat));document.querySelectorAll('[data-edit-zakat]').forEach(x=>x.onclick=()=>editGoldZakatPayment(x.dataset.editZakat));document.querySelectorAll('[data-delete-zakat]').forEach(x=>x.onclick=()=>deleteGoldZakatPayment(x.dataset.deleteZakat));
}
function addGoldAsset(){const name=prompt('Asset name (example: Gold Bar 1):');if(!name)return;const type=prompt('Gold type (Bar / Coin / Jewelry / Other):','Bar')||'Gold';const purity=prompt('Purity (24K / 22K / 21K / 18K):','24K')||'24K';const w=Number(prompt('Weight in grams:',''));if(!Number.isFinite(w)||w<=0)return alert('Invalid weight.');const price=Number(prompt('Total bought price (SAR):',''));if(!Number.isFinite(price)||price<0)return alert('Invalid purchase price.');const date=prompt('Bought date (YYYY-MM-DD):',new Date().toISOString().slice(0,10));if(!date)return;const seq=String((Math.max(0,...goldAssets.map(a=>Number(String(a.id||'').replace(/\D/g,''))||0))+1)).padStart(4,'0');goldAssets.push({id:`GLD-${seq}`,name,goldType:type,purity,weight:w,purchasePrice:price,purchaseDate:date,notes:'',createdAt:new Date().toISOString()});saveV194Data();renderGoldAssets();renderDashboard();}
function editGoldAsset(id){const a=goldAssets.find(x=>x.id===id);if(!a)return;const name=prompt('Asset name:',a.name);if(name===null)return;const w=Number(prompt('Original weight (g):',a.weight));if(!Number.isFinite(w)||w<=0)return;const price=Number(prompt('Bought price (SAR):',a.purchasePrice));if(!Number.isFinite(price)||price<0)return;a.name=name||a.name;a.weight=w;a.purchasePrice=price;saveV194Data();renderGoldAssets();}
function deleteGoldAsset(id){
 const a=goldAssets.find(x=>x.id===id);if(!a)return;
 const sales=goldSaleHistory.filter(x=>x.assetId===id),zakat=goldZakatHistory.filter(x=>x.assetId===id);
 if(sales.length||zakat.length){alert(`This asset has ${sales.length} sale record(s) and ${zakat.length} Zakat payment(s). Undo those linked records before deleting the asset so bank balances and history remain correct.`);return;}
 if(!confirm(`Delete this gold asset?\n\n${a.name} • ${a.id}\n${Number(a.weight||0).toFixed(3)} g • ${money(a.purchasePrice)}\n\nThis removes it from totals and all synced devices.`))return;
 goldAssets=goldAssets.filter(x=>x.id!==id);
 saveV194Data();
 if(typeof recordImmediateDelete==='function')recordImmediateDelete('personal_assets_gold',a._cloudRecordId||a.id,'gold-asset-delete');
 renderGoldAssets();renderDashboard();
 if(typeof renderFinancialPosition==='function')renderFinancialPosition();
}
function sellGoldAsset(id){const a=goldAssets.find(x=>x.id===id);if(!a)return;const avail=activeGoldWeight(a);const w=Number(prompt(`Weight to sell (g) — available ${avail.toFixed(3)} g:`,avail.toFixed(3)));if(!Number.isFinite(w)||w<=0||w>avail+.0001)return alert('Invalid sale weight.');const proceeds=Number(prompt('Total sale proceeds (${financeBaseCurrency()}):',''));if(!Number.isFinite(proceeds)||proceeds<0)return;const date=prompt('Sale date (YYYY-MM-DD):',new Date().toISOString().slice(0,10));if(!date)return;const sources=[{id:'cash-source',name:'Monthly Cash Flow'},...accounts.filter(x=>x.type==='bank').map(x=>({id:x.id,name:accountName(x.id)}))];const ch=Number(prompt('Receive proceeds to:\n'+sources.map((x,i)=>`${i+1}. ${x.name}`).join('\n'),'1'))||1;const src=sources[Math.max(0,Math.min(sources.length-1,ch-1))];const allocatedCost=Number(a.purchasePrice||0)*(w/Number(a.weight||1));const gain=proceeds-allocatedCost;goldSaleHistory.push({id:'GSALE-'+Date.now(),assetId:a.id,assetName:a.name,date,weight:w,proceeds,receivedToId:src.id,receivedToName:src.name,gainLoss:gain});incomePlan.extraIncomeHistory=incomePlan.extraIncomeHistory||[];incomePlan.extraIncomeHistory.push({id:'gold-sale-'+Date.now(),date,month:date.slice(0,7),amount:proceeds,note:`Gold sale • ${a.name} • ${w} g`});if(src.id!=='cash-source'){const ba=account(src.id);if(ba?.type==='bank')setTrackedBankBalance(ba.id,adjustedBankBalance(ba)+proceeds);}localStorage.setItem('pf_income_plan',JSON.stringify(incomePlan));saveV194Data();saveLocal();renderGoldAssets();renderIncomePlan();renderDashboard();renderAccounts();}
