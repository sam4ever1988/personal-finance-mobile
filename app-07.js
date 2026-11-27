var recordPendingDeletes=(()=>{try{const x=JSON.parse(localStorage.getItem('pf_record_delete_queue')||'[]');return Array.isArray(x)?x:[]}catch(_){return []}})();
function saveRecordDeleteQueue(){localStorage.setItem('pf_record_delete_queue',JSON.stringify(recordPendingDeletes))}
function queueRecordDelete(section,recordId){
 if(window.financeSectionPermission&&window.financeSectionPermission(section)!=='edit')return;
 const key=String(section)+'|'+String(recordId);
 recordPendingDeletes=recordPendingDeletes.filter(x=>String(x.section)+'|'+String(x.record_id)!==key);
 recordPendingDeletes.push({section,record_id:String(recordId),queuedAt:new Date().toISOString()});
 saveRecordDeleteQueue();setCloudMeta({pending:true});
}

function applyRecordSyncRows(rows,options={}){
 if(!Array.isArray(rows))return false;
 rows=JSON.parse(JSON.stringify(rows));
 recordSyncApplying=true;
 try{
  if(typeof alignInvestmentHoldingIdsWithCloud==='function')alignInvestmentHoldingIdsWithCloud(rows);
  const active=rows.filter(r=>!r.deleted_at);
  const singleton=(section,fallback)=>{
   const r=active.find(x=>x.section===section&&x.record_id===RECORD_SYNC_SINGLETON);
   return r?r.data:fallback;
  };
  const list=section=>active.filter(x=>x.section===section).map(x=>x.data);

  const cloudFinanceSettings=singleton('finance_settings',financeSettings);
  if(!financeSettingsDirty||options.authoritative){financeSettings=cloudFinanceSettings||financeSettings;if(!Array.isArray(financeSettings.loans))financeSettings.loans=[];if(!financeSettings.cardCycles||typeof financeSettings.cardCycles!=='object')financeSettings.cardCycles={};Object.entries(DEFAULT_CARD_CYCLE_SETTINGS).forEach(([id,cfg])=>{if(!financeSettings.cardCycles[id])financeSettings.cardCycles[id]={...cfg};});}
  categories=singleton('categories',categories);
  merchantRules=singleton('merchant_rules',merchantRules);
  txOverrides=singleton('tx_overrides',txOverrides);
  incomePlan=singleton('income_plan',incomePlan);
  duplicateDecisions=singleton('duplicate_decisions',duplicateDecisions);
  statementRule=singleton('statement_rule',statementRule);
  transactionActions=singleton('transaction_actions',transactionActions);
  bankBalanceOverrides=singleton('bank_balance_overrides',bankBalanceOverrides);
  customBanks=singleton('custom_banks',Array.isArray(customBanks)?customBanks:[]);if(!Array.isArray(customBanks))customBanks=[];
  customCreditCards=singleton('custom_credit_cards',Array.isArray(customCreditCards)?customCreditCards:[]);if(!Array.isArray(customCreditCards))customCreditCards=[];
  if(typeof syncCustomAccountsIntoAccounts==='function')syncCustomAccountsIntoAccounts();

  const resetIds=singleton('reset_card_ids',[...resetCardIds]);
  resetCardIds=new Set(Array.isArray(resetIds)?resetIds:[]);
  cardResetHistory=singleton('card_reset_history',cardResetHistory);
  const deletedIds=singleton('deleted_installment_ids',[...deletedInstallmentIds]);
  deletedInstallmentIds=new Set(Array.isArray(deletedIds)?deletedIds:[]);

  manualTransactions=list('manual_transactions');
  importedTransactions=list('imported_transactions');
  importHistory=list('import_history');
  cashFlowLedger=list('cash_flow_ledger');
  outgoings=list('outgoings');
  installments=list('installments').filter(p=>!deletedInstallmentIds.has(p.id));
  cardPaymentPlan=list('card_payment_plan');
  if(typeof rentalBookings!=='undefined')rentalBookings=list('rental_bookings');
  if(typeof rentalExpenses!=='undefined')rentalExpenses=list('rental_expenses');
  if(typeof rentalBlocks!=='undefined')rentalBlocks=active.filter(r=>r.section==='rental_blocks'&&String(r.record_id).startsWith('rental-block:')).map(r=>r.data);
  if(typeof rentalUnits!=='undefined'){const units=list('rental_units');if(units.length)rentalUnits=units}
  if(typeof goldAssets!=='undefined')goldAssets=list('personal_assets_gold');
  if(typeof goldZakatHistory!=='undefined')goldZakatHistory=list('personal_assets_zakat');
  if(typeof goldSaleHistory!=='undefined')goldSaleHistory=list('personal_assets_sales');
  if(typeof goldMarket!=='undefined')goldMarket=singleton('personal_assets_market',goldMarket);
  if(typeof invHoldings!=='undefined'){
   invHoldings=list('investments_holdings');localStorage.setItem('pf_investments_holdings',JSON.stringify(invHoldings));
  }
  if(typeof invTrades!=='undefined'){
   invTrades=active.filter(r=>r.section==='investments_trades').map(r=>({...r.data,_cloudRecordId:r.data?._cloudRecordId??String(r.record_id)}));localStorage.setItem('pf_investments_trades',JSON.stringify(invTrades));
   if(typeof invEnsureLedgerV296==='function')invEnsureLedgerV296();
  }
  if(!options.authoritative){
  purgeLegacyAr0955StatementRows();
  purgeLegacySeedPaymentPlans();

  purgeLegacyAr5867SeedRows();
  purgeLegacySabAnchorRows();
  normalizeCardPaymentPlan();
  rebuildTransactions();
  normalizeBalanceOffers();
  ensurePartialPaymentFields();
  ensureLedgerBackedPlannerRows();
  rebuildAllPlannerPaymentsFromLedger();
  }else{
   // Verify canonical rows before any legacy cleanup or planner reconstruction
   // can alter their counts. A cloud load never publishes cleanup.
   rebuildTransactions();
  }

  persistRecoveredState();
  financeDB.save();
  rows.forEach(r=>noteCloudUpdatedAt(r.updated_at));
  return true;
 }finally{
  recordSyncApplying=false;
 }
}

// Read every page before callers replace local state or reconcile uploads.
async function recordFetchPages(since=null){
 if(!cloudClient)return [];
 const {data:{session}}=await cloudClient.auth.getSession();
 if(!session||session.user.id!==window.financeActiveUserId)return [];
 const workspace=window.financeWorkspaceUserId||session.user.id;
 for(let attempt=0;attempt<3;attempt++){
  const rows=[],keys=new Set();let total=null,changed=false;
  for(let offset=0;;){
   let query=cloudClient.from(RECORD_SYNC_TABLE)
    .select('section,record_id,data,updated_at,deleted_at',{count:'exact'})
    .eq('user_id',workspace);
   if(since!==null)query=query.gt('updated_at',since);
   const {data,error,count}=await query.order('section',{ascending:true})
    .order('record_id',{ascending:true}).range(offset,offset+499);
   if(error)throw error;
   if(window.financeActiveUserId!==session.user.id||(window.financeWorkspaceUserId||session.user.id)!==workspace)throw new Error('Workspace changed during cloud load.');
   if(!Number.isInteger(count)||count<0)throw new Error('Cloud record count could not be verified.');
   if(total===null)total=count;
   if(total!==count){changed=true;break;}
   const page=data||[];
   for(const row of page){const key=JSON.stringify([row.section,row.record_id]);if(keys.has(key)){changed=true;break;}keys.add(key);rows.push(row);}
   if(changed)break;
   offset+=page.length;
   if(offset===total)return rows;
   if(!page.length||offset>total)throw new Error('Incomplete cloud response. Local data was not replaced.');
  }
 }
 throw new Error('Cloud records changed during loading. Please retry.');
}
async function recordFetchAll(){return recordFetchPages();}

async function recordFetchLatestUpdatedAt(){
 if(!cloudClient)return 0;
 const {data:{session}}=await cloudClient.auth.getSession();
 if(!session||session.user.id!==window.financeActiveUserId)return 0;
 const {data,error}=await cloudClient.from(RECORD_SYNC_TABLE)
  .select('updated_at')
  .eq('user_id',window.financeWorkspaceUserId||session.user.id)
  .order('updated_at',{ascending:false})
  .limit(1);
 if(error)throw error;
 const t=new Date(data?.[0]?.updated_at||0).getTime();
 return Number.isFinite(t)?t:0;
}
async function recordFetchChangedSince(iso){return recordFetchPages(iso);}


async function recordSeedFromLegacyCloudIfNeeded(){
 if(window.financeRestrictedOwnAccess||window.financeSharedWorkspace)return recordFetchAll();
 const {data:{session}}=await cloudClient.auth.getSession();
 if(!session)return [];
 const existing=await recordFetchAll();
 if(existing.length)return existing;

 // One-time migration: use the existing Supabase app_state snapshot as the
 // canonical starting point, NOT whichever device happens to open V145 first.
 const legacy=await cloudInspectState();
 const seedRows=(legacy.initialized&&legacy.value)
   ? recordRowsFromSnapshot(legacy.value)
   : buildRecordSyncRowsFromState();

 if(!seedRows.length)return [];

 const payload=seedRows.map(r=>({...r,deleted_at:null}));
 const {error}=await cloudClient.from(RECORD_SYNC_TABLE)
   .upsert(payload.map(r=>({...r,user_id:(window.financeWorkspaceUserId||session.user.id)})),{onConflict:'user_id,section,record_id'});
 if(error)throw error;

 return await recordFetchAll();
}

async function recordPullAll(reason='manual-full-pull'){
 if(recordSyncPullBusy||recordSyncPushBusy||recordSyncApplying||!cloudClient)return false;
 recordSyncPullBusy=true;
 try{
  const {data:{session}}=await cloudClient.auth.getSession();
  if(!session)return false;

  const rowCloud=await recordFetchAll();
  const legacy=await cloudInspectState();

  // Compare both cloud stores before choosing a source.
  // The legacy app_state snapshot is still authoritative when it contains substantially
  // more finance data than the row-level store. Never seed from an empty local device.
  const legacySummary=(legacy.initialized&&legacy.value)
    ? (legacy.value.syncSummary||syncSummaryFromSnapshot(legacy.value))
    : null;

  const rowActive=rowCloud.filter(r=>!r.deleted_at);
  const rowSummary={
    transactions:rowActive.filter(r=>r.section==='manual_transactions'||r.section==='imported_transactions').length,
    installments:rowActive.filter(r=>r.section==='installments').length,
    paymentRows:rowActive.filter(r=>r.section==='card_payment_plan').length,
    cashFlowRows:rowActive.filter(r=>r.section==='cash_flow_ledger').length
  };

  const legacyScore=legacySummary
    ? Number(legacySummary.transactions||0)+Number(legacySummary.installments||0)+Number(legacySummary.paymentRows||0)+Number(legacySummary.cashFlowRows||0)
    : 0;
  const rowScore=Number(rowSummary.transactions||0)+Number(rowSummary.installments||0)+Number(rowSummary.paymentRows||0)+Number(rowSummary.cashFlowRows||0);

  try{saveRecoverySnapshot(`before-${reason}`);}catch(_){}

  if(false && legacy.initialized&&legacy.value&&legacyScore>rowScore){
    applyCloudSnapshot(legacy.value);
    persistRecoveredState();
    financeDB.save();

    // Repair/migrate the row-level cloud from the known-good cloud snapshot, not local emptiness.
    const seedRows=recordRowsFromSnapshot(legacy.value).map(r=>({...r,deleted_at:null}));
    if(seedRows.length){
      const {error}=await cloudClient.from(RECORD_SYNC_TABLE)
        .upsert(seedRows.map(r=>({...r,user_id:(window.financeWorkspaceUserId||session.user.id)})),{onConflict:'user_id,section,record_id'});
      if(error)console.warn('Row-cloud repair from app_state failed',error);
    }

    setCloudMeta({
      initialized:true,
      deviceTrusted:true,
      pending:false,
      lastSyncedAt:legacy.updatedAt||legacy.value.savedAt||new Date().toISOString(),
      lastAutoSyncAt:new Date().toISOString(),
      lastAutoSyncReason:`legacy-cloud-${reason}`
    });
    renderCurrentPageForSections(['manual_transactions','imported_transactions','installments','card_payment_plan','cash_flow_ledger','outgoings','categories']);
    cloudSetStatus(`Cloud snapshot loaded • ${new Date().toLocaleTimeString()}`);
    updateCloudSyncPanel(true);
    return true;
  }

  let rows=rowCloud;
  if(!rows.length){
    // V180: during recovery, an empty cloud MUST remain empty. Never auto-seed it
    // from this device after purge/restore; only Step 4 may publish the backup.
    if(recoveryCloudLockActive()){
      recordSyncReady=false;
      cloudSetStatus('Recovery lock active • cloud intentionally empty');
      updateCloudSyncPanel(true);
      return false;
    }
    // Only seed from local when NO valid cloud snapshot exists.
    if(!(legacy.initialized&&legacy.value)){
      rows=window.financeRestrictedOwnAccess?[]:buildRecordSyncRowsFromState();
      if(rows.length){
        const payload=rows.map(r=>({...r,deleted_at:null}));
        const {error}=await cloudClient.from(RECORD_SYNC_TABLE)
          .upsert(payload.map(r=>({...r,user_id:(window.financeWorkspaceUserId||session.user.id)})),{onConflict:'user_id,section,record_id'});
        if(error)throw error;
        rows=await recordFetchAll();
      }
    }
  }
  if(!rows.length)return false;

  applyRecordSyncRows(rows);
  rememberRecordSyncBaseline(buildRecordSyncRowsFromState());
  rows.forEach(r=>noteCloudUpdatedAt(r.updated_at));
  const sections=[...new Set(rows.map(r=>r.section))];
  renderCurrentPageForSections(sections);

  setCloudMeta({
   initialized:true,
   deviceTrusted:true,
   pending:false,
   lastSyncedAt:new Date(recordSyncLastCloudUpdatedAt||Date.now()).toISOString(),
   lastAutoSyncAt:new Date().toISOString(),
   lastAutoSyncReason:`full-${reason}`
  });
  cloudSetStatus(`Cloud loaded • ${new Date().toLocaleTimeString()}`);
  updateCloudSyncPanel(true);
  return true;
 }catch(e){
  console.warn('Full cloud pull failed',e);
  cloudSetStatus('Cloud load retry pending • '+e.message);
  return false;
 }finally{
  recordSyncPullBusy=false;
 }
}

function alignOutgoingLedgerIdsWithCloud(remote){
 // Rebuilt payment history is the same event, even if an old browser assigned a
 // fresh random ID. Reuse only an exact cloud payload; never merge edited values.
 const sameEvent=row=>row?.type==='outgoing-payment'&&String(row.referenceId||'').startsWith('outgoing:outpay-');
 const payload=row=>{const copy={...row};delete copy.id;return syncRecordValue(copy);};
 const candidates=new Map();
 const canonicalReferences=new Set((remote||[]).filter(r=>r.section==='cash_flow_ledger'&&!r.deleted_at&&sameEvent(r.data)).map(r=>r.data.referenceId));
 const retiredCopies=new Map((remote||[]).filter(r=>r.section==='cash_flow_ledger'&&r.deleted_at&&sameEvent(r.data)&&canonicalReferences.has(r.data.referenceId)).map(r=>[r.record_id,payload(r.data)]));
 (remote||[]).filter(r=>r.section==='cash_flow_ledger'&&!r.deleted_at&&sameEvent(r.data))
  .sort((a,b)=>String(a.record_id).localeCompare(String(b.record_id)))
  .forEach(r=>{const key=payload(r.data);if(!candidates.has(key))candidates.set(key,r.data);});
 let changed=false;
 const seen=new Set(),aligned=[];
 (cashFlowLedger||[]).forEach(row=>{
  // A retained duplicate tombstone proves this exact copy was removed. Its
  // original may since have been undone, so do not require equal status.
  if(sameEvent(row)&&retiredCopies.get(row.id)===payload(row)){changed=true;return;}
  const canonical=sameEvent(row)?candidates.get(payload(row)):null;
  const next=canonical?{...canonical}:row;
  if(canonical&&canonical.id!==row.id)changed=true;
  if(next.id&&seen.has(next.id)){changed=true;return;}
  if(next.id)seen.add(next.id);
  aligned.push(next);
 });
 if(changed){cashFlowLedger=aligned;localStorage.setItem('pf_cash_flow_ledger',JSON.stringify(cashFlowLedger));}
 return changed;
}


function isObsoleteBankImportPlannerRow(row){
 const p=row?.data;
 if(row?.section!=='card_payment_plan'||!p||row.record_id!==p.id)return false;
 const a=typeof account==='function'?account(p.accountId):null;
 if(a?.type!=='bank')return false;
 return p.id===`import-cycle-${p.accountId}-${p.month}`&&/^\d{4}-\d{2}$/.test(p.month||'')&&
  p.autoGenerated===true&&p.dateDrivenAllTransactions===true&&p.source==='rolling'&&
  p.label==='Imported transaction cycle'&&p.statementOfficial!==true&&
  p.paid===false&&p.amount===0&&p.paidAmount===0&&
  Array.isArray(p.paymentHistory)&&p.paymentHistory.length===0&&
  p.manualOverrideAmount===undefined&&p.balanceOverride===undefined&&
  !(typeof cashFlowLedger!=='undefined'&&cashFlowLedger.some(x=>x.type==='card-payment'&&x.status!=='reversed'&&x.targetId===p.accountId&&x.targetPaymentMonth===p.month));
}
function queueObsoleteBankImportPlannerRows(remote){
 if(window.__financeStateInitialized!==true||!recordSyncReady||
    (window.financeSectionPermission&&window.financeSectionPermission('card_payment_plan')!=='edit'))return 0;
 if(!remote.some(row=>row.section==='card_payment_plan')&&!recordPendingDeletes.some(entry=>entry.reason==='obsolete-empty-bank-import-cycle'))return 0;
 const local=new Map(buildRecordSyncRowsFromState().map(row=>[`${row.section}|${row.record_id}`,row]));
 const eligible=row=>{
  const current=local.get(`${row.section}|${row.record_id}`);
  return isObsoleteBankImportPlannerRow(row)&&(!current||syncRecordValue(current.data)===syncRecordValue(row.data));
 };
 const obsolete=remote.filter(row=>!row.deleted_at&&eligible(row));
 let queued=0;
 for(const row of obsolete){
  if(recordPendingDeletes.some(x=>x.section===row.section&&x.record_id===row.record_id))continue;
  queueRecordDelete(row.section,row.record_id);
  const entry=recordPendingDeletes.find(x=>x.section===row.section&&x.record_id===row.record_id);
  entry.reason='obsolete-empty-bank-import-cycle';queued++;
 }
 // Before a persisted automatic deletion is retried, recheck the live row.
 const cloud=new Map(remote.map(row=>[`${row.section}|${row.record_id}`,row]));
 recordPendingDeletes=recordPendingDeletes.filter(entry=>{
  if(entry.reason!=='obsolete-empty-bank-import-cycle')return true;
  const row=cloud.get(`${entry.section}|${entry.record_id}`);
  return !row||!!row.deleted_at||eligible(row);
 });
 const ids=new Set(obsolete.map(row=>row.record_id));
 if(ids.size&&typeof cardPaymentPlan!=='undefined'){
  cardPaymentPlan=cardPaymentPlan.filter(p=>!ids.has(p.id));
  localStorage.setItem('pf_card_payment_plan',JSON.stringify(cardPaymentPlan));
 }
 saveRecordDeleteQueue();
 return queued;
}

// A verified, unchanged boot cache may discard startup-generated differences.
// Unknown provenance or a real unsaved edit always stays protected.
function verifiedBootFinancialRows() {
 const cache=typeof financeBootCache==='object'?financeBootCache:null;
 if(!cache||cache.pf_v185_authoritative_cloud_loaded!=='1')return null;
 let baseline;try{baseline=JSON.parse(cache.pf_record_sync_baseline_v313||'null');}catch(_){return null;}
 if(!baseline||!Object.keys(baseline).length)return null;
 const singleton=['finance_settings','tx_overrides','transaction_actions','duplicate_decisions','merchant_rules','statement_rule','bank_balance_overrides','reset_card_ids','card_reset_history','deleted_installment_ids','custom_banks','custom_credit_cards','income_plan'];
 const arrays=['manual_transactions','imported_transactions','cash_flow_ledger','installments','card_payment_plan','outgoings'];
 const rows=[];
 try {
  for(const section of [...singleton,...arrays]) {
   const value=cache['pf_'+section];
   if(value==null)return null;
   const data=JSON.parse(value);
   if(singleton.includes(section))rows.push({section,record_id:'singleton',data});
   else {
    if(!Array.isArray(data))return null;
    for(const record of data){const id=record._id??record.id;if(id==null)return null;rows.push({section,record_id:String(id),data:record});}
   }
  }
  const keys=new Set(rows.map(r=>`${r.section}|${r.record_id}`));
  const sections=new Set([...singleton,...arrays]);
  if(Object.keys(baseline).some(key=>sections.has(key.split('|')[0])&&!keys.has(key)))return null;
  if(rows.some(r=>{const key=`${r.section}|${r.record_id}`;return baseline[key]===undefined||syncRecordValue(r.data)!==syncRecordValue(JSON.parse(baseline[key]));}))return null;
  return rows;
 }catch(_){return null;}
}
function recoverVerifiedBootFinancialCache(remote) {
 if(window.financeBootCacheChecked||!window.financeBootNormalizedRows)return false;
 window.financeBootCacheChecked=true;
 const boot=verifiedBootFinancialRows();
 if(!boot||window.financeBootUserInteracted||financeSettingsEditing||cloudRefreshInteractionBlocked()||recordPendingDeletes.length)return false;
 const sections=new Set(boot.map(r=>r.section));
 const current=buildRecordSyncRowsFromState();
 const fingerprint=rows=>syncRecordValue(rows.filter(r=>sections.has(r.section)).map(r=>({section:r.section,record_id:r.record_id,data:r.data})).sort((a,b)=>(a.section+'|'+a.record_id).localeCompare(b.section+'|'+b.record_id)));
 if(fingerprint(current)!==fingerprint(window.financeBootNormalizedRows))return false;
 const incoming=remote.filter(r=>sections.has(r.section));
 if(!incoming.length)return false;
 // A missing singleton means an incomplete/unauthorized response, not deletion.
 if(boot.some(r=>r.record_id==='singleton'&&!incoming.some(x=>x.section===r.section&&x.record_id==='singleton'&&!x.deleted_at)))return false;
 saveRecoverySnapshot('before-verified-clean-boot-refresh');
 const combined=[...current.filter(r=>!sections.has(r.section)),...incoming];
 const dirty=financeSettingsDirty;financeSettingsDirty=false;
 if(!applyRecordSyncRows(combined,{authoritative:true})){financeSettingsDirty=dirty;return false;}
 const baseline=recordSyncBaseline();
 for(const key of Object.keys(baseline))if(sections.has(key.split('|')[0]))delete baseline[key];
 localStorage.setItem(RECORD_SYNC_BASELINE_KEY,JSON.stringify(baseline));
 rememberRemoteRecordBaseline(incoming);
 renderCurrentPageForSections([...sections]);
 setCloudMeta({pending:cloudHasLocalEditsSinceBaseline(),reconciliationMismatch:false});
 window.financeVerifiedBootRefreshed=true;
 return true;
}

async function recordPushAll(reason='edit'){
 if(recordSyncApplying)return false;
 if(!recordSyncReady||!cloudClient){
  setCloudMeta({pending:true});
  clearTimeout(recordSyncPushTimer);
  recordSyncPushTimer=setTimeout(()=>recordPushAll(reason+'-readiness'),1500);
  return false;
 }
 // If an edit arrives while a push is already running, queue one guaranteed retry.
 // Previously the scheduled call could return here and leave Local Changes stuck Pending.
 if(recordSyncPushBusy){
  clearTimeout(recordSyncPushTimer);
  recordSyncPushTimer=setTimeout(()=>recordPushAll(reason+'-queued'),400);
  return false;
 }
 recordSyncPushBusy=true;
 try{
  const {data:{session}}=await cloudClient.auth.getSession();
  if(!session||session.user.id!==window.financeActiveUserId){
   setCloudMeta({pending:true});
   cloudSetStatus('Publish waiting for cloud sign-in');
   clearTimeout(recordSyncPushTimer);
   recordSyncPushTimer=setTimeout(()=>recordPushAll(reason+'-auth'),2000);
   return false;
  }

  const before=(await recordFetchAll()).filter(r=>!window.financeSectionPermission||
   window.financeSectionPermission(r.section)==='edit');
  if(typeof recoverVerifiedBootFinancialCache==='function')recoverVerifiedBootFinancialCache(before);
  queueObsoleteBankImportPlannerRows(before);
  alignOutgoingLedgerIdsWithCloud(before);
  if(typeof alignInvestmentHoldingIdsWithCloud==='function')alignInvestmentHoldingIdsWithCloud(before);
  recoverStaleLoanCache(before);
  const cloudMap=new Map(before.map(r=>[`${r.section}|${r.record_id}`,r]));
  const localByKey=new Map(buildRecordSyncRowsFromState().map(row=>[`${row.section}|${row.record_id}`,row]));
  rememberRemoteRecordBaseline(before.filter(row=>!row.deleted_at&&syncRecordValue(localByKey.get(`${row.section}|${row.record_id}`)?.data)===syncRecordValue(row.data)));
  const baseline=recordSyncBaseline();
  const settingsKey=`finance_settings|${RECORD_SYNC_SINGLETON}`;
  const localSettings=buildRecordSyncRowsFromState().find(row=>`${row.section}|${row.record_id}`===settingsKey);
  if(!financeSettingsEditing&&localSettings&&baseline[settingsKey]!==undefined&&
     syncRecordValue(localSettings.data)===syncRecordValue(JSON.parse(baseline[settingsKey])))financeSettingsDirty=false;
  let current=buildRecordSyncRowsFromState().filter(r=>!window.financeSectionPermission||
   window.financeSectionPermission(r.section)==='edit');
  // A missing baseline is unknown provenance, not proof that cached data is
  // unchanged. Only verified cloud reads may establish an existing row baseline.
  // Pull cloud edits only where this browser has not changed that record since
  // its baseline. This includes cloud-side reconciliation and other devices.
  const safeRemote=safeIncomingRecordRows(before);
  if(safeRemote.length){
   applyRecordSyncDeltaRows(safeRemote,{render:true});
   current=buildRecordSyncRowsFromState().filter(r=>!window.financeSectionPermission||
    window.financeSectionPermission(r.section)==='edit');
   rememberRemoteRecordBaseline(safeRemote.filter(r=>{
    const local=current.find(x=>x.section===r.section&&x.record_id===r.record_id);
    return r.deleted_at?!local:local&&syncRecordValue(local.data)===syncRecordValue(r.data);
   }));
  }
  const currentKeys=new Set(current.map(r=>`${r.section}|${r.record_id}`));
  if(window.financeSectionPermission){
   recordPendingDeletes=recordPendingDeletes.filter(x=>window.financeSectionPermission(x.section)==='edit');
   saveRecordDeleteQueue();
  }
  if(recordPendingDeletes.length){
   const deletedAt=new Date().toISOString();
   const tombstones=recordPendingDeletes.filter(x=>!window.financeSectionPermission||
    window.financeSectionPermission(x.section)==='edit')
    .map(x=>({section:x.section,record_id:String(x.record_id),data:{},deleted_at:deletedAt}));
   if(!tombstones.length){recordPendingDeletes=[];saveRecordDeleteQueue();}
   else {
   tombstones.forEach(r=>markLocalRecordWrite(r.section,r.record_id));
   const {error:deleteError}=await cloudClient.from(RECORD_SYNC_TABLE).upsert(tombstones.map(r=>({...r,user_id:(window.financeWorkspaceUserId||session.user.id)})),{onConflict:'user_id,section,record_id'});
   if(deleteError)throw deleteError;
   }
   // Keep the durable queue until a subsequent read confirms the tombstones.
  }

  const conflicts=[],mergedBankBalances=new Map();
  let upserts=current.filter(r=>{
   if(window.financeSectionPermission&&window.financeSectionPermission(r.section)!=='edit')return false;
   const key=`${r.section}|${r.record_id}`,cloud=cloudMap.get(key);
   if(!cloud){
    // Same payment with differing values needs review, never a second row.
    if(r.section==='cash_flow_ledger'&&String(r.data?.referenceId||'').startsWith('outgoing:outpay-')&&
       before.some(x=>x.section===r.section&&!x.deleted_at&&x.data?.referenceId===r.data.referenceId)){
     conflicts.push(key);return false;
    }
    return true;
   }
   // Deletion is authoritative until the user explicitly creates a new ID.
   // A stale device must never resurrect a tombstoned record through a bulk push.
   if(cloud.deleted_at)return false;
   // Another device may have already published this exact edit while this
   // browser still holds an older baseline. Matching values are reconciled.
   if(syncRecordValue(cloud.data)===syncRecordValue(r.data))return false;
   const old=baseline[key]===undefined?undefined:syncRecordValue(JSON.parse(baseline[key]));
   if(['bank_balance_overrides','tx_overrides','transaction_actions'].includes(r.section)&&old!==undefined){
    let merged=mergeBankBalanceFields(JSON.parse(baseline[key]),r.data,cloud.data);
    // A rapid second payment can reach this push before the previous push has
    // advanced the baseline. Accept that intermediate cloud value only when
    // this browser itself successfully published it. Never bypass a change
    // made by a different device.
    const own=recentOwnBankBalanceWrites.get(r.record_id);
    if(merged.conflicts.length&&own&&Date.now()-own.at<120000&&own.value===syncRecordValue(cloud.data)){
     merged=mergeBankBalanceFields(cloud.data,r.data,cloud.data);
    }
    if(merged.conflicts.length){conflicts.push(key);return false;}
    if(syncRecordValue(merged.data)===syncRecordValue(cloud.data))return false;
    mergedBankBalances.set(key,merged.data);
    return true;
   }
   if(old===undefined || old===syncRecordValue(r.data)){conflicts.push(key);return false;}
   if(syncRecordValue(cloud.data)!==old){conflicts.push(key);return false;}
   return true;
  }).map(r=>({...r,data:mergedBankBalances.get(`${r.section}|${r.record_id}`)||r.data,deleted_at:null}));
  // Payments, undo history and balance adjustments form one operation. Never
  // publish its history while holding back its conflicting balance (or reverse).
  const paymentSections=new Set(['finance_settings','bank_balance_overrides','cash_flow_ledger','outgoings','card_payment_plan','manual_transactions','income_plan']);
  const paymentConflict=conflicts.some(key=>paymentSections.has(key.split('|')[0]));
  if(paymentConflict)upserts=upserts.filter(row=>!paymentSections.has(row.section));
  // Unrelated investment and rental edits can still be published.
  upserts.forEach(r=>markLocalRecordWrite(r.section,r.record_id));
  if(upserts.length){
   const {error}=await cloudClient.from(RECORD_SYNC_TABLE)
    .upsert(upserts.map(r=>({...r,user_id:(window.financeWorkspaceUserId||session.user.id)})),{onConflict:'user_id,section,record_id'});
   if(error)throw error;
   upserts.forEach(rememberOwnBankBalanceWrite);
   const mergedRows=upserts.filter(r=>mergedBankBalances.has(`${r.section}|${r.record_id}`));
   if(mergedRows.length){
    applyRecordSyncDeltaRows(mergedRows,{render:true});
    current=buildRecordSyncRowsFromState().filter(r=>!window.financeSectionPermission||
     window.financeSectionPermission(r.section)==='edit');
   }
   rememberRemoteRecordBaseline(upserts);
  }
  window.financeSyncConflictKeys=conflicts;
  if(conflicts.length){
   setCloudMeta({pending:true,reconciliationMismatch:true});
   cloudSetStatus(`Sync conflict needs review • ${conflicts.length} records differ between this device and cloud. ${paymentConflict?'Linked payment and balance changes kept on this device':'Other safe changes published'}; review differences.`);
   if(activeViewId()==='cloudSync')renderCloudReconciliation();
   return false;
  }

  const verified=(await recordFetchAll()).filter(r=>!window.financeSectionPermission||
   window.financeSectionPermission(r.section)==='edit');
  if(recordPendingDeletes.length){
   const verifiedMap=new Map(verified.map(r=>[`${r.section}|${r.record_id}`,r]));
   recordPendingDeletes=recordPendingDeletes.filter(x=>!verifiedMap.get(`${x.section}|${x.record_id}`)?.deleted_at);
   saveRecordDeleteQueue();
   if(recordPendingDeletes.length){
    setCloudMeta({pending:true});
    cloudSetStatus(`Deletion pending • ${recordPendingDeletes.length} record(s) still unconfirmed`);
    return false;
   }
  }
  const activeKeys=new Set(verified.filter(r=>!r.deleted_at).map(r=>`${r.section}|${r.record_id}`));
  const missing=[...currentKeys].filter(k=>!activeKeys.has(k));
  let unexpected=[...activeKeys].filter(k=>!currentKeys.has(k));
  if(!missing.length && unexpected.length){
   await recoverCloudOnlyRecords();
   const recoveredKeys=new Set(buildRecordSyncRowsFromState().filter(r=>!window.financeSectionPermission||
    window.financeSectionPermission(r.section)==='edit').map(r=>`${r.section}|${r.record_id}`));
   unexpected=[...activeKeys].filter(k=>!recoveredKeys.has(k));
  }
  if(missing.length||unexpected.length){
   setCloudMeta({pending:missing.length>0,reconciliationMismatch:true});
   cloudSetStatus(`Cloud reconciliation needed • ${missing.length} missing • ${unexpected.length} cloud-only records`);
   if(activeViewId()==='cloudSync')renderCloudReconciliation();
   return false;
  }
  const localVerified=new Map(buildRecordSyncRowsFromState().filter(r=>!window.financeSectionPermission||
   window.financeSectionPermission(r.section)==='edit').map(r=>[`${r.section}|${r.record_id}`,r]));
  const unconfirmed=[...localVerified.keys()].filter(key=>!activeKeys.has(key));
  if(unconfirmed.length){
   setCloudMeta({pending:true});
   cloudSetStatus('New edits saved on this device • cloud confirmation pending');
   clearTimeout(recordSyncPushTimer);
   recordSyncPushTimer=setTimeout(()=>recordPushAll('unconfirmed-local-edits'),400);
   return false;
  }
  const differing=verified.filter(r=>!r.deleted_at&&localVerified.has(`${r.section}|${r.record_id}`)
   &&syncRecordValue(r.data)!==syncRecordValue(localVerified.get(`${r.section}|${r.record_id}`).data));
  if(differing.length){
   setCloudMeta({pending:true,reconciliationMismatch:true});
   cloudSetStatus(`Sync reconciliation needed • ${differing.length} records have different values`);
   if(activeViewId()==='cloudSync')renderCloudReconciliation();
   return false;
  }
  rememberRecordSyncBaseline(current);

  // V186 PROTECTION: a normal full-device save is additive/update-only.
  // Never infer cloud deletions merely because a row is missing from this device.
  // This prevents an older/stale second machine from tombstoning valid canonical rows.
  // Explicit user delete actions must use recordImmediateDelete / their dedicated delete path.

  setCloudMeta({
   initialized:true,
   deviceTrusted:true,
   pending:false,
   reconciliationMismatch:false,
   lastSyncedAt:new Date().toISOString(),
   lastAutoSyncAt:new Date().toISOString(),
   lastAutoSyncReason:`record-${reason}`
  });
  financeSettingsDirty=false;
  cloudSetStatus(`Change published and reconciled • ${new Date().toLocaleTimeString()}`);

  // No post-push full pull. Realtime echo is muted for this local write.
  return true;
 }catch(e){
  console.warn('Record push failed',e);
  setCloudMeta({pending:true});
  cloudSetStatus('Publish retry pending • '+e.message);
  return false;
 }finally{
  recordSyncPushBusy=false;
 }
}

const recentOwnBankBalanceWrites=new Map();
function rememberOwnBankBalanceWrite(row){
 if(row.section!=='bank_balance_overrides')return;
 recentOwnBankBalanceWrites.set(row.record_id,{value:syncRecordValue(row.data),at:Date.now()});
}
const RECORD_SYNC_BASELINE_KEY='pf_record_sync_baseline_v313';
function mergeBankBalanceFields(base,local,remote){
 const old=base&&typeof base==='object'?base:{};
 const mine=local&&typeof local==='object'?local:{};
 const theirs=remote&&typeof remote==='object'?remote:{};
 const data={},conflicts=[];
 for(const key of new Set([...Object.keys(old),...Object.keys(mine),...Object.keys(theirs)])){
  const before=old[key],current=mine[key],cloud=theirs[key];
  const same=(a,b)=>syncRecordValue(a)===syncRecordValue(b);
  let chosen;
  if(same(current,cloud))chosen=current;
  else if(same(current,before))chosen=cloud;
  else if(same(cloud,before))chosen=current;
  else{conflicts.push(key);continue;}
  if(chosen!==undefined)data[key]=chosen;
 }
 return {data,conflicts};
}
function recordSyncBaseline(){
 try{return JSON.parse(localStorage.getItem(RECORD_SYNC_BASELINE_KEY)||'{}')||{}}catch(_){return {}}
}
function rememberRecordSyncBaseline(rows){
 const baseline={};(rows||[]).forEach(r=>{baseline[`${r.section}|${r.record_id}`]=syncRecordValue(r.data)});
 localStorage.setItem(RECORD_SYNC_BASELINE_KEY,JSON.stringify(baseline));
}
function rememberRemoteRecordBaseline(rows){
 const baseline=recordSyncBaseline();
 (rows||[]).forEach(r=>{
  const key=`${r.section}|${r.record_id}`;
  if(r.deleted_at)delete baseline[key];else baseline[key]=syncRecordValue(r.data);
 });
 localStorage.setItem(RECORD_SYNC_BASELINE_KEY,JSON.stringify(baseline));
}


async function recordImmediateUpsert(section,recordId,data,reason='direct-write'){
 if(window.financeSectionPermission&&window.financeSectionPermission(section)!=='edit')return false;
 // All callers first update application state. Use the same guarded writer as
 // normal edits; a stale device must never bypass baseline/conflict checks.
 scheduleRecordPush(reason);
 return false;
}

async function recordImmediateDelete(section,recordId,reason='direct-delete'){
 if(window.financeSectionPermission&&window.financeSectionPermission(section)!=='edit')return false;
 queueRecordDelete(section,recordId);
 if(!cloudClient||!recordSyncReady){scheduleRecordPush(reason);return false}
 try{
  const {data:{session}}=await cloudClient.auth.getSession();
  if(!session||session.user.id!==window.financeActiveUserId){scheduleRecordPush(reason);return false}
  const row={section,record_id:String(recordId),data:{},deleted_at:new Date().toISOString()};
  markLocalRecordWrite(section,recordId);
  const {error}=await cloudClient.from(RECORD_SYNC_TABLE).upsert({...row,user_id:(window.financeWorkspaceUserId||session.user.id)},{onConflict:'user_id,section,record_id'});
  if(error)throw error;
  recordPendingDeletes=recordPendingDeletes.filter(x=>!(x.section===section&&String(x.record_id)===String(recordId)));saveRecordDeleteQueue();
  setCloudMeta({initialized:true,deviceTrusted:true,pending:getCloudMeta().pending,lastSyncedAt:new Date().toISOString(),lastAutoSyncAt:new Date().toISOString(),lastAutoSyncReason:`immediate-${reason}`});
  cloudSetStatus(`${getCloudMeta().reconciliationMismatch?'Deletion saved • cloud reconciliation needed':'Deletion saved • full sync pending verification'} • ${new Date().toLocaleTimeString()}`);return true;
 }catch(e){
  console.warn('Immediate record delete failed',section,recordId,e);setCloudMeta({pending:true});cloudSetStatus('Deletion sync pending • '+e.message);scheduleRecordPush(reason);return false;
 }
}

async function recordImmediateBatch(section,records,reason='batch-write'){
 if(window.financeSectionPermission&&window.financeSectionPermission(section)!=='edit')return false;
 if(!Array.isArray(records)||!records.length)return true;
 scheduleRecordPush(reason);
 return false;
}

function syncManualTransactionImmediate(tx){
 if(!tx)return;
 recordImmediateUpsert('manual_transactions',syncStableId('manual_transactions',tx,0),tx,'manual-transaction');
}
function syncImportedTransactionsImmediate(rows){
 if(!rows?.length)return;
 recordImmediateBatch('imported_transactions',rows,'imported-transactions');
}
function syncTransactionActionsImmediate(){
 recordImmediateUpsert('transaction_actions',RECORD_SYNC_SINGLETON,transactionActions||{},'transaction-actions');
}
function syncTransactionOverridesImmediate(){
 recordImmediateUpsert('tx_overrides',RECORD_SYNC_SINGLETON,txOverrides||{},'transaction-overrides');
}
function syncCardPaymentPlanImmediate(){
 recordImmediateBatch('card_payment_plan',cardPaymentPlan,'card-payment-plan');
}
function syncCashFlowLedgerImmediate(){
 // Use the baseline/tombstone checks before publishing regenerated history.
 scheduleRecordPush('cash-flow-ledger');
}



function scheduleRecordPush(reason='edit'){
 setCloudMeta({pending:true});
 clearTimeout(recordSyncPushTimer);
 const delay=window.__financeStateInitialized===true?250:900;
 recordSyncPushTimer=setTimeout(()=>{
  if(window.__financeStateInitialized!==true){scheduleRecordPush(reason+'-startup');return;}
  // A local save may occur while a realtime row is being applied. Keep the
  // pending write queued until that short critical section completes.
  if(recordSyncApplying){scheduleRecordPush(reason+'-after-apply');return;}
  recordPushAll(reason);
 },delay);
}


async function handleRealtimeRecordPayload(payload){
 const row=payload?.new&&Object.keys(payload.new).length?payload.new:payload?.old;
 if(!row?.section||row.record_id==null||row.user_id!==(window.financeWorkspaceUserId||window.financeActiveUserId))return;
 if(isMutedRealtimeRecord(row.section,row.record_id))return;
 // Receive linked payment/ledger/installment changes together from a fresh read.
 // Do not advance the cursor merely because an event arrived: it may be blocked.
 clearTimeout(recordRealtimePullTimer);
 recordRealtimePullTimer=setTimeout(()=>cloudAutoReconcile('realtime'),180);
}

var recordSyncStartPromise=null;
var recordSyncChannelIdentity='';
function startRealtimeRecordSync(){
 if(recordSyncStartPromise)return recordSyncStartPromise;
 recordSyncStartPromise=startRealtimeRecordSyncOnce().finally(()=>{recordSyncStartPromise=null;});
 return recordSyncStartPromise;
}
async function startRealtimeRecordSyncOnce(){
 if(!cloudClient)return false;
 const {data:{session}}=await cloudClient.auth.getSession();
 if(!session){
  recordSyncReady=false;
  return false;
 }

 const identity=session.user.id+'|'+(window.financeWorkspaceUserId||session.user.id);
 if(recordSyncChannel&&recordSyncChannelIdentity===identity&&recordSyncReady&&!recoveryCloudLockActive())return true;

 if(!financeProtectedAccountCatalogReady()){
  recordSyncReady=false;
  cloudSetStatus('Protected • load the account catalogue from cloud before synchronization');
  setFinanceAccessGate(session);
  return false;
 }

 // Trusted devices refresh individual unchanged records on startup. Pending
 // edits stay local until the baseline comparison confirms a safe merge.
 const meta=getCloudMeta();
 const verifiedCloudLoad=localStorage.getItem('pf_v185_authoritative_cloud_loaded')==='1';
 // V225: an already-initialized trusted source device must keep publishing after an
 // upgrade. New/untrusted devices still require one verified manual cloud load.
 recordSyncReady=!recoveryCloudLockActive() && (verifiedCloudLoad || (meta.initialized&&meta.deviceTrusted));
 // A cached device cannot invent a cloud baseline from its own stale data.
 // Baselines are established only by verified cloud equality or a cloud load.
 cloudSetStatus(recordSyncReady?'Protected sync ready • local edits publish automatically':'Protected • use Load Latest Cloud Data once on this device');

 if(legacyPlannerCleanupPending){
  // Do not publish cleanup from an unverified device. It can be handled after manual load.
  legacyPlannerCleanupPending=false;
 }

 // V284 protected two-way mode: local edits publish immediately. Remote changes are
 // received through guarded realtime deltas, while the existing 30-second verifier
 // remains as a fallback. The delta handler never replaces the full local database.
 if(recordSyncChannel){try{await cloudClient.removeChannel(recordSyncChannel);}catch(_){} recordSyncChannel=null;}
 if(recordSyncReady){
  recordSyncChannelIdentity=identity;
  recordSyncChannel=cloudClient.channel('finance-sync-records-v284')
   .on('postgres_changes',{event:'*',schema:'public',table:RECORD_SYNC_TABLE},handleRealtimeRecordPayload)
   .subscribe(status=>{if(status==='CHANNEL_ERROR'||status==='TIMED_OUT')cloudSetStatus('Realtime reconnect pending • protected polling remains active');});
 }

 schedulePeriodicCloudAutoSync();
 // Catch changes published while this browser was closed, without waiting for
 // the next realtime event. The guarded reconcile preserves pending local work.
 if(recordSyncReady){cloudSetStatus('Checking latest cloud values…');setTimeout(()=>cloudAutoReconcile('startup'),0);}
 if(recordSyncReady&&getCloudMeta().pending)setTimeout(()=>recordPushAll('resume-pending'),120);
 if(!recordSyncReady)cloudSetStatus('Protected • load cloud data to initialize this device');
 return true;
}
// ===================================================================

function financeProtectedAccountCatalogReady(){
 if(window.financeSharedWorkspace||(window.financeActiveUserId&&!window.financeIsOwner))return true;
 if(window.financeAdditionalWorkspace)return localStorage.getItem('pf_v185_authoritative_cloud_loaded')==='1'&&Array.isArray(customBanks)&&Array.isArray(customCreditCards);
 return typeof customBanks!=='undefined'&&Array.isArray(customBanks)&&customBanks.length>0&&
        typeof customCreditCards!=='undefined'&&Array.isArray(customCreditCards)&&customCreditCards.length>0;
}
function financeDeviceCloudVerified(){
 if(window.financeSharedWorkspace||(window.financeActiveUserId&&!window.financeIsOwner))return localStorage.getItem('pf_v185_authoritative_cloud_loaded')==='1';
 return localStorage.getItem('pf_v185_authoritative_cloud_loaded')==='1'&&financeProtectedAccountCatalogReady();
}
function setFinanceAccessGate(session){
 const gate=$('financeAccessGate');if(!gate)return;
 const signedIn=!!session,recovery=new URLSearchParams(location.search).has('password-reset'),ready=signedIn&&financeDeviceCloudVerified()&&!recovery;
 gate.classList.toggle('financeGateHidden',ready);
 gate.setAttribute('aria-hidden',ready?'true':'false');
 document.body.classList.toggle('financeAccessLocked',!ready);
 const main=document.querySelector('body>.app>.main');
 if(main){main.toggleAttribute('inert',!ready);main.setAttribute('aria-hidden',ready?'false':'true');}
 const avatar=document.querySelector('#canonicalAppTop .canonicalAvatar');
 const profile=document.querySelector('#canonicalAppTop [data-profile-menu]');
 if(avatar){
  avatar.disabled=!ready;
  avatar.setAttribute('aria-disabled',ready?'false':'true');
  avatar.title=ready?'Open profile menu':'Profile is available after sign in';
 }
 if(profile&&!ready){
  profile.classList.remove('open');
  avatar?.setAttribute('aria-expanded','false');
 }
 const out=$('financeGateSignedOut'),inside=$('financeGateSignedIn');
 if(out)out.style.display=signedIn?'none':'block';
 if(inside)inside.style.display=signedIn?'block':'none';
 const user=$('financeGateUser');if(user&&signedIn)user.textContent=session.user?.email||'Authenticated owner';
 const recoveryForm=$('financeGateRecovery'),load=$('financeGateLoadCloud'),help=$('financeGateCloudHelp');
 if(recoveryForm)recoveryForm.hidden=!recovery;
 if(load)load.hidden=recovery;
 if(help&&recovery)help.textContent='Choose a new password for your account.';
}
async function financeSignOutCurrentDevice(){
 const status=$('financeGateStatus');
 try{
  if(!cloudClient)throw new Error('Cloud connection is unavailable.');
  if(recordSyncChannel){try{await cloudClient.removeChannel(recordSyncChannel);}catch(_){} recordSyncChannel=null;}
  recordSyncReady=false;
  const {error}=await cloudClient.auth.signOut({scope:'local'});
  if(error)throw error;
  sessionStorage.removeItem('finance_workspace_selected_'+window.financeActiveUserId);
  await window.financeScopeSwitch(null);
  location.reload();
 }catch(e){
  if(status)status.textContent='Sign out error: '+e.message;
  cloudSetStatus('Sign out error: '+e.message);
 }
}
function bindFinanceAccessGate(){
 const send=$('financeGateSendLink'),load=$('financeGateLoadCloud'),wipe=$('financeGateWipeDevice'),email=$('financeGateEmail'),password=$('financeGatePassword'),status=$('financeGateStatus');
 const address=()=>String(email?.value||'').trim();
 const redirect=()=>window.location.origin+window.location.pathname;
 const run=async(button,message,task)=>{
  if(button.disabled)return;
  button.disabled=true;if(status)status.textContent=message;
  try{if(!cloudClient)throw new Error('Cloud connection is unavailable.');await task();}
  catch(e){if(status)status.textContent=e.message||'Authentication failed. Please try again.';}
  finally{button.disabled=false;}
 };
 const signIn=$('financeGateSignIn');
 if(signIn&&!signIn.dataset.bound){signIn.dataset.bound='1';signIn.onclick=()=>run(signIn,'Signing in…',async()=>{
  if(!address()||!password.value)throw new Error('Enter your email and password.');
  const {error}=await cloudClient.auth.signInWithPassword({email:address(),password:password.value});
  if(error)throw error;
  password.value='';if(status)status.textContent='Signed in. Loading your account…';
 });}
 [email,password].forEach(field=>{
  if(!field||field.dataset.signInEnterBound)return;
  field.dataset.signInEnterBound='1';
  field.addEventListener('keydown',event=>{
   if(event.key!=='Enter'||event.isComposing)return;
   event.preventDefault();
   signIn?.click();
  });
 });
 const signUp=$('financeGateSignUp');
 if(signUp&&!signUp.dataset.bound){signUp.dataset.bound='1';signUp.onclick=()=>run(signUp,'Creating your account…',async()=>{
  if(!address()||password.value.length<8)throw new Error('Enter your email and a password with at least 8 characters.');
  const {data,error}=await cloudClient.auth.signUp({email:address(),password:password.value,options:{emailRedirectTo:redirect()}});
  if(error)throw error;
  password.value='';
  if(status)status.textContent=data.session?'Account created. Loading your empty workspace…':'Account request received. Check your inbox and spam folder for the verification email before signing in.';
 });}
 const reset=$('financeGateReset');
 if(reset&&!reset.dataset.bound){reset.dataset.bound='1';reset.onclick=()=>run(reset,'Requesting password reset…',async()=>{
  if(!address())throw new Error('Enter your email first.');
  const {error}=await cloudClient.auth.resetPasswordForEmail(address(),{redirectTo:redirect()+'?password-reset=1'});
  if(error)throw error;
  if(status)status.textContent='If this account exists, a password reset email was requested. Check inbox and spam.';
 });}
 const save=$('financeGateSavePassword');
 if(save&&!save.dataset.bound){save.dataset.bound='1';save.onclick=()=>run(save,'Saving your password…',async()=>{
  const field=$('financeGateNewPassword');
  if(!field||field.value.length<8)throw new Error('Use at least 8 characters.');
  const {error}=await cloudClient.auth.updateUser({password:field.value});
  if(error)throw error;
  field.value='';history.replaceState(null,'',redirect());location.reload();
 });}
 if(send&&!send.dataset.bound){send.dataset.bound='1';send.onclick=async()=>{
  const selected=address();if(!selected){if(status)status.textContent='Enter your email first.';return;}
  send.disabled=true;if(status)status.textContent='Sending secure login link…';
  try{
   if(!cloudClient)throw new Error('Cloud connection is unavailable.');
   const {error}=await cloudClient.auth.signInWithOtp({email:selected,options:{emailRedirectTo:redirect(),shouldCreateUser:false}});
   if(error)throw error;
   if(status)status.textContent='Secure login link sent. Check your email.';
  }catch(e){if(status)status.textContent='Login error: '+e.message;}
  finally{send.disabled=false;}
 };}
 if(load&&!load.dataset.bound){load.dataset.bound='1';load.onclick=async()=>{
  load.disabled=true;if(status)status.textContent='Loading your protected account catalogue and finance records…';
  try{
   await cloudDownloadAll();
   const {data:{session}}=await cloudClient.auth.getSession();
   if(financeDeviceCloudVerified()){if(status)status.textContent='Protected cloud data loaded and verified.';setFinanceAccessGate(session);await startRealtimeRecordSync();}
   else if(status)status.textContent='Cloud load did not complete. Your local data was not published.';
  }catch(e){if(status)status.textContent='Cloud load failed: '+e.message;}
  finally{load.disabled=false;}
 };}
 if(wipe&&!wipe.dataset.bound){wipe.dataset.bound='1';wipe.onclick=async()=>{
  if(!confirm('Wipe finance data stored only on this device? Protected cloud data will not be deleted.'))return;
  wipe.disabled=true;if(status)status.textContent='Wiping this device only…';
  await window.financeScopeWipe();
  try{await new Promise(resolve=>{const req=indexedDB.deleteDatabase(financeDB.name);req.onsuccess=req.onerror=req.onblocked=()=>resolve();});}catch(_){}
  location.reload();
 };}
}
bindFinanceAccessGate();

async function cloudRefreshAuth(){
 if(!cloudClient){
  if($('cloudLoggedOut'))$('cloudLoggedOut').style.display='block';
  if($('cloudLoggedIn'))$('cloudLoggedIn').style.display='none';
  cloudSetStatus('Local cache mode • Realtime cloud library unavailable.');
  return null;
 }
 const {data:{session}}=await cloudClient.auth.getSession(),on=!!session;
 if(session && window.financeCacheSlotId!==window.localStorage.getItem('pf_active_user_id')){
  recordSyncReady=false;
  clearTimeout(recordSyncPushTimer);
  await window.financeScopeSwitch(session);
  location.reload();return null;
 }
 setFinanceAccessGate(session);
 $('cloudLoggedOut').style.display=on?'none':'block';
 $('cloudLoggedIn').style.display=on?'block':'none';
 if(on){
  $('cloudUser').textContent='Signed in as '+(session.user.email||session.user.id);
  cloudSetStatus('Authenticated • loading canonical realtime cloud data…');
  if(window.__financeInitComplete===true)setTimeout(()=>startRealtimeRecordSync(),50);
 }else{
  recordSyncReady=false;
  cloudSetStatus('Connected to Supabase • sign in to access your finance database');
 }
 return session;
}
async function cloudClaim(){
 if(window.financeActiveUserId&&!window.financeIsOwner){$('cloudResult').textContent='Your finance account is ready.';return;}
 const {error}=await cloudClient.rpc('claim_finance_database');
 $('cloudResult').textContent=error?'Claim failed: '+error.message:'Finance database ownership verified.';
}
function cloudAccountRows(){return accounts.map(a=>({
 id:a.id,bank:a.bank,name:a.name,ending:a.ending||null,type:a.type,balance:Number(a.balance||0),
 balance_label:a.balanceLabel||null,credit_limit:Number(a.extra?.['Credit Limit']||0)||null,
 bank_available:a.extra?.['Bank Available']!=null?Number(a.extra['Bank Available']):null,
 current_outstanding:a.extra?.['Current Outstanding']!=null?Number(a.extra['Current Outstanding']):null,
 extra:a.extra||{}
}));}
function cloudTxRows(){return normalizedTx(true).map(t=>({id:t._id,account_id:t.account,physical_card_ending:t.physicalCardEnding||null,transaction_date:t.date,posting_date:t.posting||null,description:t.description,amount:Number(t.amount||0),currency:t.currency||financeBaseCurrency(),category:t.category||null,subcategory:t.subcategory||null,kind:t.kind||null,source:t.source||null,note:t.note||null,statement_month:t.statementMonth||null,is_manual:!!t.manual,is_imported:!!t.imported,status:transactionActions[t._id]?.status||'active'}));}
function cloudInstRows(){return installments.map(p=>({id:p.id,card_id:p.cardId,linked_transaction_id:p.linkedTransactionId||null,description:p.description,category:p.category||null,subcategory:p.subcategory||null,original_amount:Number(p.fullAmount||0),months:Number(p.months||1),start_month:p.startMonth||null,paid_installments:Number(p.paidInstallments||0),manual_remaining:p.manualRemaining!=null?Number(p.manualRemaining):null,monthly_fee:Number(p.monthlyFee||0),source:p.source||null,plan_type:p.planType||'purchase',status:'active'}));}
function cloudPayRows(){return cardPaymentPlan.map(p=>({id:p.id,account_id:p.accountId,payment_month:p.month,amount:p.amount==null?null:Number(p.amount),due_date:p.due||null,label:p.label||null,source:p.source||null,note:JSON.stringify({note:p.note||'',paidAmount:Number(p.paidAmount||0),paymentHistory:p.paymentHistory||[],upcomingOnly:!!p.upcomingOnly}),paid:!!p.paid}));}
async function cloudUpsert(table,rows){for(let i=0;i<rows.length;i+=100){const {error}=await cloudClient.from(table).upsert(rows.slice(i,i+100));if(error)throw new Error(table+': '+error.message);}}






function getCloudMeta(){
 try{return {...{initialized:false,deviceTrusted:false,lastSyncedAt:'',pending:false},...(JSON.parse(localStorage.getItem(CLOUD_META_KEY)||'{}')||{})};}
 catch(_){return {initialized:false,deviceTrusted:false,lastSyncedAt:'',pending:false};}
}
function setCloudMeta(patch){
 const next={...getCloudMeta(),...patch};
 localStorage.setItem(CLOUD_META_KEY,JSON.stringify(next));
 updateCloudSyncPanel();
 return next;
}
function localSyncSummary(){
 const tx=normalizedTx(true);
 const deleted=tx.filter(t=>transactionActions[t._id]?.status==='deleted');
 const excluded=tx.filter(t=>transactionActions[t._id]?.status==='excluded-duplicate');
 const activeTx=tx.filter(t=>transactionActions[t._id]?.status!=='deleted');

 return {
  accounts:accounts.length,
  transactions:activeTx.length,
  transportRows:tx.length,
  deletedAuditRows:deleted.length,
  excludedDuplicateRows:excluded.length,
  manual:manualTransactions.length,
  imported:importedTransactions.length,
  installments:installments.length,
  paymentRows:cardPaymentPlan.length,
  outgoings:outgoings.length,
  categories:Object.keys(categories||{}).length,
  cashFlowRows:(cashFlowLedger||[]).filter(x=>x.status!=='reversed').length
 };
}

function syncSummaryFromSnapshot(s){
 if(!s||typeof s!=='object')return null;
 const actions=s.transactionActions||{};
 const resetIds=new Set(Array.isArray(s.resetCardIds)?s.resetCardIds:[]);
 const baseRows=BASE.transactions
  .map((t,i)=>({...t,_id:'tx'+i}))
  .filter(t=>!resetIds.has(t.account));
 const imported=(s.importedTransactions||[]).map((t,i)=>({...t,_id:t._id||('import'+i)}));
 const manual=(s.manualTransactions||[]).map((t,i)=>({...t,_id:t._id||('manual'+i)}));
 const rows=[...baseRows,...imported,...manual];
 const deleted=rows.filter(t=>actions[t._id]?.status==='deleted');
 const excluded=rows.filter(t=>actions[t._id]?.status==='excluded-duplicate');
 const active=rows.filter(t=>actions[t._id]?.status!=='deleted');

 return {
  accounts:accounts.length,
  transactions:active.length,
  transportRows:rows.length,
  deletedAuditRows:deleted.length,
  excludedDuplicateRows:excluded.length,
  manual:manual.length,
  imported:imported.length,
  installments:(s.installments||[]).length,
  paymentRows:(s.cardPaymentPlan||[]).length,
  outgoings:(s.outgoings||[]).length,
  categories:Object.keys(s.categories||{}).length,
  cashFlowRows:(s.cashFlowLedger||[]).filter(x=>x.status!=='reversed').length
 };
}

function compareSyncSummaries(local,cloud){
 if(!local||!cloud)return {match:false,differences:['Cloud summary unavailable']};
 const fields=['accounts','transactions','manual','imported','installments','paymentRows','outgoings','categories','cashFlowRows','deletedAuditRows','excludedDuplicateRows'];
 const differences=fields
  .filter(k=>Number(local[k]||0)!==Number(cloud[k]||0))
  .map(k=>`${k}: local ${Number(local[k]||0)} / cloud ${Number(cloud[k]||0)}`);
 return {match:differences.length===0,differences};
}
function renderLocalSyncSummary(){
 const el=$('cloudLocalSummary'); if(!el)return;
 const x=localSyncSummary();
 el.innerHTML=`<b>Local data on this device:</b> ${x.accounts} accounts • <b>${x.transactions} active transactions</b> (${x.manual} manual / ${x.imported} imported) • ${x.deletedAuditRows} deleted audit row${x.deletedAuditRows===1?'':'s'} • ${x.excludedDuplicateRows} duplicate-excluded row${x.excludedDuplicateRows===1?'':'s'} • ${x.installments} installments • ${x.paymentRows} payment-plan rows • ${x.cashFlowRows} cash-flow rows • ${x.outgoings} outgoings • ${x.categories} category groups.<div class="meta" style="margin-top:5px">Cloud transport may contain ${x.transportRows} transaction rows because deleted/audit records are preserved for history. Only ${x.transactions} are active.</div>`;
}

// Reconcile the derived planner projection only; the ledger is the proof.
function verifiedPlannerIncomeRepair(local,remote,localLedger,remoteLedger){
 const keys=['budgetMonth','deductFromIncome','incomeDecisionVersion'];
 const omit=(o,k)=>Object.fromEntries(Object.entries(o).filter(([x])=>!k.includes(x)));
 const sig=syncRecordValue;
 if(!local||!remote||sig(omit(local,['paymentHistory']))!==sig(omit(remote,['paymentHistory'])))return false;
 const a=local.paymentHistory,b=remote.paymentHistory;
 if(!Array.isArray(a)||!Array.isArray(b)||!a.length||a.length!==b.length||sig(a)===sig(b))return false;
 const used=new Set();
 return a.every((h,i)=>{
  const cloud=b[i],id=h?.ledgerId;
  if(!h?.restoredFromLedger||typeof id!=='string'||!id||used.has(id)||cloud?.ledgerId!==id||h.mirrored||cloud.mirrored)return false;
  used.add(id);
  if(sig(omit(h,keys))!==sig(omit(cloud,keys)))return false;
  if(keys.some(k=>Object.hasOwn(h,k)&&h[k]!==cloud[k]))return false;
  if(cloud.incomeDecisionVersion!=='V91-migrated'||!/^\d{4}-(0[1-9]|1[0-2])$/.test(cloud.budgetMonth||'')||typeof cloud.deductFromIncome!=='boolean')return false;
  const rows=localLedger.filter(r=>r.id===id),actual=remoteLedger.filter(r=>r.id===id);
  if(rows.length!==1||actual.length!==1||sig(rows[0])!==sig(actual[0]))return false;
  const r=rows[0];
  return r.type==='card-payment'&&r.status==='active'&&r.targetId===local.accountId&&r.targetPaymentMonth===local.month&&
    r.date===h.date&&r.amount===h.amount&&r.sourceId===h.sourceId&&r.month===cloud.budgetMonth&&r.deductFromIncome===cloud.deductFromIncome;
 });
}

function plannerIncomeRepairFromRows(id,cloudRows){
 const local=cardPaymentPlan.filter(p=>syncStableId('card_payment_plan',p)===id);
 const remote=cloudRows.filter(r=>r.section==='card_payment_plan'&&r.record_id===id&&!r.deleted_at);
 const related=cloudRows.filter(r=>r.section==='cash_flow_ledger'&&!r.deleted_at).map(r=>r.data);
 if(local.length!==1||remote.length!==1||!verifiedPlannerIncomeRepair(local[0],remote[0].data,cashFlowLedger,related))return null;
 return {plan:local[0],remote:remote[0]};
}

function plannerIncomeWorkspaceScope(){return JSON.stringify([window.financeActiveUserId,window.financeWorkspaceUserId,window.financePageFingerprint]);}

async function useVerifiedPlannerIncomeMetadata(id,expectedLocal,expectedRemote,expectedScope){
 const allowed=()=>!recordSyncPushBusy&&!recordSyncPullBusy&&!recordSyncApplying&&
  !window.financeSharedWorkspace&&!window.financeRestrictedOwnAccess&&
  (!window.financeSectionPermission||window.financeSectionPermission('card_payment_plan')==='edit')&&
  !recordPendingDeletes.some(r=>r.section==='card_payment_plan'||r.section==='cash_flow_ledger');
 if(!allowed()||plannerIncomeWorkspaceScope()!==expectedScope)throw new Error('Wait for the current sync and check editing access.');
 const rows=syncRowsForAccess(await recordFetchAll());
 if(!allowed()||plannerIncomeWorkspaceScope()!==expectedScope)throw new Error('The sync or workspace changed. Check the differences again.');
 const match=plannerIncomeRepairFromRows(id,rows);
 if(!match||syncRecordValue(match.plan)!==expectedLocal||syncRecordValue(match.remote.data)!==expectedRemote)throw new Error('The payment records changed. No changes applied.');
 const beforeStorage=localStorage.getItem('pf_card_payment_plan');
 const beforeBaseline=localStorage.getItem(RECORD_SYNC_BASELINE_KEY);
 const nextHistory=JSON.parse(JSON.stringify(match.remote.data.paymentHistory));
 const plans=cardPaymentPlan.map(p=>p===match.plan?{...p,paymentHistory:nextHistory}:p);
 const baseline={...recordSyncBaseline(),['card_payment_plan|'+id]:expectedRemote};
 saveRecoverySnapshot('before-verified-planner-income-metadata');
 try{
  localStorage.setItem('pf_card_payment_plan',JSON.stringify(plans));
  localStorage.setItem(RECORD_SYNC_BASELINE_KEY,JSON.stringify(baseline));
 }catch(error){
  for(const [k,v] of [['pf_card_payment_plan',beforeStorage],[RECORD_SYNC_BASELINE_KEY,beforeBaseline]]){
   if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v);
  }
  throw error;
 }
 match.plan.paymentHistory=nextHistory;
 await financeDB.save();
 // No push: the plan now matches the cloud and the ledger was not changed.
 if(typeof renderDashboard==='function')renderDashboard();
 await renderCloudReconciliation();
 return true;
}

async function useCloudBankBalanceValue(accountId,expectedLocal,expectedCloud){
 if(recordSyncPushBusy||recordSyncApplying)throw new Error('A sync is running. Please try again shortly.');
 if(window.financeSectionPermission&&window.financeSectionPermission('bank_balance_overrides')!=='edit')throw new Error('Balance editing permission is required.');
 const remote=(await recordFetchAll()).find(r=>r.section==='bank_balance_overrides'&&r.record_id===RECORD_SYNC_SINGLETON&&!r.deleted_at);
 if(recordSyncPushBusy||recordSyncApplying)throw new Error('A sync is running. Please try again shortly.');
 if(!remote||syncRecordValue(bankBalanceOverrides[accountId])!==syncRecordValue(expectedLocal)||syncRecordValue(remote.data[accountId])!==syncRecordValue(expectedCloud))throw new Error('This balance changed. Refresh the differences before choosing.');
 saveRecoverySnapshot('before-use-cloud-bank-balance');
 const baseline=recordSyncBaseline(),key=`bank_balance_overrides|${RECORD_SYNC_SINGLETON}`;
 const old=baseline[key]?JSON.parse(baseline[key]):{...remote.data};
 if(expectedCloud===undefined){delete bankBalanceOverrides[accountId];delete old[accountId];}
 else{bankBalanceOverrides[accountId]=expectedCloud;old[accountId]=expectedCloud;}
 baseline[key]=syncRecordValue(old);
 localStorage.setItem(RECORD_SYNC_BASELINE_KEY,JSON.stringify(baseline));
 localStorage.setItem('pf_bank_balance_overrides',JSON.stringify(bankBalanceOverrides));
 if(typeof renderAccounts==='function')renderAccounts();
 if(typeof renderDashboard==='function')renderDashboard();
 scheduleRecordPush('chosen-cloud-bank-balance');
 await renderCloudReconciliation();
 return true;
}
var cloudReconciliationPromise=null;
var cloudDiffExpanded=false;
function renderCloudReconciliation(){
 if(cloudReconciliationPromise)return cloudReconciliationPromise;
 cloudReconciliationPromise=renderCloudReconciliationOnce().finally(()=>{cloudReconciliationPromise=null;});
 return cloudReconciliationPromise;
}
function syncRowsForAccess(rows,editOnly=false){return rows.filter(r=>!window.financeSectionPermission||(editOnly?window.financeSectionPermission(r.section)==='edit':['view','edit'].includes(window.financeSectionPermission(r.section))));}
async function renderCloudReconciliationOnce(){
 const el=$('cloudReconciliation');
 if(!el||!cloudClient)return;
 const {data:{session}}=await cloudClient.auth.getSession();
 if(!session){el.innerHTML='<b>Local vs Cloud:</b> Sign in to compare.';return;}
 try{
  const cloudRows=syncRowsForAccess(await recordFetchAll());
  const detailScroll=$('cloudDiffDetails')?.scrollTop||0;
  const active=cloudRows.filter(r=>!r.deleted_at);
  if(!active.length){el.className='notice danger';el.innerHTML='<b>Local vs Cloud:</b> No active cloud records found.';return;}
  const localRows=syncRowsForAccess(buildRecordSyncRowsFromState());
  const key=r=>`${r.section}|${r.record_id}`;
  const localMap=new Map(localRows.map(r=>[key(r),r]));
  const cloudMap=new Map(active.map(r=>[key(r),r]));
  const missing=[...localMap.keys()].filter(k=>!cloudMap.has(k));
  const unexpected=[...cloudMap.keys()].filter(k=>!localMap.has(k));
  const stable=v=>{
   if(Array.isArray(v))return v.map(stable);
   if(v&&typeof v==='object'){
    const o={}; Object.keys(v).sort().forEach(k=>{o[k]=stable(v[k])}); return o;
   }
   return v;
  };
  const same=(a,b)=>syncRecordValue(a)===syncRecordValue(b);
  const fieldDiffs=(a,b,path='')=>{
   const out=[],aa=(a&&typeof a==='object')?a:{},bb=(b&&typeof b==='object')?b:{};
   [...new Set([...Object.keys(aa),...Object.keys(bb)])].sort().forEach(k=>{
    const p=path?path+'.'+k:k, av=aa[k], bv=bb[k];
    if(same(av,bv))return;
    if(av&&bv&&!Array.isArray(av)&&!Array.isArray(bv)&&typeof av==='object'&&typeof bv==='object')out.push(...fieldDiffs(av,bv,p));
    else out.push({field:p,local:av,cloud:bv});
   }); return out;
  };
  const different=[...localMap.keys()].filter(k=>cloudMap.has(k)&&!same(localMap.get(k).data,cloudMap.get(k).data));
  const plannerIncomeButtons=[];
  const detail=different.map(k=>({key:k,section:localMap.get(k).section,recordId:localMap.get(k).record_id,diffs:fieldDiffs(localMap.get(k).data,cloudMap.get(k).data)}));
  const local=localSyncSummary();
  const mismatch=!!(missing.length||unexpected.length||different.length);
  localStorage.setItem(CLOUD_META_KEY,JSON.stringify({...getCloudMeta(),reconciliationMismatch:mismatch}));
  if($('cloudPendingState'))$('cloudPendingState').textContent=mismatch?'Reconciliation needed':getCloudMeta().pending?'Pending':'Protected Auto Sync • Up to Date';
  if(!missing.length&&!unexpected.length&&!different.length){
   el.className='notice success';
   el.innerHTML=`<b>Local vs Cloud: EXACT MATCH</b> • ${active.length} canonical records • ${local.transactions} active transactions • ${local.installments} installments • ${local.paymentRows} payment-plan rows • ${local.cashFlowRows} active cash-flow rows.<div class="meta" style="margin-top:5px">Every local record key and value matches the live cloud database.</div>`;
  }else{
   const esc=v=>String(v==null?'':(typeof v==='object'?JSON.stringify(v):v)).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
   const balanceChoices=[];
   if(!window.financeSharedWorkspace&&!window.financeRestrictedOwnAccess&&
      (!window.financeSectionPermission||window.financeSectionPermission('card_payment_plan')==='edit')){
    const options=detail.filter(x=>x.section==='card_payment_plan').map(x=>x.recordId);
    options.forEach(id=>{
     const verified=plannerIncomeRepairFromRows(id,cloudRows);
     if(!verified)return;
     const localValue=syncRecordValue(verified.plan),remoteValue=syncRecordValue(verified.remote.data),scope=plannerIncomeWorkspaceScope();
     const button=document.createElement('button');button.type='button';button.className='btn small';
     button.textContent='Use verified income links: '+accountName(verified.plan.accountId)+' / '+verified.plan.month;
     button.onclick=async()=>{button.disabled=true;try{await useVerifiedPlannerIncomeMetadata(id,localValue,remoteValue,scope);}
      catch(error){cloudSetStatus(error.message);button.disabled=false;}};
     // The mismatch markup below resets the container; attach once constructed.
     plannerIncomeButtons.push(button);
    });
   }
   const rows=detail.flatMap(x=>x.diffs.map(d=>{
    const balance=x.section==='bank_balance_overrides'&&!d.field.includes('.')&&(!window.financeSectionPermission||window.financeSectionPermission(x.section)==='edit');
    const choice=balance?balanceChoices.push(d)-1:-1;
    const label=balance?`${accountName(d.field)} • saved balance adjustment`:d.field;
    return `<tr><td>${esc(x.section)}</td><td>${esc(x.recordId)}</td><td>${esc(label)}</td><td><code>${esc(d.local)}</code></td><td><code>${esc(d.cloud)}</code></td><td>${balance?`<button type="button" class="btn small" data-use-cloud-bank="${choice}">Use cloud value</button>`:'—'}</td></tr>`;
   })).slice(0,500).join('');
   const missingRows=missing.slice(0,50).map(k=>`<li>Missing in cloud: <code>${esc(k)}</code></li>`).join('');
   const unexpectedRows=unexpected.slice(0,100).map(k=>`<li>Cloud only: <code>${esc(k)}</code></li>`).join('');
   const cloudActions=cloudMap.get(`transaction_actions|${RECORD_SYNC_SINGLETON}`)?.data||{};
   const cloudOnlyRows=unexpected.map(k=>{
    const r=cloudMap.get(k),d=r?.data||{},action=cloudActions[r?.record_id]?.status||'';
    const date=d.date||d.transactionDate||d.importedAt||d.createdAt||'';
    const accountId=d.account||d.accountId||d.sourceId||d.cardId||'';
    const description=d.description||d.label||d.fileName||d.name||'';
    const amount=d.amount??d.fullAmount??'';
    return `<tr><td>${esc(r.section)}</td><td><code>${esc(r.record_id)}</code></td><td>${esc(date)}</td><td>${esc(accountId)}</td><td>${esc(description)}</td><td>${esc(amount)}</td><td>${esc(action||'—')}</td></tr>`;
   }).join('');
   const bySection={};unexpected.forEach(k=>{const section=k.split('|')[0];bySection[section]=(bySection[section]||0)+1});
   const sectionSummary=Object.entries(bySection).sort((a,b)=>b[1]-a[1]).map(([section,count])=>`${esc(section)}: ${count}`).join(' • ');
   el.className='notice danger';
   el.innerHTML=`<b>⚠ Local vs Cloud: DATA MISMATCH</b><div class="meta" style="margin-top:5px">${missing.length} missing • ${unexpected.length} unexpected • ${different.length} records with value differences.</div><div class="meta" style="margin-top:5px">Cloud-only records by dataset: ${sectionSummary||'none'}.</div><button type="button" class="btn" id="cloudDiffToggle" style="margin-top:10px">View Differences</button><div id="cloudDiffDetails" style="display:none;margin-top:10px;max-height:420px;overflow:auto"><div class="meta">Cloud-only records are shown for review. A deleted audit status means the transaction should not be restored as active.</div><div class="tableWrap"><table class="rentalTable"><thead><tr><th>Dataset</th><th>Record</th><th>Date</th><th>Account</th><th>Description</th><th>Amount</th><th>Action status</th></tr></thead><tbody>${cloudOnlyRows||'<tr><td colspan="7">No cloud-only records.</td></tr>'}</tbody></table></div><ul style="margin:10px 0 10px 18px">${missingRows}${unexpectedRows}</ul><div class="tableWrap"><table class="rentalTable"><thead><tr><th>Dataset</th><th>Record</th><th>Field</th><th>This device</th><th>Cloud</th><th>Resolve</th></tr></thead><tbody>${rows||'<tr><td colspan="6">No field-level value differences.</td></tr>'}</tbody></table></div><div class="meta" style="margin-top:8px">Balance adjustments are used to calculate the displayed account balance. Use cloud value replaces only the selected device adjustment; other local edits are kept. Showing up to 500 field differences.</div></div>`;
   {
    const button=document.createElement('button');button.type='button';button.className='btn primary';button.id='cloudResolveUseLatest';button.textContent='Use latest cloud on this device';
    const note=document.createElement('p');note.className='meta';note.textContent='Replace this device’s cached records together from the cloud. A recovery backup keeps your current device data; this action uploads nothing.';
    el.insertBefore(note,el.querySelector('#cloudDiffToggle'));el.insertBefore(button,el.querySelector('#cloudDiffToggle'));
    button.onclick=async()=>{button.disabled=true;try{await cloudDownloadAll();}catch(error){cloudSetStatus(error.message);button.disabled=false;}};
   }
   plannerIncomeButtons.forEach(button=>el.insertBefore(button,el.querySelector('#cloudDiffToggle')));
   el.querySelectorAll('[data-use-cloud-bank]').forEach(button=>{button.onclick=async()=>{button.disabled=true;try{const d=balanceChoices[Number(button.dataset.useCloudBank)];await useCloudBankBalanceValue(d.field,d.local,d.cloud);}catch(error){cloudSetStatus(error.message);button.disabled=false;}};});
   const b=$('cloudDiffToggle'),d=$('cloudDiffDetails');
   if(b&&d){
    d.style.display=cloudDiffExpanded?'block':'none';d.scrollTop=detailScroll;
    b.textContent=cloudDiffExpanded?'Hide Differences':'View Differences';
    b.setAttribute('aria-expanded',String(cloudDiffExpanded));
    b.onclick=()=>{cloudDiffExpanded=!cloudDiffExpanded;d.style.display=cloudDiffExpanded?'block':'none';b.textContent=cloudDiffExpanded?'Hide Differences':'View Differences';b.setAttribute('aria-expanded',String(cloudDiffExpanded));};
   }
  }
 }catch(e){
  el.className='notice danger';
  el.innerHTML=`<b>Local vs Cloud:</b> Check failed • ${String(e.message||e)}`;
 }
}
var cloudPanelReconciliationTimer=null;
function updateCloudSyncPanel(remoteInitialized=null){
 const m=getCloudMeta();
 const restricted=window.financeSharedWorkspace||window.financeRestrictedOwnAccess;
 if($('recoveryCenter'))$('recoveryCenter').style.display=restricted?'none':'';
 if($('cloudInitialState'))$('cloudInitialState').textContent=(remoteInitialized===true||m.initialized)?'Completed':'Not Completed';
 if($('cloudLastSynced'))$('cloudLastSynced').textContent=m.lastSyncedAt?new Date(m.lastSyncedAt).toLocaleString():'Never';
 if($('cloudPendingState'))$('cloudPendingState').textContent=m.reconciliationMismatch?'Reconciliation needed':m.pending?'Pending':'Protected Auto Sync • Up to Date';
 if($('cloudDeviceState'))$('cloudDeviceState').textContent=m.deviceTrusted?'Verified Device • Auto Two-Way':'Protected';
 const initBtn=$('cloudInitialUpload'), syncBtn=$('cloudUpload'), loadBtn=$('cloudDownload');
 if(initBtn){initBtn.style.display=restricted||(m.initialized&&m.deviceTrusted)?'none':'inline-flex';}
 if(syncBtn){syncBtn.disabled=!(m.initialized&&m.deviceTrusted);}
 if(loadBtn){loadBtn.disabled=remoteInitialized===false;}
 // The hidden sync page used to fetch and compare the entire database on every
 // metadata update, stacking redundant network requests during each save.
 if(activeViewId()==='cloudSync'){
  renderLocalSyncSummary();
  clearTimeout(cloudPanelReconciliationTimer);
  cloudPanelReconciliationTimer=setTimeout(()=>{
   cloudPanelReconciliationTimer=null;
   if(activeViewId()==='cloudSync')renderCloudReconciliation();
  },120);
 }
}
async function cloudInspectState(){
 // The old settings snapshot belongs to the primary database only.
 if(window.financeAdditionalWorkspace)return {initialized:false,value:null,updatedAt:''};
 if(window.financeSharedWorkspace||(window.financeActiveUserId&&!window.financeIsOwner))return {initialized:false,value:null,updatedAt:''};
 if(!cloudClient)return {initialized:false,value:null,updatedAt:''};
 const {data:{session}}=await cloudClient.auth.getSession();
 if(!session)return {initialized:false,value:null,updatedAt:''};
 const {data,error}=await cloudClient.from('settings').select('value,updated_at').eq('key','app_state').maybeSingle();
 if(error){console.warn('Cloud state check failed',error);return {initialized:false,value:null,updatedAt:''};}
 const value=data?.value||null;
 return {initialized:!!(value?.syncInitialized),value,updatedAt:data?.updated_at||value?.savedAt||''};
}


const RECOVERY_KEY='pf_recovery_snapshots_v138';
const RECOVERY_LIMIT=8;
// Web Storage shares a small quota with the live workspace. Limit the history
// by serialized UTF-16 size as well as count; always retain a complete newest copy.
const RECOVERY_MAX_CHARS=512*1024;

function rawLocalRecoveryState(reason='manual'){
 return {
  version:320,
  createdAt:new Date().toISOString(),
  reason,
  financeSettings:JSON.parse(JSON.stringify(financeSettings||{})),
  categories:JSON.parse(JSON.stringify(categories||{})),
  installments:JSON.parse(JSON.stringify(installments||[])),
  deletedInstallmentIds:[...deletedInstallmentIds],
  merchantRules:JSON.parse(JSON.stringify(merchantRules||{})),
  txOverrides:JSON.parse(JSON.stringify(txOverrides||{})),
  incomePlan:JSON.parse(JSON.stringify(incomePlan||{})),
  manualTransactions:JSON.parse(JSON.stringify(manualTransactions||[])),
  importedTransactions:JSON.parse(JSON.stringify(importedTransactions||[])),
  importHistory:JSON.parse(JSON.stringify(importHistory||[])),
  cashFlowLedger:JSON.parse(JSON.stringify(cashFlowLedger||[])),
  outgoings:JSON.parse(JSON.stringify(outgoings||[])),
  duplicateDecisions:JSON.parse(JSON.stringify(duplicateDecisions||{})),
  statementRule:JSON.parse(JSON.stringify(statementRule||{})),
  transactionActions:JSON.parse(JSON.stringify(transactionActions||{})),
  bankBalanceOverrides:JSON.parse(JSON.stringify(bankBalanceOverrides||{})),
  customBanks:JSON.parse(JSON.stringify(customBanks||[])),
  customCreditCards:JSON.parse(JSON.stringify(customCreditCards||[])),
  investmentsHoldings:JSON.parse(JSON.stringify(typeof invHoldings!=='undefined'?invHoldings:[])),
  investmentsTrades:JSON.parse(JSON.stringify(typeof invTrades!=='undefined'?invTrades:[])),
  rentalBookings:JSON.parse(JSON.stringify(typeof rentalBookings!=='undefined'?rentalBookings:[])),
  rentalExpenses:JSON.parse(JSON.stringify(typeof rentalExpenses!=='undefined'?rentalExpenses:[])),
  rentalBlocks:JSON.parse(JSON.stringify(typeof rentalBlocks!=='undefined'?rentalBlocks:[])),
  rentalUnits:JSON.parse(JSON.stringify(typeof rentalUnits!=='undefined'?rentalUnits:[])),
  goldAssets:JSON.parse(JSON.stringify(typeof goldAssets!=='undefined'?goldAssets:[])),
  goldZakatHistory:JSON.parse(JSON.stringify(typeof goldZakatHistory!=='undefined'?goldZakatHistory:[])),
  goldSaleHistory:JSON.parse(JSON.stringify(typeof goldSaleHistory!=='undefined'?goldSaleHistory:[])),
  goldMarket:JSON.parse(JSON.stringify(typeof goldMarket!=='undefined'?goldMarket:{})),
  statementFormats:JSON.parse(JSON.stringify(typeof statementFormats!=='undefined'?statementFormats:[])),
  resetCardIds:[...resetCardIds],
  cardResetHistory:JSON.parse(JSON.stringify(cardResetHistory||[])),
  cardPaymentPlan:JSON.parse(JSON.stringify(cardPaymentPlan||[])),
  localSummary:localSyncSummary()
 };
}

function getRecoverySnapshots(){
 try{
  const x=JSON.parse(localStorage.getItem(RECOVERY_KEY)||'[]');
  return Array.isArray(x)?x:[];
 }catch(_){return []}
}

function saveRecoverySnapshot(reason='manual'){
 const snap=rawLocalRecoveryState(reason);
 const arr=[snap,...getRecoverySnapshots()].slice(0,RECOVERY_LIMIT);
 let serialized=JSON.stringify(arr);
 while(arr.length>1&&serialized.length>RECOVERY_MAX_CHARS){arr.pop();serialized=JSON.stringify(arr);}
 for(;;){
  try{localStorage.setItem(RECOVERY_KEY,serialized);break;}
  catch(error){
   const quota=error?.name==='QuotaExceededError'||error?.name==='NS_ERROR_DOM_QUOTA_REACHED'||error?.code===22||error?.code===1014;
   if(!quota)throw error;
   if(arr.length===1)throw new Error('Device storage is full and a recovery backup could not be saved. Export a backup from Cloud & Sync before freeing browser storage, then retry.');
   // setItem is atomic: leave the existing backups intact until a smaller
   // replacement succeeds. Never clear live finance records to make room.
   arr.pop();serialized=JSON.stringify(arr);
  }
 }
 renderRecoveryStatus();
 return snap;
}

function renderRecoveryStatus(msg=''){
 const count=getRecoverySnapshots().length;
 if($('recoverySnapshotCount'))$('recoverySnapshotCount').textContent=`${count} local backup${count===1?'':'s'}`;
 if(msg&&$('recoveryStatus'))$('recoveryStatus').textContent=msg;
}

function persistRecoveredState(){
 localStorage.setItem('pf_finance_settings',JSON.stringify(financeSettings));
 localStorage.setItem('pf_categories',JSON.stringify(categories));
 localStorage.setItem('pf_installments',JSON.stringify(installments));
 localStorage.setItem('pf_deleted_installment_ids',JSON.stringify([...deletedInstallmentIds]));
 localStorage.setItem('pf_merchant_rules',JSON.stringify(merchantRules));
 localStorage.setItem('pf_tx_overrides',JSON.stringify(txOverrides));
 localStorage.setItem('pf_income_plan',JSON.stringify(incomePlan));
 localStorage.setItem('pf_manual_transactions',JSON.stringify(manualTransactions));
 localStorage.setItem('pf_imported_transactions',JSON.stringify(importedTransactions));
 localStorage.setItem('pf_import_history',JSON.stringify(importHistory));
 localStorage.setItem('pf_cash_flow_ledger',JSON.stringify(cashFlowLedger));
 localStorage.setItem('pf_outgoings',JSON.stringify(outgoings));
 localStorage.setItem('pf_duplicate_decisions',JSON.stringify(duplicateDecisions));
 localStorage.setItem('pf_statement_rule',JSON.stringify(statementRule));
 localStorage.setItem('pf_transaction_actions',JSON.stringify(transactionActions));
 localStorage.setItem('pf_bank_balance_overrides',JSON.stringify(bankBalanceOverrides));
 localStorage.setItem('pf_reset_card_ids',JSON.stringify([...resetCardIds]));
 localStorage.setItem('pf_card_reset_history',JSON.stringify(cardResetHistory));
 localStorage.setItem('pf_card_payment_plan',JSON.stringify(cardPaymentPlan));
 localStorage.setItem('pf_custom_banks',JSON.stringify(Array.isArray(customBanks)?customBanks:[]));
 localStorage.setItem('pf_custom_credit_cards',JSON.stringify(Array.isArray(customCreditCards)?customCreditCards:[]));
 localStorage.setItem('pf_investments_holdings',JSON.stringify(invHoldings||[]));
 localStorage.setItem('pf_investments_trades',JSON.stringify(invTrades||[]));
 localStorage.setItem('pf_rental_bookings',JSON.stringify(rentalBookings||[]));
 localStorage.setItem('pf_rental_expenses',JSON.stringify(rentalExpenses||[]));
 localStorage.setItem('pf_rental_blocks',JSON.stringify(rentalBlocks||[]));
 localStorage.setItem('pf_rental_units',JSON.stringify(rentalUnits||[]));
 localStorage.setItem('pf_gold_assets',JSON.stringify(goldAssets||[]));
 localStorage.setItem('pf_gold_zakat_history',JSON.stringify(goldZakatHistory||[]));
 localStorage.setItem('pf_gold_sale_history',JSON.stringify(goldSaleHistory||[]));
 localStorage.setItem('pf_gold_market',JSON.stringify(goldMarket||{}));
 localStorage.setItem('pf_statement_formats',JSON.stringify(statementFormats||[]));
}

function applyRecoverySnapshot(snap){
 if(!snap||typeof snap!=='object')return false;
 // STRICT REPLACE: never fall back to stale in-memory values during a restore.
 financeSettings=(snap.financeSettings&&typeof snap.financeSettings==='object')?JSON.parse(JSON.stringify(snap.financeSettings)):{loans:[],cardCycles:{}};
 categories=(snap.categories&&typeof snap.categories==='object')?JSON.parse(JSON.stringify(snap.categories)):JSON.parse(JSON.stringify(BASE.categoryTree));
 installments=Array.isArray(snap.installments)?JSON.parse(JSON.stringify(snap.installments)):[];
 deletedInstallmentIds=new Set(Array.isArray(snap.deletedInstallmentIds)?snap.deletedInstallmentIds:[]);
 merchantRules=(snap.merchantRules&&typeof snap.merchantRules==='object')?JSON.parse(JSON.stringify(snap.merchantRules)):{};
 txOverrides=(snap.txOverrides&&typeof snap.txOverrides==='object')?JSON.parse(JSON.stringify(snap.txOverrides)):{};
 incomePlan=(snap.incomePlan&&typeof snap.incomePlan==='object')?JSON.parse(JSON.stringify(snap.incomePlan)):{};
 manualTransactions=Array.isArray(snap.manualTransactions)?JSON.parse(JSON.stringify(snap.manualTransactions)):[];
 importedTransactions=Array.isArray(snap.importedTransactions)?JSON.parse(JSON.stringify(snap.importedTransactions)):[];
 importHistory=Array.isArray(snap.importHistory)?JSON.parse(JSON.stringify(snap.importHistory)):[];
 cashFlowLedger=Array.isArray(snap.cashFlowLedger)?JSON.parse(JSON.stringify(snap.cashFlowLedger)):[];
 outgoings=Array.isArray(snap.outgoings)?JSON.parse(JSON.stringify(snap.outgoings)):[];
 duplicateDecisions=(snap.duplicateDecisions&&typeof snap.duplicateDecisions==='object')?JSON.parse(JSON.stringify(snap.duplicateDecisions)):{};
 statementRule=(snap.statementRule&&typeof snap.statementRule==='object')?JSON.parse(JSON.stringify(snap.statementRule)):{cutoffDay:24};
 transactionActions=(snap.transactionActions&&typeof snap.transactionActions==='object')?JSON.parse(JSON.stringify(snap.transactionActions)):{};
 bankBalanceOverrides=(snap.bankBalanceOverrides&&typeof snap.bankBalanceOverrides==='object')?JSON.parse(JSON.stringify(snap.bankBalanceOverrides)):{};
 customBanks=Array.isArray(snap.customBanks)?JSON.parse(JSON.stringify(snap.customBanks)):customBanks;
 customCreditCards=Array.isArray(snap.customCreditCards)?JSON.parse(JSON.stringify(snap.customCreditCards)):customCreditCards;
 if(Array.isArray(snap.investmentsHoldings))invHoldings=JSON.parse(JSON.stringify(snap.investmentsHoldings));
 if(Array.isArray(snap.investmentsTrades))invTrades=JSON.parse(JSON.stringify(snap.investmentsTrades));
 if(Array.isArray(snap.rentalBookings))rentalBookings=JSON.parse(JSON.stringify(snap.rentalBookings));
 if(Array.isArray(snap.rentalExpenses))rentalExpenses=JSON.parse(JSON.stringify(snap.rentalExpenses));
 if(Array.isArray(snap.rentalBlocks))rentalBlocks=JSON.parse(JSON.stringify(snap.rentalBlocks));
 if(Array.isArray(snap.rentalUnits))rentalUnits=JSON.parse(JSON.stringify(snap.rentalUnits));
 if(Array.isArray(snap.goldAssets))goldAssets=JSON.parse(JSON.stringify(snap.goldAssets));
 if(Array.isArray(snap.goldZakatHistory))goldZakatHistory=JSON.parse(JSON.stringify(snap.goldZakatHistory));
 if(Array.isArray(snap.goldSaleHistory))goldSaleHistory=JSON.parse(JSON.stringify(snap.goldSaleHistory));
 if(snap.goldMarket&&typeof snap.goldMarket==='object')goldMarket=JSON.parse(JSON.stringify(snap.goldMarket));
 if(Array.isArray(snap.statementFormats))statementFormats=JSON.parse(JSON.stringify(snap.statementFormats));
 if(typeof syncCustomAccountsIntoAccounts==='function')syncCustomAccountsIntoAccounts();
 resetCardIds=new Set(Array.isArray(snap.resetCardIds)?snap.resetCardIds:[]);
 cardResetHistory=Array.isArray(snap.cardResetHistory)?JSON.parse(JSON.stringify(snap.cardResetHistory)):[];
 cardPaymentPlan=Array.isArray(snap.cardPaymentPlan)?JSON.parse(JSON.stringify(snap.cardPaymentPlan)):[];

 normalizeCardPaymentPlan();
 rebuildTransactions();
 // Do NOT seed old/built-in installments during a strict backup restore.
 ensureLedgerBackedPlannerRows();
 rebuildAllPlannerPaymentsFromLedger();
 normalizeBalanceOffers();
 ensurePartialPaymentFields();
 persistRecoveredState();
 financeDB.save();
 return true;
}

function mergeArrayById(localArr,incomingArr,keyFn){
 const map=new Map();
 (localArr||[]).forEach(x=>map.set(keyFn(x),x));
 (incomingArr||[]).forEach(x=>{
  const k=keyFn(x);
  if(!map.has(k))map.set(k,x);
  else map.set(k,{...map.get(k),...x});
 });
 return [...map.values()];
}

function mergeRecoverySnapshot(snap){
 if(!snap||typeof snap!=='object')return false;

 // Categories: union. Incoming values restore missing user-added categories/subcategories.
 categories={...(snap.categories||{}),...(categories||{})};
 Object.entries(snap.categories||{}).forEach(([cat,subs])=>{
  const curr=Array.isArray(categories[cat])?categories[cat]:[];
  const inc=Array.isArray(subs)?subs:[];
  categories[cat]=[...new Set([...inc,...curr])];
 });

 // Income Plan: preserve current scalar settings but restore missing history entries.
 const incomingIncome=snap.incomePlan||{};
 const currentIncome=incomePlan||{};
 incomePlan={...incomingIncome,...currentIncome};
 const historyKey=x=>`${x.id||''}|${x.date||''}|${x.month||''}|${Number(x.amount||0).toFixed(2)}`;
 if(Array.isArray(incomingIncome.extraIncomeHistory)||Array.isArray(currentIncome.extraIncomeHistory)){
  incomePlan.extraIncomeHistory=mergeArrayById(
   incomingIncome.extraIncomeHistory||[],
   currentIncome.extraIncomeHistory||[],
   historyKey
  );
 }

 // Transactions/import history/payment plans/ledger: merge by stable ids/keys.
 manualTransactions=mergeArrayById(snap.manualTransactions||[],manualTransactions||[],x=>x._id||`${x.date}|${x.description}|${x.amount}`);
 importedTransactions=mergeArrayById(snap.importedTransactions||[],importedTransactions||[],x=>x._id||`${x.date}|${x.description}|${x.amount}`);
 importHistory=mergeArrayById(snap.importHistory||[],importHistory||[],x=>x.id||`${x.fileName}|${x.importedAt}`);
 cashFlowLedger=mergeArrayById(snap.cashFlowLedger||[],cashFlowLedger||[],x=>x.id||cashFlowLedgerKey(x));
 installments=mergeArrayById(snap.installments||[],installments||[],x=>x.id);
 cardPaymentPlan=mergeArrayById(snap.cardPaymentPlan||[],cardPaymentPlan||[],x=>x.id);

 merchantRules={...(snap.merchantRules||{}),...(merchantRules||{})};
 txOverrides={...(snap.txOverrides||{}),...(txOverrides||{})};
 duplicateDecisions={...(snap.duplicateDecisions||{}),...(duplicateDecisions||{})};
 transactionActions={...(snap.transactionActions||{}),...(transactionActions||{})};
 bankBalanceOverrides={...(snap.bankBalanceOverrides||{}),...(bankBalanceOverrides||{})};

 normalizeCardPaymentPlan();
 rebuildTransactions();
 ensureRequiredInstallmentSeeds();
 ensureLedgerBackedPlannerRows();
 rebuildAllPlannerPaymentsFromLedger();
 normalizeBalanceOffers();
 ensurePartialPaymentFields();
 persistRecoveredState();
 financeDB.save();
 return true;
}

function refreshAllFinanceScreens(){
 // V173: retained only for explicit/manual recovery operations.
 // Normal realtime synchronization never calls this.
 const sections=[
  'finance_settings','categories','merchant_rules','tx_overrides','income_plan',
  'duplicate_decisions','statement_rule','transaction_actions','bank_balance_overrides',
  'reset_card_ids','card_reset_history','deleted_installment_ids',
  'manual_transactions','imported_transactions','import_history','cash_flow_ledger',
  'outgoings','installments','card_payment_plan'
 ];
 return renderCurrentPageForSections(sections);
}

function exportRecoverySnapshot(){
 const snap=saveRecoverySnapshot('manual-export');
 const blob=new Blob([JSON.stringify(snap,null,2)],{type:'application/json'});
 const a=document.createElement('a');
 a.href=URL.createObjectURL(blob);
 a.download=`personal-finance-recovery-${new Date().toISOString().replace(/[:.]/g,'-')}.json`;
 document.body.appendChild(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(a.href),500);
 renderRecoveryStatus('Local recovery backup exported. Keep this file until all devices are confirmed.');
}

let cloudEmptyVerifiedAt=0;
let cloudEmptyVerifiedState=null;
const CLOUD_EMPTY_VERIFY_TTL_MS=10*60*1000;
// V180 recovery lock: prevents an intentionally empty cloud from being auto-seeded
// by restored/local data between Purge/Verify and the explicit Step 4 publish.
const RECOVERY_CLOUD_LOCK_KEY='recovery_cloud_lock_v180';
function recoveryCloudLockActive(){return localStorage.getItem(RECOVERY_CLOUD_LOCK_KEY)==='1';}
function setRecoveryCloudLock(active){
 if(active)localStorage.setItem(RECOVERY_CLOUD_LOCK_KEY,'1');
 else localStorage.removeItem(RECOVERY_CLOUD_LOCK_KEY);
}

async function verifyCloudCompletelyEmpty(){
 if(window.financeSharedWorkspace||window.financeRestrictedOwnAccess)throw new Error('Cloud recovery is available only in the administrator’s own workspace.');
 if(!cloudClient)throw new Error('Cloud connection is unavailable.');
 const {data:{session}}=await cloudClient.auth.getSession();
 if(!session)throw new Error('Sign in to Supabase first.');
 const rows=await recordFetchAll();
 const legacy=await cloudInspectState();
 const result={
  empty:rows.length===0&&!legacy.value,
  rowCount:rows.length,
  legacyExists:!!legacy.value,
  activeRowCount:rows.filter(r=>!r.deleted_at).length,
  tombstoneRowCount:rows.filter(r=>!!r.deleted_at).length
 };
 if(result.empty){
  cloudEmptyVerifiedAt=Date.now();
  cloudEmptyVerifiedState=result;
 }else{
  cloudEmptyVerifiedAt=0;
  cloudEmptyVerifiedState=null;
 }
 return result;
}

async function deleteAllCloudFinanceData(){
 if(window.financeSharedWorkspace||window.financeRestrictedOwnAccess)throw new Error('Cloud recovery is available only in the administrator’s own workspace.');
 if(!cloudClient)throw new Error('Cloud connection is unavailable.');
 const {data:{session}}=await cloudClient.auth.getSession();
 if(!session)throw new Error('Sign in to Supabase first.');

 // V184 HARD RECOVERY RESET.
 // Freeze this device BEFORE the first DELETE so no local/realtime path can republish rows.
 setRecoveryCloudLock(true);
 recordSyncReady=false;
 recordSyncPushBusy=true;
 try{
  const beforeRows=await recordFetchAll();
  const beforeLegacy=await cloudInspectState();

  // Physical DELETE, not tombstoning. Every finance row is removed from Supabase.
  // Run a second pass after a short delay to catch any write that was already in flight.
  for(let pass=1;pass<=2;pass++){
   const {error:rowErr}=await cloudClient.from(RECORD_SYNC_TABLE)
     .delete().eq('user_id',window.financeActiveUserId).not('record_id','is',null);
   if(rowErr)throw new Error('Could not physically clear finance_sync_records (pass '+pass+'): '+rowErr.message);

   const {error:stateErr}=await cloudClient.from('settings').delete().eq('key','app_state');
   if(stateErr)throw new Error('Could not clear legacy settings/app_state (pass '+pass+'): '+stateErr.message);
   await new Promise(resolve=>setTimeout(resolve,350));
  }

  // Three independent read-backs. CLEAN is accepted only when every read is physically zero.
  let verification=null;
  for(let check=1;check<=3;check++){
   verification=await verifyCloudCompletelyEmpty();
   if(!verification.empty){
    throw new Error(`Hard purge read-back ${check}/3 FAILED: ${verification.rowCount} total row(s), ${verification.activeRowCount} active, ${verification.tombstoneRowCount} tombstone, legacy app_state=${verification.legacyExists?'YES':'NO'}.`);
   }
   if(check<3)await new Promise(resolve=>setTimeout(resolve,400));
  }

  recordSyncLastCloudUpdatedAt=0;
  recordSyncReady=false;
  setCloudMeta({initialized:false,pending:false,lastSyncedAt:'',lastAutoSyncAt:new Date().toISOString(),lastAutoSyncReason:'v184-hard-cloud-purge'});
  return {beforeRowCount:beforeRows.length,beforeLegacyExists:!!beforeLegacy.value,...verification};
 }finally{
  // Keep normal sync disabled while recovery lock is active; only Step 4 may publish.
  recordSyncPushBusy=false;
  recordSyncReady=false;
 }
}
function clearAllLocalFinanceStorage(){
 const keepKeys=new Set([RECOVERY_KEY,'pf_active_user_id']); // keep recovery snapshots and account ownership
 Object.keys(localStorage).filter(k=>k.startsWith('pf_')&&!keepKeys.has(k)).forEach(k=>localStorage.removeItem(k));
}

async function restoreBackupToLocalOnly(file){
 if(!file)throw new Error('Choose yesterday’s JSON recovery backup first.');
 // Step 3 deliberately trusts a RECENT successful Step 2/Purge verification.
 // Do not immediately run a second cloud read here: realtime/cached reads were producing
 // contradictory results (UI said CLEAN while restore said NOT empty). Step 4 performs
 // a fresh live verification again before anything can be published.
 const verifiedRecently=cloudEmptyVerifiedState?.empty && (Date.now()-cloudEmptyVerifiedAt)<=CLOUD_EMPTY_VERIFY_TTL_MS;
 if(!verifiedRecently){
  throw new Error('Cloud-empty verification is missing or older than 10 minutes. Click 2. Verify Cloud Empty, then restore the backup.');
 }

 const snap=JSON.parse(await file.text());
 if(!snap||typeof snap!=='object'||(!Array.isArray(snap.manualTransactions)&&!Array.isArray(snap.importedTransactions)&&!snap.incomePlan)){
  throw new Error('This does not look like a Personal Finance recovery backup.');
 }

 saveRecoverySnapshot('before-local-backup-restore');
 clearAllLocalFinanceStorage();
 if(!applyRecoverySnapshot(snap))throw new Error('Backup restore failed.');
 persistRecoveredState();
 await financeDB.save();

 // IMPORTANT: restored local data stays LOCAL ONLY until user presses Publish Restored Backup.
 recordSyncReady=false;
 setCloudMeta({initialized:false,deviceTrusted:true,pending:true,lastSyncedAt:'',lastLocalSavedAt:new Date().toISOString()});
 refreshAllFinanceScreens();
 return localSyncSummary();
}

async function publishRestoredBackupToCloud(){
 if(window.financeSharedWorkspace||window.financeRestrictedOwnAccess)throw new Error('Cloud recovery is available only in the administrator’s own workspace.');
 // Step 4 is the ONLY operation allowed to publish while recovery lock is active.
 // Perform a fresh Supabase-only read immediately before upload.
 const emptyCheck=await verifyCloudCompletelyEmpty();
 if(!emptyCheck.empty)throw new Error(`Cloud is not empty (${emptyCheck.rowCount} finance row(s), legacy app_state=${emptyCheck.legacyExists?'YES':'NO'}). Publishing is blocked. Run Step 1 Purge Cloud Only, then Step 2 Verify Cloud Empty. Do NOT restore the backup again.`);

 const local=localSyncSummary();
 const rows=buildRecordSyncRowsFromState().map(r=>({...r,deleted_at:null}));
 if(!rows.length)throw new Error('There is no restored local finance data to publish.');

 // V182: exact canonical publish. Write in small chunks, then independently read back
 // every expected key. Counts alone are NOT accepted as verification.
 const expectedKeys=new Set(rows.map(r=>`${r.section}|${r.record_id}`));
 const chunkSize=50;
 for(let i=0;i<rows.length;i+=chunkSize){
  const chunk=rows.slice(i,i+chunkSize);
  const {data,error}=await cloudClient.from(RECORD_SYNC_TABLE)
    .upsert(chunk.map(r=>({...r,user_id:(window.financeWorkspaceUserId||window.financeActiveUserId||'')})),{onConflict:'user_id,section,record_id'})
    .select('section,record_id,deleted_at');
  if(error)throw new Error(`Cloud write failed at rows ${i+1}-${i+chunk.length}: ${error.message}`);
  const returned=new Set((data||[]).map(r=>`${r.section}|${r.record_id}`));
  const missing=chunk.filter(r=>!returned.has(`${r.section}|${r.record_id}`));
  if(missing.length)throw new Error(`Cloud write acknowledgement incomplete: ${missing.length} row(s) were not returned by Supabase.`);
 }

 // V186: verify repeatedly from Supabase. A publish is not accepted after one immediate read.
 // This catches a stale/older device or delayed writer that tries to remove restored rows.
 let verifyRows=[], active=[], actual={};
 for(const delay of [500,2000,5000]){
  await new Promise(resolve=>setTimeout(resolve,delay));
  verifyRows=await recordFetchAll();
  active=verifyRows.filter(r=>!r.deleted_at);
  const actualKeys=new Set(active.map(r=>`${r.section}|${r.record_id}`));
  const missingKeys=[...expectedKeys].filter(k=>!actualKeys.has(k));
  const unexpectedKeys=[...actualKeys].filter(k=>!expectedKeys.has(k));
  if(missingKeys.length||unexpectedKeys.length){
   throw new Error(`Protected cloud read-back FAILED: ${missingKeys.length} expected row(s) missing, ${unexpectedKeys.length} unexpected active row(s). Another writer may be changing Supabase.`);
  }
  actual={
   transactions:active.filter(r=>r.section==='manual_transactions'||r.section==='imported_transactions').length,
   installments:active.filter(r=>r.section==='installments').length,
   paymentRows:active.filter(r=>r.section==='card_payment_plan').length,
   cashFlowRows:active.filter(r=>r.section==='cash_flow_ledger').length
  };
  // V284: transaction record rows include deleted/audit transactions so cloud transport
  // count must be compared with local transportRows, not the active transaction count.
  // Exact key verification above plus the transaction_actions singleton preserves and
  // verifies the deleted/audit state without treating those history rows as active.
  const expectedCounts={
   transactions:Number(local.transportRows||local.transactions||0),
   installments:Number(local.installments||0),
   paymentRows:Number(local.paymentRows||0),
   // cash_flow_ledger intentionally transports reversed audit/history rows too.
   // Active finance calculations use local.cashFlowRows, while exact key verification
   // above guarantees that the full ledger (active + reversed) matches the restored device.
   cashFlowRows:Number((cashFlowLedger||[]).length)
  };
  for(const k of ['transactions','installments','paymentRows','cashFlowRows']){
   if(Number(actual[k]||0)!==expectedCounts[k])throw new Error(`Protected cloud read-back failed for ${k}: expected transport ${expectedCounts[k]}, cloud ${actual[k]||0}.`);
  }
 }
 const legacy=await cloudInspectState();
 if(legacy.value)throw new Error('Publish verification failed: legacy app_state exists unexpectedly.');

 // Publish and verification succeeded: recovery is complete.
 setRecoveryCloudLock(false);
 recordSyncReady=true;
 setCloudMeta({initialized:true,deviceTrusted:true,pending:false,lastSyncedAt:new Date().toISOString(),lastAutoSyncReason:'verified-restored-backup-publish'});
 return {local,actual,rowCount:verifyRows.length};
}

function bindRecoveryCenter(){
 if($('recoveryCreateBtn'))$('recoveryCreateBtn').onclick=()=>{
  const s=saveRecoverySnapshot('manual');
  renderRecoveryStatus(`Local backup created • ${new Date(s.createdAt).toLocaleString()}`);
 };
 if($('recoveryExportBtn'))$('recoveryExportBtn').onclick=exportRecoverySnapshot;
 if($('recoveryImportBtn'))$('recoveryImportBtn').onclick=()=>$('recoveryImportFile')?.click();
 if($('recoveryRestoreBtn'))$('recoveryRestoreBtn').onclick=()=>{
  const arr=getRecoverySnapshots();
  if(!arr.length){renderRecoveryStatus('No previous local recovery snapshot is available on this device.');return;}
  const s=arr[0];
  if(!confirm(`Restore local snapshot from ${new Date(s.createdAt).toLocaleString()}?\n\nCurrent state will first be backed up.`))return;
  saveRecoverySnapshot('before-local-restore');
  if(applyRecoverySnapshot(s)){
   setCloudMeta({pending:true});
   refreshAllFinanceScreens();
   renderRecoveryStatus(`Restored local snapshot from ${new Date(s.createdAt).toLocaleString()}. Review the data before syncing it to cloud.`);
  }
 };

 if($('purgeCloudBtn'))$('purgeCloudBtn').onclick=async()=>{
  try{
   const ok=confirm('V184 HARD CLOUD PURGE\n\nThis PHYSICALLY DELETES every finance_sync_records row (active + tombstones) and legacy settings/app_state from Supabase.\n\nIt does NOT restore or publish your backup.\n\nClose the finance page on other devices first, then continue. Continue?');
   if(!ok)return;
   renderRecoveryStatus('HARD PURGE RUNNING… physically deleting active rows + tombstones. No backup will be restored or published.');
   const r=await deleteAllCloudFinanceData();
   renderRecoveryStatus(`V184 HARD PURGE VERIFIED • 0 total rows • 0 active • 0 tombstones • legacy app_state absent. Physically deleted ${r.beforeRowCount} prior row(s).`);
   if($('cloudResult'))$('cloudResult').textContent='V184 HARD PURGE VERIFIED — 0 total rows • 0 active • 0 tombstones • legacy app_state absent. Nothing has been restored or published.';
  }catch(err){
   renderRecoveryStatus('CLOUD PURGE FAILED: '+err.message);
  }
 };

 if($('verifyCloudEmptyBtn'))$('verifyCloudEmptyBtn').onclick=async()=>{
  try{
   const r=await verifyCloudCompletelyEmpty();
   const msg=r.empty
    ? 'CLOUD CLEAN — SAFE TO RESTORE • 0 finance rows • no legacy app_state.'
    : `CLOUD NOT EMPTY • ${r.rowCount} finance row(s) (${r.activeRowCount} active, ${r.tombstoneRowCount} tombstone) • legacy app_state ${r.legacyExists?'EXISTS':'absent'}.`;
   renderRecoveryStatus(msg);
   if($('cloudResult'))$('cloudResult').textContent=msg;
  }catch(err){renderRecoveryStatus('Cloud verification failed: '+err.message);}
 };

 let lastCloudAuditRows=[];
 function auditEsc(v){return String(v??'').replace(/[&<>\"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":'&#39;'}[c]||c));}
 function auditSummary(r){
  const d=(r&&typeof r.data==='object'&&r.data)||{};
  const pick=(...ks)=>{for(const k of ks){if(d[k]!==undefined&&d[k]!==null&&d[k]!=='')return d[k];}return '';};
  return {section:r.section||'',id:r.record_id||'',deleted:!!r.deleted_at,updated:r.updated_at||'',card:pick('account','card','cardName','creditCard','accountName'),description:pick('description','transaction','name','title'),date:pick('date','transactionDate','paymentDate','createdAt'),amount:pick('amount','remainingAmount','originalAmount','monthlyAmount'),data:d};
 }
 async function runCloudAudit(){
  if(!cloudClient)throw new Error('Cloud connection is unavailable.');
  const {data:{session}}=await cloudClient.auth.getSession(); if(!session)throw new Error('Sign in to Supabase first.');
  const rows=await recordFetchAll(); lastCloudAuditRows=rows.map(auditSummary);
  const active=lastCloudAuditRows.filter(r=>!r.deleted), tomb=lastCloudAuditRows.filter(r=>r.deleted);
  const bySection={}; active.forEach(r=>bySection[r.section]=(bySection[r.section]||0)+1);
  const panel=$('cloudAuditPanel'); panel.style.display='block';
  panel.innerHTML=`<div style="font-weight:800;font-size:16px;margin-bottom:6px">READ-ONLY CLOUD AUDIT</div><div style="margin-bottom:10px">${rows.length} total rows • ${active.length} active • ${tomb.length} tombstones. Active by section: ${auditEsc(Object.entries(bySection).map(([k,v])=>k+': '+v).join(' • ')||'none')}</div><div style="overflow:auto"><table style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr><th style="text-align:left;padding:7px">State</th><th style="text-align:left;padding:7px">Section</th><th style="text-align:left;padding:7px">Record ID</th><th style="text-align:left;padding:7px">Card/Account</th><th style="text-align:left;padding:7px">Description</th><th style="text-align:left;padding:7px">Date</th><th style="text-align:right;padding:7px">Amount</th><th style="text-align:left;padding:7px">Updated</th></tr></thead><tbody>${lastCloudAuditRows.map(r=>`<tr style="border-top:1px solid #e7edf4;opacity:${r.deleted?'.55':'1'}"><td style="padding:7px">${r.deleted?'TOMBSTONE':'ACTIVE'}</td><td style="padding:7px">${auditEsc(r.section)}</td><td style="padding:7px">${auditEsc(r.id)}</td><td style="padding:7px">${auditEsc(r.card)}</td><td style="padding:7px">${auditEsc(r.description)}</td><td style="padding:7px">${auditEsc(r.date)}</td><td style="padding:7px;text-align:right">${auditEsc(r.amount)}</td><td style="padding:7px">${auditEsc(r.updated)}</td></tr>`).join('')}</tbody></table></div>`;
  $('cloudAuditExportBtn').style.display='inline-flex';
  return {total:rows.length,active:active.length,tombstones:tomb.length,bySection};
 }
 if($('cloudAuditBtn'))$('cloudAuditBtn').onclick=async()=>{try{const r=await runCloudAudit();renderRecoveryStatus(`READ-ONLY AUDIT COMPLETE • ${r.total} total • ${r.active} active • ${r.tombstones} tombstones. No cloud or local data was changed.`);}catch(err){renderRecoveryStatus('Cloud audit failed: '+err.message);}};
 if($('cloudAuditExportBtn'))$('cloudAuditExportBtn').onclick=()=>{if(!lastCloudAuditRows.length)return;const blob=new Blob([JSON.stringify({exportedAt:new Date().toISOString(),rows:lastCloudAuditRows},null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='cloud-audit-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},1000);};

 if($('restoreBackupLocalBtn'))$('restoreBackupLocalBtn').onclick=()=>$('restoreBackupLocalFile')?.click();
 if($('restoreBackupLocalFile'))$('restoreBackupLocalFile').onchange=async e=>{
  const file=e.target.files?.[0];if(!file)return;
  try{
   const sum=await restoreBackupToLocalOnly(file);
   renderRecoveryStatus(`BACKUP RESTORED TO THIS DEVICE ONLY • ${sum.transactions} transactions • ${sum.installments} installments • ${sum.paymentRows} payment rows. Cloud remains empty until Step 4.`);
   if($('cloudResult'))$('cloudResult').textContent='Backup restored locally only. Review it before publishing to cloud.';
  }catch(err){renderRecoveryStatus('Local backup restore FAILED: '+err.message);}
  finally{e.target.value='';}
 };

 if($('publishRestoredBackupBtn'))$('publishRestoredBackupBtn').onclick=async()=>{
  try{
   const ok=confirm('PUBLISH RESTORED BACKUP\n\nThis will upload the currently restored local database into the verified-empty Supabase cloud. Continue?');
   if(!ok)return;
   const r=await publishRestoredBackupToCloud();
   renderRecoveryStatus(`PUBLISH VERIFIED • ${r.actual.transactions} transactions • ${r.actual.installments} installments • ${r.actual.paymentRows} payment rows • ${r.actual.cashFlowRows} cash-flow rows.`);
   if($('cloudResult'))$('cloudResult').textContent='Restored backup published and verified. This is now the canonical cloud dataset.';
   await renderCloudReconciliation();
  }catch(err){renderRecoveryStatus('Publish FAILED: '+err.message);}
 };

 if($('recoveryImportFile'))$('recoveryImportFile').onchange=async e=>{
  const file=e.target.files?.[0]; if(!file)return;
  try{
   const snap=JSON.parse(await file.text());
   saveRecoverySnapshot('before-import-merge');
   if(!mergeRecoverySnapshot(snap))throw new Error('Invalid recovery file');
   setCloudMeta({pending:true});
   refreshAllFinanceScreens();
   renderRecoveryStatus(`Backup merged successfully from ${file.name}. Review restored categories/history/cards before syncing.`);
  }catch(err){renderRecoveryStatus('Recovery import failed: '+err.message);}
  finally{e.target.value='';}
 };
 renderRecoveryStatus();
}

function initializeRecoveryCenterSafely(){
 try{
  bindRecoveryCenter();
  if(!getRecoverySnapshots().length){
   saveRecoverySnapshot('v139-first-open');
  }
 }catch(e){
  console.warn('Recovery Center initialization delayed',e);
  const el=$('recoveryStatus');
  if(el)el.textContent='Recovery Center will initialize after the app finishes loading.';
 }
}


initializeRecoveryCenterSafely();

function fullCloudSnapshot(extra={}){
 return {
  version:74,
  syncInitialized:!!extra.syncInitialized,
  syncSource:extra.syncSource||'',
  financeSettings,
  categories,
  installments,
  deletedInstallmentIds:[...deletedInstallmentIds],
  merchantRules,
  txOverrides,
  incomePlan,
  manualTransactions,
  importedTransactions,
  importHistory,
  cashFlowLedger,
  outgoings,
  duplicateDecisions,
  statementRule,
  transactionActions,
  bankBalanceOverrides,
  resetCardIds:[...resetCardIds],
  cardResetHistory,
  cardPaymentPlan,
  syncSummary:localSyncSummary(),
  savedAt:new Date().toISOString()
 };
}
function applyCloudSnapshot(d){
 if(!d||typeof d!=='object')return false;
 if(d.financeSettings&&typeof d.financeSettings==='object'&&!financeSettingsDirty)financeSettings=d.financeSettings;
 categories=d.categories||categories;
 installments=d.installments||installments;
 if(Array.isArray(d.deletedInstallmentIds)){
  deletedInstallmentIds=new Set(d.deletedInstallmentIds);
  localStorage.setItem('pf_deleted_installment_ids',JSON.stringify([...deletedInstallmentIds]));
  installments=installments.filter(p=>!deletedInstallmentIds.has(p.id));
 }
 merchantRules=d.merchantRules||merchantRules;
 txOverrides=d.txOverrides||txOverrides;
 incomePlan=d.incomePlan||incomePlan;
 manualTransactions=d.manualTransactions||manualTransactions;
 importedTransactions=d.importedTransactions||importedTransactions;
 importHistory=d.importHistory||importHistory;
 outgoings=d.outgoings||outgoings;
 duplicateDecisions=d.duplicateDecisions||duplicateDecisions;
 statementRule=d.statementRule||statementRule;
 transactionActions=d.transactionActions||transactionActions;
 bankBalanceOverrides=d.bankBalanceOverrides||bankBalanceOverrides;
 localStorage.setItem('pf_bank_balance_overrides',JSON.stringify(bankBalanceOverrides));
 if(Array.isArray(d.resetCardIds)){resetCardIds=new Set(d.resetCardIds);localStorage.setItem('pf_reset_card_ids',JSON.stringify([...resetCardIds]));}
 cardResetHistory=d.cardResetHistory||cardResetHistory;
 localStorage.setItem('pf_card_reset_history',JSON.stringify(cardResetHistory));
 cardPaymentPlan=d.cardPaymentPlan||cardPaymentPlan;cashFlowLedger=d.cashFlowLedger||cashFlowLedger;
 purgeLegacyAr5867SeedRows();
 normalizeCardPaymentPlan();
 purgeLegacySabAnchorRows();
 rebuildTransactions();
 ensureRequiredInstallmentSeeds();
 normalizeBalanceOffers();
 ensurePartialPaymentFields();

 // V141: payment ledger and planner/card state are one connected financial record.
 // Reconstruct missing planner rows/payment histories after every cloud restore.
 ensureLedgerBackedPlannerRows();
 rebuildAllPlannerPaymentsFromLedger();

 return true;
}
async function cloudSaveSnapshot(silent=true,forceInitial=false){
 if(!window.financeIsOwner||window.financeSharedWorkspace)return false;
 if(!cloudClient)return false;
 const {data:{session}}=await cloudClient.auth.getSession();
 if(!session)return false;
 const meta=getCloudMeta();
 if(!forceInitial && !(meta.initialized&&meta.deviceTrusted))return false;
 if(cloudAutoSaveBusy){cloudAutoSaveQueued=true;return false;}
 cloudAutoSaveBusy=true;
 try{
  const snap=fullCloudSnapshot({syncInitialized:true,syncSource:forceInitial?'first-device':'trusted-device'});
  const {error}=await cloudClient.from('settings').upsert({key:'app_state',value:snap,updated_at:snap.savedAt});
  if(error)throw error;
  setCloudMeta({
   initialized:true,
   deviceTrusted:true,
   lastSyncedAt:snap.savedAt,
   lastLocalSavedAt:snap.savedAt,
   pending:false,
   lastAutoSyncAt:new Date().toISOString()
  });
  cloudSetStatus(`Cloud synced • ${new Date(snap.savedAt).toLocaleTimeString()}`);
  if($('dbStatus'))$('dbStatus').innerHTML=`<span class="dbDot"></span>Local + Cloud synced • ${new Date(snap.savedAt).toLocaleTimeString()}`;
  setTimeout(()=>renderCloudReconciliation(),0);
  return true;
 }catch(e){
  console.warn('Cloud save failed',e);
  setCloudMeta({pending:true});
  if(!silent&&$('cloudResult'))$('cloudResult').textContent='Cloud save failed: '+e.message;
  return false;
 }finally{
  cloudAutoSaveBusy=false;
  if(cloudAutoSaveQueued){cloudAutoSaveQueued=false;setTimeout(()=>cloudSaveSnapshot(true),150);}
 }
}
function scheduleCloudAutoSave(){
 // V145: all normal edits publish as row-based records.
 scheduleRecordPush('local-edit');
}

function cloudLocalLastSavedAt(){
 const meta=getCloudMeta();
 return meta.lastLocalSavedAt||meta.lastSyncedAt||'';
}

function cloudRefreshInteractionBlocked(){
 const el=document.activeElement;
 const visible=el&&(!el.getClientRects||el.getClientRects().length>0);
 // Filters are view state, not unsaved records. Hidden dialog inputs can retain
 // focus after dismissal and must not suspend downloads forever.
 const editing=visible&&el.matches?.('input,select,textarea,[contenteditable="true"]')&&!!el.closest?.('form,[contenteditable="true"]');
 const modalOpen=!!document.querySelector('.modalBack.open,.modal.open,.modal[style*="display: block"],dialog[open]');
 const selecting=['transactions','accountDetail','reports'].includes(activeViewId())&&selectedTxIds.size>0;
 return !!(editing||modalOpen||selecting||financeSettingsEditing);
}
function cloudHasLocalEditsSinceBaseline(){
 const baseline=recordSyncBaseline();
 return buildRecordSyncRowsFromState().some(r=>{
  const key=`${r.section}|${r.record_id}`;
  return baseline[key]!==undefined&&(!window.financeSectionPermission||window.financeSectionPermission(r.section)==='edit')&&syncRecordValue(r.data)!==syncRecordValue(JSON.parse(baseline[key]));
 });
}
function cloudUnresolvedRecordKeys(remote,full=false){
 const local=new Map(buildRecordSyncRowsFromState().map(r=>[`${r.section}|${r.record_id}`,r]));
 const queued=new Set(recordPendingDeletes.map(r=>`${r.section}|${r.record_id}`));
 const keys=new Set(),cloudKeys=new Set();
 for(const r of remote){
  if(window.financeSectionPermission&&window.financeSectionPermission(r.section)==='off')continue;
  if(r.section==='rental_blocks'&&/^\d+$/.test(String(r.record_id)))continue;
  const key=`${r.section}|${r.record_id}`;cloudKeys.add(key);
  if(queued.has(key))continue;
  const mine=local.get(key);
  if(r.deleted_at?!!mine:!mine||syncRecordValue(mine.data)!==syncRecordValue(r.data))keys.add(key);
 }
 if(full)for(const [key,r] of local){
  if(!cloudKeys.has(key)&&!queued.has(key)&&(!window.financeSectionPermission||window.financeSectionPermission(r.section)!=='off'))keys.add(key);
 }
 return [...keys];
}
var cloudProtectedRefreshBusy=false;
async function cloudAutoReconcile(reason='fallback'){
 if(!cloudClient||window.__financeStateInitialized!==true||cloudProtectedRefreshBusy)return false;
 cloudProtectedRefreshBusy=true;
 try{
  const {data:{session}}=await cloudClient.auth.getSession();
  if(!session)return false;
  // V225: background downloads are allowed only after this device has completed a
  // verified authoritative load. Never interrupt an active edit or overwrite pending work.
  const verified=localStorage.getItem('pf_v185_authoritative_cloud_loaded')==='1';
  const meta=getCloudMeta();
  if(!recordSyncReady||recordSyncPushBusy||recordSyncApplying||cloudRefreshInteractionBlocked())return false;
  // A pending device still needs a guarded retry. recordPushAll compares its
  // local baseline before accepting remote edits, including tombstones.
  if(meta.pending||cloudHasLocalEditsSinceBaseline())return await recordPushAll(`pending-${reason}`);
  if(!verified)return false;
  // Reopening a trusted device verifies its cache with one full read. Ordinary
  // polling remains incremental; overlapping focus/realtime checks are coalesced.
  const refreshCache=['startup','visible','online','focus','realtime'].includes(reason);
  const changed=refreshCache?await recordFetchAll():await recordFetchChangedSince(currentCloudCursorIso());
  if(refreshCache&&typeof recoverVerifiedBootFinancialCache==='function')recoverVerifiedBootFinancialCache(changed);
  if(queueObsoleteBankImportPlannerRows(changed))return await recordPushAll('repair-empty-bank-import-cycles');
  if(refreshCache){
   const cloudKeys=new Set(changed.map(r=>`${r.section}|${r.record_id}`));
   const hasNewLocal=buildRecordSyncRowsFromState().some(r=>!cloudKeys.has(`${r.section}|${r.record_id}`)&&(!window.financeSectionPermission||window.financeSectionPermission(r.section)==='edit'));
   if(hasNewLocal)return await recordPushAll(`unpublished-new-records-${reason}`);
  }
  if(refreshCache&&recoverStaleLoanCache(changed))return await recordPushAll('verify-cloud-loan-cache');
  let recovered=[];
  if(changed.length){
   const result=applyRecordSyncDeltaRows(safeIncomingRecordRows(changed),{render:true});
   const local=new Map(buildRecordSyncRowsFromState().map(r=>[`${r.section}|${r.record_id}`,r]));
   rememberRemoteRecordBaseline(changed.filter(r=>!r.deleted_at&&syncRecordValue(local.get(`${r.section}|${r.record_id}`)?.data)===syncRecordValue(r.data)));
   rememberRemoteRecordBaseline(result.appliedRows);
   changed.forEach(r=>noteCloudUpdatedAt(r.updated_at));
   if(!refreshCache)recovered=await recoverCloudOnlyRecords();
   const unresolved=cloudUnresolvedRecordKeys(changed,refreshCache);
   if(unresolved.length){
    window.financeSyncConflictKeys=unresolved;
    setCloudMeta({reconciliationMismatch:true});
    if(activeViewId()==='cloudSync')await renderCloudReconciliation();
    cloudSetStatus(`Review sync • ${unresolved.length} device/cloud differences kept for review; local edits preserved`);
    return result.changed||recovered.length>0;
   }
   if(refreshCache)setCloudMeta({reconciliationMismatch:false});
   setCloudMeta({initialized:true,deviceTrusted:true,pending:getCloudMeta().pending===true,lastSyncedAt:new Date(recordSyncLastCloudUpdatedAt||Date.now()).toISOString(),lastAutoSyncAt:new Date().toISOString(),lastAutoSyncReason:`protected-delta-${reason}`});
   if(activeViewId()==='cloudSync')await renderCloudReconciliation();
   cloudSetStatus(`${getCloudMeta().reconciliationMismatch?'Cloud reconciliation needed':recovered.length?`${recovered.length} cloud records recovered`:result.changed?'Cloud changes received':'Cloud verified'} • ${new Date().toLocaleTimeString()}`);
   return result.changed||recovered.length>0;
  }
  if(!refreshCache)recovered=await recoverCloudOnlyRecords();
  const unresolved=cloudUnresolvedRecordKeys(changed,refreshCache);
  if(unresolved.length){
   window.financeSyncConflictKeys=unresolved;
   setCloudMeta({reconciliationMismatch:true});
   if(activeViewId()==='cloudSync')await renderCloudReconciliation();
   cloudSetStatus(`Review sync • ${unresolved.length} device/cloud differences kept for review; local edits preserved`);
   return recovered.length>0;
  }
  cloudLastAutoCheckAt=Date.now();
  if(activeViewId()==='cloudSync')await renderCloudReconciliation();
  cloudSetStatus(`${getCloudMeta().reconciliationMismatch?'Cloud reconciliation needed':recovered.length?`${recovered.length} cloud records recovered`:'Cloud verified'} • ${new Date().toLocaleTimeString()}`);
  return recovered.length>0;
 }catch(e){
  console.warn('Protected cloud refresh failed',e);
  cloudSetStatus('Cloud check retry pending • '+e.message);
  return false;
 }finally{cloudProtectedRefreshBusy=false;}
}

function cloudLoanHistoryExplainsCache(localSettings,cloudSettings){
 if(!localSettings||!cloudSettings)return false;
 const withoutLoans=value=>{const copy={...value};delete copy.loans;return copy;};
 if(syncRecordValue(withoutLoans(localSettings))!==syncRecordValue(withoutLoans(cloudSettings)))return false;
 const mine=localSettings.loans,theirs=cloudSettings.loans;
 if(!Array.isArray(mine)||!Array.isArray(theirs)||!mine.length||mine.length!==theirs.length)return false;
 if(new Set(mine.map(l=>l.id)).size!==mine.length||new Set(theirs.map(l=>l.id)).size!==theirs.length)return false;
 let advanced=false;
 for(const loan of mine){
  const remote=theirs.find(l=>l.id===loan.id);if(!loan.id||!remote)return false;
  if(syncRecordValue(loan)===syncRecordValue(remote))continue;
  const oldAt=Date.parse(loan.updatedAt||loan.createdAt),newAt=Date.parse(remote.updatedAt);
  if(!Number.isFinite(oldAt)||!Number.isFinite(newAt)||newAt<=oldAt)return false;
  const before=Array.isArray(loan.paymentHistory)?loan.paymentHistory:[],after=remote.paymentHistory;
  if(!Array.isArray(after)||!after.length||new Set(after.map(p=>p.id)).size!==after.length)return false;
  const valid=p=>p.id&&['active','reversed'].includes(p.status)&&Number.isFinite(Number(p.amount))&&Number(p.amount)>0&&Number.isInteger(Number(p.monthsReduced))&&Number(p.monthsReduced)>=0;
  if(!before.every(valid)||!after.every(valid))return false;
  const immutable=p=>{const copy={...p};delete copy.status;delete copy.reversedAt;return copy;};
  if(before.some(p=>{const r=after.find(x=>x.id===p.id);return !r||syncRecordValue(immutable(p))!==syncRecordValue(immutable(r))||p.status==='reversed'&&r.status!=='reversed';}))return false;
  const sum=(history,key)=>history.filter(p=>p.status!=='reversed').reduce((n,p)=>n+Number(p[key]),0);
  const delta=sum(after,'amount')-sum(before,'amount'),months=sum(after,'monthsReduced')-sum(before,'monthsReduced');
  if(![loan.remainingAmount,remote.remainingAmount,loan.remainingMonths,remote.remainingMonths].every(x=>Number.isFinite(Number(x))))return false;
  if(Math.abs(Number(loan.remainingAmount)-Number(remote.remainingAmount)-delta)>.005||Number(loan.remainingMonths)-Number(remote.remainingMonths)!==months)return false;
  const config=value=>{const copy={...value};for(const key of ['paymentHistory','remainingAmount','remainingMonths','updatedAt','status'])delete copy[key];copy.repaymentMode=copy.repaymentMode||'confirmed';if(!loan.defaultPaymentAccountId)delete copy.defaultPaymentAccountId;return copy;};
  if(syncRecordValue(config(loan))!==syncRecordValue(config(remote)))return false;
  if(remote.status!==(Number(remote.remainingAmount)<=.005?'closed':'active'))return false;
  advanced=true;
 }
 return advanced;
}
function recoverStaleLoanCache(remote){
 // Accept a newer cloud payment history only when every balance/month change
 // is explained and no unrelated local financial edit would be overwritten.
 if(typeof financeSettingsEditing!=='undefined'&&financeSettingsEditing)return false;
 if(typeof document!=='undefined'&&(document.activeElement?.matches?.('input,select,textarea,[contenteditable="true"]')||document.querySelector('.modalBack.open,dialog[open]')))return false;
 const local=buildRecordSyncRowsFromState(),settings=local.find(r=>r.section==='finance_settings'),cloud=remote.find(r=>r.section==='finance_settings'&&!r.deleted_at);
 if(!settings||!cloud||!cloudLoanHistoryExplainsCache(settings.data,cloud.data))return false;
 for(const loan of cloud.data.loans){
  for(const payment of loan.paymentHistory||[]){
   const ledger=remote.find(r=>r.section==='cash_flow_ledger'&&!r.deleted_at&&r.data?.referenceId==='loan:'+payment.id);
   if(!ledger||Number(ledger.data.amount)!==Number(payment.amount)||ledger.data.sourceId!==payment.sourceId||
      (ledger.data.status==='reversed')!==(payment.status==='reversed'))return false;
  }
 }
 const sections=new Set(['finance_settings','bank_balance_overrides','cash_flow_ledger','outgoings','card_payment_plan','manual_transactions','income_plan']);
 if(recordPendingDeletes.some(r=>sections.has(r.section)))return false;
 const baseline=recordSyncBaseline(),byKey=new Map(remote.map(r=>[`${r.section}|${r.record_id}`,r]));
 for(const row of local){
  if(!sections.has(row.section)||row.section==='finance_settings')continue;
  const key=`${row.section}|${row.record_id}`,other=byKey.get(key);
  if(other&&!other.deleted_at&&syncRecordValue(row.data)===syncRecordValue(other.data))continue;
  if(!other||baseline[key]===undefined||syncRecordValue(JSON.parse(baseline[key]))!==syncRecordValue(row.data))return false;
 }
 saveRecoverySnapshot('before-verified-loan-cache-recovery');
 const dirty=financeSettingsDirty;financeSettingsDirty=false;
 const result=applyRecordSyncDeltaRows(remote.filter(r=>sections.has(r.section)),{render:true});
 const latest=buildRecordSyncRowsFromState();
 const matches=syncRecordValue(latest.find(r=>r.section==='finance_settings')?.data)===syncRecordValue(cloud.data);
 if(!matches){financeSettingsDirty=dirty;return false;}
 rememberRemoteRecordBaseline(result.appliedRows);
 window.financeLoanCacheRecoveredAt=new Date().toISOString();
 return true;
}
function safeIncomingRecordRows(remote){
 if(typeof alignInvestmentHoldingIdsWithCloud==='function')alignInvestmentHoldingIdsWithCloud(remote);
 const local=new Map(buildRecordSyncRowsFromState().map(r=>[`${r.section}|${r.record_id}`,r]));
 const baseline=recordSyncBaseline();
 const queued=new Set(recordPendingDeletes.map(x=>`${x.section}|${x.record_id}`));
 return remote.filter(r=>{
  if(r.section==='rental_blocks'&&/^\d+$/.test(String(r.record_id)))return false;
  const key=`${r.section}|${r.record_id}`,current=local.get(key);
  const old=baseline[key]===undefined?undefined:syncRecordValue(JSON.parse(baseline[key]));
  if(queued.has(key))return false;
  if(r.deleted_at){
   if(current&&isObsoleteBankImportPlannerRow(current)&&syncRecordValue(current.data)===syncRecordValue(r.data))return true;
   if(r.section==='investments_holdings'&&current&&syncRecordValue(current.data)===syncRecordValue(r.data))return true;
   return !!current && old!==undefined && old===syncRecordValue(current.data);
  }
  if(!current)return old===undefined; // A locally deleted row needs explicit reconciliation.
  return old!==undefined && old===syncRecordValue(current.data) && old!==syncRecordValue(r.data);
 });
}

async function recoverCloudOnlyRecords(){
 // A full key comparison also catches updates whose realtime notification was
 // missed or whose timestamp was already passed by the delta cursor.
 const remote=await recordFetchAll();
 const missing=safeIncomingRecordRows(remote);
 if(missing.length)try{saveRecoverySnapshot('before-cloud-only-record-recovery');}catch(_){}
 const result=missing.length?applyRecordSyncDeltaRows(missing,{render:true}):{changed:false,appliedRows:[]};
 if(result.changed){
  rememberRemoteRecordBaseline(result.appliedRows);
  missing.forEach(r=>noteCloudUpdatedAt(r.updated_at));
 }
 const unresolved=cloudUnresolvedRecordKeys(remote,true);
 window.financeSyncConflictKeys=unresolved;
 setCloudMeta({reconciliationMismatch:unresolved.length>0});
 return result.changed?missing:[];
}

function schedulePeriodicCloudAutoSync(){
 clearInterval(cloudAutoSyncTimer);
 clearInterval(recordSyncFallbackTimer);

 // V225: frequent but edit-safe delta checks provide cross-device synchronization
 // without replacing the full local database or rebuilding the page during input.
 recordSyncFallbackTimer=setInterval(()=>{
  if(document.visibilityState==='visible' && navigator.onLine!==false){
   cloudAutoReconcile('30sec-refresh');
  }
 },30000);
}

function startCloudAutoSyncWatchers(){
 schedulePeriodicCloudAutoSync();

 // Local changes are still pushed immediately by the existing save/update/delete logic.
 // On return to this browser, verify its cache while preserving active editors.

 window.addEventListener('online',()=>{
  cloudSetStatus('Online • checking protected cloud changes');
  cloudAutoReconcile('online');
 });
 window.addEventListener('offline',()=>cloudSetStatus('Offline • showing saved device data'));
 window.addEventListener('focus',()=>{if(navigator.onLine!==false)cloudAutoReconcile('focus');});

 document.addEventListener('visibilitychange',()=>{
  if(document.visibilityState==='visible'&&navigator.onLine!==false)cloudAutoReconcile('visible');
 });

 window.addEventListener('pagehide',()=>{
  const meta=getCloudMeta();
  if(meta.pending===true && recordSyncReady){
   recordPushAll('pagehide');
  }
 });
}

async function cloudLoadSnapshotIfNewer(localSavedAt='',force=false){
 if(!cloudClient)return false;
 const {data:{session}}=await cloudClient.auth.getSession();
 if(!session)return false;
 const state=await cloudInspectState();
 if(!state.initialized||!state.value)return false;
 const cloudAt=new Date(state.value.savedAt||state.updatedAt||0).getTime();
 const localAt=new Date(localSavedAt||0).getTime();
 if(!force && localAt && cloudAt<=localAt)return false;

 // V138 recovery guard: never replace local finance state without a rollback copy.
 const prePull=saveRecoverySnapshot(force?'before-manual-cloud-load':'before-auto-cloud-pull');

 if(!applyCloudSnapshot(state.value))return false;

 // Preserve local-only user-created metadata/history that may be absent in an
 // older cloud snapshot. This specifically protects custom Categories and
 // Extra Income History while still letting the newer cloud state load.
 categories={...(prePull.categories||{}),...(categories||{})};
 Object.entries(prePull.categories||{}).forEach(([cat,subs])=>{
  const cloudSubs=Array.isArray(categories[cat])?categories[cat]:[];
  const localSubs=Array.isArray(subs)?subs:[];
  categories[cat]=[...new Set([...localSubs,...cloudSubs])];
 });

 if(Array.isArray(prePull.incomePlan?.extraIncomeHistory)){
  incomePlan=incomePlan||{};
  incomePlan.extraIncomeHistory=mergeArrayById(
   prePull.incomePlan.extraIncomeHistory||[],
   incomePlan.extraIncomeHistory||[],
   x=>`${x.id||''}|${x.date||''}|${x.month||''}|${Number(x.amount||0).toFixed(2)}`
  );
 }
 persistRecoveredState();
 localStorage.setItem('pf_categories',JSON.stringify(categories));
 localStorage.setItem('pf_installments',JSON.stringify(installments));
 localStorage.setItem('pf_merchant_rules',JSON.stringify(merchantRules));
 localStorage.setItem('pf_tx_overrides',JSON.stringify(txOverrides));
 localStorage.setItem('pf_income_plan',JSON.stringify(incomePlan));
 localStorage.setItem('pf_manual_transactions',JSON.stringify(manualTransactions));
 localStorage.setItem('pf_imported_transactions',JSON.stringify(importedTransactions));
 localStorage.setItem('pf_import_history',JSON.stringify(importHistory));
 localStorage.setItem('pf_cash_flow_ledger',JSON.stringify(cashFlowLedger));
 localStorage.setItem('pf_card_payment_plan',JSON.stringify(cardPaymentPlan));
 localStorage.setItem('pf_outgoings',JSON.stringify(outgoings));
 localStorage.setItem('pf_duplicate_decisions',JSON.stringify(duplicateDecisions));
 localStorage.setItem('pf_statement_rule',JSON.stringify(statementRule));
 localStorage.setItem('pf_transaction_actions',JSON.stringify(transactionActions));
 const loadedAt=state.value.savedAt||state.updatedAt||new Date().toISOString();
 setCloudMeta({
  initialized:true,
  deviceTrusted:true,
  lastSyncedAt:loadedAt,
  lastLocalSavedAt:loadedAt,
  pending:false,
  lastAutoSyncAt:new Date().toISOString()
 });
 await financeDB.save();
 setTimeout(()=>renderCloudReconciliation(),0);
 return true;
}

async function cloudInitialUpload(){
 try{
  if(window.financeSharedWorkspace||window.financeRestrictedOwnAccess)throw new Error('Initial cloud source replacement is unavailable with restricted access. Use normal Sync Now.');
  if(recoveryCloudLockActive())throw new Error('Recovery lock is active. Finish the Recovery Center workflow first.');
  $('cloudResult').textContent='Initializing realtime cloud records…';
  await cloudClaim();
  const existing=await recordFetchAll();
  if(existing.some(r=>!r.deleted_at))throw new Error('Cloud already contains finance data. Use Load Latest Cloud Data first; this device was not uploaded.');
  recordSyncReady=true;
  localStorage.setItem('pf_v185_authoritative_cloud_loaded','1');
  setCloudMeta({initialized:true,deviceTrusted:true,pending:true});
  const published=await recordPushAll('first-device');
  if(!published)throw new Error('The first cloud upload did not complete. Local data remains unchanged.');
  const cloudRows=await recordFetchAll();
  const expected=new Set(buildRecordSyncRowsFromState().map(r=>`${r.section}|${r.record_id}`));
  const actual=new Set(cloudRows.filter(r=>!r.deleted_at).map(r=>`${r.section}|${r.record_id}`));
  const missing=[...expected].filter(k=>!actual.has(k));
  if(missing.length)throw new Error(`First upload verification failed: ${missing.length} record(s) missing in cloud.`);
  const s=localSyncSummary();
  $('cloudResult').textContent=`FIRST CLOUD SOURCE VERIFIED • ${s.transactions} active transactions • ${s.installments} installments • ${s.paymentRows} payment rows.`;
  updateCloudSyncPanel(true);
 }catch(e){
  recordSyncReady=false;
  $('cloudResult').textContent='Realtime initialization failed. Local data was kept unchanged. '+e.message;
 }
}
async function cloudUploadAll(){
 try{
  if(recoveryCloudLockActive())throw new Error('Recovery lock is active. Use Step 4 Publish Restored Backup to Cloud; normal Sync Now is blocked during recovery.');
  $('cloudResult').textContent='Publishing current records to realtime cloud…';
  if(!recordSyncReady)await startRealtimeRecordSync();
  if(!recordSyncReady)throw new Error('This device is not verified. Use Load Latest Cloud Data once before Sync Now.');
  const published=await recordPushAll('manual-sync');
  if(!published)throw new Error(getCloudMeta().reconciliationMismatch?'Cloud contains records absent from this device. Review Data Reconciliation before resolving them; no cloud-only records were deleted.':'Cloud publish or verification did not complete. Local data remains pending.');
  const cloudRows=await recordFetchAll();
  const cc=v185ActiveCloudCounts(cloudRows);
  const s=localSyncSummary();
  const expected=new Set(syncRowsForAccess(buildRecordSyncRowsFromState(),true).map(r=>`${r.section}|${r.record_id}`));
  const actual=new Set(cloudRows.filter(r=>!r.deleted_at).map(r=>`${r.section}|${r.record_id}`));
  const missing=[...expected].filter(k=>!actual.has(k));
  if(missing.length)throw new Error(`Cloud verification failed: ${missing.length} local record(s) missing after upload.`);
  $('cloudResult').textContent=`SYNC PUBLISHED AND VERIFIED • Device kept unchanged: ${s.transactions} transactions, ${s.installments} installments. Cloud: ${cc.manual+cc.imported} transaction rows, ${cc.installments} installments, ${cc.paymentRows} payment rows, ${cc.cashFlowRows} cash-flow rows.`;
  await renderCloudReconciliation();
 }catch(e){
  setCloudMeta({pending:true});
  $('cloudResult').textContent='Realtime sync failed: '+e.message;
 }
}
function v185ActiveCloudCounts(rows){
 const active=(rows||[]).filter(r=>!r.deleted_at);
 const count=s=>active.filter(r=>r.section===s).length;
 return {
  totalRows:(rows||[]).length, activeRows:active.length,
  manual:count('manual_transactions'), imported:count('imported_transactions'),
  installments:count('installments'), paymentRows:count('card_payment_plan'),
  cashFlowRows:count('cash_flow_ledger'), outgoings:count('outgoings')
 };
}
async function initializeEmptyOwnedWorkspace(session,rows){
 if(rows.length||!window.financeAdditionalWorkspace||recoveryCloudLockActive())return false;
 const workspace=window.financeWorkspaceUserId;
 if(!session||session.user.id!==window.financeActiveUserId||workspace===session.user.id)throw new Error('The workspace session changed. Refresh and select it again.');
 const {data,error}=await cloudClient.from('finance_workspaces').select('id,owner_user_id').eq('id',workspace).eq('owner_user_id',session.user.id).limit(1);
 if(error)throw error;
 if(data?.length!==1)throw new Error('Workspace ownership could not be verified. Nothing was uploaded.');
 // Empty is legitimate only after a live ownership check. Keep any local edits
 // in this scoped workspace; initialization performs no data write.
 rememberRecordSyncBaseline([]);
 localStorage.setItem('pf_v185_authoritative_cloud_loaded','1');
 setCloudMeta({initialized:true,deviceTrusted:true,pending:getCloudMeta().pending===true});
 recordSyncReady=true;
 setFinanceAccessGate(session);
 cloudSetStatus('New workspace ready • add your first bank account or credit card');
 return true;
}
async function cloudDownloadAll(){
 const btn=$('cloudDownload');
 const result=$('cloudResult');
 const originalLabel=btn?btn.textContent:'Load Latest Cloud Data';
 let rollback=null;
 try{
  if(!cloudClient)throw new Error('Supabase client is unavailable.');
  const {data:{session}}=await cloudClient.auth.getSession();
  if(!session)throw new Error('You are not signed in.');
  if(getCloudMeta().pending&&!confirm('Replace this device’s unsynced changes with the cloud version? A recovery copy will be saved first. Choose Cancel if this device has the correct values.'))return false;
  if(btn){btn.disabled=true;btn.textContent='Loading Complete Cloud…';}
  if(result){result.className='notice';result.textContent='Reading the complete canonical finance database. No upload will occur during this operation…';}
  const waitStarted=Date.now();
  while((recordSyncPullBusy||recordSyncPushBusy||recordSyncApplying) && Date.now()-waitStarted<10000){await new Promise(resolve=>setTimeout(resolve,150));}
  if(recordSyncPushBusy||recordSyncApplying)throw new Error('A local save is still finishing. Try again in a few seconds.');

  // Full authoritative read. Never use app_state, a delta cursor, or a local snapshot here.
  const rows=syncRowsForAccess(await recordFetchAll());
  if(await initializeEmptyOwnedWorkspace(session,rows))return true;
  if(!rows.length)throw new Error('Supabase finance_sync_records is empty. Local data was not changed.');
  const cloud=v185ActiveCloudCounts(rows);
  if(!cloud.activeRows)throw new Error(`Supabase returned ${cloud.totalRows} row(s), but none are active. Local data was not changed.`);

  rollback=saveRecoverySnapshot('before-manual-cloud-load-v185');
  recordSyncPullBusy=true;
  recordSyncReady=false; // block local upload until verification finishes
  applyRecordSyncRows(rows,{authoritative:true});
  await financeDB.save();

  // Verify the raw record sections became the same local arrays.
  const mismatches=[];
  if((manualTransactions||[]).length!==cloud.manual)mismatches.push(`manual ${manualTransactions.length}/${cloud.manual}`);
  if((importedTransactions||[]).length!==cloud.imported)mismatches.push(`imported ${importedTransactions.length}/${cloud.imported}`);
  if((installments||[]).length!==cloud.installments)mismatches.push(`installments ${installments.length}/${cloud.installments}`);
  if((cardPaymentPlan||[]).length!==cloud.paymentRows)mismatches.push(`payment rows ${cardPaymentPlan.length}/${cloud.paymentRows}`);
  if((cashFlowLedger||[]).length!==cloud.cashFlowRows)mismatches.push(`cash-flow ${cashFlowLedger.length}/${cloud.cashFlowRows}`);
  if((outgoings||[]).length!==cloud.outgoings)mismatches.push(`outgoings ${outgoings.length}/${cloud.outgoings}`);
  if(mismatches.length)throw new Error('Cloud-to-device verification mismatch: '+mismatches.join(' • '));
  rememberRecordSyncBaseline(syncRowsForAccess(buildRecordSyncRowsFromState()));

  rows.forEach(r=>noteCloudUpdatedAt(r.updated_at));
  const sections=[...new Set(rows.map(r=>r.section))];
  renderCurrentPageForSections(sections);
  recordSyncReady=true;
  localStorage.setItem('pf_v185_authoritative_cloud_loaded','1');
  setCloudMeta({initialized:true,deviceTrusted:true,pending:false,lastSyncedAt:new Date(recordSyncLastCloudUpdatedAt||Date.now()).toISOString(),lastAutoSyncAt:new Date().toISOString(),lastAutoSyncReason:'manual-authoritative-full-load-v185'});
  const summary=localSyncSummary();
  if(result){result.className='notice success';result.textContent=`CLOUD LOAD VERIFIED • Cloud: ${cloud.activeRows} active rows • ${cloud.manual+cloud.imported} stored transaction rows • ${cloud.installments} installments • ${cloud.paymentRows} payment rows • ${cloud.cashFlowRows} cash-flow rows. Device: ${summary.transactions} active transactions • ${summary.installments} installments • ${summary.paymentRows} payment rows • ${summary.cashFlowRows} cash-flow rows.`;}
  cloudSetStatus(`Authoritative cloud load verified • ${new Date().toLocaleTimeString()}`);
  await renderCloudReconciliation();
  return true;
 }catch(e){
  recordSyncReady=false;
  console.error('Manual cloud load failed',e);
  if(result){result.className='notice danger';result.textContent='CLOUD LOAD BLOCKED/FAILED • '+e.message+' • Automatic upload remains disabled on this device.';}
  throw e; // The access gate must show the actual load error instead of a generic failure.
 }finally{
  recordSyncPullBusy=false;
  if(btn){btn.disabled=false;btn.textContent=originalLabel;}
 }
}
async function refreshCloudSafetyState(){
 const session=await cloudRefreshAuth();
 if(!session){updateCloudSyncPanel(false);return;}
 // V226: finance_sync_records is the canonical cloud database. The legacy
 // settings/app_state snapshot may be absent even when all finance rows exist.
 // Never disable Load Latest Cloud Data based only on that retired snapshot.
 let cloudRows=[];
 try{cloudRows=await recordFetchAll();}catch(e){console.warn('Canonical cloud check failed',e);cloudSetStatus('Cloud verification failed • retry before editing');return;}
 const activeCloudRows=cloudRows.filter(r=>!r.deleted_at).length;
 if(await initializeEmptyOwnedWorkspace(session,cloudRows)){
  await startRealtimeRecordSync();updateCloudSyncPanel(false);return;
 }
 // A restricted account has just had its old browser cache cleared on a
 // permission change. Load only RLS-authorized rows before unlocking it.
 if(window.financeRestrictedOwnAccess && activeCloudRows>0 &&
    localStorage.getItem('pf_v185_authoritative_cloud_loaded')!=='1'){
  const loaded=await recordPullAll('page-access-load');
  if(!loaded){cloudSetStatus('Allowed pages could not be loaded. Retry before editing.');return;}
  localStorage.setItem('pf_v185_authoritative_cloud_loaded','1');
  setFinanceAccessGate(session);
  await startRealtimeRecordSync();
  updateCloudSyncPanel(true);
  return;
 }
 const remote=await cloudInspectState();
 const canonicalCloudExists=activeCloudRows>0;
 const anyCloudExists=canonicalCloudExists||remote.initialized;
 if(!anyCloudExists && window.financeActiveUserId && (!window.financeIsOwner||window.financeSharedWorkspace)){
  localStorage.setItem('pf_v185_authoritative_cloud_loaded','1');
  setCloudMeta({initialized:true,deviceTrusted:true,pending:false});
  setFinanceAccessGate(session);
  await startRealtimeRecordSync();
  cloudSetStatus('New account ready • your finance data starts empty');
  if($('financeGateStatus'))$('financeGateStatus').textContent='Your new finance account is ready. Add your first bank account or credit card.';
  updateCloudSyncPanel(false);
  return;
 }
 updateCloudSyncPanel(anyCloudExists);
 const meta=getCloudMeta();
 if(!meta.deviceTrusted){
  if(anyCloudExists){
   cloudSetStatus(`Signed in • protected device • ${activeCloudRows||'legacy'} cloud record${activeCloudRows===1?'':'s'} found`);
   if($('cloudResult'))$('cloudResult').textContent=`Cloud data exists${canonicalCloudExists?' ('+activeCloudRows+' active records)':''}. Choose “Load Latest Cloud Data” to make this device a verified synced copy.`;
  }else{
   cloudSetStatus('Signed in • first sync not completed • local data protected');
   if($('cloudResult'))$('cloudResult').textContent='No active finance records exist in the cloud. On your MacBook/source device, restore the backup first, then use the protected publish workflow.';
  }
 }else{
  cloudSetStatus(meta.pending?'Signed in • local changes pending sync':'Signed in • Auto Sync ON');
 }
}

if(cloudClient){
 $('cloudSavePassword').addEventListener('click',async()=>{
  const field=$('cloudNewPassword');
  if(!field||field.value.length<8)return cloudSetStatus('Use a password with at least 8 characters.');
  const button=$('cloudSavePassword');button.disabled=true;
  try{
   const {error}=await cloudClient.auth.updateUser({password:field.value});
   if(error)throw error;
   field.value='';cloudSetStatus('Password saved. You can use it at your next sign-in.');
  }catch(e){cloudSetStatus('Password change failed: '+e.message);}
  finally{button.disabled=false;}
 });
 if($('cloudInitialUpload'))$('cloudInitialUpload').addEventListener('click',cloudInitialUpload);
 $('cloudUpload').addEventListener('click',cloudUploadAll);
 $('cloudDownload').addEventListener('click',cloudDownloadAll);
 $('cloudSignOut').addEventListener('click',financeSignOutCurrentDevice);
 cloudClient.auth.onAuthStateChange(()=>setTimeout(async()=>{await refreshCloudSafetyState();},0));
}else{
 if($('cloudSavePassword'))$('cloudSavePassword').disabled=true;
}


$('closePaymentSource').addEventListener('click',closePaymentSourceModal);
$('cancelPaymentSource').addEventListener('click',closePaymentSourceModal);
$('paymentSourceSelect').addEventListener('change',()=>{syncPaymentIncomeChoiceToSource();updatePaymentSourcePreview();});
$('paymentAmountInput').addEventListener('input',updatePaymentSourcePreview);
$('paymentDateInput').addEventListener('change',updatePaymentSourcePreview);
$('paymentUseMonthlyIncome').addEventListener('change',updatePaymentSourcePreview);
$('paymentSourceForm').addEventListener('submit',e=>{
 e.preventDefault();
 const id=$('paymentPlanId').value,p=cardPaymentPlan.find(x=>x.id===id);if(!p)return;
 const remaining=paymentRemainingAmount(p),amount=Number($('paymentAmountInput').value||0),sourceId=$('paymentSourceSelect').value,date=$('paymentDateInput').value;
 const deductFromIncome=sourceId==='cash-source'||$('paymentUseMonthlyIncome')?.checked===true;
 const budgetMonth=incomeMonthKey(date);
 if(!Number.isFinite(amount)||amount<=0){alert('Enter a valid payment amount.');return;}
 const duePortion=Math.min(amount,Math.max(0,Number(remaining||0)));
 const extraCredit=Math.max(0,amount-duePortion);
 if(!sourceId){alert('Select where the payment came from.');return;}
 if(deductFromIncome&&amount>remainingIncomeAvailable(budgetMonth)+0.005){
  if(!confirm(`This payment is greater than the remaining Monthly Planned Income for ${extraIncomeMonthTitle(budgetMonth)} of ${money(remainingIncomeAvailable(budgetMonth))}. Record it anyway?`))return;
 }
 const source=sourceId==='cash-source'?null:account(sourceId);
 const sourceBankBalanceBefore=source?.type==='bank'?adjustedBankBalance(source):null;
 if(source?.type==='bank'&&amount>adjustedBankBalance(source)+0.005){
  if(!confirm(`This payment is greater than the current tracked balance of ${balanceMoney(adjustedBankBalance(source))} in ${source.bank} • ${source.name}. Record it anyway?`))return;
 }
 // V131: payment updates ledger only; statement base stays unchanged.
 p.paidAmount=paymentPaidAmount(p)+duePortion;
 p.paymentHistory=Array.isArray(p.paymentHistory)?p.paymentHistory:[];
 const hist={amount,duePortion,extraCredit,date,sourceId,sourceName:sourceId==='cash-source'?'Monthly Planned Income':accountName(sourceId),deductFromIncome,budgetMonth,incomeDecisionVersion:'V161',recordedAt:new Date().toISOString()};
 const ledgerRef=`payment:${p.id}:${hist.recordedAt}:${Number(amount).toFixed(2)}`;
 hist.ledgerReferenceId=ledgerRef;
 p.paymentHistory.push(hist);
 addCashFlowLedgerEntry({
  type:'card-payment',
  date,
  month:budgetMonth,
  description:`Card payment • ${accountName(p.accountId)}`,
  amount,
  duePortion,
  extraCredit,
  sourceId,
  sourceName:hist.sourceName,
  targetId:p.accountId,
  targetName:accountName(p.accountId),
  targetPaymentMonth:p.month,
  deductFromIncome,
  referenceId:ledgerRef,
  referenceType:'card-payment-history',
  createdAt:hist.recordedAt
 });
 if(source?.type==='bank' && Number.isFinite(sourceBankBalanceBefore)){
  setTrackedBankBalance(source.id,sourceBankBalanceBefore-amount);
 }
 p.paid=paymentRemainingAmount(p)<=0.005;
 const incomeCardId=$('paymentSourceModal').dataset.incomeCardId||'';
 if(incomeCardId){
  incomePlan.allocations=incomePlan.allocations||{};
  incomePlan.allocations[incomeCardId]=0;
  const allocEl=$('alloc_'+incomeCardId);
  if(allocEl)allocEl.value='';
  delete $('paymentSourceModal').dataset.incomeCardId;
 }
 if(p.id==='p-nbdmazeed-sep-upcoming'){
  const real=cardPaymentPlan.find(x=>x.id==='p-nbdmazeed-oct');
  if(real){
   real.paymentHistory=Array.isArray(real.paymentHistory)?real.paymentHistory:[];
   real.paymentHistory.push({...hist,mirrored:true});
   real.paidAmount=paymentPaidAmount(real)+duePortion;
   real.paid=paymentRemainingAmount(real)<=0.005;
  }
 }
 saveCardPaymentPlan();closePaymentSourceModal();
 saveLocal();

 // V127: recalculate the target card immediately so recorded payments
 // restore its available credit without requiring a browser refresh.
 refreshAfterTransactionChange(p.accountId);

 // If another credit card funded this payment, update that source card too.
 if(source?.type==='card')refreshAfterTransactionChange(source.id);

 if(extraCredit>0)setTimeout(()=>alert(`Payment recorded.\n\nAmount due applied: ${money(duePortion)}\nExtra paid to card: ${money(extraCredit)}\nDashboard remaining for this payment: ${money(paymentRemainingAmount(p)||0)}\n\nThe extra amount is stored as card credit and will reduce future card usage/transactions.`),40);
 if(document.querySelector('#incomeplan.active'))renderIncomePlan();
});

function reconcileExistingImportedStatements(){
 // V159: retired. Historical import filenames must never manufacture a statement amount.
 return false;
}


const TABLE_SORT_STATE=new Map();
let tableSortRefreshTimer=null;

function tableSortCellText(td){
 if(!td)return '';
 const explicit=td.getAttribute('data-sort-value');
 if(explicit!==null)return explicit;

 const control=td.querySelector('input,select,textarea');
 if(control){
  if(control.type==='checkbox')return control.checked?'1':'0';
  return String(control.value??'').trim();
 }
 return String(td.innerText||td.textContent||'').replace(/\s+/g,' ').trim();
}

function tableSortValue(raw){
 const s=String(raw??'').trim();
 if(!s)return {type:'empty',value:''};

 // ISO date / datetime.
 let m=s.match(/^(\d{4})-(\d{2})-(\d{2})(?:\s|T|$)/);
 if(m){
  return {type:'date',value:Date.UTC(Number(m[1]),Number(m[2])-1,Number(m[3]))};
 }

 // Display dates such as 09/14/2026 or 14/09/2026 are left as text unless unambiguous.
 m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
 if(m){
  const a=Number(m[1]),b=Number(m[2]),y=Number(m[3]);
  if(a>12)return {type:'date',value:Date.UTC(y,b-1,a)};
  return {type:'date',value:Date.UTC(y,a-1,b)};
 }

 // YYYY-MM month.
 m=s.match(/^(\d{4})-(\d{2})$/);
 if(m)return {type:'date',value:Date.UTC(Number(m[1]),Number(m[2])-1,1)};

 // Finance / percentage / integer values.
 const cleaned=s
  .replace(/\bSAR\b/gi,'')
  .replace(/,/g,'')
  .replace(/%/g,'')
  .replace(/\s+/g,'')
  .replace(/[()]/g,m=>m==='('?'-':'');
 if(/^[-+]?\d*\.?\d+$/.test(cleaned)){
  return {type:'number',value:Number(cleaned)};
 }

 return {type:'text',value:s.toLocaleLowerCase()};
}

function compareTableSortValues(a,b){
 if(a.type==='empty' && b.type==='empty')return 0;
 if(a.type==='empty')return 1;
 if(b.type==='empty')return -1;

 if(a.type===b.type){
  if(a.type==='text')return a.value.localeCompare(b.value,undefined,{numeric:true,sensitivity:'base'});
  return a.value-b.value;
 }

 // If either parses as text, compare the visible values naturally.
 return String(a.value).localeCompare(String(b.value),undefined,{numeric:true,sensitivity:'base'});
}

function tableSortKey(table,index){
 if(!table.dataset.sortKey){
  const page=table.closest('.page,[id]')?.id||'global';
  const title=table.closest('.panel')?.previousElementSibling?.textContent?.trim()||
   table.closest('.panel')?.querySelector('.panelTitle,.sectionTitle')?.textContent?.trim()||'table';
  table.dataset.sortKey=`${page}:${title}:${index}`;
 }
 return table.dataset.sortKey;
}
