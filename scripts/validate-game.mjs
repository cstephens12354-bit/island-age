import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const game = readFileSync('game.js', 'utf8');
const html = readFileSync('index.html', 'utf8');

const occurrences = (pattern) => [...game.matchAll(pattern)].length;
const htmlIds = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]));
const dynamicallyCreatedIds = new Set(['sector-claim','sector-attack','sector-reinforce','sector-build','recruit-btn','settle-sector']);
const missingDomIds = [...new Set([...game.matchAll(/\$\('([^']+)'\)/g)].map((match) => match[1]))]
  .filter((id) => !htmlIds.has(id) && !dynamicallyCreatedIds.has(id));

const generatorSource = game.match(/function createPlanetRegions\(planetIndex\)\{[\s\S]*?\n\}/)?.[0];
const fixtureRegions = Array.from({length:16}, (_,i) => ({
  name:'Fixture '+i, type:'Lunar plain', resource:['food','wood','stone','iron'][i%4],
  owner:i===0?'player':[3,7,11].includes(i)?'enemy':'neutral',
  faction:i===0?'player':i===3?'iron':i===7?'azure':i===11?'gold':'neutral',
  garrison:[3,7,11].includes(i)?3:i===0?4:0, defence:0, desc:'Fixture sector',
  buildings:{}
}));
const generatePlanet = generatorSource
  ? new Function('regionSeed','islandName', generatorSource+'; return createPlanetRegions;')(fixtureRegions, (i)=>'Planet '+i)
  : null;
const worldA = generatePlanet ? generatePlanet(4) : [];
const worldB = generatePlanet ? generatePlanet(5) : [];
const deterministicWorlds = !!generatePlanet && JSON.stringify(worldA)===JSON.stringify(generatePlanet(4));
const variedWorldLayouts = worldA.slice(1).map(r=>r.owner+'|'+r.faction+'|'+r.resource).join(',')
  !== worldB.slice(1).map(r=>r.owner+'|'+r.faction+'|'+r.resource).join(',');
const campaignNamesSource = game.match(/const islandNames = \[([\s\S]*?)\];[\s\S]*?function islandName\(index\)\{[^\n]*\}/)?.[0];
const getCampaignName = campaignNamesSource ? new Function(campaignNamesSource+'; return islandName;')() : null;
const allPlanetNames = getCampaignName ? Array.from({length:28},(_,index)=>getCampaignName(index)) : [];
const spendPlanSource = game.match(/function buildResourceSpendPlan\(regions,cost\)\{[\s\S]*?\n\}/)?.[0];
const makeSpendPlan = spendPlanSource ? new Function(spendPlanSource+'; return buildResourceSpendPlan;')() : null;
const stockFixture = [
 {owner:'player',localStock:{food:3,wood:8}},
 {owner:'player',localStock:{food:4,wood:1}},
 {owner:'enemy',localStock:{food:100,wood:100}}
];
const validSpendPlan = makeSpendPlan ? makeSpendPlan(stockFixture,{food:6,wood:7}) : null;
const invalidSpendPlan = makeSpendPlan ? makeSpendPlan(stockFixture,{food:8,wood:7}) : 'missing';
const spendPlanTotals = validSpendPlan ? Object.fromEntries(Object.entries(validSpendPlan).map(([key,allocations])=>[key,allocations.reduce((sum,item)=>sum+item.amount,0)])) : {};
const rivalSettlementSource = game.match(/function settleRivalOutpost\(outpost,factionId\)\{[\s\S]*?\n\}/)?.[0];
const rivalFixture={owner:'neutral',faction:'neutral',garrison:0,buildings:{farm:1},localPopulation:0,localHousing:0,localJobs:{},unitMix:{}};
const rivalFaction={population:26};
const settleRival = rivalSettlementSource
  ? new Function('S','ensureUnitMix','clamp',rivalSettlementSource+'; return settleRivalOutpost;')(
      {factions:{iron:rivalFaction}},
      (sector)=>{const total=Object.values(sector.unitMix||{}).reduce((n,value)=>n+value,0);if(total<(sector.garrison||0))sector.unitMix.militia=(sector.unitMix.militia||0)+(sector.garrison-total);},
      (value,min,max)=>Math.max(min,Math.min(max,value))
    )
  : null;
const rivalSettlementWorks = !!settleRival && settleRival(rivalFixture,'iron')
  && rivalFixture.owner==='enemy' && rivalFixture.faction==='iron'
  && rivalFixture.localPopulation===2 && rivalFixture.localHousing>=2
  && rivalFixture.localJobs.farmers===1 && rivalFixture.localJobs.marines===1
  && rivalFixture.garrison===1 && rivalFaction.population===28;
const attackSourceLine = game.split('\n').find(line=>line.startsWith('function attackSource('));
const mockRegions = Array.from({length:16}, ()=>({owner:'neutral',garrison:0}));
mockRegions[1]={owner:'player',garrison:2};
mockRegions[4]={owner:'player',garrison:3};
mockRegions[6]={owner:'player',garrison:5};
const mockState={regions:mockRegions};
const mockAdjacent=(index,owner)=>{
  const row=Math.floor(index/4),col=index%4,around=[];
  if(row>0)around.push(index-4);if(row<3)around.push(index+4);if(col>0)around.push(index-1);if(col<3)around.push(index+1);
  return around.filter(i=>mockState.regions[i].owner===owner);
};
const selectAttackSource=attackSourceLine
  ? new Function('S','findAdjacentOwner',attackSourceLine+'; return attackSource;')(mockState,mockAdjacent)
  : null;
const strongestAttackSelected=!!selectAttackSource && selectAttackSource(5,'player')===6;
mockRegions[4].garrison=2;
mockRegions[6].garrison=2;
const weakAttackRejected=!!selectAttackSource && selectAttackSource(5,'player')===-1;
const nextCampaignWorldsSource = game.match(/function nextCampaignWorlds\(current,cleared\)\{[\s\S]*?\n\}/)?.[0];
const getNextCampaignWorlds = nextCampaignWorldsSource ? new Function('const TOTAL_ISLANDS=28;'+nextCampaignWorldsSource+'; return nextCampaignWorlds;')() : null;
const branchingProgressionWorks = !!getNextCampaignWorlds && JSON.stringify(getNextCampaignWorlds(0,[0]))==='[1,2]' && JSON.stringify(getNextCampaignWorlds(2,[0,1,2]))==='[3,4,5]' && JSON.stringify(getNextCampaignWorlds(26,[24,25,26]))==='[27]';
const productionSource = game.match(/function annualProduction\(\)\{[\s\S]*?\n\}/)?.[0];
const productionFixture = () => ({year:1,tech:[],regions:[{owner:'player',resource:'food',localPopulation:18,localHousing:24,localJobs:{farmers:4,woodcutters:2,miners:2,researchers:2,builders:2,marines:4},buildings:{farm:1},localStock:{food:120,wood:65,stone:45,iron:15,knowledge:0}}]});
const runProduction = (state) => productionSource ? new Function('S','syncWorkforceTotals','syncEmpireResources','removePopulation','logEvent',productionSource+'; return annualProduction;')(state,()=>{},()=>{},()=>{},()=>{}) : null;
const starterEconomy = productionFixture(), starterProduction = runProduction(starterEconomy);
if(starterProduction)starterProduction();
const advancedEconomy = productionFixture();advancedEconomy.tech=['agriculture','quantum_logistics'];
const advancedProduction = runProduction(advancedEconomy);if(advancedProduction)advancedProduction();
const starterEconomyWorks = !!starterProduction && JSON.stringify(starterEconomy.regions[0].localStock)===JSON.stringify({food:119,wood:71,stone:49,iron:16,knowledge:4});
const advancedEconomyWorks = !!advancedProduction && advancedEconomy.regions[0].localStock.food===129;

const checks = [
  ['resource purchases plan every stock deduction before spending and reject insufficient costs without partial debit', !!makeSpendPlan && JSON.stringify(spendPlanTotals)===JSON.stringify({food:6,wood:7}) && invalidSpendPlan===null],

  ['planet generator runs deterministically, produces 16 sectors and places an enemy next to the landing sector', deterministicWorlds && worldA.length===16 && worldA[0].owner==='player' && worldA[1].owner==='enemy'],
  ['28-stage campaign has distinct planet names and a single final Mother of Battles', allPlanetNames.length===28 && new Set(allPlanetNames).size===28 && allPlanetNames[27]==='Mother of Battles' && allPlanetNames.filter(name=>name==='Mother of Battles').length===1],
  ['campaign planet layouts vary between different world indices', variedWorldLayouts],
  ['starting planetary economy produces the expected resources without immediate starvation', starterEconomyWorks],
  ['agriculture and quantum logistics research correctly improve provisions output', advancedEconomyWorks],
  ['assault-source logic selects the strongest viable force and rejects under-strength garrisons', strongestAttackSelected && weakAttackRejected],
  ['all static game DOM references resolve to HTML elements', missingDomIds.length===0],
  ['planet and epoch HUD uses a CSS class selector for the brand subtitle', game.includes("document.querySelector('.brand-sub')") && !game.includes("$('.brand-sub')")],
  ['planetary surface uses lunar craters and orbital infrastructure', game.includes('Meteor craters') && game.includes('orbital relay')],
  ['controlled sectors display animated spacecraft', game.includes('function createFleetVisual(index)') && game.includes('fleetAnimations=fleetAnimations.filter')],
  ['orbital shipyard can be constructed and has its own model', game.includes("name:'Orbital shipyard'") && game.includes("kind==='shipyard'") && game.includes("type==='shipyard'")],
  ['airless planetary scene has no rain or terrestrial cloud effects', game.includes('Airless lunar theatre') && !game.includes('const dropCount') && !game.includes('weatherClouds.push')],
  ['battle formations use science-fiction marine models', game.includes('function makeBattleSoldier') && game.includes('marineArmour') && !game.includes('knightHorse')],
  ['orbital battles include animated spacecraft and pulse-gun bolts', game.includes('function addCombatShips') && game.includes('attackShips,defendShips') && game.includes('pulseCore')],
  ['friendly fleet redeployment requires a shipyard and moves marine composition', game.includes('function dispatchFleet(sourceIndex,targetIndex)') && game.includes("source.buildings?.shipyard>0||target.buildings?.shipyard>0") && game.includes('setUnitMix(source,remaining)') && game.includes('setUnitMix(target,addUnitMix(copyUnitMix(target),moved))')],
  ['fleet redeployment has a visible animated transit craft', game.includes('function launchTransitCraft(fromIndex,toIndex)') && game.includes('fleetTransitAnimations.push') && game.includes('f.craft.position.lerpVectors')],
  ['enemy battle forecast consistently uses the viable assault source', game.includes("attackPower(marines,'player',S.regions[attackSrc])") && game.includes("'+S.regions[attackSrc].name+'</strong></div>'") && game.includes("'+marines+'</strong></div>'") && !game.includes("attackPower(troops,'player',S.regions[src])")],
  ['attacks require at least three adjacent marines and all attack controls and forecast names use the valid source', game.includes("function attackSource(index,owner='player')") && game.includes(".filter(x=>x.g>=3)") && game.includes("const src=attackSource(S.selected,'player')") && game.includes("const source=attackSource(S.selected,'player')") && game.includes("S.regions[attackSrc].name") && game.includes("S.regions[attackSrc]" )],
  ['each new campaign planet gets a deterministic shuffled sector layout with a reachable enemy frontier', game.includes('function createPlanetRegions(planetIndex)') && game.includes('const frontier=pool.findIndex(r=>r.owner===\'enemy\')') && game.includes('if(frontier>0)[pool[0],pool[frontier]]=[pool[frontier],pool[0]]') && game.includes('const next=createPlanetRegions(index)')],
  ['planetary map distinguishes all four faction identities', game.includes("r.owner==='player'?'player':r.owner==='neutral'?'neutral':(r.faction||'iron')")],
  ['planetary sector descriptions use alien terrain types', game.includes("type:'Crystal Scrub'") && game.includes("type:'Basalt Uplands'") && game.includes("type:'Orbital Fortress'")],
  ['sector buildings render as science-fiction installations', game.includes("addSciFiStructure(group,x,z,'dome'") && game.includes("addSciFiStructure(group,x,z,'bastion'") && game.includes("addSciFiStructure(group,x,z,'foundry'")],
  ['crew and battle units use astronaut and marine designs', game.includes('spaceHelmet') && game.includes('marineArmour')],
  ['Dave in Space interface uses planetary crew terminology and exports correctly branded saves', game.includes("Current planet</span><strong>'+S.islandName") && game.includes("a.download='dave-in-space-save.json'") && !game.includes('Hearthland') && !game.includes('A new villager has joined') && !game.includes('pooled Lore') && !game.includes('warriors')],
  ['campaign worlds and epochs use space setting names', game.includes('Kepler Outpost') && game.includes('Survival Era') && game.includes('function selectCampaignWorld(index)') && game.includes('The planet has fallen')],
  ['resource HUD uses space economy labels', html.includes('Rare metals') && html.includes('Research') && html.includes('Crew')],
  ['claim and diplomacy buttons use the correct space resource icons', game.includes('Claim territory · 🧪 22 · ⚙️ 8') && game.includes('Send gift · 🧪 15 · ⚙️ 5') && game.includes('Offer trade · ⚙️ 10') && game.includes('Non-aggression · ⚙️ 15 · 💎 10')],
  ['Dave in Space branding is used throughout the page', html.includes('DAVE IN SPACE') && html.includes('<title>Dave in Space — A Galactic Conquest</title>')],
  ['space setting includes a starfield and distant gas giant', game.includes('starPositions') && game.includes('new THREE.SphereGeometry(37,48,32)')],
  ['campaign storage keys are namespaced for Dave in Space', game.includes('dave-in-space-campaign-v1') && game.includes('dave-in-space-display-mode')],
  ['island plan map exists with selectable 4x4 sector controls', html.includes('id="island-map"') && html.includes('id="sector-map-grid"')],
  ['planetary overview centres the camera and fits the complete sector grid', game.includes('function resetCameraView(){cameraTarget.set(0,0,0);') && game.includes('applyZoom(.9);')],
  ['all 16 enlarged sector groups remain visible in the planetary overview', game.includes('regionGroups.forEach(g=>{if(g)g.visible=true;})')],
  ['sector selection changes the highlight without unexpectedly zooming the camera', game.includes('function selectRegion(i){if(!Number.isInteger(i)||i<0||i>=16)return;S.selected=i;renderSectorMap();')],
  ['campaign defines nine space epochs and 28 worlds', game.includes('const TOTAL_ISLANDS = 28;') && game.includes('const epochNames = [') && game.includes("return 'Mother of Battles';")],
  ['new campaigns start at planet one in epoch one', /version:8,year:1,age:1,epoch:1,islandIndex:0,islandName:islandName\(0\)/.test(game)],
  ['planetary victories carry survivors into the next world', /function advanceIsland\(\)[\s\S]*?const survivors=S\.regions\.filter[\s\S]*?next\[0\]\.localPopulation=people/.test(game)],
  ['campaign advances only after enemy sectors are cleared', /function checkCampaignEnd\(\)[\s\S]*?!S\.regions\.some\(r=>r\.owner==='enemy'\)\)\{advanceIsland\(\);\}/.test(game)],
  ['legacy campaign saves migrate to version eight', /function loadData\(data\)[\s\S]*?!\[3,4,5,6,7,8\]\.includes\(data\.version\)[\s\S]*?version:8,worldsCleared:/.test(game)],
  ['one workforce-total helper', occurrences(/\bconst\s+totalAssigned\s*=/g) === 1 && occurrences(/\bfunction\s+totalAssigned\s*\(/g) === 0],
  ['villagers sit on the sector surface', game.includes('group.scale.setScalar(2);group.position.y=-.39;')],
  ['all 18 starting crew can be shown', game.includes('Math.min(18,sector.localPopulation||0)')],
  ['battle markers use the enlarged sector pitch', /function regionWorldPoint\(index\)\{[^}]*\*25\.6[^}]*\*25\.6/.test(game)],
  ['map camera adapts to portrait and landscape', game.includes('MAP_SCREEN_WIDTH=152,MAP_SCREEN_HEIGHT=106') && game.includes('cameraViewHeight=Math.max(MAP_SCREEN_HEIGHT,MAP_SCREEN_WIDTH/aspect)')],
  ['camera panning uses the current view width', game.includes('cameraViewWidth/(renderer.domElement.clientWidth')],
  ['recruitment initialises a unit roster before adding a marine', /function recruitSoldier\(\)\{[\s\S]*?ensureUnitMix\(r\);[\s\S]*?r\.unitMix\.militia\+\+/.test(game)],
  ['new campaigns initialise unit compositions', /unitMix:\{militia:Math\.max\(0,r\.garrison\|\|0\),spearmen:0,archers:0,knights:0\}/.test(game)],
  ['recruitment checks the age-specific price', /const recruitCost=S\.age>=2\?\{food:14,wood:3,iron:1\}:\{food:12,wood:3\}/.test(game) && game.includes('canAfford(recruitCost)')],
  ['construction uses empire-wide engineering and transparent build blockers', game.includes('function empireBuilderCount()') && game.includes('function constructionBlockReason(') && game.includes('empireBuilderCount()<1') && !/function renderBuild\(\)[\s\S]*?selected\.localJobs\?\.builders/.test(game)],
  ['orbital shipyard has a dedicated build category', game.includes("['orbital','Orbital',orbital.length]") && game.includes("b.id==='shipyard'" )],
  ['new expedition landings retain at least one engineer without over-assigning survivors', game.includes('const builders=Math.min(2,Math.max(1,Math.floor(people*.12)),crewRemaining)') && game.includes('let crewRemaining=Math.max(0,people-marines)')],
  ['claims save the campaign and transfer the troop mix', /function claimRegion[\s\S]*?setUnitMix\(sourceRegion,remaining\)[\s\S]*?saveGame\(false\)/.test(game)],
  ['reinforcement preserves troop composition and workforce', /function reinforceRegion[\s\S]*?setUnitMix\(from,remaining\)[\s\S]*?target\.localJobs\.marines/.test(game)],
  ['food-shortage losses update military composition', /function removePopulation[\s\S]*?removeUnitCount\(remaining,1\)[\s\S]*?setUnitMix\(r,remaining\)/.test(game)],
  ['rival garrison changes re-normalise unit mixes', game.includes('capital.r.garrison++;ensureUnitMix(capital.r);') && game.includes('ensureUnitMix(donor.r);ensureUnitMix(thin.r);')],
  ['legacy saves reconcile marine population to garrisons', /function loadData[\s\S]*?const soldierDelta=r.garrison-r.localJobs.marines[\s\S]*?r.localHousing=Math.max\(r.localHousing,r.localPopulation\)/.test(game)],
  ['older soldier-based saves migrate to marine workforce keys', game.includes('S.jobs.marines=data.jobs.soldiers') && game.includes('r.localJobs.marines=r.localJobs.soldiers') && game.includes('delete S.jobs.soldiers') && game.includes('delete r.localJobs.soldiers')],
  ['empty outposts cannot gain phantom farmers during migration', game.includes('const free=Math.max(0,Math.min(2,r.localPopulation-1))') && game.includes('if(take>0){r.localJobs[role]-=take;break;}')],
  ['campaign map exposes all 28 worlds with current, conquered and locked states', game.includes('function renderCampaignMap()') && game.includes('worldsCleared') && html.includes('id="campaign-worlds"') && html.includes('id="open-campaign-map"')],
  ['orbital fleet is independent from planetary garrisons and persists in campaign saves', game.includes('orbitalFleet:{sector:0,ships:') && game.includes('function orbitalFleetStrength(') && game.includes('orbitalFleet:{...base.orbitalFleet')],
  ['orbital ships require a friendly shipyard and their researched prerequisites', game.includes('function buildOrbitalShip(id)') && game.includes('sector.buildings?.shipyard>0') && game.includes('type.requires.every(req=>S.tech.includes(req))')],
  ['orbital fleet can move between friendly sectors and bombard rival sectors', game.includes('function orderOrbitalFleet(order,target)') && game.includes("order==='bombard'&&sector.owner!=='enemy'") && game.includes('function resolveOrbitalBombardment(')],
  ['orbital orders resolve on the next campaign cycle and cannot directly capture sectors', game.includes('function processOrbitalFleetOrders()') && game.includes('resolveOrbitalBombardment(target)') && game.includes("target.owner!=='enemy'")],
  ['campaign victories are recorded and orbital fleet transfers to the next planet', game.includes('S.worldsCleared.push(current)') && game.includes('S.orbitalFleet.sector=0') && game.includes('S.orbitalFleet.travelYears=0')],
  ['save migration accepts legacy saves and normalises fleet state', game.includes('[3,4,5,6,7,8].includes(data.version)') && game.includes('version:8,worldsCleared:') && game.includes('S.orbitalFleet.travelYears=Math.max(0')],
  ['completed legacy campaigns are normalised to all 28 conquered worlds', game.includes('if(S.campaignComplete)S.worldsCleared=Array.from({length:TOTAL_ISLANDS},(_,i)=>i)')],
  ['technology tree contains epoch-gated research through all nine epochs', game.includes("id:'deep_space'") && game.includes("id:'quantum_logistics'") && game.includes("id:'void_shields'") && game.includes("id:'fleet_command'") && game.includes("id:'singularity_drive'") && game.includes('S.epoch<(t.epoch||1)')],
  ['research guidance clearly separates technology-era advancement from campaign-epoch unlocks and shows research output', game.includes('function renderResearch()') && game.includes('Technology era · ') && game.includes('Campaign progression') && game.includes('researchPerCycle') && game.includes('research-campaign-map')],
  ['Orbital engineering is available in Epoch 1 and advances the colony into the Settlement Era', /\{id:'bronze',name:'Orbital engineering',icon:'🛰️',age:2,epoch:1,cost:34,requires:\['masonry'\]/.test(game) && game.includes("if(t.age>S.age){S.age=t.age;") && game.includes('Next milestone</span><strong>Settlement Era')],
  ['campaign technology persists when moving to a new planet', /function advanceIsland\(\)[\s\S]*?S\.regions=next;S\.resources=\{food:0,wood:0,stone:0,iron:0,knowledge:0\};(?!S\.tech=\[\])/.test(game)],
  ['quantum logistics improves all resource and research production', game.includes("S.tech.includes('quantum_logistics')?1.12:1") && game.includes('*logisticsMultiplier')],
  ['void shields reduce orbital fleet casualties', game.includes("S.tech.includes('void_shields')?.65:1")],
  ['late epoch doctrines improve independent fleet strike strength', game.includes("S.tech.includes('deep_space')?.1:0") && game.includes("S.tech.includes('fleet_command')?.2:0") && game.includes("S.tech.includes('singularity_drive')?.25:0")],
  ['independent orbital fleet has its own 3D sector model', game.includes('function syncOrbitalFleetVisual()') && game.includes("group.name='independent-strategic-fleet'") && game.includes('strategicFleetVisual.rotation.y')],
  ['orbital bombardment strength is checked against the target and empty fleets can be towed home', game.includes('orbitalFleetStrength(fleet)<orbitalDefenceRating(sector)*.75') && game.includes('empty fleet can still be towed') && game.includes("order==='move'&&sector.owner!=='player'")],
  ['orbital bombardment buttons are disabled when the fleet is below target strength', game.includes('shipStrength<orbitalDefenceRating(r)*.75')],
  ['final campaign state completes after all 28 worlds without incrementing beyond the map', game.includes('S.worldsCleared.length>=TOTAL_ISLANDS') && game.includes('S.campaignComplete=true') && game.includes("if(index===27)return 'Mother of Battles'")],
  ['nine epoch-specific planetary themes define distinct surface and orbital palettes', (game.match(/name:'(?:Lunar Frontier|Cinder Wastes|Verdant Reach|Ashen Crucible|Prismatic Expanse|Toxic Bloom|Pelagic Moon|Warforge|Ascendant Prime)'/g)||[]).length===9 && game.includes('function planetTheme(') && game.includes('function applyPlanetTheme()')],
  ['planetary terrain features vary across volcanic, verdant, toxic, oceanic, crystal and ruined worlds', ['volcanic','verdant','toxic','ocean','crystal','ruined'].every(feature=>game.includes("theme.feature==='"+feature+"'"))],
  ['new planetary themes are applied when the expedition selects a destination', /function selectCampaignWorld\(index\)[\s\S]*?S\.regions=next;[\s\S]*?applyPlanetTheme\(\)/.test(game)],
  ['orbital bombardment launches animated bolts and impact effects', game.includes('function launchOrbitalStrikeVisual(') && game.includes('function updateOrbitalStrikeVisuals(dt)') && game.includes('launchOrbitalStrikeVisual(source,target)')],
  ['saved campaigns restore their correct planetary theme', /function loadData\(data\)[\s\S]*?applyPlanetTheme\(\);syncWorkforceTotals\(\)/.test((game.match(/function loadData\(data\)[\s\S]*?\n\}/)||[])[0]||'')],
  ['starting a new campaign resets the planetary theme to the first world', game.includes('function newCampaign(){S=freshState();S.paused=false;applyPlanetTheme();')],
  ['sector grid marks the independent fleet station separately from local garrisons', game.includes('map-fleet') && game.includes('S.orbitalFleet?.sector===i')],
  ['orbital impact effects use per-impact materials so one strike cannot fade later effects', game.includes('new THREE.MeshStandardMaterial({color:0x8feaff,emissive:0x8feaff,transparent:true,opacity:1})') && game.includes('new THREE.MeshStandardMaterial({color:0xb7f6ff,emissive:0xb7f6ff,transparent:true,opacity:1})')],
  ['planetary victories unlock remaining worlds in the current epoch before the next epoch', branchingProgressionWorks && game.includes('S.unlockedWorlds=nextCampaignWorlds(current,S.worldsCleared)')],
  ['campaign map offers unlocked planets only during destination selection', game.includes("available=!!S.pendingPlanetSelection&&!completed&&unlocked.includes(i)") && game.includes('function selectCampaignWorld(index)') && game.includes('S.pendingPlanetSelection')],
  ['planet selection preserves survivors, campaign resources, fleet and research', game.includes('S.pendingSurvivors=survivors;S.pendingCarry=carry') && game.includes('const survivors=Math.max(2,Number(S.pendingSurvivors)||2)') && game.includes('S.orbitalFleet.sector=0') && game.includes('S.tech')],
  ['pending planet choice survives a save reload', game.includes('pendingPlanetSelection:!!data.pendingPlanetSelection') && game.includes('if(S.pendingPlanetSelection)openCampaignMap()')],
  ['final Mother of Battles is displayed in epoch nine', game.includes('epoch=Math.min(9,Math.floor(i/3)+1)') && game.includes("if(index===27)return 'Mother of Battles'")],
  ['campaign time and speed controls stay locked until a destination is selected', game.includes('if(S.campaignEnded||S.pendingPlanetSelection||battleInProgress)return;') && game.includes('if(S.pendingPlanetSelection&&!paused)') && game.includes('b.disabled=!!S.pendingPlanetSelection||battleInProgress')],
  ['the game script and stylesheet are referenced', html.includes('style.css?v=') && /game\.js\?v=\d+/.test(html)],

  ['mobile viewport allows browser zoom and respects device safe areas', html.includes('viewport-fit=cover') && !html.includes('user-scalable=no') && html.includes('initial-scale=1')],
  ['keyboard shortcuts provide pause, cycle advance and Escape dismissal', game.includes("e.code==='Space'") && game.includes("e.key.toLowerCase()==='n'") && game.includes("e.key==='Escape'")],
  ['interactive controls have a visible keyboard focus treatment', readFileSync('style.css','utf8').includes(':focus-visible')],
  ['reduced-motion preferences are respected by the interface', readFileSync('style.css','utf8').includes('prefers-reduced-motion:reduce')],
  ['mobile command panels and bottom controls account for display safe areas', readFileSync('style.css','utf8').includes('env(safe-area-inset-bottom)')],
  ['orbital bombardment weakens enemy forces without directly changing sector ownership', /function resolveOrbitalBombardment\(targetIndex\)\{[\s\S]*?\n\}/.test(game) && !/function resolveOrbitalBombardment\(targetIndex\)\{[\s\S]*?target\.owner\s*=/.test(game)],
  ['campaign saves retain an explicit version and validate their 16-sector structure', game.includes('version:8') && game.includes('data.regions.length!==16') && game.includes('function loadData(data)')],
  ['campaign transitions preserve a viable landing party and reserve at least one engineer without over-assigning crew', game.includes('const survivors=Math.max(2,Number(S.pendingSurvivors)||2)') && game.includes('const builders=Math.min(2,Math.max(1,Math.floor(people*.12)),crewRemaining)') && game.includes('let crewRemaining=Math.max(0,people-marines)')],
  ['rival turns launch at most one real border attack and suppress attacks during an active battle', game.includes('let enemyAttackLaunched=false') && game.includes('!enemyAttackLaunched&&!battleInProgress') && game.includes("if(startCombat(t.source,t.target,'enemy'))")],
  ['combat initiation reports a launched battle rather than its eventual winner', /function startCombat\([\s\S]*?\n return true;\n}\nfunction claimRegion/.test(game)],
  ['game time and cycle controls pause while battle animations resolve', game.includes('if(S.campaignEnded||S.pendingPlanetSelection||battleInProgress)return;') && game.includes('if(S.paused||S.campaignEnded||battleInProgress)return;') && game.includes('b.disabled=!!S.pendingPlanetSelection||battleInProgress')],
  ['battle start immediately refreshes disabled simulation controls', game.includes('battleInProgress=true;renderAllTop();')],
  ['battle lock disables economy, sector, fleet, menu and save actions until resolution', game.includes("#left-content button,#sector-content button,#sector-map-grid button,#context-action,#save-btn,#menu-btn,#menu-save,#export-save,#import-save,#menu-new") && game.includes("if(battleInProgress){if(show)toast('Finish the battle before saving.');return false;}")],
  ['rival trade settlement credits provisions to the trading faction while paying the player in minerals', game.includes("f.stone-=2;f.food=clamp(f.food+2,0,9999);adjustSectorStock('stone',2);f.tradeTurns--;")],
  ['a defeated player garrison cannot remain as phantom marines in an enemy-held sector', game.includes('if(win)to.localJobs.marines=0;')],
  ['captured civilian populations transfer into and out of rival population ledgers on territory changes', game.includes("if(defender==='player'&&!isPlayer){const f=factionState(from);f.population=clamp((Number(f.population)||0)+(to.localPopulation||0),0,9999);}") && game.includes("else if(defender==='enemy'&&isPlayer){const f=factionState(to);f.population=clamp((Number(f.population)||0)-(to.localPopulation||0),0,9999);}")],

  ['new rival settlements add a viable garrison, worker, residents and matching faction population', rivalSettlementWorks && game.includes('settleRivalOutpost(outpost,id)')],
  ['captured infrastructure and sector resource deposits continue contributing to the new owner economy', game.includes("sectors.filter(x=>x.r.resource==='food').length*3+sectors.reduce((n,x)=>n+(x.r.buildings?.farm||0)*2,0)") && game.includes("sectors.filter(x=>x.r.resource==='wood').length*3+sectors.reduce((n,x)=>n+(x.r.buildings?.sawmill||0)*2,0)") && game.includes("sectors.filter(x=>x.r.resource==='stone').length*2+sectors.reduce((n,x)=>n+(x.r.buildings?.quarry||0)*2,0)") && game.includes("sectors.filter(x=>x.r.resource==='iron').length*2+sectors.reduce((n,x)=>n+(x.r.buildings?.mine||0)*2,0)")],


  ['unavailable actions explain the reason and show a direct next step where one exists', game.includes('function actionHint(button)') && game.includes('function actionGuidance(button)') && game.includes('toast(actionHint(button),9000,actionGuidance(button))')],
  ['action guidance can navigate to and highlight the relevant workforce, research or construction control', game.includes('function guideTo(tab,selector)') && game.includes("'[data-job=\"builders\"][data-delta=\"1\"]'") && game.includes("'[data-build=\"shipyard\"]'" ) && game.includes("target.classList.add('guidance-target')")],
  ['disabled controls remain keyboard-accessible and explain why they cannot be used', game.includes("button.setAttribute('aria-disabled','true')") && game.includes("button[aria-disabled=\"true\"]")],
  ['battle locks do not erase the original reason an action is unavailable', game.includes("b.dataset.battleLocked='true'") && game.includes("b.dataset.actionFeedbackManaged==='true'") && game.includes("delete el.dataset.battleLocked")],
  ['planetary surface cartography includes seeded terrain detail, impact basins, contours and the four-by-four sector grid', game.includes('function createPlanetSurfaceTexture(theme)') && game.includes('Broad impact basins') && game.includes('Contour sweeps') && game.includes('tactical grid') && game.includes("planetSurfaceMesh.name='planet-surface-cartography'")],
  ['sector tiles use resource-aware, faction-tinted cartographic surface textures', game.includes('function createSectorSurfaceMaterial(region,index)') && game.includes("region.resource==='food'") && game.includes("region.resource==='iron'") && game.includes('sectorSurfaceMaterials[i]=regionMeshes[i].material')],
  ['zoomed-out planetary overview displays labelled sector sprites and switches to detailed view when zoomed in', game.includes('function sectorLabelMaterial(region,index)') && game.includes('function createOverviewLabel(index,group)') && game.includes('function updateMapLevelOfDetail()') && game.includes('zoom<=1.12') && game.includes("sprite.name='sector-overview-label'")],
  ['4x4 command map shows a resource symbol and ownership palette for every sector', game.includes('map-resource') && game.includes('resourceGlyph') && game.includes("resource-'+(r.resource||'unknown')")],
  ['sector ownership is reinforced by faction-coloured perimeter rails that refresh after captures', game.includes("ownershipBorder.name='sector-ownership-border'") && game.includes('function factionBorderMaterial(region)') && game.includes("const ownership=g.children.find(c=>c.name==='sector-ownership-border')")],



];

for (const [name, passed] of checks) {
  assert.ok(passed, 'FAILED: ' + name);
  process.stdout.write('PASS  ' + name + '\n');
}
