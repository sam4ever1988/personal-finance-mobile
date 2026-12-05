const fs=require('fs'),assert=require('assert/strict'),{chromium}=require('playwright');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox']});try{
 const p=await browser.newPage();await p.route('https://theme.test/',r=>r.fulfill({body:'<!doctype html><html><body></body></html>',contentType:'text/html'}));await p.goto('https://theme.test/');
 await p.addStyleTag({content:fs.readFileSync('grocery-test.css','utf8')});await p.addScriptTag({content:fs.readFileSync('experience.js','utf8')});
 await p.evaluate(()=>{document.body.innerHTML='<section class="panel"><label>Email<input></label><button class="primary">Save</button></section>';window.financeInitAppearance({id:'theme-test',user_metadata:{finance_preferences:{design:'classic',theme:'light'}}});});
 assert.equal(await p.evaluate(()=>getComputedStyle(document.body).backgroundColor),'rgb(237, 244, 248)');
 await p.evaluate(()=>{localStorage.setItem('finance_appearance_theme-test',JSON.stringify({preferences:{design:'royal',theme:'dark'}}));window.dispatchEvent(new StorageEvent('storage',{key:'finance_appearance_theme-test'}));});
 assert.equal(await p.evaluate(()=>document.documentElement.dataset.financeTheme),'dark');
 assert.equal(await p.evaluate(()=>getComputedStyle(document.body).backgroundColor),'rgb(6, 23, 44)');
 await p.evaluate(()=>window.financeInitAppearance({id:'theme-test',user_metadata:{finance_preferences:{design:'bright'}}}));
 assert.equal(await p.evaluate(()=>document.documentElement.dataset.financeTheme),'light');
 console.log('PASS: grocery uses shared account appearance and cross-tab updates');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1)});
