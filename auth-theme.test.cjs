const fs=require('fs'),assert=require('assert/strict'),{chromium}=require('playwright');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']});try{const p=await b.newPage();await p.route('https://theme.test/',r=>r.fulfill({body:'<!doctype html><html><body></body></html>',contentType:'text/html'}));await p.goto('https://theme.test/');
const html=fs.readFileSync('index.html','utf8');const start=html.indexOf('<div id="financeAccessGate"'),end=html.indexOf('<div id="financeBootProgress"');await p.setContent(html.slice(start,end));
for(const f of ['styles.css','layouts.css','theme-contrast.css','experience.css','premium.css'])await p.addStyleTag({content:fs.readFileSync(f,'utf8')});await p.addScriptTag({content:fs.readFileSync('experience.js','utf8')});
const colors=[];for(const design of ['classic','bright','executive','midnight','premium','royal']){await p.evaluate(design=>window.financeInitAppearance({id:'fixture',user_metadata:{finance_preferences:{design,theme:'light'}}}),design);
const result=await p.evaluate(()=>{const card=document.querySelector('.financeAccessCard'),button=document.querySelector('.financeGatePrimary');return {card:getComputedStyle(card).backgroundColor,button:getComputedStyle(button).backgroundColor,badge:getComputedStyle(document.querySelector('.financePreviewBadge')).backgroundColor}});colors.push(result);assert.notEqual(result.badge,'rgb(4, 51, 71)');
await p.evaluate(()=>window.financeInitAppearance(null));assert.equal(await p.evaluate(()=>document.documentElement.dataset.financeDesign),design,'Signed-out page retains the selected design');}
assert.equal(new Set(colors.map(c=>c.button)).size,6);assert.equal(new Set(colors.map(c=>c.card)).size,4);
await p.evaluate(()=>window.financeInitAppearance({id:'fixture',user_metadata:{finance_preferences:{design:'classic',theme:'dark'}}}));assert.equal(await p.evaluate(()=>document.documentElement.dataset.financeTheme),'dark');
console.log('PASS: actual sign-in markup follows all six designs and preserves the signed-out selection',colors);
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
