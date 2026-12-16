import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { chromium } from 'playwright';

const root = process.cwd();
const mime = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json'};
const server = createServer(async (req,res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    const safe = normalize(pathname).replace(/^(\.\.(\/|\\|$))+/, '');
    const file = join(root, safe === '/' ? 'index.html' : safe);
    const body = await readFile(file);
    res.writeHead(200, {'content-type':mime[extname(file)]||'application/octet-stream'});
    res.end(body);
  } catch {
    res.writeHead(404); res.end('Not found');
  }
});
await new Promise(resolve => server.listen(4173,'127.0.0.1',resolve));
let browser;
const failures=[];
try {
  browser = await chromium.launch({headless:true,args:['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
  const page = await browser.newPage({viewport:{width:1440,height:1000}});
  page.setDefaultTimeout(10000);
  page.setDefaultNavigationTimeout(30000);
  page.on('pageerror',error=>failures.push(error.message));
  page.on('console',message=>{if(message.type()==='error')failures.push('console: '+message.text());});
  await page.goto('http://127.0.0.1:4173/',{waitUntil:'commit',timeout:30000});
  await page.waitForSelector('#start-screen:not(.hidden)',{timeout:20000});
  await page.locator('#choose-desktop').click();
  await page.locator('#new-game').click();
  await page.waitForFunction(()=>document.querySelector('#start-screen').classList.contains('hidden'));
  assert.equal((await page.locator('#left-title').textContent()).trim(),'System overview');
  console.log('PASS  launch campaign and initialise command interface');
  await page.locator('#pause-btn').click();
  assert.equal((await page.locator('#pause-btn').innerText()).trim(),'▶');
  console.log('PASS  pause control stops the simulation');

  for (const [tab,title] of [['build','Construction'],['research','Knowledge & discovery'],['army','Military command'],['diplomacy','Diplomacy & trade'],['overview','System overview']]) {
    await page.locator('.tab[data-tab="'+tab+'"]').click({force:true});
    assert.equal((await page.locator('#left-title').textContent()).trim(),title);
  }
  console.log('PASS  all five command tabs switch to the correct panel');

  await page.locator('.tab[data-tab="overview"]').click({force:true});
  assert.equal(await page.locator('#left-content').evaluate(e=>e.scrollTop),0,'switching tabs must reset the command panel scroll');
  const crewMetric=page.locator('#left-content .metric').filter({hasText:'Hydroponics crew'});
  const crewBefore=Number((await crewMetric.locator('strong').textContent()).trim());
  await page.locator('#left-content button[data-job="farmers"][data-delta="1"]').click();
  const crewAfter=Number((await page.locator('#left-content .metric').filter({hasText:'Hydroponics crew'}).locator('strong').textContent()).trim());
  assert.equal(crewAfter,crewBefore+1);
  console.log('PASS  workforce plus button changes farmer allocation');

  await page.locator('.tab[data-tab="build"]').click({force:true});
  const woodBefore=Number((await page.locator('#res-wood').textContent()).replace(/,/g,''));
  const farmButton=page.locator('#left-content button[data-build="farm"]');
  assert.equal(await farmButton.isDisabled(),false,'starter hydroponics dome should be buildable');
  await farmButton.click();
  const woodAfter=Number((await page.locator('#res-wood').textContent()).replace(/,/g,''));
  assert.equal(woodAfter,woodBefore-15);
  console.log('PASS  construction button spends the correct alloys and executes');

  await page.locator('.tab[data-tab="diplomacy"]').click({force:true});
  const foodBefore=Number((await page.locator('#res-food').textContent()).replace(/,/g,''));
  await page.locator('#left-content button[data-diplomacy="gift"][data-faction="iron"]').click();
  const foodAfter=Number((await page.locator('#res-food').textContent()).replace(/,/g,''));
  assert.equal(foodAfter,foodBefore-15);
  assert.match(await page.locator('#left-content').innerText(),/\+15 \/ 100/);
  console.log('PASS  diplomacy gift button spends provisions and improves relations');

  await page.locator('.tab[data-tab="army"]').click({force:true});
  const recruit=page.locator('#left-content #recruit-btn');
  assert.equal(await recruit.count(),1,'recruit control should be rendered');
  assert.equal(await recruit.isDisabled(),false,'starter sector should have capacity and resources to recruit');
  await recruit.click();
  assert.match(await page.locator('#left-content').innerText(),/Planetary marines/);
  console.log('PASS  recruit marines control is available and responds');

  await page.locator('#menu-btn').click();
  assert.equal(await page.locator('#menu-screen').evaluate(e=>!e.classList.contains('hidden')),true);
  await page.locator('#menu-resume').click();
  assert.equal(await page.locator('#menu-screen').evaluate(e=>e.classList.contains('hidden')),true);
  await page.locator('#help-btn').click();
  assert.equal(await page.locator('#help-screen').evaluate(e=>!e.classList.contains('hidden')),true);
  await page.locator('#help-close').click();
  assert.equal(await page.locator('#help-screen').evaluate(e=>e.classList.contains('hidden')),true);
  console.log('PASS  menu open/resume and help open/close controls');

  await page.locator('#save-btn').click();
  assert.match(await page.locator('#toast').innerText(),/saved/i);
  console.log('PASS  save button writes a campaign save');

  await page.locator('#menu-btn').click();
  await page.locator('#open-campaign-map').click();
  assert.equal(await page.locator('#campaign-map-screen').evaluate(e=>!e.classList.contains('hidden')),true);
  assert.equal(await page.locator('#menu-screen').evaluate(e=>e.classList.contains('hidden')),true,'campaign map must dismiss the menu overlay');
  await page.locator('#campaign-map-close').click();
  assert.equal(await page.locator('#campaign-map-screen').evaluate(e=>e.classList.contains('hidden')),true);
  console.log('PASS  campaign map opens and closes');

  const titleBefore=(await page.locator('#sector-title').textContent()).trim();
  await page.locator('#sector-map-grid button[data-sector="1"]').click();
  const titleAfter=(await page.locator('#sector-title').textContent()).trim();
  assert.notEqual(titleAfter,titleBefore);
  console.log('PASS  planetary grid sector buttons change the selected sector');

  await page.locator('[data-speed="2"]').click();
  assert.equal(await page.locator('[data-speed="2"]').evaluate(e=>e.classList.contains('active')),true);
  console.log('PASS  pause and speed controls update game state');

  await page.setViewportSize({width:390,height:844});
  await page.locator('#menu-btn').click();
  await page.locator('#menu-mobile').click({force:true});
  await page.locator('#menu-resume').click({force:true});
  assert.equal(await page.locator('body').evaluate(e=>e.classList.contains('mode-mobile')),true);
  await page.locator('#mobile-manage').click({force:true});
  assert.equal(await page.locator('#left-panel').evaluate(e=>e.classList.contains('mobile-open')),true);
  await page.locator('#mobile-sector').click({force:true});
  assert.equal(await page.locator('#right-panel').evaluate(e=>e.classList.contains('mobile-open')),true);
  assert.equal(await page.locator('#left-panel').evaluate(e=>e.classList.contains('mobile-open')),false);
  console.log('PASS  mobile manage/sector navigation opens the correct panels');

  assert.deepEqual(failures,[],'browser JavaScript errors: '+failures.join(' | '));
  console.log('PASS  no uncaught browser JavaScript or console errors');
} finally {
  if(browser) await browser.close();
  await new Promise(resolve=>server.close(resolve));
}
