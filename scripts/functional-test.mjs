import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { chromium } from 'playwright';

const root = process.cwd();
const mime = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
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
  await page.waitForSelector('#intro-screen:not(.hidden)',{timeout:20000});
  await page.waitForFunction(()=>document.documentElement.dataset.gameReady==='true');
  const introImage=await page.locator('.intro-art').evaluate(img=>({complete:img.complete,width:img.naturalWidth}));
  assert.ok(introImage.complete&&introImage.width>0,'hosted intro artwork should load');
  console.log('PASS  hosted cinematic intro artwork loads');
  await page.locator('#intro-enter').click({force:true});
  await page.waitForSelector('#start-screen:not(.hidden)');
  await page.locator('#choose-desktop').click({force:true});
  await page.locator('#new-game').click();
  await page.waitForFunction(()=>document.querySelector('#start-screen').classList.contains('hidden'));
  assert.equal((await page.locator('#left-title').textContent()).trim(),'System overview');
  console.log('PASS  launch campaign and initialise command interface');
  const desktopPanels=await page.evaluate(()=>{
    const box=id=>{const r=document.querySelector(id).getBoundingClientRect();return {width:r.width,height:r.height};};
    return {left:box('#left-panel'),right:box('#right-panel'),map:box('#island-map')};
  });
  assert.ok(desktopPanels.left.width>=300,'desktop management panel should be at least 300px wide');
  assert.ok(desktopPanels.right.width>=330,'desktop sector panel should be at least 330px wide');
  assert.ok(desktopPanels.right.height>700,'desktop sector panel should use the available vertical space');
  assert.ok(desktopPanels.map.width>=300,'desktop strategic map should align with the wider command panel');
  console.log('PASS  desktop command panels have readable width and full-height sector details');

  await page.locator('#pause-btn').click({force:true});
  assert.equal((await page.locator('#pause-btn').innerText()).trim(),'▶');
  console.log('PASS  pause control stops the simulation');

  await page.waitForSelector('.tabs .tab',{state:'attached'});
  assert.equal(await page.locator('.tabs .tab').count(),6,'all six command tabs should be present');
  for (const [index,title] of ['System overview','Construction','Knowledge & discovery','Ground forces','Orbital fleet','Diplomacy & trade'].entries()) {
    await page.locator('.tabs .tab').nth(index).click({force:true});
    assert.equal((await page.locator('#left-title').textContent()).trim(),title);
  }
  console.log('PASS  six command categories are independently accessible');
  await page.locator('.tabs .tab').nth(1).click({force:true});
  assert.equal(await page.locator('[data-build-filter]').count(),4,'construction should expose four category filters');
  await page.locator('[data-build-filter="economy"]').click({force:true});
  assert.equal(await page.locator('#left-content [data-build]').count(),5,'economy filter should show five installations');
  await page.locator('[data-build-filter="military"]').click({force:true});
  assert.equal(await page.locator('#left-content [data-build]').count(),4,'defence filter should show four installations');
  await page.locator('[data-build-filter="orbital"]').click({force:true});
  assert.equal(await page.locator('#left-content [data-build]').count(),1,'orbital filter should show the Orbital Shipyard');
  await page.locator('[data-build-filter="all"]').click({force:true});
  await page.locator('.tabs .tab').nth(2).click({force:true});
  assert.equal(await page.locator('[data-research-filter]').count(),2,'research should expose current epoch and full tree filters');
  await page.locator('[data-research-filter="all"]').click({force:true});
  assert.equal(await page.locator('#left-content [data-tech]').count(),12,'full technology tree should show every discovery');
  console.log('PASS  construction and research options are grouped and filterable');
  await page.locator('.tabs .tab').first().click({force:true});
  assert.equal(await page.locator('#sector-map-grid .map-resource').count(),16,'every sector should show its resource signature');
  assert.equal(await page.locator('html').getAttribute('data-map-detail'),'overview','initial camera should show strategic sector labels');
  await page.locator('#world canvas').evaluate(canvas=>{for(let i=0;i<4;i++)canvas.dispatchEvent(new WheelEvent('wheel',{deltaY:-100,bubbles:true,cancelable:true}));});
  assert.equal(await page.locator('html').getAttribute('data-map-detail'),'detail','zooming in should switch to detailed sector view');
  await page.locator('#world canvas').evaluate(canvas=>{for(let i=0;i<4;i++)canvas.dispatchEvent(new WheelEvent('wheel',{deltaY:100,bubbles:true,cancelable:true}));});
  assert.equal(await page.locator('html').getAttribute('data-map-detail'),'overview','zooming back out should restore strategic labels');
  console.log('PASS  resource map indicators and overview/detail zoom levels switch correctly');

  for (const [index,title] of ['System overview','Construction','Knowledge & discovery','Ground forces','Orbital fleet','Diplomacy & trade'].entries()) {
    await page.locator('.tabs .tab').nth(index).click({force:true});
    assert.equal((await page.locator('#left-title').textContent()).trim(),title);
  }
  console.log('PASS  all six command tabs switch to the correct panel');

  await page.locator('.tabs .tab').first().click({force:true});
  assert.equal(await page.locator('#left-content').evaluate(e=>e.scrollTop),0,'switching tabs must reset the command panel scroll');
  const crewMetric=page.locator('#left-content .metric').filter({hasText:'Hydroponics crew'});
  const crewBefore=Number((await crewMetric.locator('strong').textContent()).trim());
  await page.locator('#left-content button[data-job="farmers"][data-delta="1"]').click();
  const crewAfter=Number((await page.locator('#left-content .metric').filter({hasText:'Hydroponics crew'}).locator('strong').textContent()).trim());
  assert.equal(crewAfter,crewBefore+1);
  console.log('PASS  workforce plus button changes farmer allocation');

  await page.locator('.tab[data-tab="build"]').click({force:true});
  await page.locator('[data-build-filter="all"]').click({force:true});
  const woodBefore=Number((await page.locator('#res-wood').textContent()).replace(/,/g,''));
  const farmButton=page.locator('#left-content button[data-build="farm"]');
  assert.equal(await farmButton.isDisabled(),false,'starter hydroponics dome should be buildable');
  await farmButton.click();
  const woodAfter=Number((await page.locator('#res-wood').textContent()).replace(/,/g,''));
  assert.equal(woodAfter,woodBefore-15);
  console.log('PASS  construction button spends the correct alloys and executes');

  await page.locator('#sector-map-grid [data-sector="1"]').click({force:true});
  await page.locator('#sector-content #sector-claim').click({force:true});
  const outpostState=await page.evaluate(()=>JSON.parse(localStorage.getItem('dave-in-space-campaign-v1')));
  assert.equal(outpostState.regions[1].owner,'player','adjacent neutral sector should be claimable');
  assert.equal(outpostState.regions[1].localJobs.builders||0,0,'newly claimed outpost starts without a local engineer');
  assert.ok(outpostState.regions[0].localJobs.builders>0,'home sector retains the empire engineering corps');
  await page.locator('.tab[data-tab="build"]').click({force:true});
  await page.locator('[data-build-filter="all"]').click({force:true});
  const outpostFarm=page.locator('#left-content button[data-build="farm"]');
  assert.equal(await outpostFarm.isDisabled(),false,'a friendly outpost can use engineers stationed elsewhere in the empire');
  await outpostFarm.click({force:true});
  assert.match(await page.locator('#sector-content').innerText(),/Hydroponics dome ×1/);
  console.log('PASS  empire-wide engineers can build in a newly claimed sector');

  await page.locator('#sector-map-grid [data-sector="0"]').click({force:true});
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

  // Restore desktop layout before exercising the wider command interface.
  await page.setViewportSize({width:1440,height:1000});
  await page.locator('#menu-btn').click();
  await page.locator('#menu-desktop').click({force:true});
  await page.locator('#menu-resume').click({force:true});

  await page.reload({waitUntil:'commit'});
  await page.waitForSelector('#intro-screen:not(.hidden)');
  await page.waitForFunction(()=>document.documentElement.dataset.gameReady==='true');
  await page.locator('#intro-enter').click({force:true});
  await page.waitForSelector('#start-screen:not(.hidden)');
  // Reload a deliberately prepared mid-game save to exercise gated late-game controls.
  await page.evaluate(() => {
    const key='dave-in-space-campaign-v1';
    const save=JSON.parse(localStorage.getItem(key));
    save.age=1; save.epoch=1; save.tech=[];
    save.selected=0; save.paused=true;
    save.resources={food:500,wood:500,stone:500,iron:200,knowledge:100};
    save.regions[0].localStock={food:500,wood:500,stone:500,iron:200,knowledge:100};
    save.regions[0].buildings.shipyard=0;
    save.regions[0].garrison=6;
    save.regions[0].unitMix={militia:6,spearmen:0,archers:0,knights:0};
    save.regions[0].localPopulation=18;
    save.regions[0].localJobs={farmers:4,woodcutters:2,miners:2,researchers:2,builders:2,marines:6};
    const outpost=save.regions[1];
    outpost.owner='player'; outpost.faction='player'; outpost.garrison=1;
    outpost.unitMix={militia:1,spearmen:0,archers:0,knights:0};
    outpost.localPopulation=3; outpost.localHousing=6;
    outpost.localJobs={farmers:1,woodcutters:0,miners:0,researchers:0,builders:1,marines:1};
    save.regions[0].localJobs.builders=0;
    for (const region of save.regions) if(region.owner==='player') region.localStock={food:500,wood:500,stone:500,iron:200,knowledge:100};
    save.orbitalFleet={sector:0,ships:{scout:1,frigate:0,carrier:0,destroyer:10},order:null,target:null,travelYears:0,missions:0};
    for (const faction of Object.values(save.factions)) faction.pactTurns=5;
    localStorage.setItem(key,JSON.stringify(save));
  });
  await page.locator('#choose-desktop').click({force:true});
  await page.locator('#continue-game').click({force:true});
  await page.waitForFunction(()=>document.querySelector('#start-screen').classList.contains('hidden'));
  await page.locator('.tab[data-tab="research"]').click({force:true});
  assert.equal(await page.locator('#left-content button[data-tech]').count(),3,'Epoch 1 should expose both starter technologies and the Settlement Era unlock');
  assert.match(await page.locator('#left-content').innerText(),/Settlement Era/,'research panel should explain how to advance the era');
  assert.match(await page.locator('#left-content').innerText(),/Research Modular fabrication \(22 data\), then Orbital engineering \(34 data\)/,'the first era unlock path should be explicit');
  assert.match(await page.locator('#left-content').innerText(),/Research output[\s\S]*\+4 \/ cycle/,'research panel should show the current science production rate');
  assert.match(await page.locator('#left-content').innerText(),/CAMPAIGN PROGRESSION[\s\S]*1 \/ 9/i,'campaign epoch progress should be shown separately from technology era');
  const knowledgeBefore=Number((await page.locator('#res-knowledge').textContent()).replace(/,/g,''));
  await page.locator('#left-content button[data-tech="agriculture"]').click({force:true});
  assert.ok((await page.locator('#left-content').innerText()).includes('Closed-loop hydroponics'));
  assert.equal(Number((await page.locator('#res-knowledge').textContent()).replace(/,/g,'')),knowledgeBefore-18);
  await page.locator('#left-content button[data-tech="masonry"]').click({force:true});
  const eraUnlock=page.locator('#left-content button[data-tech="bronze"]');
  assert.equal(await eraUnlock.isDisabled(),false,'Orbital engineering should be researchable in Epoch 1 after Modular fabrication');
  await eraUnlock.click({force:true});
  await page.waitForSelector('#message-screen:not(.hidden)');
  const eraSave=await page.evaluate(()=>JSON.parse(localStorage.getItem('dave-in-space-campaign-v1')));
  assert.equal(eraSave.age,2,'Orbital engineering should advance the colony into Settlement Era');
  assert.ok(eraSave.tech.includes('bronze'),'Orbital engineering should be recorded as researched');
  await page.locator('#message-ok').click({force:true});
  assert.match(await page.locator('#left-content').innerText(),/Worlds secured in this epoch[\s\S]*0 \/ 3/,'the research panel should explain that Epoch 2 technology requires three planet victories');
  await page.locator('#left-content #research-campaign-map').click({force:true});
  assert.equal(await page.locator('#campaign-map-screen').evaluate(e=>!e.classList.contains('hidden')),true,'research should provide a direct route to the campaign map');
  await page.locator('#campaign-map-close').click({force:true});
  await page.locator('[data-research-filter="all"]').click({force:true});
  assert.equal(await page.locator('#left-content button[data-tech]').count(),12,'full technology tree should still show every discovery');
  console.log('PASS  research era and campaign epoch progression are clearly distinguished');

  await page.locator('.tab[data-tab="build"]').click({force:true});
  await page.locator('[data-build-filter="orbital"]').click({force:true});
  const shipyardButton=page.locator('#left-content button[data-build="shipyard"]');
  assert.equal(await shipyardButton.isDisabled(),false,'age-two orbital shipyard should be buildable with engineers elsewhere in the empire');
  await shipyardButton.click({force:true});
  assert.match(await page.locator('#sector-content').innerText(),/Orbital shipyard ×1/);
  console.log('PASS  orbital shipyard can be constructed using pooled engineering');

  await page.locator('.tab[data-tab="orbital"]').click({force:true});
  const scoutsBefore=await page.locator('#left-content').locator('text=Pathfinder scout').locator('..').locator('strong').textContent().catch(()=>null);
  const scoutButton=page.locator('#left-content button[data-build-ship="scout"]');
  assert.equal(await scoutButton.isDisabled(),false,'scout should be buildable at the friendly shipyard');
  await scoutButton.click({force:true});
  assert.match(await page.locator('#toast').innerText(),/joins your independent fleet/i);
  assert.notEqual(await page.locator('#left-content').locator('text=Pathfinder scout').locator('..').locator('strong').textContent().catch(()=>null),scoutsBefore);
  console.log('PASS  orbital scout construction responds at a friendly shipyard');

  const moveButton=page.locator('#left-content button[data-fleet-move="1"]');
  assert.equal(await moveButton.isDisabled(),false,'friendly sector should be a valid fleet destination');
  await moveButton.click({force:true});
  assert.match(await page.locator('#left-content').innerText(),/Transferring between sectors/);
  await page.locator('[data-speed="1"]').click({force:true});
  await page.locator('#next-year').evaluate(el=>el.click());
  await page.locator('#pause-btn').click({force:true});
  await page.locator('.tab[data-tab="orbital"]').click({force:true});
  assert.match(await page.locator('#left-content').innerText(),/Dust Flats/);
  assert.equal(await page.locator('#left-content button[data-fleet-bombard="3"]').isDisabled(),false,'fleet should be strong enough to bombard the selected rival sector');
  const missionTextBefore=await page.locator('#left-content').innerText();
  await page.locator('#left-content button[data-fleet-bombard="3"]').click({force:true});
  assert.match(await page.locator('#left-content').innerText(),/Bombardment en route/);
  await page.locator('[data-speed="1"]').click({force:true});
  await page.locator('#next-year').evaluate(el=>el.click());
  await page.locator('#pause-btn').click({force:true});
  await page.locator('.tab[data-tab="orbital"]').click({force:true});
  assert.match(await page.locator('#left-content').innerText(),/On station/);
  assert.doesNotMatch(await page.locator('#left-content').innerText(),/Bombardment en route/);
  console.log('PASS  orbital fleet transfer and bombardment orders complete on the next cycle');


  // Deterministic final-sector battle: verify battle locks, victory, and campaign transition.
  await page.reload({waitUntil:'commit'});
  await page.waitForSelector('#intro-screen:not(.hidden)');
  await page.waitForFunction(()=>document.documentElement.dataset.gameReady==='true');
  await page.locator('#intro-enter').click({force:true});
  await page.waitForSelector('#start-screen:not(.hidden)');
  await page.evaluate(() => {
    const key='dave-in-space-campaign-v1',save=JSON.parse(localStorage.getItem(key));
    save.year=1;save.age=1;save.epoch=1;save.islandIndex=0;save.islandName='Kepler Outpost';
    save.worldsCleared=[];save.unlockedWorlds=[0];save.pendingPlanetSelection=false;save.pendingSurvivors=0;save.pendingCarry={};
    save.campaignComplete=false;save.campaignEnded=false;save.won=false;save.paused=true;save.selected=3;
    save.regions.forEach((r,i)=>{
      r.owner='neutral';r.faction='neutral';r.garrison=0;r.defence=0;r.buildings={};
      r.localPopulation=0;r.localHousing=0;r.localJobs={farmers:0,woodcutters:0,miners:0,researchers:0,builders:0,marines:0};
      r.localStock={food:0,wood:0,stone:0,iron:0,knowledge:0};r.unitMix={militia:0,spearmen:0,archers:0,knights:0};
    });
    const force=save.regions[2];force.owner='player';force.faction='player';force.garrison=60;force.localPopulation=60;force.localHousing=60;
    force.localJobs={farmers:0,woodcutters:0,miners:0,researchers:0,builders:0,marines:60};
    force.unitMix={militia:60,spearmen:0,archers:0,knights:0};force.localStock={food:500,wood:500,stone:500,iron:100,knowledge:100};
    const target=save.regions[3];target.owner='enemy';target.faction='iron';target.garrison=1;target.localPopulation=1;target.localHousing=6;
    target.localJobs={farmers:0,woodcutters:0,miners:0,researchers:0,builders:0,marines:1};target.unitMix={militia:1,spearmen:0,archers:0,knights:0};
    save.factions.iron={...save.factions.iron,age:1,army:1,population:1,food:100,wood:50,stone:50,iron:20,relation:100,pactTurns:5};
    save.factions.azure={...save.factions.azure,relation:100,pactTurns:5};
    save.factions.gold={...save.factions.gold,relation:100,pactTurns:5};
    save.jobs={farmers:0,woodcutters:0,miners:0,researchers:0,builders:0,marines:60};
    save.population=60;save.housing=60;save.resources={food:500,wood:500,stone:500,iron:100,knowledge:100};
    save.orbitalFleet={sector:2,ships:{scout:1,frigate:0,carrier:0,destroyer:0},order:null,target:null,travelYears:0,missions:0};
    localStorage.setItem(key,JSON.stringify(save));
  });
  await page.locator('#choose-desktop').click({force:true});
  await page.locator('#continue-game').click({force:true});
  await page.waitForFunction(()=>document.querySelector('#start-screen').classList.contains('hidden'));
  await page.locator('#pause-btn').click({force:true});
  assert.match(await page.locator('#context-action').innerText(),/Attack with 59 marines/);
  await page.locator('#context-action').click({force:true});
  assert.equal(await page.locator('#next-year').isDisabled(),true,'cycle advance must lock during battle');
  assert.equal(await page.locator('#save-btn').isDisabled(),true,'saving must lock during battle');
  assert.equal(await page.locator('#menu-btn').isDisabled(),true,'menu actions must lock during battle');
  await page.waitForSelector('#message-screen:not(.hidden)',{timeout:20000});
  assert.equal((await page.locator('#message-title').innerText()).trim(),'Battle report');
  const battleSave=await page.evaluate(()=>JSON.parse(localStorage.getItem('dave-in-space-campaign-v1')));
  assert.equal(battleSave.regions[3].owner,'player','winning battle must transfer sector ownership');
  assert.ok(battleSave.regions[3].garrison>0,'surviving attackers must garrison the captured sector');
  assert.equal(battleSave.pendingPlanetSelection,true,'clearing the last rival sector must trigger campaign destination selection');
  console.log('PASS  combat victory captures territory and locks controls during battle');
  await page.locator('#message-ok').click();
  assert.equal(await page.locator('#campaign-map-screen').evaluate(e=>!e.classList.contains('hidden')),true);
  assert.equal(await page.locator('#campaign-worlds [data-world="1"]').isDisabled(),false);
  await page.locator('#campaign-worlds [data-world="1"]').click({force:true});
  const transitionSave=await page.evaluate(()=>JSON.parse(localStorage.getItem('dave-in-space-campaign-v1')));
  assert.equal(transitionSave.islandIndex,1);
  assert.deepEqual(transitionSave.worldsCleared,[0]);
  assert.equal(transitionSave.pendingPlanetSelection,false);
  assert.ok(transitionSave.regions[0].localPopulation>=2,'new world must receive a viable landing party');
  console.log('PASS  campaign victory unlocks the next planet and carries survivors forward');

  // Exercise local save/load and the portable JSON export/import path.
  await page.locator('#menu-btn').click({force:true});
  await page.locator('#menu-save').click({force:true});
  assert.match(await page.locator('#toast').innerText(),/saved/i);
  const [saveDownload]=await Promise.all([
    page.waitForEvent('download'),
    page.locator('#export-save').click({force:true})
  ]);
  assert.equal(saveDownload.suggestedFilename(),'dave-in-space-save.json');
  const exportedSave=JSON.parse(await readFile(await saveDownload.path(),'utf8'));
  assert.equal(exportedSave.version,8);
  await page.reload({waitUntil:'commit'});
  await page.waitForSelector('#intro-screen:not(.hidden)');
  await page.waitForFunction(()=>document.documentElement.dataset.gameReady==='true');
  await page.locator('#intro-enter').click({force:true});
  await page.waitForSelector('#start-screen:not(.hidden)');
  await page.locator('#choose-desktop').click({force:true});
  await page.locator('#continue-game').click({force:true});
  await page.waitForFunction(()=>document.querySelector('#start-screen').classList.contains('hidden'));
  assert.equal((await page.evaluate(()=>JSON.parse(localStorage.getItem('dave-in-space-campaign-v1')).islandIndex)),1);
  console.log('PASS  saved campaign reload restores the current planetary destination');
  await page.locator('#menu-btn').click({force:true});
  await page.locator('#import-save').click({force:true});
  const importFixture={...exportedSave,year:77};
  await page.locator('#import-file').setInputFiles({name:'round-trip-save.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(importFixture))});
  await page.waitForFunction(()=>document.querySelector('#toast').innerText.includes('Save imported.'));
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('dave-in-space-campaign-v1')).year),77);
  console.log('PASS  JSON save export and import round-trip restores campaign data');

  // A guaranteed rival expansion and attack checks new settlements and population transfer.
  // Reload first: visibility-change autosave must not overwrite this test fixture.
  await page.reload({waitUntil:'commit'});
  await page.waitForSelector('#intro-screen:not(.hidden)');
  await page.waitForFunction(()=>document.documentElement.dataset.gameReady==='true');
  await page.locator('#intro-enter').click({force:true});
  await page.waitForSelector('#start-screen:not(.hidden)');
  await page.evaluate(() => {
    const key='dave-in-space-campaign-v1',save=JSON.parse(localStorage.getItem(key));
    save.year=1;save.age=1;save.epoch=1;save.islandIndex=0;save.islandName='Kepler Outpost';
    save.worldsCleared=[];save.unlockedWorlds=[0];save.pendingPlanetSelection=false;save.campaignComplete=false;save.campaignEnded=false;save.won=false;save.selected=0;
    save.regions.forEach((r,i)=>{
      r.owner='neutral';r.faction='neutral';r.garrison=0;r.defence=0;r.buildings={};
      r.localPopulation=0;r.localHousing=0;r.localJobs={farmers:0,woodcutters:0,miners:0,researchers:0,builders:0,marines:0};
      r.localStock={food:0,wood:0,stone:0,iron:0,knowledge:0};r.unitMix={militia:0,spearmen:0,archers:0,knights:0};
    });
    for(const index of [0,4]){
      const r=save.regions[index];r.owner='player';r.faction='player';r.garrison=1;r.localPopulation=index===0?10:1;r.localHousing=index===0?10:1;
      r.localJobs={farmers:index===0?3:0,woodcutters:index===0?2:0,miners:0,researchers:0,builders:0,marines:1};
      r.unitMix={militia:1,spearmen:0,archers:0,knights:0};r.localStock={food:500,wood:100,stone:100,iron:20,knowledge:0};
    }
    const rival=save.regions[1];rival.name='Iron Citadel';rival.owner='enemy';rival.faction='iron';rival.garrison=100;rival.localPopulation=100;rival.localHousing=100;
    rival.localJobs={farmers:0,woodcutters:0,miners:0,researchers:0,builders:0,marines:100};
    rival.unitMix={militia:100,spearmen:0,archers:0,knights:0};
    save.factions.iron={...save.factions.iron,age:1,army:200,population:20,food:500,wood:100,stone:100,iron:50,lore:0,relation:-100,pactTurns:0,trait:'fortification'};
    save.factions.azure={...save.factions.azure,pactTurns:5};
    save.factions.gold={...save.factions.gold,pactTurns:5};
    save.jobs={farmers:3,woodcutters:2,miners:0,researchers:0,builders:0,marines:2};
    save.population=11;save.housing=11;save.resources={food:1000,wood:200,stone:200,iron:40,knowledge:0};
    save.orbitalFleet={sector:0,ships:{scout:1,frigate:0,carrier:0,destroyer:0},order:null,target:null,travelYears:0,missions:0};
    localStorage.setItem(key,JSON.stringify(save));
  });
  await page.locator('#choose-desktop').click({force:true});
  await page.locator('#continue-game').click({force:true});
  await page.waitForFunction(()=>document.querySelector('#start-screen').classList.contains('hidden'));
  await page.locator('#pause-btn').click({force:true});
  await page.evaluate(()=>{window.__originalRandom=Math.random;Math.random=()=>0;});
  await page.locator('[data-speed="1"]').click({force:true});
  await page.locator('#next-year').evaluate(el=>el.click());
  await page.waitForSelector('#message-screen:not(.hidden)',{timeout:20000});
  await page.evaluate(()=>{if(window.__originalRandom)Math.random=window.__originalRandom;});
  assert.equal((await page.locator('#message-title').innerText()).trim(),'Battle report');
  const rivalSave=await page.evaluate(()=>JSON.parse(localStorage.getItem('dave-in-space-campaign-v1')));
  assert.equal(rivalSave.regions[0].owner,'enemy','hostile rival should capture the exposed player border; battle report: '+await page.locator('#message-body').innerText());
  assert.equal(rivalSave.regions[0].localJobs.marines,0,'captured player sector must not retain phantom marines');
  assert.equal(rivalSave.regions[0].localPopulation,9,'captured civilians should remain in the sector');
  assert.equal(rivalSave.factions.iron.population,31,'rival population ledger should include settlers and captured civilians');
  assert.ok(rivalSave.regions.some((r,i)=>i!==1&&r.owner==='enemy'&&r.faction==='iron'&&r.localPopulation===2&&r.localJobs.farmers===1&&r.localJobs.marines===1),'rival expansion should create a staffed outpost');
  console.log('PASS  rival AI settles a viable outpost and captures player territory with population accounting');
  await page.locator('#message-ok').click({force:true});
  page.once('dialog',dialog=>dialog.accept());
  await page.locator('#menu-btn').click({force:true});
  await page.locator('#menu-new').click({force:true});
  const resetSave=await page.evaluate(()=>JSON.parse(localStorage.getItem('dave-in-space-campaign-v1')));
  assert.equal(resetSave.islandIndex,0);
  assert.equal(resetSave.year,1);
  assert.deepEqual(resetSave.worldsCleared,[]);
  console.log('PASS  confirmed new campaign resets campaign progression cleanly');

  assert.deepEqual(failures,[],'browser JavaScript errors: '+failures.join(' | '));
  console.log('PASS  no uncaught browser JavaScript or console errors');
} finally {
  if(browser) await browser.close();
  await new Promise(resolve=>server.close(resolve));
}
