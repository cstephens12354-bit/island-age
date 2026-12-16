import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js';

const $ = (id) => document.getElementById(id);
const SAVE_KEY = 'dave-in-space-campaign-v1';
const DISPLAY_MODE_KEY = 'dave-in-space-display-mode';
// Storage can be unavailable in embedded/private browser contexts. It must never
// prevent the game interface from starting.
function safeStorageGet(key) {
  try { return window.localStorage.getItem(key); } catch (_) { return null; }
}
function safeStorageSet(key, value) {
  try { window.localStorage.setItem(key, value); return true; } catch (_) { return false; }
}
const prefersMobile = typeof window.matchMedia === 'function' && window.matchMedia('(max-width: 700px)').matches;
let displayMode = safeStorageGet(DISPLAY_MODE_KEY) || (prefersMobile ? 'mobile' : 'desktop');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fmt = (v) => Math.floor(v).toLocaleString('en-GB');
const totalAssigned = (a) => Object.values(a||{}).reduce((n,v)=>n+Math.max(0,Number(v)||0),0);
const roles = [
  {id:'farmers',name:'Hydroponics crew',icon:'🪴',desc:'Grow provisions in planetary bio-domes.'},
  {id:'woodcutters',name:'Fabricators',icon:'⚙️',desc:'Process raw materials into construction stock.'},
  {id:'miners',name:'Extractors',icon:'⛏️',desc:'Mine minerals and rare planetary ores.'},
  {id:'researchers',name:'Scientists',icon:'🧬',desc:'Generate research data for new technologies.'},
  {id:'builders',name:'Engineers',icon:'🛠️',desc:'Construct and maintain planetary installations.'},
  {id:'marines',name:'Marines',icon:'🛡️',desc:'Defend sectors and assault rival outposts.'}
];
const resourceNames = {food:'Provisions',wood:'Alloys',stone:'Minerals',iron:'Rare metals',knowledge:'Research data'};
const resourceIcons = {food:'🧪',wood:'⚙️',stone:'💎',iron:'🔩',knowledge:'🧬'};
const regionSeed = [
  {name:'First Landing',type:'Landing Zone',resource:'food',owner:'player',faction:'player',garrison:4,buildings:{farm:1,house:1,barracks:0,tower:1},defence:0,desc:'Your first planetary outpost. Secure the landing zone and establish a foothold.'},
  {name:'Dust Flats',type:'Dust Plain',resource:'food',owner:'neutral',faction:'neutral',garrison:0,buildings:{},defence:0,desc:'A broad dust plain with room for expansion.'},
  {name:'Crystal Expanse',type:'Crystal Field',resource:'wood',owner:'neutral',faction:'neutral',garrison:0,buildings:{},defence:0,desc:'A crystal field rich in materials for fabrication.'},
  {name:'Azure Orbital',type:'Orbital Shelf',resource:'stone',owner:'enemy',faction:'azure',garrison:5,buildings:{farm:1,tower:1},defence:2,desc:'An Azure Dominion orbital outpost guarding the northern approach.'},
  {name:'Basalt Ridge',type:'Basalt Ridge',resource:'stone',owner:'neutral',faction:'neutral',garrison:0,buildings:{},defence:1,desc:'A high basalt ridge offering a commanding defensive position.'},
  {name:'Shatterfield',type:'Crystal Scrub',resource:'wood',owner:'neutral',faction:'neutral',garrison:0,buildings:{},defence:0,desc:'A field of ancient mineral spires.'},
  {name:'Solar Plain',type:'Hydroponic Basin',resource:'food',owner:'neutral',faction:'neutral',garrison:0,buildings:{},defence:0,desc:'A sunlit valley suitable for a hydroponics dome.'},
  {name:'Iron Citadel',type:'Command Bastion',resource:'iron',owner:'enemy',faction:'iron',garrison:9,buildings:{farm:1,barracks:1,tower:2},defence:5,desc:'The Iron Citadel command bastion. Capture it to dominate the system.'},
  {name:'Silver Crater',type:'Coast',resource:'iron',owner:'neutral',faction:'neutral',garrison:0,buildings:{},defence:0,desc:'A rugged coast with veins of useful metal.'},
  {name:'Moss Basin',type:'Dust Plain',resource:'food',owner:'neutral',faction:'neutral',garrison:0,buildings:{},defence:0,desc:'Open planetary terrain with room for another habitat cluster.'},
  {name:'Kingsfall Station',type:'Basalt Uplands',resource:'stone',owner:'neutral',faction:'neutral',garrison:0,buildings:{},defence:1,desc:'A basalt escarpment with a natural defensive advantage.'},
  {name:'Redreach Outpost',type:'Forward Base',resource:'food',owner:'enemy',faction:'iron',garrison:5,buildings:{farm:1,barracks:0,tower:1},defence:1,desc:'An Iron Citadel forward base guarding the southern approach.'},
  {name:'Amber Wastes',type:'Hydroponic Basin',resource:'food',owner:'enemy',faction:'gold',garrison:5,buildings:{farm:1,tower:1},defence:2,desc:'The Solar Combine controls these valuable hydroponic basins.'},
  {name:'Stonehaven Base',type:'Highland',resource:'stone',owner:'neutral',faction:'neutral',garrison:0,buildings:{},defence:1,desc:'A mineral-rich basalt shelf suited to heavy industry.'},
  {name:'Pinewatch Station',type:'Forest',resource:'wood',owner:'neutral',faction:'neutral',garrison:0,buildings:{},defence:0,desc:'A field of tall crystalline growths.'},
  {name:'Golden Citadel',type:'Orbital Fortress',resource:'iron',owner:'enemy',faction:'gold',garrison:7,buildings:{farm:1,barracks:1,tower:1},defence:3,desc:'A fortified Solar Combine planetary command outpost.'}
];
const techs = [
  {id:'agriculture',name:'Closed-loop hydroponics',icon:'🪴',age:1,epoch:1,cost:18,requires:[],desc:'Efficient bio-domes produce 25% more provisions.'},
  {id:'masonry',name:'Modular fabrication',icon:'⚙️',age:1,epoch:1,cost:22,requires:[],desc:'Unlocks reinforced habitats and improved mineral extractors.'},
  {id:'bronze',name:'Orbital engineering',icon:'🛰️',age:2,epoch:1,cost:34,requires:['masonry'],desc:'Unlocks the Settlement Era, orbital construction and advanced marine equipment.'},
  {id:'tactics',name:'Squad coordination',icon:'🎯',age:2,epoch:2,cost:30,requires:['bronze'],desc:'Coordinated marine formations increase assault strength.'},
  {id:'iron',name:'Rare-metal synthesis',icon:'🔩',age:3,epoch:3,cost:48,requires:['bronze'],desc:'Unlocks rare-metal extraction and advanced weapons.'},
  {id:'engineering',name:'Shield harmonics',icon:'🛡️',age:3,epoch:3,cost:44,requires:['masonry','iron'],desc:'Unlocks stronger planetary shields and orbital defences.'},
  {id:'steel',name:'Interstellar propulsion',icon:'🚀',age:4,epoch:4,cost:65,requires:['iron','engineering'],desc:'Unlocks long-range propulsion and the next stage of expansion.'},
 {id:'deep_space',name:'Deep-space cartography',icon:'🧭',age:4,epoch:5,cost:78,requires:['steel'],desc:'Improves fleet targeting and increases orbital strike strength.'},
 {id:'quantum_logistics',name:'Quantum logistics',icon:'⚛️',age:4,epoch:6,cost:96,requires:['deep_space'],desc:'A quantum supply network increases planetary production by 12%.'},
 {id:'void_shields',name:'Void shield matrices',icon:'🛡️',age:4,epoch:7,cost:120,requires:['quantum_logistics'],desc:'Advanced shielding reduces losses during orbital engagements.'},
 {id:'fleet_command',name:'Unified fleet command',icon:'📡',age:4,epoch:8,cost:145,requires:['void_shields'],desc:'Coordinated command systems increase independent fleet strike strength.'},
 {id:'singularity_drive',name:'Singularity propulsion',icon:'🌌',age:4,epoch:9,cost:175,requires:['fleet_command'],desc:'The final propulsion breakthrough dramatically increases orbital firepower.'}
];
const ageNames = ['Survival Era','Settlement Era','Orbital Era','Interstellar Era'];
const orbitalShips = [
 {id:'scout',name:'Pathfinder scout',icon:'🛰️',cost:{wood:18,stone:8},requires:[],attack:2,armour:1},
 {id:'frigate',name:'Vanguard frigate',icon:'🚀',cost:{wood:30,stone:18,iron:5},requires:['bronze'],attack:7,armour:3},
 {id:'carrier',name:'Atlas carrier',icon:'🛸',cost:{wood:55,stone:32,iron:12,knowledge:20},requires:['iron'],attack:13,armour:7},
 {id:'destroyer',name:'Aegis destroyer',icon:'⚔️',cost:{wood:80,stone:40,iron:20,knowledge:35},requires:['steel'],attack:21,armour:12}
];
const epochNames = ['Survival Era','Settlement Era','Industrial Era','Orbital Era','Expansion Era','Interstellar Era','Frontier Era','Warfare Era','Ascendancy Era'];
const islandNames = [
 ['Kepler Outpost','Vega Minor','Asterion'],['Cinder Prime','Kestrel','Orion Reach'],['Helios Station','Vesper','Triton Vale'],
 ['New Terra','Erebus','Caldera IX'],['Aquila','Nyx Colony','Sirius Gate'],['Epsilon Prime','Haven-4','Draconis'],
 ['Frontier One','Morrow','The Shard'],['Titan Forge','Rift Station','Ashfall'],['The Last System','Omega Reach','Ascendancy Prime']
];
const TOTAL_ISLANDS = 28;
const planetThemes = [
 {name:'Lunar Frontier',sky:0x030611,void:0x070d20,giant:0x594d85,bedrock:0x4a4b60,regolith:0x77768b,ring:0x63cbe8,crystal:0x79b9d8,rubble:0x5b5b70,feature:'ice'},
 {name:'Cinder Wastes',sky:0x160912,void:0x1a0b17,giant:0x9a4e57,bedrock:0x68423f,regolith:0xa16b57,ring:0xffa06b,crystal:0xd58b75,rubble:0x674b4c,feature:'volcanic'},
 {name:'Verdant Reach',sky:0x04151a,void:0x071b20,giant:0x347f76,bedrock:0x38574d,regolith:0x65816a,ring:0x7de2ba,crystal:0x7dc99d,rubble:0x465e51,feature:'verdant'},
 {name:'Ashen Crucible',sky:0x180805,void:0x1b0a0a,giant:0xb05a32,bedrock:0x443038,regolith:0x80574c,ring:0xff895e,crystal:0xe08a64,rubble:0x563b3e,feature:'volcanic'},
 {name:'Prismatic Expanse',sky:0x0c0920,void:0x100d2a,giant:0x6259b6,bedrock:0x414b73,regolith:0x747aa5,ring:0x9e9cff,crystal:0xa8b9ff,rubble:0x4d5278,feature:'crystal'},
 {name:'Toxic Bloom',sky:0x06120d,void:0x091a11,giant:0x688d45,bedrock:0x354e3c,regolith:0x6a895d,ring:0xa8ed78,crystal:0xb4d56f,rubble:0x485a42,feature:'toxic'},
 {name:'Pelagic Moon',sky:0x031627,void:0x041d30,giant:0x287ba5,bedrock:0x294e69,regolith:0x4d8190,ring:0x72d7f2,crystal:0x73c5d5,rubble:0x365b70,feature:'ocean'},
 {name:'Warforge',sky:0x170b18,void:0x1e0d22,giant:0x9a3f66,bedrock:0x493345,regolith:0x7c5b70,ring:0xff7caa,crystal:0xd67ca4,rubble:0x594052,feature:'ruined'},
 {name:'Ascendant Prime',sky:0x080d20,void:0x0b1530,giant:0xb39a60,bedrock:0x4c4a69,regolith:0x8981a4,ring:0xe9d18a,crystal:0xd8c6ff,rubble:0x595777,feature:'crystal'}
];
function planetTheme(index=S.islandIndex){return planetThemes[clamp(Math.floor(index/3),0,8)]||planetThemes[0];}

function createPlanetSurfaceTexture(theme){
 const size=1024,canvas=document.createElement('canvas');canvas.width=size;canvas.height=size;
 const ctx=canvas.getContext('2d');
 const base=new THREE.Color(theme.regolith),deep=new THREE.Color(theme.bedrock),accent=new THREE.Color(theme.crystal);
 const css=c=>c.getStyle();
 ctx.fillStyle=css(base);ctx.fillRect(0,0,size,size);
 const wash=ctx.createRadialGradient(360,330,30,512,512,760);
 wash.addColorStop(0,css(base.clone().lerp(accent,.13)));wash.addColorStop(.62,css(base));wash.addColorStop(1,css(deep));
 ctx.fillStyle=wash;ctx.fillRect(0,0,size,size);
 let seed=(S.islandIndex+1)*7919+173;
 const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 // Fine mineral scatter gives the planetary surface detail even when fully zoomed out.
 for(let i=0;i<6200;i++){
  const x=random()*size,y=random()*size,r=.35+random()*2.1;
  ctx.globalAlpha=.08+random()*.2;ctx.fillStyle=random()>.52?'#e4e0c8':'#171b2c';
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
 }
 ctx.globalAlpha=1;
 // Broad impact basins and their raised ejecta rims create readable planetary relief.
 for(let i=0;i<34;i++){
  const x=45+random()*(size-90),y=45+random()*(size-90),r=9+random()*46;
  ctx.fillStyle='rgba(13,18,32,.10)';ctx.beginPath();ctx.ellipse(x,y,r,r*(.58+random()*.55),random()*Math.PI,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='rgba(226,225,205,.19)';ctx.lineWidth=1.5+random()*2;
  ctx.beginPath();ctx.ellipse(x,y,r*1.06,r*(.62+random()*.55),0,0,Math.PI*2);ctx.stroke();
  ctx.strokeStyle='rgba(20,25,40,.17)';ctx.lineWidth=2;
  ctx.beginPath();ctx.ellipse(x,y,r*.78,r*.48,0,0,Math.PI*2);ctx.stroke();
 }
 // Contour sweeps make the ground read as a sculpted moon rather than a flat colour.
 for(let i=0;i<24;i++){
  const cx=random()*size,cy=random()*size,rx=24+random()*135,ry=18+random()*95,rotation=random()*Math.PI;
  for(let ring=0;ring<3;ring++){
   ctx.beginPath();ctx.ellipse(cx,cy,rx+ring*7,ry+ring*5,rotation,random()*.2,Math.PI*1.7+random()*.25);
   ctx.strokeStyle=ring===0?'rgba(17,24,39,.18)':'rgba(235,230,204,.10)';ctx.lineWidth=1.2;ctx.stroke();
  }
 }
 // The four-by-four tactical grid is subtly etched into the planetary surface beneath the sector tiles.
 const grid=[-51.2,-25.6,0,25.6,51.2].map(v=>(v+64)/128*size);
 ctx.setLineDash([7,9]);ctx.lineWidth=2;ctx.strokeStyle='rgba(197,220,218,.19)';
 grid.forEach(p=>{ctx.beginPath();ctx.moveTo(p,0);ctx.lineTo(p,size);ctx.stroke();ctx.beginPath();ctx.moveTo(0,p);ctx.lineTo(size,p);ctx.stroke();});
 ctx.setLineDash([]);ctx.lineWidth=3;ctx.strokeStyle='rgba(228,194,122,.18)';
 ctx.strokeRect(grid[0],grid[0],grid[4]-grid[0],grid[4]-grid[0]);
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.generateMipmaps=true;texture.minFilter=THREE.LinearMipmapLinearFilter;texture.magFilter=THREE.LinearFilter;
 if(renderer)texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
 return texture;
}
function islandName(index){if(index===27)return 'Mother of Battles';const epoch=Math.floor(index/3),island=index%3;return islandNames[epoch][island];}

const militaryUnits = [
 {id:'militia',name:'Planetary marines',icon:'🧑‍🚀',age:1,bonus:0,cost:{food:12,wood:3},desc:'Basic space-suited defenders recruited from your crew.'},
 {id:'spearmen',name:'Exo-suit troopers',icon:'🦾',age:2,bonus:.7,cost:{food:14,wood:4,iron:1},desc:'Armoured assault marines with stronger staying power.'},
 {id:'archers',name:'Pulse gunners',icon:'🔫',age:2,bonus:.9,cost:{food:16,wood:6,iron:1},desc:'Ranged energy weapons that increase striking power.'},
 {id:'knights',name:'Assault exo-frames',icon:'🤖',age:3,bonus:1.8,cost:{food:22,wood:6,iron:4},desc:'Elite powered armour for the heaviest planetary assaults.'}
];
const buildings = [
  {id:'house',name:'Habitat module',icon:'🏠',cost:{wood:18,stone:5},age:1,desc:'Adds 6 crew capacity.'},
  {id:'farm',name:'Hydroponics dome',icon:'🪴',cost:{wood:15,stone:5},age:1,desc:'Produces 3 extra provisions each cycle.'},
  {id:'sawmill',name:'Alloy foundry',icon:'⚙️',cost:{wood:22,stone:8},age:1,desc:'Produces 2 extra alloys each cycle.'},
  {id:'quarry',name:'Mineral extractor',icon:'💎',cost:{wood:16,stone:12},age:1,desc:'Produces 2 extra minerals each cycle.'},
  {id:'mine',name:'Rare-metal mine',icon:'🔩',cost:{wood:24,stone:18},age:3,desc:'Produces 1 extra rare metal each cycle.'},
  {id:'barracks',name:'Marine barracks',icon:'🛡️',cost:{wood:24,stone:18,iron:4},age:2,desc:'Trains marines and strengthens assaults from this sector.'},
  {id:'shipyard',name:'Orbital shipyard',icon:'🚀',cost:{wood:36,stone:22,iron:8},age:2,desc:'Constructs and services the sector patrol craft.'},
  {id:'armoury',name:'Armoury & fabrication',icon:'🛰️',cost:{wood:28,stone:12,iron:5},age:2,desc:'Equips marines with advanced combat systems.'},
  {id:'fortress',name:'Orbital command bastion',icon:'🛸',cost:{wood:30,stone:34,iron:8},age:3,desc:'Adds 6 defence to this sector.'},
  {id:'tower',name:'Defence platform',icon:'📡',cost:{wood:15,stone:20},age:1,desc:'Adds 3 defence to this sector.'}
];

function setDisplayMode(mode, persist=true){
 if(!['desktop','mobile'].includes(mode))return;
 displayMode=mode;document.body.classList.toggle('mode-mobile',mode==='mobile');document.body.classList.toggle('mode-desktop',mode==='desktop');
 document.querySelectorAll('.mode-choice').forEach(b=>b.classList.toggle('selected',b.id.endsWith(mode)));
 if(persist)safeStorageSet(DISPLAY_MODE_KEY,mode);
 $('left-panel').classList.remove('mobile-open');$('right-panel').classList.remove('mobile-open');
 resize3D();
}
function freshState(){
 const regions=regionSeed.map(r=>({...r,buildings:{...r.buildings},unitMix:{militia:Math.max(0,r.garrison||0),spearmen:0,archers:0,knights:0},localStock:{food:0,wood:0,stone:0,iron:0,knowledge:0},localPopulation:0,localHousing:0,localJobs:{farmers:0,woodcutters:0,miners:0,researchers:0,builders:0,marines:0}}));
 regions[0].localStock={food:120,wood:65,stone:45,iron:15,knowledge:0};
 regions[0].localPopulation=18;regions[0].localHousing=24;regions[0].localJobs={farmers:4,woodcutters:2,miners:2,researchers:2,builders:2,marines:4};
 return {
  version:8,year:1,age:1,epoch:1,islandIndex:0,islandName:islandName(0),campaignComplete:false,worldsCleared:[],unlockedWorlds:[0],pendingPlanetSelection:false,pendingSurvivors:0,pendingCarry:{},orbitalFleet:{sector:0,ships:{scout:1,frigate:0,carrier:0,destroyer:0},order:null,target:null,travelYears:0,missions:0},paused:true,speed:1,tab:'overview',selected:0,
  resources:{food:120,wood:65,stone:45,iron:15,knowledge:0},
  population:18,housing:24,
  jobs:{farmers:4,woodcutters:2,miners:2,researchers:2,builders:2,marines:4},
  tech:[],regions,
  enemy:{name:'Iron Citadel',age:1,army:14,yearAction:0,mood:'Expanding'},
  factions:{iron:{name:'Iron Citadel',age:1,food:70,wood:45,stone:35,iron:12,lore:0,population:26,army:14,yearAction:0,trait:'fortification',pactTurns:0},azure:{name:'Azure Dominion',age:1,food:65,wood:48,stone:38,iron:10,lore:0,population:22,army:10,yearAction:0,trait:'industry',pactTurns:0},gold:{name:'Solar Combine',age:1,food:85,wood:42,stone:28,iron:8,lore:0,population:24,army:12,yearAction:0,trait:'agriculture',pactTurns:0}},
  campaignEnded:false,won:false,events:[],lastSave:0
 };
}
let S = freshState();
let scene,camera,renderer,world,raycaster,mouse,strategicFleetVisual=null,strategicFleetSignature='',distantGiant=null,planetSurfaceMesh=null;
const orbitalStrikeVisuals=[];
let regionMeshes=[],regionGroups=[],decorGroups=[],trees=[],fleetAnimations=[];
let sectorSurfaceMaterials=[],overviewLabels=[];
let lastTick=performance.now(),tickAccumulator=0,toastTimer=0,dragging=false,dragStart=null,dragMoved=false,autoSaveTimer=0;
const activePointers=new Map();
let pinchDistance=0,pinchZoom=1,pinchGesture=false;
let zoom=1.0,cameraViewWidth=120,cameraViewHeight=120;
const MAP_SCREEN_WIDTH=152,MAP_SCREEN_HEIGHT=106;
let cameraTarget=new THREE.Vector3(0,0,0);
let orbit=0; // Fixed isometric camera; retained as a zero rotation for the render loop.
const playerColour=0xd65b63,enemyColour=0x6eaa78,neutralColour=0x77778d,goldColour=0xe2c078;
const mats={};
const battleVisuals=[];
let workerAnimations=[];
let fleetTransitAnimations=[];
const flagAnimations=[];
const waterWaves=[],weatherClouds=[],windmillAnimations=[],animalAnimations=[];
let weatherParticles=null;
let battleInProgress=false;
function mat(key,colour,roughness=.9){if(!mats[key])mats[key]=new THREE.MeshStandardMaterial({color:colour,roughness});return mats[key];}
function mesh(parent,geometry,material,x=0,y=0,z=0){const m=new THREE.Mesh(geometry,material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
function box(parent,x,y,z,w,h,d,material){return mesh(parent,new THREE.BoxGeometry(w,h,d),material,x,y,z);}
function addTree(parent,x,z,s=1,groundY=.9){
 const g=new THREE.Group(),variant=Math.abs(Math.floor((x*17+z*31)*10))%3;
 mesh(g,new THREE.CylinderGeometry(.075*s,.13*s,.72*s,7),mat('trunk',0x70503a),0,.36*s,0);
 if(variant===0){
  for(let j=0;j<3;j++){const crown=mesh(g,new THREE.SphereGeometry((.39-j*.035)*s,9,7),mat('leaf'+j,[0x527b4b,0x71985a,0x8cab68][j]),0,(.77+j*.29)*s,0);crown.scale.y=.92;}
 }else{
  for(let j=0;j<3;j++)mesh(g,new THREE.ConeGeometry((.49-j*.075)*s,.72*s,variant===1?7:6),mat('leaf'+j,[0x557b50,0x71985b,0x91a968][j]),0,(.72+j*.3)*s,0);
 }
 g.position.set(x,groundY,z);parent.add(g);return g;
}
function addRock(parent,x,y,z,s=1,colour=0x898b7b){
 const rock=mesh(parent,new THREE.DodecahedronGeometry(.28*s,0),mat('rock'+colour,colour),x,y,z);
 rock.scale.set(1.2,.72,.92);rock.rotation.set(.12*x,.3*z,.08*z);return rock;
}
function addGrassTuft(parent,x,z,s=1,groundY=.98){
 const group=new THREE.Group(),m=mat('grassTuft',0x91a968);
 for(let i=0;i<3;i++){const blade=mesh(group,new THREE.ConeGeometry(.045*s,.34*s,4),m,(i-1)*.07*s,.17*s,0);blade.rotation.z=(i-1)*.28;}
 group.position.set(x,groundY,z);parent.add(group);return group;
}
function addHouse(parent,x,z,scale=1,roof=0x985a47){
 const g=new THREE.Group();
 box(g,0,.43*scale,0,.76*scale,.82*scale,.72*scale,mat('housewood',0x8d6847));
 const top=mesh(g,new THREE.ConeGeometry(.67*scale,.68*scale,4),mat('roof'+roof,roof),0,1.08*scale,0);top.rotation.y=Math.PI/4;
 box(g,0,.23*scale,.367*scale,.17*scale,.43*scale,.035*scale,mat('doorwood',0x503c2d));
 for(const wx of [-.23,.23]){box(g,wx,.57*scale,.374*scale,.12*scale,.13*scale,.025*scale,mat('windowglow',0xd5c18a));}
 const chimney=box(g,.23*scale,1.12*scale,-.12*scale,.12*scale,.42*scale,.13*scale,mat('chimney',0x756457));
 g.position.set(x,.34,z);parent.add(g);return g;
}


function createFleetVisual(index){
 const sector=S.regions[index],region=regionGroups[index];if(!region)return;
 const old=region.getObjectByName('orbital-fleet');if(old)region.remove(old);
 fleetAnimations=fleetAnimations.filter(f=>f.region!==index);
 if(!sector.garrison||sector.owner==='neutral')return;
 const fleet=new THREE.Group();fleet.name='orbital-fleet';fleet.position.set(0,2.1,-5.8);region.add(fleet);
 const count=Math.min(3,Math.max(1,Math.ceil(sector.garrison/4)));
 const faction=sector.faction||sector.owner,paint=mat('shipHull'+faction,sector.owner==='player'?0xd65b63:faction==='azure'?0x538dd4:faction==='gold'?0xe2bd54:0x6eaa78),dark=mat('shipWing'+faction,0x28334e),engine=mat('shipEngine'+faction,0x74e6ff,.28);
 for(let n=0;n<count;n++){
  const ship=new THREE.Group();
  mesh(ship,new THREE.ConeGeometry(.22,.95,7),paint,0,0,-.25).rotation.x=Math.PI/2;
  box(ship,0,0,.08,.32,.12,.62,paint);
  for(const side of [-1,1]){const wing=mesh(ship,new THREE.BoxGeometry(.62,.055,.28),dark,side*.32,-.025,.08);wing.rotation.y=side*.12;mesh(ship,new THREE.SphereGeometry(.075,8,6),engine,side*.42,-.02,.25);}
  mesh(ship,new THREE.SphereGeometry(.09,9,7),engine,0,.035,-.62);
  ship.position.set((n-(count-1)/2)*.78,Math.sin(n*2)*.12,(n%2)*.52);ship.rotation.y=n*.25;fleet.add(ship);
 }
 fleetAnimations.push({region:index,group:fleet,phase:index*.9,baseY:2.1});
}

function launchTransitCraft(fromIndex,toIndex){
 if(!world||!regionGroups[fromIndex]||!regionGroups[toIndex])return;
 const start=regionGroups[fromIndex].position.clone(),end=regionGroups[toIndex].position.clone();start.y+=4.2;end.y+=4.2;
 const craft=new THREE.Group(),hull=mat('transitHull',0x8dcfe5),wing=mat('transitWing',0x344b70),glow=mat('transitGlow',0x8af1ff,.2);
 mesh(craft,new THREE.ConeGeometry(.32,1.25,7),hull,0,0,-.32).rotation.x=Math.PI/2;box(craft,0,0,.08,.4,.13,.86,hull);
 for(const side of [-1,1]){const w=box(craft,side*.43,-.035,.1,.72,.06,.34,wing);w.rotation.y=side*.12;mesh(craft,new THREE.SphereGeometry(.09,8,6),glow,side*.45,-.02,.32);}
 mesh(craft,new THREE.SphereGeometry(.1,8,6),glow,0,.03,-.92);craft.position.copy(start);
 const direction=end.clone().sub(start);craft.rotation.y=Math.atan2(direction.x,direction.z);world.add(craft);fleetTransitAnimations.push({craft,start,end,elapsed:0,duration:2.6});
}
function dispatchFleet(sourceIndex,targetIndex){
 const source=S.regions[sourceIndex],target=S.regions[targetIndex];
 if(!source||!target||source.owner!=='player'||target.owner!=='player'||!findAdjacentOwner(sourceIndex,'player').includes(targetIndex)){toast('That sector is not a friendly adjacent destination.');return;}
 if(!(source.buildings?.shipyard>0||target.buildings?.shipyard>0)){toast('Build an orbital shipyard at either end of this route first.');return;}
 const amount=Math.max(0,source.garrison-1);if(amount<1){toast('At least two marines are needed to dispatch a fleet.');return;}
 const original=copyUnitMix(source),remaining=removeUnitCount({...original},amount),moved=Object.fromEntries(militaryUnits.map(u=>[u.id,Math.max(0,(original[u.id]||0)-(remaining[u.id]||0))]));
 setUnitMix(source,remaining);setUnitMix(target,addUnitMix(copyUnitMix(target),moved));
 source.localJobs.marines=Math.max(0,(source.localJobs?.marines||0)-amount);source.localPopulation=Math.max(0,(source.localPopulation||0)-amount);
 target.localJobs=target.localJobs||{farmers:0,woodcutters:0,miners:0,researchers:0,builders:0,marines:0};target.localJobs.marines=(target.localJobs.marines||0)+amount;
 target.localPopulation=(target.localPopulation||0)+amount;target.localHousing=Math.max(target.localHousing||0,target.localPopulation);
 launchTransitCraft(sourceIndex,targetIndex);syncWorkforceTotals();syncRegionVisual(sourceIndex);syncRegionVisual(targetIndex);
 logEvent('🚀 Fleet redeployed '+amount+' marines from '+source.name+' to '+target.name+'.','good');toast(amount+' marines dispatched to '+target.name+'.');renderAll();saveGame(false);
}

function addSciFiStructure(parent,x,z,kind,scale=1){
 const root=new THREE.Group(),metal=mat('spaceMetal',0x66758f),dark=mat('spaceDark',0x26334d),glow=mat('spaceGlow',0x64d8f2,.35),glass= new THREE.MeshStandardMaterial({color:0x6bd7e9,metalness:.35,roughness:.18,transparent:true,opacity:.58});
 const panel=mat('spacePanel',0x9daec7),accent=mat('spaceAccent',0xdda96c);
 const cylinder=(radius,height,material,y,segments=12)=>mesh(root,new THREE.CylinderGeometry(radius*.88,radius,height,segments),material,0,y,0);
 const legs=()=>{for(let a=0;a<4;a++){const angle=a*Math.PI/2,px=Math.cos(angle)*.72,pz=Math.sin(angle)*.72;box(root,px,.2,pz,.12,.4,.12,dark);}};
 if(kind==='habitat'){
  cylinder(.62,.2,dark,.2);mesh(root,new THREE.SphereGeometry(.56,16,10,0,Math.PI*2,0,Math.PI/2),glass,0,.56,0);cylinder(.59,.12,metal,.28);for(let a=0;a<8;a++){const q=a*Math.PI/4;box(root,Math.cos(q)*.57,.52,Math.sin(q)*.57,.09,.5,.09,panel);}
  for(let a=0;a<3;a++){const q=a*Math.PI*2/3;box(root,Math.cos(q)*.95,.2,Math.sin(q)*.95,.48,.055,.24,glow);}
 }else if(kind==='dome'){
  cylinder(.78,.16,dark,.16);mesh(root,new THREE.SphereGeometry(.72,18,12,0,Math.PI*2,0,Math.PI/2),glass,0,.23,0);for(let a=0;a<6;a++){const q=a*Math.PI/3;box(root,Math.cos(q)*.72,.33,Math.sin(q)*.72,.055,.28,.055,accent);}
  for(let a=0;a<4;a++){const q=a*Math.PI/2;const crop=mesh(root,new THREE.ConeGeometry(.12,.35,5),mat('hydroponicLeaf',0x62bd91),Math.cos(q)*.3,.38,Math.sin(q)*.3);crop.rotation.z=.15;}
 }else if(kind==='foundry'){
  box(root,0,.35,0,1.2,.58,.9,metal);box(root,0,.68,0,.76,.14,.66,dark);for(let a=-1;a<=1;a++){const vent=box(root,a*.34,.83,-.18,.12,.22,.12,accent);vent.rotation.z=.2;}
  cylinder(.18,.72,glow,.72,8).position.x=.44;box(root,0,.2,.51,.45,.22,.06,glow);
 }else if(kind==='extractor'){
  legs();cylinder(.3,.48,metal,.43);mesh(root,new THREE.ConeGeometry(.48,.5,6),accent,0,.94,0);for(let a=0;a<3;a++){const q=a*Math.PI*2/3;const beam=box(root,Math.cos(q)*.52,.28,Math.sin(q)*.52,.12,.5,.12,glow);beam.rotation.z=.18;}
 }else if(kind==='defence'){
  cylinder(.55,.22,dark,.18);cylinder(.3,.55,metal,.52);const barrel=box(root,0,.91,-.42,.16,.16,.92,glow);barrel.rotation.x=.12;mesh(root,new THREE.SphereGeometry(.16,10,8),accent,0,.87,0);
 }else if(kind==='barracks'){
  box(root,0,.34,0,1.1,.55,.9,metal);box(root,0,.68,0,.92,.14,.72,dark);for(let a=-1;a<=1;a++)box(root,a*.31,.5,.48,.12,.38,.055,glow);box(root,0,.16,.52,.5,.12,.08,accent);
 }else if(kind==='armoury'){
  box(root,0,.35,0,.95,.58,.8,metal);for(let a=0;a<3;a++){const q=a*Math.PI*2/3;mesh(root,new THREE.TorusGeometry(.22,.045,5,16),glow,Math.cos(q)*.28,.76,Math.sin(q)*.24);}
  box(root,0,.15,.44,.4,.12,.05,accent);
 }else if(kind==='shipyard'){
  box(root,0,.18,0,1.5,.16,1.2,dark);for(const side of [-1,1]){box(root,side*.62,.72,0,.12,1.1,.12,metal);box(root,side*.62,1.22,0,.42,.12,.9,accent);}
  box(root,0,.3,0,.72,.12,.72,metal);mesh(root,new THREE.ConeGeometry(.18,.72,7),glow,0,.72,-.12).rotation.x=Math.PI/2;
  for(const side of [-1,1])box(root,side*.38,.16,.66,.12,.18,.18,glow);
 }else if(kind==='bastion'){
  cylinder(.82,.24,dark,.18);cylinder(.62,.92,metal,.72,8);cylinder(.7,.12,panel,1.22,8);
  for(let a=0;a<4;a++){const q=a*Math.PI/2;box(root,Math.cos(q)*.55,1.4,Math.sin(q)*.55,.25,.24,.25,accent);const gun=box(root,Math.cos(q)*.55,1.47,Math.sin(q)*.55-.24,.08,.08,.5,glow);gun.rotation.y=-q;}
  mesh(root,new THREE.SphereGeometry(.22,12,10),glow,0,1.65,0);
 }
 root.scale.setScalar(scale);root.position.set(x,.34,z);root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});parent.add(root);return root;
}

function addTower(parent,x,z,scale=1,colour=0x8d9b86){
 const g=new THREE.Group();
 mesh(g,new THREE.CylinderGeometry(.25*scale,.34*scale,1.5*scale,8),mat('tower'+colour,colour),0,.75*scale,0);
 mesh(g,new THREE.CylinderGeometry(.39*scale,.39*scale,.18*scale,8),mat('towercap'+colour,0x6d5141),0,1.47*scale,0);
 for(let i=0;i<8;i++){const a=i*Math.PI/4;box(g,Math.cos(a)*.31*scale,1.61*scale,Math.sin(a)*.31*scale,.15*scale,.22*scale,.15*scale,mat('battlement'+colour,colour));}
 g.position.set(x,.34,z);parent.add(g);return g;
}
function addFortificationWalls(parent,level=1){
 const stoneAge=(S.age||1)>=3,material=mat(stoneAge?'fortWallStone':'fortWallTimber',stoneAge?0x898b80:0x79563b);
 const cap=mat(stoneAge?'fortWallCapStone':'fortWallCapTimber',stoneAge?0xb1ad9d:0x9b7548);
 const height=level>=2?0.72:0.48,thick=level>=2?0.19:0.14,half=4.2;
 const run=(z,gate=false)=>{const gaps=gate?[[ -.55,-.12],[.12,.55]]:[[-1.72,1.72]];
  for(const [start,end] of gaps){const length=end-start;box(parent,(start+end)/2,.37+height/2,z,length,height,thick,material);for(const x of [start,end])box(parent,x,.37+height+.07,z,.16,.14,thick+.04,cap);}
  if(gate){for(const x of [-.55,.55]){box(parent,x,.37+height/2,z,.16,height+.12,.22,cap);for(let y=0;y<2;y++)box(parent,x,.37+height+.12+y*.14,z,.2,.1,.24,cap);}}
 };
 const side=(x)=>{box(parent,x,.37+height/2,0,thick,height,3.96,material);for(const z of [-half,half])box(parent,x,.37+height+.07,z,thick+.04,.14,.16,cap);};
 run(-half,false);run(half,true);side(-half);side(half);
 // Corner posts make the defensive line read clearly from the isometric camera.
 for(const x of [-half,half])for(const z of [-half,half]){box(parent,x,.37+height+.12,z,.25,.24,.25,cap);}
}
function addBarracks(parent,x,z,scale=.72){
 const g=new THREE.Group(),wood=mat('barracksWood',0x806044),roof=mat('barracksRoof',0x665044);
 box(g,0,.34,0,1.05*scale,.62*scale,.82*scale,wood);
 const ridge=mesh(g,new THREE.ConeGeometry(.72*scale,.48*scale,4),roof,0,.82*scale,0);ridge.rotation.y=Math.PI/4;
 box(g,0,.22*scale,.42*scale,.2*scale,.42*scale,.04,mat('barracksDoor',0x49372b));
 // A small drill yard and weapon rack make this read as a military building.
 box(g,.72*scale,.12,-.18*scale,.42*scale,.035,.58*scale,mat('barracksYard',0x9a825d));
 for(let k=0;k<3;k++){const spear=mesh(g,new THREE.CylinderGeometry(.018,.018,.48*scale,5),mat('barracksSpear',0x92734d),.62*scale+k*.12*scale,.38*scale,.35*scale);spear.rotation.z=-.12;}
 g.position.set(x,.34,z);parent.add(g);return g;
}
function addArmoury(parent,x,z,scale=.7){
 const g=new THREE.Group(),stone=mat('armouryStone',0x8c887b),roof=mat('armouryRoof',0x665044);
 box(g,0,.34,0,.9*scale,.64*scale,.78*scale,stone);
 const top=mesh(g,new THREE.ConeGeometry(.64*scale,.42*scale,4),roof,0,.82*scale,0);top.rotation.y=Math.PI/4;
 const chimney=box(g,.28*scale,.82*scale,-.22*scale,.16*scale,.72*scale,.17*scale,mat('armouryChimney',0x675c50));
 box(g,-.22*scale,.16*scale,.42*scale,.32*scale,.12*scale,.2*scale,mat('armouryAnvil',0x596266));
 const glow=mesh(g,new THREE.SphereGeometry(.11*scale,7,6),mat('armouryForgeGlow',0xd47735),.22*scale,.25*scale,-.35*scale);glow.scale.set(1,.45,1);
 g.position.set(x,.34,z);parent.add(g);return g;
}
function addFortressKeep(parent,x,z,scale=1){
 const g=new THREE.Group(),stone=mat('fortressKeepStone',0x92958b),roof=mat('fortressKeepRoof',0x66584b);
 box(g,0,.72*scale,0,1.05*scale,1.35*scale,.95*scale,stone);
 for(const dx of [-.43,.43])for(const dz of [-.38,.38]){
  mesh(g,new THREE.CylinderGeometry(.14*scale,.18*scale,1.7*scale,7),stone,dx*scale,.86*scale,dz*scale);
  box(g,dx*scale,1.76*scale,dz*scale,.28*scale,.18*scale,.28*scale,roof);
 }
 box(g,0,.34*scale,.49*scale,.23*scale,.62*scale,.04,mat('fortressGate',0x49372b));
 g.position.set(x,.34,z);parent.add(g);return g;
}
function addFlag(parent,x,z,colour){mesh(parent,new THREE.CylinderGeometry(.035,.045,1.55,7),mat('flagpole',0xe0d7b9),x,.86,z);const flag=mesh(parent,new THREE.PlaneGeometry(.78,.42),new THREE.MeshStandardMaterial({color:colour,side:THREE.DoubleSide,roughness:.85}),x+.35,1.9,z);flag.rotation.y=-.16;flagAnimations.push({flag,baseY:flag.rotation.y,phase:flagAnimations.length*.8});}
function addWindmill(parent,x,z,scale=1){
 const g=new THREE.Group(),wood=mat('windmillWood',0x75553b);
 mesh(g,new THREE.CylinderGeometry(.22*scale,.38*scale,1.2*scale,8),mat('windmillStone',0xb6aa8c),0,.6*scale,0);
 mesh(g,new THREE.ConeGeometry(.34*scale,.42*scale,8),mat('windmillRoof',0x875b45),0,1.38*scale,0);
 const sails=new THREE.Group();sails.position.set(0,1.25*scale,.32*scale);
 for(let k=0;k<4;k++){const sail=box(sails,0,.43*scale,0,.12*scale,.82*scale,.045*scale,mat('windmillSail',0xe5d8b8));sail.rotation.z=k*Math.PI/2;}
 g.add(sails);g.position.set(x,.34,z);parent.add(g);windmillAnimations.push({sails,phase:windmillAnimations.length*.7});return g;
}
function addFarmAnimal(parent,x,z,scale=1,kind='sheep'){
 const g=new THREE.Group(),coat=mat('animal'+kind,kind==='sheep'?0xe4dfd0:0x8a6046),dark=mat('animalFeet',0x51483d);
 const body=mesh(g,new THREE.SphereGeometry(.22*scale,9,7),coat,0,.25*scale,0);body.scale.set(1.35,.8,.8);
 mesh(g,new THREE.SphereGeometry(.12*scale,8,6),coat,.22*scale,.34*scale,.02);
 for(const dx of [-.13,.13])for(const dz of [-.11,.11])mesh(g,new THREE.CylinderGeometry(.025*scale,.03*scale,.18*scale,5),dark,dx*scale,.09*scale,dz*scale);
 g.position.set(x,.34,z);parent.add(g);animalAnimations.push({group:g,phase:animalAnimations.length*.9});
}
function ownerColour(owner){return owner==='player'?playerColour:owner==='enemy'?enemyColour:neutralColour;}
function factionColour(region){return region.faction==='azure'?0x538dd4:region.faction==='gold'?0xe2bd54:region.faction==='iron'?enemyColour:ownerColour(region.owner);}
function factionName(region){return ({player:'Your faction',iron:'Iron Citadel',azure:'Azure Dominion',gold:'Solar Combine',neutral:'Unclaimed'})[region.faction||region.owner]||'Unclaimed';}
function sectorOwnerName(owner,region){return owner==='player'?'Your faction':owner==='neutral'?'Unclaimed':factionName(region||{owner,faction:owner==='enemy'?'iron':'neutral'});}
function factionCounts(){return {iron:ownedCount('enemy','iron'),azure:ownedCount('enemy','azure'),gold:ownedCount('enemy','gold')};}
function createVillagers(index){
 const region=regionGroups[index];if(!region)return;
 const old=region.getObjectByName('villagers');if(old)region.remove(old);
 const owner=S.regions[index].owner;if(owner==='neutral'){workerAnimations=workerAnimations.filter(w=>w.region!==index);return;}
 workerAnimations=workerAnimations.filter(w=>w.region!==index);
 const group=new THREE.Group();group.name='villagers';group.scale.setScalar(2);group.position.y=-.39;region.add(group);
 const sector=S.regions[index];
 const count=owner==='player'?Math.max(0,Math.min(18,sector.localPopulation||0)):Math.max(4,Math.min(8,Math.ceil((sector.garrison||2)/2)));
 const faction=S.regions[index].faction||owner;const tunic=mat('villagerTunic'+faction,owner==='player'?0xd65b63:faction==='azure'?0x538dd4:faction==='gold'?0xe2bd54:0x6eaa78);
 const skin=mat('villagerVisor',0x9fe9f2),trousers=mat('spaceSuitTrim',0x26344f),toolMat=mat('villagerTool',0x8aabc5);
 const jobs=['farmers','woodcutters','miners','researchers','builders','marines'];
 const roleForVillager=n=>{if(owner==='enemy')return 'marines';let cursor=n;for(const job of jobs){const assigned=sector.localJobs?.[job]||0;if(cursor<assigned)return job;cursor-=assigned;}return 'idle';};
 for(let n=0;n<count;n++){
  const role=roleForVillager(n),person=new THREE.Group();
  mesh(person,new THREE.CylinderGeometry(.105,.13,.3,8),tunic,0,.28,0);
  mesh(person,new THREE.SphereGeometry(.105,10,8),mat('spaceHelmet'+owner,owner==='player'?0x9edcf0:owner==='enemy'?0xe18aa7:0xb2b6d0),0,.52,0);
  mesh(person,new THREE.SphereGeometry(.067,8,6),skin,0,.53,.045);
  mesh(person,new THREE.BoxGeometry(.25,.055,.19),trousers,0,.14,0);
  const legL=mesh(person,new THREE.CylinderGeometry(.035,.045,.18,6),trousers,-.045,.09,0),legR=mesh(person,new THREE.CylinderGeometry(.035,.045,.18,6),trousers,.045,.09,0);
  const armL=mesh(person,new THREE.CylinderGeometry(.025,.035,.19,6),skin,-.13,.29,0),armR=mesh(person,new THREE.CylinderGeometry(.025,.035,.19,6),skin,.13,.29,0);
  armL.rotation.z=.45;armR.rotation.z=-.45;
  if(role==='woodcutters'||role==='miners'||role==='builders'){const tool=mesh(person,new THREE.CylinderGeometry(.018,.018,.34,5),toolMat,.19,.38,0);tool.rotation.z=-.5;mesh(person,new THREE.BoxGeometry(.13,.08,.045),mat('spaceToolHead',0xb8d7e8),.27,.52,0);}
  else if(role==='miners'){const pick=mesh(person,new THREE.CylinderGeometry(.018,.018,.34,5),toolMat,.19,.38,0);pick.rotation.z=-.5;mesh(person,new THREE.BoxGeometry(.22,.035,.045),mat('pickHead',0x9ca7a8),.27,.52,0);}
  else if(role==='farmers')mesh(person,new THREE.BoxGeometry(.18,.12,.13),mat('hydroponicScanner',0x67c7ad),.19,.34,0);
  else if(role==='researchers')mesh(person,new THREE.BoxGeometry(.2,.14,.035),mat('researchBook',0x8c654a),.18,.34,.03);
  else if(role==='builders')mesh(person,new THREE.BoxGeometry(.18,.1,.12),mat('builderToolbox',0x9b7952),.19,.34,0);
  else if(role==='marines')mesh(person,new THREE.BoxGeometry(.2,.25,.07),mat('workerShield'+owner,owner==='player'?0x8eb7c8:0xc16d59),.17,.25,.03);
  const carry=role==='farmers'||role==='woodcutters'||role==='miners'?mesh(person,new THREE.BoxGeometry(.16,.14,.13),mat('workerCargo',role==='farmers'?0x67c7ad:role==='woodcutters'?0x8dc4db:0x8c8d91),.02,.37,.16):null;
  if(carry)carry.visible=false;
  group.add(person);
  const station={farmers:[-1.64,1.24],woodcutters:[-2.1,-.96],miners:[1.84,-1.1],researchers:[.2,-2.1],builders:[1.9,1.44],marines:[-.3,1.9],idle:[.1,.3]}[role];
  const homeX=station[0]+(n%2)*.44,homeZ=station[1]+Math.floor(n/2)*.32;
  const workX=role==='farmers'?-2.56:role==='woodcutters'?-2.9:role==='miners'?2.7:role==='researchers'?.2:role==='builders'?2.7:homeX;
  const workZ=role==='farmers'?2.1:role==='woodcutters'?-2.04:role==='miners'?-2.24:role==='researchers'?-2.9:role==='builders'?2.4:homeZ;
  workerAnimations.push({region:index,person,legL,legR,armL,armR,carry,phase:n*.19,speed:.13+(n%3)*.012,role,homeX,homeZ,workX,workZ});
 }
}
function updateVillagers(dt){
 const clock=performance.now()*.001;
 fleetAnimations=fleetAnimations.filter(f=>f.group.parent);for(const f of fleetAnimations){f.group.position.y=f.baseY+Math.sin(clock*1.7+f.phase)*.12;f.group.rotation.y=Math.sin(clock*.45+f.phase)*.1;}
 fleetTransitAnimations=fleetTransitAnimations.filter(f=>f.craft.parent);for(const f of fleetTransitAnimations){f.elapsed=Math.min(f.duration,f.elapsed+dt);const p=f.elapsed/f.duration;f.craft.position.lerpVectors(f.start,f.end,p);f.craft.position.y+=Math.sin(p*Math.PI)*4.5;f.craft.rotation.z=Math.sin(p*Math.PI*2)*.035;if(p>=1)world.remove(f.craft);}
 flagAnimations.splice(0,flagAnimations.length,...flagAnimations.filter(f=>f.flag.parent));
 windmillAnimations.splice(0,windmillAnimations.length,...windmillAnimations.filter(w=>w.sails.parent));
 animalAnimations.splice(0,animalAnimations.length,...animalAnimations.filter(a=>a.group.parent));
 for(const f of flagAnimations){f.flag.rotation.y=f.baseY+Math.sin(clock*2.1+f.phase)*.18;f.flag.rotation.z=Math.sin(clock*2.8+f.phase)*.045;}
 for(const w of windmillAnimations)w.sails.rotation.z=clock*1.1+w.phase;
 for(const a of animalAnimations){a.group.rotation.y=Math.sin(clock*.8+a.phase)*.12;a.group.position.x+=Math.sin(clock*.5+a.phase)*.0007;}
 for(const w of waterWaves){w.mesh.scale.setScalar(1+Math.sin(clock*.55+w.phase)*.018);w.mesh.material.opacity=.12+((Math.sin(clock*.7+w.phase)+1)*.055);}
 for(const c of weatherClouds){c.cloud.position.x+=c.speed*.0015;if(c.cloud.position.x>25)c.cloud.position.x=-25;}
 if(weatherParticles){const p=weatherParticles.geometry.attributes.position.array,rain=(Math.sin(clock*.12)+.35)>0.82;weatherParticles.material.opacity=rain?.28:0;for(let i=0;i<p.length;i+=3){p[i+1]-=rain?.16:.015;if(p[i+1]<0){p[i+1]=18+Math.random()*5;p[i]=(Math.random()-.5)*144;p[i+2]=(Math.random()-.5)*144;}}weatherParticles.geometry.attributes.position.needsUpdate=true;}
 for(const w of workerAnimations){
  const t=clock*w.speed+w.phase,cycle=(t%1+1)%1,step=Math.sin(t*16);
  let x=w.homeX,z=w.homeZ,moving=false,heading=0;
  if(['farmers','woodcutters','miners'].includes(w.role)){
   if(cycle<.38){const p=cycle/.38;x=THREE.MathUtils.lerp(w.homeX,w.workX,p);z=THREE.MathUtils.lerp(w.homeZ,w.workZ,p);moving=true;heading=Math.atan2(w.workX-w.homeX,w.workZ-w.homeZ);}
   else if(cycle<.58){x=w.workX;z=w.workZ;}
   else if(cycle<.96){const p=(cycle-.58)/.38;x=THREE.MathUtils.lerp(w.workX,w.homeX,p);z=THREE.MathUtils.lerp(w.workZ,w.homeZ,p);moving=true;heading=Math.atan2(w.homeX-w.workX,w.homeZ-w.workZ);}
   else{x=w.homeX;z=w.homeZ;}
   if(w.carry)w.carry.visible=cycle>=.58&&cycle<.96;
  }else if(w.role==='researchers'||w.role==='builders'){
   x=w.homeX+Math.cos(t*2.1)*.16;z=w.homeZ+Math.sin(t*2.1)*.13;heading=-t*2.1;
  }else if(w.role==='marines'){
   x=w.homeX+Math.sin(t*1.1)*.13;z=w.homeZ+Math.cos(t*1.1)*.13;heading=-t*1.1;
  }
  w.person.position.set(x,.39+(moving?Math.abs(step)*.025:Math.abs(Math.sin(t*2))*.012),z);
  w.person.rotation.y=moving?heading:heading;
  const gait=moving?step*.42:Math.sin(t*3)*.08;
  w.legL.rotation.x=gait;w.legR.rotation.x=-gait;
  const workSwing=moving?-.1:Math.sin(t*4.2)*.42;
  w.armL.rotation.x=-.35+workSwing*.25;w.armR.rotation.x=.45-workSwing*.85;
 }
}
function init3D(){
  const theme=planetTheme();scene=new THREE.Scene();scene.background=new THREE.Color(theme.sky);scene.fog=new THREE.Fog(theme.sky,175,340);
  const aspect=window.innerWidth/window.innerHeight;camera=new THREE.OrthographicCamera(-60,60,60/aspect,-60/aspect,.1,420);camera.position.set(84,116,96);cameraTarget.set(0,0,0);camera.lookAt(cameraTarget);
  renderer=new THREE.WebGLRenderer({antialias:displayMode!=='mobile',alpha:false,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,displayMode==='mobile'?1.15:1.75));renderer.setSize(window.innerWidth,window.innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;$('world').appendChild(renderer.domElement);
  scene.add(new THREE.HemisphereLight(0xb8c8e8,0x34334b,1.55));
  // Distant gas giant and starfield establish the space setting.
  const giant=new THREE.Mesh(new THREE.SphereGeometry(37,48,32),new THREE.MeshStandardMaterial({color:theme.giant,roughness:1,emissive:0x100b24}));
  giant.name='distant-gas-giant';distantGiant=giant;giant.position.set(105,42,-150);scene.add(giant);
  const starPositions=new Float32Array(720*3);for(let i=0;i<720;i++){starPositions[i*3]=(Math.random()-.5)*520;starPositions[i*3+1]=(Math.random()-.5)*300+80;starPositions[i*3+2]=-80-Math.random()*280;}
  const starGeometry=new THREE.BufferGeometry();starGeometry.setAttribute('position',new THREE.BufferAttribute(starPositions,3));
  scene.add(new THREE.Points(starGeometry,new THREE.PointsMaterial({color:0xdde8ff,size:.85,sizeAttenuation:false,transparent:true,opacity:.9})));const sun=new THREE.DirectionalLight(0xc7d7ff,2.45);sun.position.set(-44,88,52);sun.castShadow=true;sun.shadow.mapSize.set(displayMode==='mobile'?1024:2048,displayMode==='mobile'?1024:2048);sun.shadow.camera.left=-90;sun.shadow.camera.right=90;sun.shadow.camera.top=90;sun.shadow.camera.bottom=-90;scene.add(sun);
  world=new THREE.Group();scene.add(world);
  mesh(world,new THREE.CircleGeometry(128,80),mat('spaceVoid',theme.void),0,-2.2,0).rotation.x=-Math.PI/2;
  mesh(world,new THREE.CylinderGeometry(64.8,67.2,1.45,64),mat('lunarBedrock',theme.bedrock),0,-.1,0);
  mesh(world,new THREE.CylinderGeometry(64,64.4,.42,64),mat('lunarRegolith',theme.regolith),0,.72,0);
  planetSurfaceMesh=mesh(world,new THREE.CircleGeometry(63.96,96),new THREE.MeshStandardMaterial({map:createPlanetSurfaceTexture(theme),roughness:1,metalness:0}),0,.936,0);planetSurfaceMesh.name='planet-surface-cartography';planetSurfaceMesh.rotation.x=-Math.PI/2;
  // A low energy perimeter ring frames the moon-sized tactical surface.
  const shore=mesh(world,new THREE.TorusGeometry(63.68,.34,7,112),new THREE.MeshStandardMaterial({color:theme.ring,emissive:theme.ring,emissiveIntensity:.25,roughness:.35}),0,.96,0);shore.name='planet-perimeter-ring';shore.rotation.x=Math.PI/2;
  const orbitRing=mesh(world,new THREE.TorusGeometry(83,.12,5,144),new THREE.MeshStandardMaterial({color:theme.ring,emissive:theme.ring,emissiveIntensity:.25,transparent:true,opacity:.72}),0,-.8,0);orbitRing.name='orbital-navigation-ring';orbitRing.rotation.x=Math.PI/2;
  // Airless lunar theatre: no weather system, only the distant starfield and orbital assets.
  weatherParticles=null;
  // Meteor craters, mineral shards and low rubble make the surface read as an airless moon.
  for(let i=0;i<24;i++){
   const a=i*2.399,r=13+(i%6)*7,x=Math.cos(a)*r,z=Math.sin(a)*r,rad=.9+(i%4)*.35;
   const crater=mesh(world,new THREE.TorusGeometry(rad,.13,5,18),mat('craterRim'+i,0x5b5b70),x,1.01,z);crater.rotation.x=Math.PI/2;
   const hollow=mesh(world,new THREE.CircleGeometry(rad*.83,18),mat('craterShadow'+i,0x55566b),x,1.002,z);hollow.rotation.x=-Math.PI/2;
   if(i%3===0){const shard=mesh(world,new THREE.ConeGeometry(.48,.95+(i%4)*.2,6),mat('mineralShard'+i,0x6e9db2),x+rad*.5,1.35,z-rad*.4);shard.rotation.z=.12;}
  }
  for(let i=0;i<36;i++){const a=i*2.399,r=9+(i%7)*7,x=Math.cos(a)*r,z=Math.sin(a)*r;addRock(world,x,.96,z,.65+(i%3)*.2,0x77788d);}
  // A small orbital relay circles above the far side of the planet.
  const relay=new THREE.Group();relay.position.set(0,0,0);world.add(relay);
  const relayCore=mesh(relay,new THREE.SphereGeometry(.65,12,10),mat('relayCore',0x5ec8e4),0,12,-81);
  const relayWingL=box(relay,-1.1,12,-81,.95,.08,.42,mat('relayWing',0x586c98));
  const relayWingR=box(relay,1.1,12,-81,.95,.08,.42,mat('relayWing',0x586c98));
  mesh(relay,new THREE.TorusGeometry(1.05,.055,5,24),mat('relayRing',0x9cdff1),0,12,-81).rotation.x=Math.PI/2;
  relay.userData.isOrbitalRelay=true;
  raycaster=new THREE.Raycaster();mouse=new THREE.Vector2();
  S.regions.forEach((r,i)=>createRegionVisual(i));resetCameraView();renderSectorMap();
  const canvas=renderer.domElement;
  const zoomControls=document.createElement('div');zoomControls.id='zoom-controls';zoomControls.setAttribute('aria-label','Map zoom controls');zoomControls.innerHTML='<button type="button" aria-label="Zoom in" title="Zoom in">+</button><button type="button" aria-label="Zoom out" title="Zoom out">−</button><button type="button" aria-label="Reset planetary view" title="Reset planetary view">⌖</button>';document.body.appendChild(zoomControls);
  const zoomButtons=zoomControls.querySelectorAll('button');zoomButtons[0].addEventListener('click',e=>{e.preventDefault();e.stopPropagation();applyZoom(zoom*1.25);});zoomButtons[1].addEventListener('click',e=>{e.preventDefault();e.stopPropagation();applyZoom(zoom/1.25);});zoomButtons[2].addEventListener('click',e=>{e.preventDefault();e.stopPropagation();resetCameraView();});
  canvas.style.touchAction='none';canvas.addEventListener('pointerdown',onPointerDown);canvas.addEventListener('pointermove',onPointerMove);canvas.addEventListener('pointerup',onPointerUp);canvas.addEventListener('pointercancel',()=>{dragging=false;dragStart=null;activePointers.clear();pinchGesture=false;pinchDistance=0;});
  canvas.addEventListener('wheel',e=>{e.preventDefault();applyZoom(zoom*(e.deltaY>0?.9:1.1));},{passive:false});
  window.addEventListener('resize',resize3D);resize3D();
  let previous=0;function renderFrame(now){requestAnimationFrame(renderFrame);const dt=Math.min(.05,(now-previous)/1000||0);previous=now;world.rotation.y=orbit;for(let i=0;i<regionGroups.length;i++){if(regionGroups[i])regionGroups[i].rotation.y=Math.sin(now*.0006+i)*.012;}updateBattleVisuals(dt);updateOrbitalStrikeVisuals(dt);updateVillagers(dt);if(strategicFleetVisual)strategicFleetVisual.rotation.y=Math.sin(now*.0007)*.12;renderer.render(scene,camera);tickGame(dt);}requestAnimationFrame(renderFrame);
}
function factionBorderMaterial(region){
 const colour=factionColour(region);
 return new THREE.MeshStandardMaterial({color:colour,emissive:colour,emissiveIntensity:region.owner==='neutral'?.04:.22,roughness:.72,transparent:true,opacity:region.owner==='neutral'?.28:.88});
}
function createSectorSurfaceMaterial(region,index){
 const size=256,canvas=document.createElement('canvas');canvas.width=size;canvas.height=size;
 const ctx=canvas.getContext('2d'),theme=planetTheme();
 const ground=new THREE.Color(theme.regolith);
 const ownerTint=new THREE.Color(factionColour(region));
 ground.lerp(ownerTint,region.owner==='neutral'?.14:.38);
 ctx.fillStyle=ground.getStyle();ctx.fillRect(0,0,size,size);
 const wash=ctx.createRadialGradient(76,64,12,128,128,210);
 wash.addColorStop(0,'rgba(255,255,255,.12)');wash.addColorStop(.7,'rgba(8,15,28,.02)');wash.addColorStop(1,'rgba(3,7,18,.34)');
 ctx.fillStyle=wash;ctx.fillRect(0,0,size,size);
 let seed=((S.islandIndex+1)*7919+(index+1)*104729)>>>0;
 const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 // Mottled mineral grain and large crater forms keep the grid tactile at a distance.
 for(let n=0;n<720;n++){
  const x=random()*size,y=random()*size,r=.35+random()*1.65;
  ctx.globalAlpha=.07+random()*.16;ctx.fillStyle=random()>.48?'#e2e9ee':'#111a2b';
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
 }
 ctx.globalAlpha=1;
 for(let n=0;n<5;n++){
  const x=24+random()*208,y=24+random()*208,r=8+random()*23;
  ctx.fillStyle='rgba(5,11,24,.12)';ctx.beginPath();ctx.ellipse(x,y,r,r*(.55+random()*.5),random()*Math.PI,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='rgba(235,241,238,.19)';ctx.lineWidth=1.2+random()*1.5;
  ctx.beginPath();ctx.ellipse(x,y,r*1.12,r*(.62+random()*.5),0,0,Math.PI*2);ctx.stroke();
 }
 // Resource seams are deliberately broad enough to remain recognisable when zoomed out.
 if(region.resource==='food'){
  ctx.strokeStyle='rgba(126,210,154,.3)';ctx.lineWidth=5;
  for(let n=0;n<5;n++){ctx.beginPath();ctx.arc(72+n*27,128,22,Math.PI*.12,Math.PI*1.75);ctx.stroke();}
 }else if(region.resource==='wood'){
  ctx.strokeStyle='rgba(142,207,225,.3)';ctx.lineWidth=3;
  for(let n=0;n<7;n++){ctx.beginPath();ctx.moveTo(18,28+n*31);ctx.lineTo(238,8+n*31);ctx.stroke();}
 }else if(region.resource==='stone'){
  ctx.strokeStyle='rgba(214,226,237,.33)';ctx.lineWidth=3;
  for(let n=0;n<7;n++){const x=28+(n%3)*78,y=38+Math.floor(n/3)*82;ctx.beginPath();ctx.arc(x,y,12+(n%2)*6,0,Math.PI*2);ctx.stroke();}
 }else if(region.resource==='iron'){
  ctx.strokeStyle='rgba(255,153,119,.36)';ctx.lineWidth=4;
  for(let n=0;n<6;n++){ctx.beginPath();ctx.moveTo(16,32+n*38);ctx.lineTo(84,18+n*38);ctx.lineTo(150,42+n*31);ctx.lineTo(238,12+n*34);ctx.stroke();}
 }else{
  ctx.strokeStyle='rgba(173,190,255,.35)';ctx.lineWidth=2;
  for(let n=0;n<6;n++){ctx.beginPath();ctx.arc(128,128,18+n*16,0,Math.PI*2);ctx.stroke();}
 }
 // Fine cartographic contour lines and inset boundary make adjacent sectors read as one map.
 ctx.strokeStyle='rgba(232,239,245,.16)';ctx.lineWidth=1.25;
 for(let n=0;n<8;n++){ctx.beginPath();ctx.ellipse(128,128,32+n*13,22+n*10,(index%4)*.12,0,Math.PI*2);ctx.stroke();}
 ctx.strokeStyle='rgba(5,10,22,.3)';ctx.lineWidth=5;ctx.strokeRect(3,3,size-6,size-6);
 ctx.strokeStyle='rgba(230,239,247,.22)';ctx.lineWidth=1;ctx.strokeRect(8,8,size-16,size-16);
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.generateMipmaps=true;texture.minFilter=THREE.LinearMipmapLinearFilter;texture.magFilter=THREE.LinearFilter;
 if(renderer)texture.anisotropy=Math.min(6,renderer.capabilities.getMaxAnisotropy());
 return new THREE.MeshStandardMaterial({map:texture,color:0xffffff,roughness:.94,metalness:.025});
}
function sectorLabelMaterial(region,index){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=112;
 const ctx=canvas.getContext('2d'),colour='#'+factionColour(region).toString(16).padStart(6,'0');
 ctx.fillStyle='rgba(5,12,27,.92)';ctx.fillRect(3,3,506,106);
 ctx.strokeStyle=colour;ctx.lineWidth=5;ctx.strokeRect(5,5,502,102);
 ctx.fillStyle=colour;ctx.globalAlpha=.22;ctx.fillRect(10,10,65,92);ctx.globalAlpha=1;
 ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillStyle='#f4f7ff';ctx.font='800 46px ui-monospace,monospace';ctx.fillText(String(index+1).padStart(2,'0'),42,56);
 ctx.textAlign='left';ctx.font='800 32px ui-sans-serif,system-ui,sans-serif';ctx.fillText(region.name.toUpperCase().slice(0,22),91,42,400);
 const resourceName=({food:'BIOMASS',wood:'ALLOY DEPOSITS',stone:'MINERAL VEINS',iron:'RARE METALS',knowledge:'ANCIENT DATA'})[region.resource]||'UNSURVEYED';
 ctx.fillStyle='#a9bad5';ctx.font='700 17px ui-monospace,monospace';ctx.fillText(resourceName+'  ·  '+sectorOwnerName(region.owner,region).toUpperCase(),91,78,405);
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.minFilter=THREE.LinearFilter;texture.magFilter=THREE.LinearFilter;
 return new THREE.SpriteMaterial({map:texture,transparent:true,depthTest:false,depthWrite:false});
}
function createOverviewLabel(index,group){
 const sprite=new THREE.Sprite(sectorLabelMaterial(S.regions[index],index));
 sprite.name='sector-overview-label';sprite.position.set(0,.78,6.5);sprite.scale.set(10.8,2.36,1);sprite.userData.regionIndex=index;
 group.add(sprite);overviewLabels[index]=sprite;return sprite;
}
function refreshOverviewLabel(index){
 const sprite=overviewLabels[index];if(!sprite)return;
 const previous=sprite.material;sprite.material=sectorLabelMaterial(S.regions[index],index);
 if(previous?.map)previous.map.dispose();if(previous)previous.dispose();
}
function updateMapLevelOfDetail(){
 const strategic=zoom<=1.12;
 overviewLabels.forEach(label=>{if(label)label.visible=strategic;});
 document.documentElement.dataset.mapDetail=strategic?'overview':'detail';
}
function createRegionVisual(i){
  const r=S.regions[i],x=((i%4)-1.5)*25.6,z=(Math.floor(i/4)-1.5)*25.6;
  const group=new THREE.Group();group.position.set(x,.96,z);group.scale.setScalar(1.25);group.userData.regionIndex=i;world.add(group);regionGroups[i]=group;
  const base=mesh(group,new THREE.BoxGeometry(19.68,.42,19.68),mat('sectorbase',0x55536b),0,0,0);base.userData.regionIndex=i;
  const pad=mesh(group,new THREE.BoxGeometry(19.12,.16,19.12),createSectorSurfaceMaterial(r,i),0,.25,0);pad.userData.regionIndex=i;regionMeshes[i]=pad;sectorSurfaceMaterials[i]=pad.material;
  const ownershipBorder=new THREE.Group();ownershipBorder.name='sector-ownership-border';ownershipBorder.userData.regionIndex=i;
  const borderMat=factionBorderMaterial(r);
  box(ownershipBorder,0,.36,-9.54,19.28,.15,.15,borderMat);
  box(ownershipBorder,0,.36,9.54,19.28,.15,.15,borderMat);
  box(ownershipBorder,-9.54,.36,0,.15,.15,19.28,borderMat);
  box(ownershipBorder,9.54,.36,0,.15,.15,19.28,borderMat);
  group.add(ownershipBorder);
  // Flat selection outline: four narrow ground-level edges, never a vertical wall.
  const rim=new THREE.Group();rim.name='sector-selection';rim.userData.regionIndex=i;
  const edgeMat=mat('rim'+i,0xe3c98d);
  box(rim,0,.37,-9.52,19.28,.07,.07,edgeMat);
  box(rim,0,.37,9.52,19.28,.07,.07,edgeMat);
  box(rim,-9.52,.37,0,.07,.07,19.28,edgeMat);
  box(rim,9.52,.37,0,.07,.07,19.28,edgeMat);
  group.add(rim);rim.visible=i===S.selected;
  createOverviewLabel(i,group);
  addSciFiStructure(group,7,-7,'defence',.48);
  decorGroups[i]=new THREE.Group();decorGroups[i].scale.setScalar(2);group.add(decorGroups[i]);rebuildRegionDecor(i);createVillagers(i);createFleetVisual(i);
}
// Construction is confined to the usable footprint inside each sector's visible border.
const SECTOR_DECOR_HALF=4.78;
function sectorBuildSlot(slot,footprint=1.35){
 const columns=4,spacing=1.7,limit=SECTOR_DECOR_HALF-footprint;
 const x=-2.55+(slot%columns)*spacing,z=-2.55+Math.floor(slot/columns)*spacing;
 return {x:clamp(x,-limit,limit),z:clamp(z,-limit,limit)};
}
function rebuildRegionDecor(i){
 const group=decorGroups[i];if(!group)return;while(group.children.length)group.remove(group.children[0]);
 const r=S.regions[i],b=r.buildings||{};let slot=0;
 for(const [type,count] of Object.entries(b)){
  for(let n=0;n<count;n++){
   const p=sectorBuildSlot(slot++),x=p.x,z=p.z;
   if(type==='tower')addSciFiStructure(group,x,z,'defence',.9);
   else if(type==='barracks')addSciFiStructure(group,x,z,'barracks',.95);
   else if(type==='shipyard')addSciFiStructure(group,x,z,'shipyard',1.05);
   else if(type==='armoury')addSciFiStructure(group,x,z,'armoury',.95);
   else if(type==='fortress')addSciFiStructure(group,x,z,'bastion',.95);
   else if(type==='farm')addSciFiStructure(group,x,z,'dome',1.05);
   else if(type==='house')addSciFiStructure(group,x,z,'habitat',1);
   else if(type==='sawmill')addSciFiStructure(group,x,z,'foundry',1);
   else if(type==='quarry'||type==='mine')addSciFiStructure(group,x,z,'extractor',1);
  }
 }
 // Planet-specific alien terrain changes with the campaign epoch.
 const theme=planetTheme(),terrainSeed=i*17.13;
 for(let k=0;k<12;k++){
  const a=k*2.399+terrainSeed,rad=2.2+(k%4)*.58,x=Math.cos(a)*rad,z=Math.sin(a)*rad;
  if((r.resource==='iron'||r.resource==='stone'||r.resource==='wood')&&k%3!==0){
   const crystal=mesh(group,new THREE.ConeGeometry(.16+(k%3)*.045,.45+(k%4)*.13,5),mat('sectorCrystal'+i+'-'+Math.floor(S.islandIndex/3),theme.crystal),x,.48,z);crystal.rotation.z=Math.sin(a)*.18;
  }else{
   const rock=mesh(group,new THREE.DodecahedronGeometry(.18+(k%3)*.07,0),mat('sectorRubble'+i+'-'+Math.floor(S.islandIndex/3),theme.rubble),x,.39,z);rock.scale.set(1,.55,.82);
  }
 }
 if(theme.feature==='volcanic'){
  for(let n=0;n<3;n++){const fissure=mesh(group,new THREE.BoxGeometry(1.2,.035,.12),mat('lavaFissure'+Math.floor(S.islandIndex/3),0xff6b45),-2.2+n*1.7,.34,1.9-n*.8);fissure.rotation.y=(n-1)*.35;}
 }else if(theme.feature==='verdant'||theme.feature==='toxic'){
  const plant=mat('alienFlora'+Math.floor(S.islandIndex/3),theme.feature==='toxic'?0xb3d95f:0x65c99a);
  for(let n=0;n<4;n++){const sprout=mesh(group,new THREE.ConeGeometry(.13,.7+(n%2)*.25,5),plant,-3.7+(n%2)*.42,.55,2.7+Math.floor(n/2)*.45);sprout.rotation.z=(n%2?.22:-.22);}
 }else if(theme.feature==='ocean'){
  for(let n=0;n<3;n++){const coral=mesh(group,new THREE.ConeGeometry(.22,.85,6),mat('coral'+Math.floor(S.islandIndex/3),0x62c9d2),-3.3+n*.5,.58,2.8);coral.rotation.z=(n-1)*.25;}
 }else if(theme.feature==='ruined'){
  for(let n=0;n<3;n++){const wreck=mesh(group,new THREE.BoxGeometry(.5,.8,.22),mat('warWreck'+Math.floor(S.islandIndex/3),0x6d526b),-3.4+n*.8,.5,2.7);wreck.rotation.z=(n-1)*.35;}
 }else if(theme.feature==='crystal'){
  for(let n=0;n<3;n++){const spire=mesh(group,new THREE.OctahedronGeometry(.32+n*.04,0),mat('prismSpire'+Math.floor(S.islandIndex/3),theme.crystal),-3.3+n*.7,.58,2.7);spire.scale.y=1.8;}
 }
 // Defence pylons mark the edge of fortified installations without medieval walls.
 const defence=(b.fortress||0)>0?4:(b.tower||0)>=2?2:0;
 for(let k=0;k<defence;k++){
  const a=k*Math.PI*2/defence,x=Math.cos(a)*4.15,z=Math.sin(a)*4.15;
  const pylon=addSciFiStructure(group,x,z,'defence',.52);
  pylon.rotation.y=-a;
 }
 if(r.owner!=='neutral'&&r.garrison>0){
  const marker=mesh(group,new THREE.TorusGeometry(.34,.045,5,18),mat('sectorBeacon'+i, r.owner==='player'?0x64d8f2:0xe57b9b),-3.7,.48,-3.7);
  marker.rotation.x=Math.PI/2;
 }
}
function syncRegionVisual(i){
  const r=S.regions[i];if(!regionMeshes[i])return;
  const oldSurface=regionMeshes[i].material;regionMeshes[i].material=createSectorSurfaceMaterial(r,i);sectorSurfaceMaterials[i]=regionMeshes[i].material;
  if(oldSurface){if(oldSurface.map)oldSurface.map.dispose();oldSurface.dispose();}
  refreshOverviewLabel(i);const g=regionGroups[i];if(g){const flag=g.children.find(c=>c.geometry&&c.geometry.type==='PlaneGeometry');if(flag)flag.material=mat('flagowner'+(r.faction||r.owner),factionColour(r));const ownership=g.children.find(c=>c.name==='sector-ownership-border');if(ownership){const old=ownership.children[0]?.material;const next=factionBorderMaterial(r);ownership.children.forEach(edge=>{edge.material=next;});if(old&&old!==next)old.dispose();}const ring=g.children.find(c=>c.name==='sector-selection');if(ring)ring.visible=i===S.selected;}
  rebuildRegionDecor(i);createVillagers(i);createFleetVisual(i);
}
function resize3D(){if(!renderer||!camera)return;const aspect=Math.max(.35,window.innerWidth/Math.max(1,window.innerHeight));cameraViewHeight=Math.max(MAP_SCREEN_HEIGHT,MAP_SCREEN_WIDTH/aspect);cameraViewWidth=cameraViewHeight*aspect;camera.left=-cameraViewWidth/2;camera.right=cameraViewWidth/2;camera.top=cameraViewHeight/2;camera.bottom=-cameraViewHeight/2;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,displayMode==='mobile'?1.15:1.75));renderer.setSize(window.innerWidth,window.innerHeight);}
function applyZoom(next){zoom=clamp(next,.65,4.8);camera.zoom=zoom;camera.updateProjectionMatrix();updateMapLevelOfDetail();}
function resetCameraView(){cameraTarget.set(0,0,0);camera.position.set(21,29,24);camera.lookAt(cameraTarget);applyZoom(.9);regionGroups.forEach(g=>{if(g)g.visible=true;});}
function panCamera(dx,dy){if(!camera||!renderer)return;camera.updateMatrixWorld();const right=new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,0);const up=new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,1);up.y=0;if(up.lengthSq()>0)up.normalize();const unitsPerPixel=cameraViewWidth/(renderer.domElement.clientWidth*Math.max(.65,zoom));const shift=right.multiplyScalar(-dx*unitsPerPixel).add(up.multiplyScalar(-dy*unitsPerPixel));const nextTarget=cameraTarget.clone().add(shift);nextTarget.x=clamp(nextTarget.x,-48,48);nextTarget.z=clamp(nextTarget.z,-48,48);const appliedShift=nextTarget.clone().sub(cameraTarget);cameraTarget.copy(nextTarget);camera.position.add(appliedShift);camera.lookAt(cameraTarget);}
function onPointerDown(e){if(e.pointerType==='mouse'&&e.button!==0)return;activePointers.set(e.pointerId,{x:e.clientX,y:e.clientY});try{renderer.domElement.setPointerCapture(e.pointerId);}catch(_){}if(activePointers.size===2){pinchGesture=true;dragging=false;dragMoved=true;pinchDistance=pointerDistance();pinchZoom=zoom;dragStart=null;return;}if(activePointers.size===1){dragging=true;dragMoved=false;dragStart={x:e.clientX,y:e.clientY,px:e.clientX,py:e.clientY};}}
function onPointerMove(e){if(!activePointers.has(e.pointerId))return;activePointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(activePointers.size>=2){const distance=pointerDistance();if(pinchDistance>0&&distance>0)applyZoom(pinchZoom*(distance/pinchDistance));return;}if(!dragging||!dragStart)return;const dx=e.clientX-dragStart.px,dy=e.clientY-dragStart.py;if(Math.abs(e.clientX-dragStart.x)+Math.abs(e.clientY-dragStart.y)>5)dragMoved=true;if(dragMoved)panCamera(dx,dy);/* Pan the fixed isometric view without rotating the world. */dragStart.px=e.clientX;dragStart.py=e.clientY;}
function onPointerUp(e){const wasPinching=pinchGesture;activePointers.delete(e.pointerId);if(activePointers.size<2){pinchDistance=0;pinchZoom=zoom;}if(activePointers.size===1){const remaining=[...activePointers.values()][0];dragging=true;dragMoved=true;dragStart={x:remaining.x,y:remaining.y,px:remaining.x,py:remaining.y};}else{dragging=false;dragStart=null;}if(wasPinching){if(activePointers.size===0)pinchGesture=false;return;}if(dragMoved)return;const rect=renderer.domElement.getBoundingClientRect();mouse.x=((e.clientX-rect.left)/rect.width)*2-1;mouse.y=-((e.clientY-rect.top)/rect.height)*2+1;raycaster.setFromCamera(mouse,camera);const hits=raycaster.intersectObjects(regionMeshes.filter(Boolean),false);if(hits.length){const index=hits[0].object.userData.regionIndex;if(Number.isInteger(index))selectRegion(index);}}
function toast(message,duration=2300,action=null){
 const el=$('toast');el.replaceChildren();const copy=document.createElement('div');copy.className='toast-copy';copy.textContent=message;el.appendChild(copy);
 if(action){const button=document.createElement('button');button.type='button';button.className='toast-action';button.textContent=action.label;button.addEventListener('click',()=>{clearTimeout(toastTimer);el.classList.remove('show');action.run();});el.appendChild(button);}
 el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),duration);
}
function guideTo(tab,selector){
 setTab(tab);if(!selector)return;
 const target=document.querySelector(selector);if(!target)return;
 target.scrollIntoView({behavior:'smooth',block:'center'});target.classList.remove('guidance-target');void target.offsetWidth;target.classList.add('guidance-target');
 setTimeout(()=>target.classList.remove('guidance-target'),4200);
}
function actionGuidance(button){
 if(button.dataset.build){
  const b=buildings.find(x=>x.id===button.dataset.build);
  if(empireBuilderCount()<1){
   const crewSector=S.regions.findIndex(r=>r.owner==='player'&&(r.localPopulation||0)>totalAssigned(r.localJobs||{}));
   return {label:'Assign an engineer',run:()=>{if(crewSector>=0)selectRegion(crewSector);guideTo('overview','[data-job="builders"][data-delta="1"]');}};
  }
  if(b&&S.age<b.age)return {label:'Open research',run:()=>guideTo('research')};
 }
 if(button.dataset.tech){
  const t=techs.find(x=>x.id===button.dataset.tech);const missing=t?.requires.find(id=>!S.tech.includes(id));
  if(missing)return {label:'View prerequisite',run:()=>guideTo('research','[data-tech="'+missing+'"]')};
  if(t&&S.resources.knowledge<t.cost)return {label:'Open scientists',run:()=>guideTo('overview','[data-job="researchers"][data-delta="1"]')};
 }
 if(button.dataset.fleetTarget!==undefined)return {label:'Find shipyard',run:()=>guideTo('build','[data-build="shipyard"]')};
 if(button.dataset.trainUnit)return {label:'Open construction',run:()=>guideTo('build','[data-build="barracks"]')};
 if(button.dataset.buildShip){
  const ship=orbitalShips.find(x=>x.id===button.dataset.buildShip);
  if(ship&&(S.regions[S.selected].buildings?.shipyard||0)<1)return {label:'Find shipyard',run:()=>guideTo('build','[data-build="shipyard"]')};
  if(ship){const missing=ship.requires.find(id=>!S.tech.includes(id));if(missing)return {label:'View prerequisite',run:()=>guideTo('research','[data-tech="'+missing+'"]')};}
  return {label:'Open orbital fleet',run:()=>guideTo('orbital')};
 }
 if(button.dataset.fleetMove!==undefined||button.dataset.fleetBombard!==undefined)return {label:'Open orbital fleet',run:()=>guideTo('orbital')};
 if(button.dataset.diplomacy)return {label:'Open diplomacy',run:()=>guideTo('diplomacy')};
 if(button.id==='recruit-btn')return {label:'Open workforce',run:()=>guideTo('overview','[data-job="marines"][data-delta="1"]')};
 if(button.dataset.job)return {label:'View workforce',run:()=>guideTo('overview','[data-job="'+button.dataset.job+'"]')};
 if(button.id==='context-action'||button.id==='sector-claim'||button.id==='sector-attack')return {label:'Open military command',run:()=>guideTo('army')};
 if(button.id==='next-year'&&S.paused)return {label:'Resume campaign',run:()=>setPaused(false)};
 return null;
}
function actionHint(button){
 const id=button.id||'',text=button.textContent||'',r=S.regions[S.selected];
 if(battleInProgress)return 'A battle is currently resolving. Commands are temporarily locked until the battle report appears.';
 if(button.dataset.build){
  const b=buildings.find(x=>x.id===button.dataset.build);
  return constructionBlockReason(b,r)||'Construction is temporarily unavailable. Check that this sector is still under your control.';
 }
 if(button.dataset.tech){
  const t=techs.find(x=>x.id===button.dataset.tech);if(!t)return 'This research is unavailable.';
  if(S.tech.includes(t.id))return 'You have already researched this technology.';
  if(S.epoch<(t.epoch||1)||S.age<t.age-1)return 'This technology belongs to a later era. Advance your campaign to Epoch '+(t.epoch||1)+' first.';
  const missing=t.requires.filter(id=>!S.tech.includes(id));if(missing.length)return 'Research prerequisite technology first: '+missing.map(id=>techs.find(x=>x.id===id)?.name||id).join(', ')+'.';
  if(S.resources.knowledge<t.cost)return 'Not enough research data — need '+t.cost+', have '+fmt(S.resources.knowledge)+'. Assign scientists and allow research production to build up.';
  return 'Research is temporarily unavailable.';
 }
 if(button.dataset.trainUnit){
  const u=militaryUnits.find(x=>x.id===button.dataset.trainUnit);if(!u)return 'This unit type is unavailable.';
  if(r.owner!=='player')return 'You can only train units in a sector you control. Select one of your sectors.';
  if(S.age<u.age)return 'This unit requires the '+ageNames[u.age-1]+'. Advance your era first.';
  if(!(r.buildings?.barracks>0))return 'Build a Marine Barracks in this sector before training advanced units.';
  const mix=ensureUnitMix(r);if(mix.militia<1)return 'You need at least one basic marine in this sector to train an advanced unit. Recruit a marine first.';
  const missing=Object.entries(u.cost).filter(([k,v])=>(S.resources[k]||0)<v).map(([k,v])=>(resourceNames[k]||k)+': need '+v+', have '+fmt(S.resources[k]||0));
  return missing.length?'Insufficient resources — '+missing.join('; ')+'. Gather more resources before training.':'Unit training is temporarily unavailable.';
 }
 if(button.dataset.buildShip){
  const ship=orbitalShips.find(x=>x.id===button.dataset.buildShip);if(!ship)return 'This ship design is unavailable.';
  if(r.owner!=='player'||(r.buildings?.shipyard||0)<1||S.orbitalFleet?.sector!==S.selected)return 'Your independent fleet must be docked at a friendly sector with an Orbital Shipyard.';
  const missing=ship.requires.filter(id=>!S.tech.includes(id));if(missing.length)return 'Research '+missing.map(id=>techs.find(t=>t.id===id)?.name||id).join(', ')+' before constructing this ship.';
  const costs=Object.entries(ship.cost).filter(([k,v])=>(S.resources[k]||0)<v).map(([k,v])=>(resourceNames[k]||k)+': need '+v+', have '+fmt(S.resources[k]||0));
  return costs.length?'Insufficient resources — '+costs.join('; ')+'.':'Ship construction is temporarily unavailable.';
 }
 if(button.dataset.fleetMove!==undefined||button.dataset.fleetBombard!==undefined){
  const fleet=S.orbitalFleet||{},target=Number(button.dataset.fleetMove??button.dataset.fleetBombard);
  if(fleet.order)return 'Your orbital fleet is already on a mission. Wait for it to arrive and resolve its current order.';
  if(button.dataset.fleetBombard!==undefined){const sector=S.regions[target],strength=orbitalFleetStrength(fleet),defence=orbitalDefenceRating(sector);return strength<defence*.75?'Your fleet is too weak to bombard '+sector.name+'. Build more ships at an Orbital Shipyard and research fleet upgrades.':'Bombardment is unavailable for this target.';}
  return 'This fleet movement is currently unavailable. Select a different friendly destination.';
 }
 if(button.dataset.diplomacy){
  const faction=S.factions[button.dataset.faction];if(!faction)return 'This diplomatic contact is unavailable.';
  const relation=Number(faction.relation)||0;
  if(button.dataset.diplomacy==='trade')return faction.tradeTurns>0?'A trade agreement with '+faction.name+' is already active.':relation<10?'Relations with '+faction.name+' must reach +10 before trade. Send gifts to improve relations.':'A trade agreement costs 10 alloys.';
  if(button.dataset.diplomacy==='pact')return faction.pactTurns>0?'A non-aggression pact with '+faction.name+' is already active.':relation<25?'Relations with '+faction.name+' must reach +25 before a pact. Send gifts to improve relations.':'A non-aggression pact costs 15 alloys and 10 minerals.';
 }
 if(id==='recruit-btn'){
  if(r.owner!=='player')return 'Recruitment is only available in a sector you control.';
  if((r.localPopulation||0)<=totalAssigned(r.localJobs||{}))return 'There is no unassigned crew in this sector. Free a worker or move settlers here first.';
  const cost=S.age>=2?{food:14,wood:3,iron:1}:{food:12,wood:3};
  const missing=Object.entries(cost).filter(([k,v])=>(S.resources[k]||0)<v).map(([k,v])=>(resourceNames[k]||k)+': need '+v+', have '+fmt(S.resources[k]||0));
  return missing.length?'Recruitment needs '+missing.join('; ')+'.':'Recruitment is temporarily unavailable.';
 }
 if(button.dataset.job){
  const role=roles.find(x=>x.id===button.dataset.job);
  if(button.dataset.delta==='1')return 'No unassigned crew available in this sector. Increase the local population or free up a crew member from another role.';
  return 'There are no crew members assigned to '+(role?.name||'this role')+' to remove.';
 }
 if(button.dataset.fleetTarget!==undefined){
  const destinations=findAdjacentOwner(S.selected,'player'),shipyard=!!(r.buildings?.shipyard>0||destinations.some(i=>S.regions[i].buildings?.shipyard>0));
  return !shipyard?'An Orbital Shipyard is required here or in a neighbouring friendly sector before you can dispatch marines.':'You must leave at least one marine behind and have spare marines available before redeploying.';
 }
 if(id==='sector-claim'||id==='context-action'||text.toLowerCase().includes('claim')) {
  const source=transferSource(S.selected,'player'),missing=[];if(source<0)missing.push('a neighbouring friendly sector with at least 2 marines');if((S.resources.food||0)<22)missing.push('22 provisions (you have '+fmt(S.resources.food||0)+')');if((S.resources.wood||0)<8)missing.push('8 alloys (you have '+fmt(S.resources.wood||0)+')');
  return missing.length?'To claim this sector you need '+missing.join(' and ')+'. Reinforce a neighbouring sector or build up your stockpiles.':'This sector cannot be claimed right now.';
 }
 if(id==='sector-attack'||text.toLowerCase().includes('attack'))return 'You need at least 3 marines in a neighbouring friendly sector to launch an assault. Reinforce an adjacent sector first.';
 if(id==='next-year')return S.paused?'Unpause the campaign using the ▶ button before advancing to the next year.':'The next year cannot advance while a battle or planet selection is in progress.';
 if(button.matches('[data-speed]'))return 'Choose your next planet on the campaign map before resuming time.';
 if(['save-btn','menu-save','export-save'].includes(id))return 'Saving is unavailable during a battle. Finish the battle, then save your campaign.';
 return 'This action is temporarily unavailable. Check the requirements shown in the panel, complete the missing step, and try again.';
}
function syncDisabledActionFeedback(root=document){
 root.querySelectorAll('button[disabled]').forEach(button=>{button.dataset.actionFeedbackManaged='true';button.setAttribute('aria-disabled','true');button.disabled=false;});

}
function logEvent(message,kind='info'){S.events.unshift({message,kind,year:S.year});S.events=S.events.slice(0,5);renderEvents();}
function renderEvents(){$('event-feed').innerHTML=S.events.slice(0,3).map(e=>'<div class="event">'+e.message+'</div>').join('');}
function ownedCount(owner,faction){return S.regions.filter(r=>r.owner===owner&&(!faction||r.faction===faction)).length;}
function findAdjacentOwner(index,owner){const row=Math.floor(index/4),col=index%4,around=[];if(row>0)around.push(index-4);if(row<3)around.push(index+4);if(col>0)around.push(index-1);if(col<3)around.push(index+1);return around.filter(i=>S.regions[i].owner===owner);}
function findAdjacentFaction(index,faction){return findAdjacentOwner(index,'enemy').filter(i=>S.regions[i].faction===faction);}
function factionState(regionOrId){const id=typeof regionOrId==='string'?regionOrId:regionOrId?.faction;return S.factions?.[id]||S.enemy;}
function transferSource(index,owner){return findAdjacentOwner(index,owner).map(i=>({i,g:S.regions[i].garrison||0})).filter(x=>x.g>1).sort((a,b)=>b.g-a.g)[0]?.i??-1;}
function attackSource(index,owner='player'){return findAdjacentOwner(index,owner).map(i=>({i,g:S.regions[i].garrison||0})).filter(x=>x.g>=3).sort((a,b)=>b.g-a.g)[0]?.i??-1;}
function empireResourceAmount(resource){
 return S.regions.filter(r=>r.owner==='player').reduce((sum,r)=>sum+Math.max(0,Number(r.localStock?.[resource])||0),0);
}
function empireBuilderCount(){
 return S.regions.filter(r=>r.owner==='player').reduce((sum,r)=>sum+Math.max(0,Math.floor(Number(r.localJobs?.builders)||0)),0);
}
function canAfford(cost){return Object.entries(cost).every(([k,v])=>empireResourceAmount(k)>=v);}
function syncEmpireResources(){for(const key of Object.keys(S.resources)){S.resources[key]=S.regions.filter(r=>r.owner==='player').reduce((n,r)=>n+(r.localStock?.[key]||0),0);}}
function syncWorkforceTotals(){
 const owned=S.regions.filter(r=>r.owner==='player');
 S.population=owned.reduce((n,r)=>n+(r.localPopulation||0),0);S.housing=owned.reduce((n,r)=>n+(r.localHousing||0),0);
 for(const role of roles)S.jobs[role.id]=owned.reduce((n,r)=>n+(r.localJobs?.[role.id]||0),0);
}
function adjustSectorStock(resource,amount){
 if(amount<0){const available=S.regions.filter(r=>r.owner==='player').reduce((sum,r)=>sum+Math.max(0,Number(r.localStock?.[resource])||0),0);if(available< -amount)return false;}
 const owned=S.regions.map((r,i)=>({r,i})).filter(x=>x.r.owner==='player');
 if(amount>0){
  const weights=owned.map(({r})=>1+(r.resource===resource?3:0)+({food:r.buildings?.farm||0,wood:r.buildings?.sawmill||0,stone:r.buildings?.quarry||0,iron:r.buildings?.mine||0,knowledge:r.buildings?.library||0}[resource]||0));
  const total=weights.reduce((a,b)=>a+b,0)||1;let remaining=amount;
  owned.forEach(({r},i)=>{const share=i===owned.length-1?remaining:Math.floor(amount*weights[i]/total);r.localStock=r.localStock||{food:0,wood:0,stone:0,iron:0,knowledge:0};r.localStock[resource]=(r.localStock[resource]||0)+share;remaining-=share;});
 }else if(amount<0){
  let remaining=-amount;
  owned.sort((a,b)=>(b.r.localStock?.[resource]||0)-(a.r.localStock?.[resource]||0)).forEach(({r})=>{const take=Math.min(remaining,r.localStock?.[resource]||0);if(take){r.localStock[resource]-=take;remaining-=take;}});
  if(remaining>0){syncEmpireResources();return false;}
 }
 syncEmpireResources();return true;
}
function buildResourceSpendPlan(regions,cost){
 const plan={};
 for(const [resource,rawAmount] of Object.entries(cost||{})){
  let remaining=Math.max(0,Number(rawAmount)||0);
  const sources=regions.map((r,index)=>({r,index,available:Math.max(0,Number(r.localStock?.[resource])||0)}))
   .filter(x=>x.r.owner==='player'&&x.available>0)
   .sort((a,b)=>b.available-a.available);
  const allocations=[];
  for(const source of sources){
   if(remaining<=0)break;
   const amount=Math.min(remaining,source.available);
   allocations.push({index:source.index,amount});
   remaining-=amount;
  }
  if(remaining>0)return null;
  plan[resource]=allocations;
 }
 return plan;
}
function constructionBlockReason(building,region=S.regions[S.selected]){
 if(!building)return 'This installation is unavailable.';
 if(!region||region.owner!=='player')return 'You can only build in a sector you control. Capture this sector first.';
 if(S.age<building.age)return 'Requires the '+ageNames[building.age-1]+'. Advance your campaign era first.';
 const slots=Object.values(region.buildings||{}).reduce((sum,count)=>sum+Math.max(0,Number(count)||0),0);
 if(slots>=16)return 'This sector has reached its 16-building limit. Choose another friendly sector.';
 if(empireBuilderCount()<1)return 'You need at least one Engineer assigned anywhere in your empire. Open Overview in a friendly sector and assign an Engineer.';
 const missing=Object.entries(building.cost).filter(([key,amount])=>empireResourceAmount(key)<amount)
  .map(([key,amount])=>(resourceNames[key]||key)+': need '+amount+', have '+fmt(empireResourceAmount(key)));
 return missing.length?'Insufficient empire resources — '+missing.join('; ')+'. Gather more resources or wait for production.':'';
}
function spend(cost){
 const plan=buildResourceSpendPlan(S.regions,cost);
 if(!plan)return false;
 for(const [resource,allocations] of Object.entries(plan)){
  for(const allocation of allocations){
   const stock=S.regions[allocation.index].localStock;
   stock[resource]-=allocation.amount;
  }
 }
 syncEmpireResources();
 return true;
}
function costText(cost){return Object.entries(cost).map(([k,v])=>resourceIcons[k]+' '+v).join(' · ');}
function ensureUnitMix(r){
 r.unitMix=r.unitMix||{militia:Math.max(0,r.garrison||0),spearmen:0,archers:0,knights:0};
 for(const u of militaryUnits)r.unitMix[u.id]=Math.max(0,Math.floor(Number(r.unitMix[u.id])||0));
 let total=totalAssigned(r.unitMix),garrison=Math.max(0,r.garrison||0);
 if(total<garrison)r.unitMix.militia+=garrison-total;
 if(total>garrison){let excess=total-garrison;for(const id of ['militia','spearmen','archers','knights']){const take=Math.min(excess,r.unitMix[id]);r.unitMix[id]-=take;excess-=take;if(!excess)break;}}
 return r.unitMix;
}
function copyUnitMix(r){
 const mix=ensureUnitMix(r);return Object.fromEntries(militaryUnits.map(u=>[u.id,mix[u.id]||0]));
}
function removeUnitCount(mix,count){
 // Militia take the heaviest losses first; trained marines are preserved where possible.
 for(const id of ['militia','archers','spearmen','knights']){
  const take=Math.min(count,mix[id]||0);mix[id]=(mix[id]||0)-take;count-=take;if(!count)break;
 }
 return mix;
}
function addUnitMix(a,b){
 for(const u of militaryUnits)a[u.id]=(a[u.id]||0)+(b[u.id]||0);
 return a;
}
function unitMixLines(label,mix){
 const lines=militaryUnits.filter(u=>(mix[u.id]||0)>0).map(u=>'  '+u.name+': '+(mix[u.id]||0));
 return label+' ('+totalAssigned(mix)+')\\n'+(lines.length?lines.join('\\n'):'  None');
}
function unitMixDifference(before,after){
 const losses={};for(const u of militaryUnits)losses[u.id]=Math.max(0,(before[u.id]||0)-(after[u.id]||0));return losses;
}
function setUnitMix(r,mix){
 r.unitMix=Object.fromEntries(militaryUnits.map(u=>[u.id,Math.max(0,Math.floor(mix[u.id]||0))]));
 r.garrison=totalAssigned(r.unitMix);
 return r.unitMix;
}
function unitAttackBonus(r){const mix=ensureUnitMix(r);return militaryUnits.reduce((n,u)=>n+(mix[u.id]||0)*u.bonus,0);}
function trainMilitaryUnit(id){
 const unit=militaryUnits.find(u=>u.id===id),r=S.regions[S.selected];if(!unit||r.owner!=='player')return;
 if(S.age<unit.age){toast('You need '+ageNames[unit.age-1]+' technology first.');return;}
 if(!(r.buildings?.barracks>0)){toast('Build a barracks in this sector first.');return;}
 const mix=ensureUnitMix(r);if(mix.militia<1){toast('You need an available planetary marine to train.');return;}
 if(!spend(unit.cost)){toast('Not enough resources to train '+unit.name+'.');return;}
 mix.militia--;mix[id]++;syncRegionVisual(S.selected);logEvent(unit.icon+' A marine in '+r.name+' has trained as '+unit.name+'.','good');toast(unit.name+' trained.');renderAll();saveGame(false);
}
function getRegionDefence(r,owner){const age=owner==='enemy'?factionState(r).age:S.age;const trait=owner==='enemy'&&factionState(r).trait==='fortification'?1.12:1;return ((r.garrison||0)*(age+1.25)+(r.defence||0)+(r.buildings?.tower||0)*3+(r.buildings?.barracks||0)*1.5+(r.buildings?.fortress||0)*7)*trait;}
function attackPower(troops,owner,region){const age=owner==='enemy'?factionState(region).age:S.age;let power=troops*(1.35+age*.82);if(region)power+=unitAttackBonus(region);if(region?.buildings?.barracks)power+=region.buildings.barracks*3;if(region?.buildings?.armoury)power+=region.buildings.armoury*5;if(owner==='player'&&S.tech.includes('tactics'))power*=1.16;if(owner==='enemy'){const trait=factionState(region).trait;if(trait==='industry')power*=1.12;else power*=1.04;}return power;}
function regionWorldPoint(index){return new THREE.Vector3(((index%4)-1.5)*25.6,1.48,(Math.floor(index/4)-1.5)*25.6);}
function makeBattleSoldier(parent,x,z,colour,index=0,type='militia'){
 const unit=new THREE.Group(),armour=mat('marineArmour'+colour,0x9baec4),trim=mat('marineTrim'+colour,0x293750),visor=mat('marineVisor'+colour,0x73dff4,.24),weapon=mat('marineWeapon'+colour,0x6e88a9);
 const heavy=type==='knights'||type==='spearmen',drone=type==='archers';
 mesh(unit,new THREE.CylinderGeometry(heavy?.16:.12,heavy?.18:.14,heavy?.43:.38,8),heavy?armour:mat('marineFaction'+colour,colour),0,.25,0);
 mesh(unit,new THREE.SphereGeometry(.13,10,8),armour,0,.53,0);
 mesh(unit,new THREE.SphereGeometry(.085,10,8),visor,0,.54,.07);
 box(unit,0,.28,.105,.17,.1,.08,trim);
 if(drone){
  const pack=box(unit,0,.32,-.16,.3,.32,.18,weapon);
  for(const side of [-1,1]){const pod=mesh(unit,new THREE.SphereGeometry(.09,8,6),visor,side*.19,.35,-.18);pod.scale.set(1,.55,1);}
  const rifle=box(unit,.17,.35,.12,.1,.1,.55,weapon);rifle.rotation.x=-.1;
 }else if(type==='knights'){
  // Advanced marine in a compact powered assault exosuit.
  for(const side of [-1,1]){box(unit,side*.2,.29,0,.13,.44,.16,armour);mesh(unit,new THREE.SphereGeometry(.09,8,6),visor,side*.2,.34,.09);}
  box(unit,.17,.31,.12,.12,.12,.56,weapon);
  mesh(unit,new THREE.TorusGeometry(.18,.035,6,12),visor,0,.1,-.08);
 }else{
  const rifle=box(unit,.16,.35,.12,.1,.1,.52,weapon);rifle.rotation.x=-.12;
  if(type==='spearmen'){for(const side of [-1,1])box(unit,side*.18,.22,0,.13,.42,.15,armour);}
 }
 const legL=mesh(unit,new THREE.CylinderGeometry(.045,.055,.2,7),trim,-.065,.09,0),legR=mesh(unit,new THREE.CylinderGeometry(.045,.055,.2,7),trim,.065,.09,0);
 const healthBack=mesh(unit,new THREE.PlaneGeometry(.34,.055),mat('healthBack',0x18243a),0,1.02,0);
 const healthFill=mesh(unit,new THREE.PlaneGeometry(.30,.032),mat('healthFill',0x69d6a7),0,1.02,.008);
 unit.position.set(x,0,z);unit.scale.setScalar(heavy?1.16:1.08);parent.add(unit);
 return {unit,legL,legR,healthBack,healthFill,phase:index*.9,type,baseX:x,baseZ:z,casualty:false};
}
function battleFormation(region,limit=12){
 const source=copyUnitMix(region),types=[];
 for(const id of ['knights','spearmen','archers','militia'])for(let n=0;n<Math.max(0,Math.floor(source[id]||0))&&types.length<limit;n++)types.push(id);
 return types;
}
function addCombatShips(group,colour,count=2){
 const ships=[];
 for(let n=0;n<count;n++){
  const craft=new THREE.Group(),hull=mat('combatHull'+colour,colour),wing=mat('combatWing'+colour,0x273b5a),engine=mat('combatEngine'+colour,0x75eaff,.25);
  mesh(craft,new THREE.ConeGeometry(.2,.9,7),hull,0,0,-.24).rotation.x=Math.PI/2;
  box(craft,0,0,.08,.3,.11,.62,hull);
  for(const side of [-1,1]){const w=box(craft,side*.34,-.025,.12,.62,.055,.25,wing);w.rotation.y=side*.1;mesh(craft,new THREE.SphereGeometry(.07,8,6),engine,side*.4,-.02,.27);}
  mesh(craft,new THREE.SphereGeometry(.075,8,6),engine,0,.03,-.62);
  craft.position.set((n-(count-1)/2)*.78,2.6+(n%2)*.22,-.9);craft.rotation.y=n*.18;group.add(craft);ships.push({craft,phase:n*.8});
 }
 return ships;
}
function animateBattle(source,target,attacker,complete,attackerLosses=0,defenderLosses=0,attackerTroops=12){
 // Gameplay must still resolve if a browser cannot provide a WebGL scene.
 if(!world){complete();return;}
 const from=regionWorldPoint(source),to=regionWorldPoint(target);
 const attackColour=attacker==='player'?0xd65b63:(S.regions[source].faction==='azure'?0x538dd4:S.regions[source].faction==='gold'?0xe2bd54:0x6eaa78);
 const defendColour=attacker==='player'?(S.regions[target].faction==='azure'?0x538dd4:S.regions[target].faction==='gold'?0xe2bd54:0x6eaa78):0xd65b63;
 const attackGroup=new THREE.Group(),defendGroup=new THREE.Group();world.add(attackGroup,defendGroup);
 const attackers=[],defenders=[],attackTypes=battleFormation(S.regions[source],attackerTroops),defendTypes=battleFormation(S.regions[target],10),projectiles=[];
 // Attackers form a wedge; defenders hold a compact shield line on their ground.
 attackTypes.forEach((type,i)=>{const row=Math.floor(i/4),col=i%4,x=(col-1.5)*.48,z=(row-1)*.52+Math.abs(col-1.5)*.08;attackers.push(makeBattleSoldier(attackGroup,x,z,attackColour,i,type));});
 defendTypes.forEach((type,i)=>{const row=Math.floor(i/5),col=i%5,x=(col-2)*.43,z=(row-.5)*.52;defenders.push(makeBattleSoldier(defendGroup,x,z,defendColour,i,type));});
 const markCasualties=(units,count)=>units.slice(Math.max(0,units.length-count)).forEach((u)=>{u.casualty=true;});
 markCasualties(attackers,Math.min(attackers.length,attackerLosses));
 markCasualties(defenders,Math.min(defenders.length,defenderLosses));
 // Pulse gunners exchange visible energy bolts from behind their marine lines.
 for(const [side,units] of [['attack',attackers],['defend',defenders]]){
  const gunners=units.filter(u=>u.type==='archers');
  gunners.forEach((u,n)=>{for(let shot=0;shot<2;shot++){
   const bolt=new THREE.Group(),core=mesh(bolt,new THREE.CylinderGeometry(.035,.035,.42,6),mat('pulseCore',0x79eaff),0,0,0),flare=mesh(bolt,new THREE.SphereGeometry(.085,8,6),mat('pulseFlare',0x9ff6ff),0,.22,0);core.rotation.x=Math.PI/2;flare.scale.set(.8,1.5,.8);
   world.add(bolt);projectiles.push({mesh:bolt,index:projectiles.length,side,phase:(n%3)*.09+shot*.12});
  }});
 }
 const attackShips=addCombatShips(attackGroup,attackColour,Math.min(3,Math.max(1,Math.ceil(attackerTroops/4)))),defendShips=addCombatShips(defendGroup,defendColour,Math.min(3,Math.max(1,Math.ceil((S.regions[target].garrison||1)/4))));
 attackGroup.position.copy(from);defendGroup.position.copy(to);
 const battle={attackGroup,defendGroup,attackers,defenders,attackShips,defendShips,projectiles,from,to,elapsed:0,duration:6.4,complete,finished:false};
 battleVisuals.push(battle);
 // Keep battle resolution independent of requestAnimationFrame. A suspended or
 // lost graphics context must never leave the campaign permanently battle-locked.
 setTimeout(()=>completeBattleVisual(battle),7000);
}
function completeBattleVisual(battle){
 if(!battle||battle.finished)return;
 battle.finished=true;
 if(world){world.remove(battle.attackGroup);world.remove(battle.defendGroup);for(const p of battle.projectiles)world.remove(p.mesh);}
 const index=battleVisuals.indexOf(battle);if(index>=0)battleVisuals.splice(index,1);
 battle.complete();
}
function updateBattleVisuals(dt){
 for(let i=battleVisuals.length-1;i>=0;i--){
  const b=battleVisuals[i];b.elapsed+=dt;const t=clamp(b.elapsed/b.duration,0,1);
  const approach=clamp(t*1.35,0,1);
  b.attackGroup.position.lerpVectors(b.from,b.to,approach*.58);
  b.attackGroup.position.y=1.48+Math.sin(t*22)*.045;
  b.defendGroup.position.y=1.48+Math.sin(t*17+1)*.025;
  b.attackGroup.rotation.y=Math.sin(t*18)*.12;
  for(const [side,ships] of [['attack',b.attackShips],['defend',b.defendShips]])for(const ship of ships){ship.craft.position.y=2.65+Math.sin(b.elapsed*2.8+ship.phase)*.16;ship.craft.rotation.z=Math.sin(b.elapsed*2+ship.phase)*.06;if(side==='attack'&&t>.2&&t<.75)ship.craft.position.z=-.9-Math.sin((t-.2)/.55*Math.PI)*.5;}
  for(const [side,units] of [['attack',b.attackers],['defend',b.defenders]]){
   for(const soldier of units){
    const stride=Math.sin(b.elapsed*8+soldier.phase);
    const engaged=t>.38&&t<.86;
    soldier.legL.rotation.x=stride*(side==='attack'?.55:.18);
    soldier.legR.rotation.x=-stride*(side==='attack'?.55:.18);
    soldier.unit.position.y=soldier.casualty&&t>.56?-.32*clamp((t-.56)*5,0,1):Math.abs(stride)*.025;
    soldier.unit.rotation.x=soldier.casualty&&t>.56?1.15*clamp((t-.56)*5,0,1):0;
    soldier.unit.visible=!(soldier.casualty&&t>.94);
    const health=soldier.casualty?0:1;
    soldier.healthFill.scale.x=Math.max(.001,health);
    soldier.healthFill.position.x=-.15+(health*.15);
    soldier.healthFill.visible=!soldier.casualty;
    if(soldier.type==='knight'&&t>.42&&t<.78&&side==='attack')soldier.unit.position.z=soldier.baseZ-Math.sin((t-.42)/.36*Math.PI)*.38;
    else if(!soldier.casualty)soldier.unit.position.z=soldier.baseZ;
    if(engaged&&!soldier.casualty&&soldier.type!=='archers')soldier.unit.rotation.z=Math.sin(b.elapsed*15+soldier.phase)*.12;
   }
  }
  for(const p of b.projectiles){
   const flight=clamp((t-p.phase-(p.side==='attack'?.18:.42))/.34,0,1);
   p.mesh.visible=flight>0&&flight<1;
   if(p.mesh.visible){
    const startGroup=p.side==='attack'?b.attackGroup:b.defendGroup;
    const endGroup=p.side==='attack'?b.defendGroup:b.attackGroup;
    const start=startGroup.position.clone().add(new THREE.Vector3((p.index%4-1.5)*.25,3.1,-.65));
    const finish=endGroup.position.clone().add(new THREE.Vector3((p.index%4-1.5)*.2,2.35,.25));
    p.mesh.position.lerpVectors(start,finish,flight);p.mesh.position.y+=Math.sin(flight*Math.PI)*.65;
    p.mesh.rotation.z=-Math.atan2(finish.y-start.y,Math.hypot(finish.x-start.x,finish.z-start.z));
   }
  }
  if(t>=1)completeBattleVisual(b);
 }
}
function startCombat(source,target,attacker){
 if(battleInProgress)return false;
 const from=S.regions[source],to=S.regions[target],isPlayer=attacker==='player',attackerFaction=isPlayer?'player':(from.faction||'iron'),troops=Math.max(0,(from.garrison||0)-1);
 if(troops<2)return false;battleInProgress=true;renderAllTop();
 const defender=to.owner,attack=attackPower(troops,attacker,from)+(Math.random()*3.5),defence=getRegionDefence(to,defender)+(Math.random()*2.5),win=attack>=defence;
 const attackerLosses=win?clamp(Math.floor(troops*(.16+(defence/(attack+defence))*.32)),1,Math.max(1,troops-1)):clamp(Math.ceil(troops*(.36+(defence/(attack+defence))*.28)),1,troops);
 const defenderLosses=win?(to.garrison||0):Math.min(to.garrison||0,Math.max(0,Math.floor(troops*.45)));
 const originalAttackMix=copyUnitMix(from),reserveMix=removeUnitCount({...originalAttackMix},troops);
 const sentMix={...originalAttackMix};removeUnitCount(sentMix,1);
 const survivingAttackMix=removeUnitCount({...sentMix},attackerLosses);
 const attackerCasualties=unitMixDifference(sentMix,survivingAttackMix);
 const defenderMix=copyUnitMix(to);
 const survivingDefenderMix=removeUnitCount({...defenderMix},defenderLosses);
 const defenderCasualties=unitMixDifference(defenderMix,survivingDefenderMix);
 toast('⚔️ Armies are marching to '+to.name+'!');
 animateBattle(source,target,attacker,()=>{
  if(isPlayer){from.localJobs=from.localJobs||{};const committedAway=win?troops:attackerLosses;from.localJobs.marines=Math.max(0,(from.localJobs.marines||0)-committedAway);from.localPopulation=Math.max(0,(from.localPopulation||0)-committedAway);if(defender==='enemy'){const f=factionState(to);f.army=Math.max(0,f.army-defenderLosses);to.localJobs=to.localJobs||{};to.localJobs.marines=Math.max(0,(to.localJobs.marines||0)-defenderLosses);to.localPopulation=Math.max(0,(to.localPopulation||0)-defenderLosses);if(win)to.localJobs.marines=0;}}
  else{const f=factionState(from);f.army=Math.max(0,f.army-attackerLosses);if(defender==='player'){to.localJobs=to.localJobs||{};to.localJobs.marines=Math.max(0,(to.localJobs.marines||0)-defenderLosses);to.localPopulation=Math.max(0,(to.localPopulation||0)-defenderLosses);}}
  if(win){
   // Civilian residents transfer with the territory. Keep the rival's aggregate
   // population ledger aligned so food upkeep reflects captured settlements.
   if(defender==='player'&&!isPlayer){const f=factionState(from);f.population=clamp((Number(f.population)||0)+(to.localPopulation||0),0,9999);}
   else if(defender==='enemy'&&isPlayer){const f=factionState(to);f.population=clamp((Number(f.population)||0)-(to.localPopulation||0),0,9999);}
   setUnitMix(from,reserveMix);
   setUnitMix(to,survivingAttackMix);
   to.owner=attacker;to.faction=isPlayer?'player':attackerFaction;to.defence=attacker==='player'?0:1;
   if(isPlayer){const survivors=totalAssigned(survivingAttackMix);to.localJobs=to.localJobs||{farmers:0,woodcutters:0,miners:0,researchers:0,builders:0,marines:0};to.localJobs.marines=(to.localJobs.marines||0)+survivors;to.localPopulation=(to.localPopulation||0)+survivors;to.localHousing=Math.max(6,to.localHousing||0,to.localPopulation);}
   syncEmpireResources();syncWorkforceTotals();
   if(isPlayer){logEvent('⚔️ Your army captured '+to.name+' from '+factionName({faction:attackerFaction})+'. '+attackerLosses+' attackers fell; '+defenderLosses+' defenders were lost.','good');toast(to.name+' captured!');}
   else{logEvent('🔥 '+factionState(from).name+' captured '+to.name+'. '+attackerLosses+' attackers fell.','enemy');toast(to.name+' has fallen to '+factionState(from).name+'!');}
  }else{
   setUnitMix(from,addUnitMix(reserveMix,survivingAttackMix));
   setUnitMix(to,removeUnitCount(defenderMix,defenderLosses));
   if(isPlayer){logEvent('⚔️ Your assault on '+to.name+' was repelled. You lost '+attackerLosses+' marines; '+defenderLosses+' defenders fell.','enemy');toast('Attack repelled — regroup and strengthen your army.');}
   else{logEvent('🛡️ Your defenders repelled '+factionState(from).name+'. '+defenderLosses+' defenders fell.','good');toast('Enemy attack repelled!');}
  }
  battleInProgress=false;syncWorkforceTotals();syncRegionVisual(source);syncRegionVisual(target);checkCampaignEnd();renderAll();saveGame(false);
  const report=[
   (win?'VICTORY':'DEFEAT')+' · '+S.regions[target].name,
   '',
   'ATTACKING FORCE',
   unitMixLines('Committed',sentMix),
   unitMixLines('Lost',attackerCasualties),
   unitMixLines('Survivors',survivingAttackMix),
   '',
   'DEFENDING FORCE',
   unitMixLines('Initial',defenderMix),
   unitMixLines('Lost',defenderCasualties),
   unitMixLines('Survivors',win?{}:survivingDefenderMix),
   '',
   win?'Territory captured. Surviving attackers now garrison the sector.':'Attack repelled. Surviving attackers have returned home.'
  ].join('\\n');
  showChronicle('Battle report',report);
 },attackerLosses,defenderLosses,troops);
 return true;
}
function claimRegion(index,owner='player'){
  const r=S.regions[index],source=transferSource(index,owner);if(!r||source<0)return false;
  if(owner==='player'&&!spend({food:22,wood:8}))return false;
  if(owner!=='player'&&S.enemy.army<2)return false;
  const sourceRegion=S.regions[source];
  if(owner==='player'){
   const original=copyUnitMix(sourceRegion),remaining=removeUnitCount({...original},1);
   const moved=Object.fromEntries(militaryUnits.map(u=>[u.id,Math.max(0,(original[u.id]||0)-(remaining[u.id]||0))]));
   setUnitMix(sourceRegion,remaining);sourceRegion.localJobs.marines=Math.max(0,(sourceRegion.localJobs?.marines||0)-1);sourceRegion.localPopulation=Math.max(0,(sourceRegion.localPopulation||0)-1);
   r.localJobs=r.localJobs||{farmers:0,woodcutters:0,miners:0,researchers:0,builders:0,marines:0};
   r.localJobs.marines=(r.localJobs.marines||0)+1;r.localPopulation=(r.localPopulation||0)+1;r.localHousing=Math.max(6,r.localHousing||0,r.localPopulation);
   r.unitMix=addUnitMix(copyUnitMix(r),moved);setUnitMix(r,r.unitMix);
  }else{sourceRegion.garrison=Math.max(1,sourceRegion.garrison-1);ensureUnitMix(sourceRegion);r.garrison=1;r.unitMix={militia:1,spearmen:0,archers:0,knights:0};ensureUnitMix(r);}
  r.owner=owner;r.faction=owner==='player'?'player':(r.faction||'iron');r.defence=0;r.buildings=r.buildings||{};
  syncEmpireResources();syncWorkforceTotals();
  if(owner==='player'){logEvent('🏳️ You established an outpost in '+r.name+'.','good');toast(r.name+' is now yours.');}
  else{logEvent('🚩 Iron Citadel occupied '+r.name+'.','enemy');}
  syncRegionVisual(source);syncRegionVisual(index);renderAll();saveGame(false);return true;
}
function reinforceRegion(index){
 const target=S.regions[index],source=findAdjacentOwner(index,'player').map(i=>({i,g:S.regions[i].garrison})).filter(x=>x.g>1).sort((a,b)=>b.g-a.g)[0];
 if(!target||target.owner!=='player'||!source){toast('No spare neighbouring marines available.');return;}
 const from=S.regions[source.i],amount=from.garrison-1,original=copyUnitMix(from),remaining=removeUnitCount({...original},amount);
 const moved=Object.fromEntries(militaryUnits.map(u=>[u.id,Math.max(0,(original[u.id]||0)-(remaining[u.id]||0))]));
 const targetMix=addUnitMix(copyUnitMix(target),moved);
 setUnitMix(from,remaining);setUnitMix(target,targetMix);
 from.localJobs.marines=Math.max(0,(from.localJobs?.marines||0)-amount);from.localPopulation=Math.max(0,(from.localPopulation||0)-amount);
 target.localJobs=target.localJobs||{farmers:0,woodcutters:0,miners:0,researchers:0,builders:0,marines:0};
 target.localJobs.marines=(target.localJobs.marines||0)+amount;target.localPopulation=(target.localPopulation||0)+amount;target.localHousing=Math.max(6,target.localHousing||0,target.localPopulation);
 syncWorkforceTotals();syncRegionVisual(source.i);syncRegionVisual(index);logEvent('🛡️ '+amount+' marines reinforced '+target.name+'.','good');toast(target.name+' reinforced.');renderAll();saveGame(false);
}
function renderSectorMap(){
 const grid=$('sector-map-grid');if(!grid||!S?.regions)return;
 const resourceGlyph={food:'✚',wood:'⚒',stone:'◆',iron:'⬟',knowledge:'✧'};
 grid.innerHTML=S.regions.map((r,i)=>{
  const ownerClass=r.owner==='player'?'player':r.owner==='neutral'?'neutral':(r.faction||'iron');
  const glyph=resourceGlyph[r.resource]||'·';
  return '<button type="button" class="map-sector '+ownerClass+' resource-'+(r.resource||'unknown')+(i===S.selected?' selected':'')+'" data-sector="'+i+'" title="'+r.name+' · '+(r.type||'Sector')+' · '+(r.resource||'unmapped')+'" aria-label="'+(i+1)+': '+r.name+'; '+sectorOwnerName(r.owner,r)+'; '+(r.resource||'unknown')+' deposits; '+(r.garrison||0)+' marines"><span class="map-number">'+String(i+1).padStart(2,'0')+'</span><span class="map-resource" aria-hidden="true">'+glyph+'</span><span class="map-troops">'+((r.garrison||0)>0?'🚀 ':'')+(r.garrison||0)+'</span>'+(S.orbitalFleet?.sector===i?'<span class="map-fleet" title="Independent orbital fleet">✦</span>':'')+'</button>';
 }).join('');
 grid.querySelectorAll('[data-sector]').forEach(b=>b.addEventListener('click',()=>selectRegion(Number(b.dataset.sector))));
 const count=$('map-sector-count');if(count)count.textContent=S.regions.length+' SECTORS';
}
function selectRegion(i){if(!Number.isInteger(i)||i<0||i>=16)return;S.selected=i;renderSectorMap();if(window.matchMedia('(max-width:700px)').matches){$('right-panel').classList.add('mobile-open');$('left-panel').classList.remove('mobile-open');}S.regions.forEach((r,j)=>{const g=regionGroups[j];if(g){const ring=g.children.find(c=>c.name==='sector-selection');if(ring)ring.visible=j===i;}});renderSector();renderBottom();renderAllTop();}
function renderAllTop(){renderSectorMap();syncOrbitalFleetVisual();const subtitle=document.querySelector('.brand-sub');if(subtitle)subtitle.textContent='EPOCH '+S.epoch+' · '+(epochNames[S.epoch-1]||epochNames[0]).toUpperCase()+' · PLANET '+(S.islandIndex+1)+' / '+TOTAL_ISLANDS;Object.entries(S.resources).forEach(([k,v])=>{const el=$('res-'+k);if(el)el.textContent=fmt(v);});$('res-people').textContent=fmt(S.population);$('res-army').textContent=fmt(S.jobs.marines);$('pause-btn').textContent=S.paused?'▶':'Ⅱ';document.querySelectorAll('[data-speed]').forEach(b=>{b.classList.toggle('active',Number(b.dataset.speed)===S.speed);b.disabled=!!S.pendingPlanetSelection||battleInProgress;});$('next-year').disabled=!!S.pendingPlanetSelection||battleInProgress;document.querySelectorAll('#left-content button,#sector-content button,#sector-map-grid button,#context-action,#save-btn,#menu-btn,#menu-save,#export-save,#import-save,#menu-new').forEach(b=>{if(battleInProgress){b.dataset.battleLocked='true';b.setAttribute('aria-disabled','true');}else if(b.dataset.battleLocked==='true'){delete b.dataset.battleLocked;if(b.dataset.actionFeedbackManaged==='true')b.setAttribute('aria-disabled','true');else b.removeAttribute('aria-disabled');}});syncDisabledActionFeedback();}
function renderBottom(){const r=S.regions[S.selected];const el=$('context-action');if(!el)return;el.removeAttribute('aria-disabled');delete el.dataset.actionFeedbackManaged;delete el.dataset.battleLocked;if(r.owner==='neutral'){el.textContent='Claim sector';el.disabled=transferSource(S.selected,'player')<0||!canAfford({food:22,wood:8});}else if(r.owner==='enemy'){const src=attackSource(S.selected,'player');el.textContent='Attack with '+(src<0?0:S.regions[src].garrison-1)+' marines';el.disabled=src<0;}else{el.textContent='Develop this sector';el.disabled=false;}syncDisabledActionFeedback();if(battleInProgress){el.dataset.battleLocked='true';el.setAttribute('aria-disabled','true');}}
function renderSector(){
  const r=S.regions[S.selected];if(!r)return;$('sector-title').textContent=r.name;
  const owner=r.owner,adj=findAdjacentOwner(S.selected,'player'),src=transferSource(S.selected,'player'),resource=r.resource;const support=adj.map(i=>({i,g:S.regions[i].garrison})).filter(x=>x.g>1).sort((a,b)=>b.g-a.g)[0];
  let action='';
  if(owner==='neutral')action='<div class="divider"></div><div class="section-label">Expansion</div><p class="tiny">Claiming requires a neighbouring friendly sector with at least two marines on garrison duty.</p><button class="primary" id="sector-claim" '+(src<0||!canAfford({food:22,wood:8})?'disabled':'')+'>Claim territory · 🧪 22 · ⚙️ 8</button>';
  else if(owner==='enemy'){
    const attackSrc=attackSource(S.selected,'player');
    const marines=attackSrc<0?0:Math.max(0,S.regions[attackSrc].garrison-1);
    const attackRating=attackSrc<0?0:Math.round(attackPower(marines,'player',S.regions[attackSrc]));
    const defenceRating=Math.ceil(getRegionDefence(r,'enemy'));
    const margin=attackRating-defenceRating;
    const outlook=attackSrc<0?'Out of reach':margin>=8?'Favourable':margin>=-8?'Even fight':'Unfavourable';
    const outlookClass=margin>=8?'good':margin>=-8?'':'enemy';
    action='<div class="divider"></div><div class="section-label">Battle forecast</div>'+
      (attackSrc<0?'<p class="tiny">You need at least three marines in a neighbouring friendly sector to launch an assault. Capture or reinforce a neighbouring region first.</p>':
      '<div class="metric"><span>Launching from</span><strong>'+S.regions[attackSrc].name+'</strong></div>'+
      '<div class="metric"><span>Marines committed</span><strong>🛡️ '+marines+'</strong></div>'+
      '<div class="metric"><span>Estimated attack strength</span><strong>'+attackRating+'</strong></div>'+
      '<div class="metric"><span>Estimated enemy defence</span><strong>'+defenceRating+'</strong></div>'+
      '<div class="metric"><span>Assessment</span><strong class="'+outlookClass+'">'+outlook+'</strong></div>'+
      '<p class="tiny">Forecasts compare current strength before battle. Random battle variation and casualties mean even a favourable attack is not guaranteed.</p>')+
      '<button class="primary" id="sector-attack" '+(attackSrc<0?'disabled':'')+'>⚔️ Attack this sector</button>';
  }
  else {const destinations=adj.filter(i=>S.regions[i].owner==='player'),spare=Math.max(0,r.garrison-1),shipyard=!!(r.buildings?.shipyard>0||destinations.some(i=>S.regions[i].buildings?.shipyard>0));
   const fleetControls=destinations.length?'<div class="section-label">Orbital fleet redeployment</div><p class="tiny">'+(!shipyard?'Build an orbital shipyard here or in a neighbouring friendly sector to launch transport craft.':spare<1?'This garrison must retain at least one marine; recruit more before redeploying.':'Select a neighbouring friendly sector. All spare marines will transfer, leaving one behind.')+'</p>'+destinations.map(i=>'<button class="secondary fleet-dispatch" data-fleet-target="'+i+'" '+(!shipyard||spare<1?'disabled':'')+'>'+(shipyard&&spare>0?'🚀 Dispatch '+spare:'🔒 '+(!shipyard?'Shipyard required':'No spare marines'))+' · '+S.regions[i].name+'</button>').join(''):'<p class="tiny">No adjacent friendly sectors available for fleet redeployment.</p>';
   action='<div class="divider"></div><div class="section-label">Sector garrison</div><div class="metric"><span>Defenders stationed</span><strong>'+r.garrison+'</strong></div><div class="metric"><span>Defence rating</span><strong>'+Math.ceil(getRegionDefence(r,'player'))+'</strong></div>'+(support?'<button class="secondary" id="sector-reinforce">Reinforce from '+S.regions[support.i].name+' · '+(support.g-1)+' marines</button>':'')+'<p class="tiny">Move spare marines from a neighbouring sector to strengthen this position or prepare an assault.</p><button class="secondary" id="sector-build">Open building menu</button>'+fleetControls;
  }
  const b=r.buildings||{};const buildingsText=Object.entries(b).filter(x=>x[1]>0).map(([k,v])=>({farm:'Hydroponics dome',house:'Habitat module',tower:'Defence platform',barracks:'Marine barracks',shipyard:'Orbital shipyard',armoury:'Armoury & fabrication',fortress:'Orbital command bastion',sawmill:'Alloy foundry',quarry:'Mineral extractor',mine:'Rare-metal mine'}[k]+' ×'+v)).join(', ')||'No structures yet';
  $('sector-content').innerHTML='<div class="sector-crest">'+(owner==='player'?'🔴':r.faction==='azure'?'🔵':r.faction==='gold'?'🟡':owner==='enemy'?'🟢':'⚪')+'</div><span class="tag '+(owner==='player'?'good':owner==='enemy'?'enemy':'')+'">'+sectorOwnerName(owner,r)+'</span><p class="tiny" style="margin:12px 0">'+r.desc+'</p><div class="section-label">Sector details</div><div class="metric"><span>Terrain</span><strong>'+r.type+'</strong></div><div class="metric"><span>Local resource</span><strong>'+resourceIcons[resource]+' '+resourceNames[resource]+'</strong></div><div class="metric"><span>Territory yield</span><strong>+'+(resource==='iron'?1:2)+' / cycle</strong></div><div class="metric"><span>Garrison</span><strong>'+r.garrison+'</strong></div><div class="section-label">Local stockpile</div>'+['food','wood','stone','iron','knowledge'].map(k=>'<div class="metric"><span>'+resourceIcons[k]+' '+resourceNames[k]+'</span><strong>'+fmt(r.localStock?.[k]||0)+'</strong></div>').join('')+'<p class="tiny">Stores belong to individual sectors. Empire totals combine your stockpiles; capturing a sector also means losing its stores.</p><div class="metric"><span>Structures</span><strong style="max-width:135px;text-align:right">'+buildingsText+'</strong></div>'+action;
  const claim=$('sector-claim');if(claim)claim.addEventListener('click',()=>{if(claimRegion(S.selected))saveGame(false);else toast('Cannot claim — check resources and neighbouring marines.');});
  const attack=$('sector-attack');if(attack)attack.addEventListener('click',()=>{const source=attackSource(S.selected,'player');if(source>=0)startCombat(source,S.selected,'player');});
  document.querySelectorAll('[data-fleet-target]').forEach(button=>button.addEventListener('click',()=>dispatchFleet(S.selected,Number(button.dataset.fleetTarget))));
  const reinforce=$('sector-reinforce');if(reinforce)reinforce.addEventListener('click',()=>reinforceRegion(S.selected));const build=$('sector-build');if(build)build.addEventListener('click',()=>setTab('build'));
}
let buildFilter='all',researchFilter='current';
function setTab(tab){S.tab=tab;document.querySelectorAll('.tab').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));renderLeft();const panel=$('left-content');if(panel)panel.scrollTop=0;}
function jobRow(role){const r=S.regions[S.selected],jobs=r.localJobs||{},current=jobs[role.id]||0,assigned=totalAssigned(jobs),canPlus=assigned<(r.localPopulation||0);return '<div class="metric"><span>'+role.icon+' '+role.name+'</span><strong>'+current+'</strong></div><div style="display:flex;gap:5px;margin:-3px 0 8px"><button class="secondary" data-job="'+role.id+'" data-delta="-1" '+(current<=0?'disabled':'')+'>−</button><button class="secondary" data-job="'+role.id+'" data-delta="1" '+(!canPlus?'disabled':'')+'>+</button><span class="tiny" style="align-self:center">'+role.desc+'</span></div>';}
function renderOverview(){
 const r=S.regions[S.selected],localJobs=r.localJobs||{},assigned=totalAssigned(localJobs),idle=Math.max(0,(r.localPopulation||0)-assigned);
 const movePeople=r.owner==='player'&&S.selected!==0&&S.regions[0].owner==='player'&&((S.regions[0].localPopulation||0)-totalAssigned(S.regions[0].localJobs||{}))>=3;
 return '<div class="section-label">Your command</div><div class="metric"><span>Current planet</span><strong>'+S.islandName+'</strong></div><div class="metric"><span>Current era</span><strong>'+ageNames[S.age-1]+'</strong></div><div class="metric"><span>Sectors held</span><strong>'+ownedCount('player')+' / 16 sectors</strong></div><div class="metric"><span>Crew across system</span><strong>'+S.population+' / '+S.housing+'</strong></div><div class="section-label">Selected sector · '+r.name+'</div><div class="metric"><span>Local population</span><strong>'+(r.localPopulation||0)+' / '+(r.localHousing||0)+'</strong></div><div class="meter"><i style="width:'+clamp((r.localPopulation||0)/Math.max(1,r.localHousing||0)*100,0,100)+'%"></i></div><div class="metric"><span>Unassigned here</span><strong>'+idle+'</strong></div>'+(movePeople?'<button class="secondary" id="settle-sector">Move 3 crew from home sector</button>':'')+'<div class="section-label">Local workforce allocation</div>'+(r.owner==='player'?roles.map(jobRow).join(''):'<p class="tiny">Workforce controls are available in sectors you own.</p>')+'<div class="divider"></div><div class="section-label">Rival factions</div>'+['iron','azure','gold'].map(id=>{const f=S.factions[id],count=ownedCount('enemy',id);return '<div class="metric"><span>'+f.name+' · sectors</span><strong>'+count+'</strong></div><div class="metric"><span>Era / population</span><strong>'+ageNames[f.age-1]+' · '+f.population+'</strong></div><div class="metric"><span>Marines / provisions</span><strong>'+f.army+' / '+fmt(f.food)+'</strong></div>';}).join('')+'<p class="tiny">Each rival gathers resources, advances its own era, reinforces its outposts and expands independently. Their economies and military strength are separate.</p>';
}
function renderBuild(){
 const selected=S.regions[S.selected],owned=selected.owner==='player';
 const economy=buildings.filter(b=>['house','farm','sawmill','quarry','mine'].includes(b.id));
 const orbital=buildings.filter(b=>b.id==='shipyard');
 const military=buildings.filter(b=>!['house','farm','sawmill','quarry','mine','shipyard'].includes(b.id));
 const groups={all:buildings,economy,military,orbital};
 const visible=groups[buildFilter]||buildings;
 const categories=[['all','All',buildings.length],['economy','Economy',economy.length],['military','Defence',military.length],['orbital','Orbital',orbital.length]];
 const filters='<div class="command-subtabs build-filters" role="group" aria-label="Filter construction options">'+categories.map(([id,label,count])=>'<button type="button" class="command-subtab '+(buildFilter===id?'active':'')+'" data-build-filter="'+id+'">'+label+' <span>'+count+'</span></button>').join('')+'</div>';
 const structureCount=Object.values(selected.buildings||{}).reduce((sum,count)=>sum+Math.max(0,Number(count)||0),0);
 const engineers=empireBuilderCount();
 const overview='<div class="construction-readiness"><div class="metric"><span>Engineers across your empire</span><strong>🛠️ '+engineers+'</strong></div><div class="metric"><span>Selected sector capacity</span><strong>'+structureCount+' / 16</strong></div><p class="tiny">'+(engineers?'Your engineers can construct in any friendly sector; resources are pooled across your empire.':'Assign at least one Engineer in Overview to unlock construction.')+'</p></div>';
 const cards=visible.map(b=>{
  const reason=constructionBlockReason(b,selected),blocked=!!reason;
  return '<button class="action-card" data-build="'+b.id+'" '+(blocked?'disabled':'')+(blocked?' title="'+reason.replace(/"/g,'&quot;')+'"':'')+'><span class="art">'+b.icon+'</span><span class="copy"><b>'+b.name+'</b><small>'+b.desc+(reason?'<span class="build-blocker"> · '+reason+'</span>':'<span class="build-ready"> · Ready to build</span>')+'</small></span><span class="cost">'+costText(b.cost)+'</span></button>';
 }).join('');
 return '<div class="section-label">Construction yard · '+selected.name+'</div><p class="tiny">'+(owned?'Sector structures are built locally, using pooled empire stockpiles.':'Capture this sector before constructing here.')+'</p>'+overview+filters+'<div class="action-list">'+cards+'</div>';
}
function renderResearch(){
  const allEpochs=Array.from({length:9},(_,index)=>index+1);
  const visibleEpochs=researchFilter==='all'?allEpochs:[S.epoch];
  const researchMultiplier=S.tech.includes('quantum_logistics')?1.12:1;
  const researchPerCycle=S.regions.filter(r=>r.owner==='player').reduce((sum,r)=>sum+Math.floor(((r.localJobs?.researchers||0)*2+(r.buildings?.library||0)*2)*researchMultiplier),0);
  const currentEpochWorlds=(S.worldsCleared||[]).filter(i=>Math.floor(i/3)+1===S.epoch).length;
  const epochWorldTarget=Math.min(3,Math.max(0,TOTAL_ISLANDS-1-((S.epoch-1)*3)));
  const masonryDone=S.tech.includes('masonry'),orbitalDone=S.tech.includes('bronze');
  const remainingEraCost=(masonryDone?0:22)+(orbitalDone?0:34);
  const eraGuidance=S.age<2
   ?'<div class="construction-readiness"><div class="section-label">Technology era · '+ageNames[S.age-1]+'</div><div class="metric"><span>Next era</span><strong>Settlement Era</strong></div><div class="metric"><span>Research output</span><strong>🧬 +'+researchPerCycle+' / cycle</strong></div><div class="metric"><span>Research still needed</span><strong>'+fmt(Math.max(0,remainingEraCost-(S.resources.knowledge||0)))+'</strong></div><p class="tiny">'+(masonryDone?'Step 1 complete. Research Orbital engineering (34 research data) to enter the Settlement Era.':'Research Modular fabrication (22 data), then Orbital engineering (34 data). These are both available on this planet; you do not need to conquer three worlds first.')+'</p><p class="tiny">'+(researchPerCycle>0?(S.paused?'The simulation is paused. Resume it to generate research data each cycle.':'Scientists generate research data automatically each cycle. Assign more Scientists in Overview to speed this up.'):'No research is being generated. Assign Scientists in Overview, then let the simulation run.')+'</p><button type="button" class="secondary" id="research-manage-scientists">Manage Scientists</button></div>'
   :'';
  const campaignGuidance=S.epoch<9
   ?'<div class="construction-readiness"><div class="section-label">Campaign progression</div><div class="metric"><span>Campaign epoch</span><strong>'+S.epoch+' / 9 · '+epochNames[S.epoch-1]+'</strong></div><div class="metric"><span>Worlds secured in this epoch</span><strong>'+currentEpochWorlds+' / '+epochWorldTarget+'</strong></div><div class="meter"><i style="width:'+Math.min(100,currentEpochWorlds/Math.max(1,epochWorldTarget)*100)+'%"></i></div><p class="tiny">This is separate from your technology era. To unlock Epoch '+(S.epoch+1)+' technologies, secure all '+epochWorldTarget+' worlds in Epoch '+S.epoch+'. Defeat the rival factions on each world, then choose the next destination from the campaign map.</p><button type="button" class="secondary" id="research-campaign-map">Open campaign map</button></div>'
   :'<div class="construction-readiness"><div class="section-label">Campaign progression</div><div class="metric"><span>Campaign epoch</span><strong>9 / 9 · '+epochNames[8]+'</strong></div><div class="metric"><span>Worlds secured in this epoch</span><strong>'+currentEpochWorlds+' / 3</strong></div><p class="tiny">You are in the final technology epoch. Secure the remaining worlds, then conquer the Mother of Battles to complete the campaign.</p><button type="button" class="secondary" id="research-campaign-map">Open campaign map</button></div>';
  const groups=visibleEpochs.map(epoch=>{
   const index=epoch-1,nodes=techs.filter(t=>(t.epoch||1)===epoch);
   if(!nodes.length)return '';
   const status=epoch<S.epoch?'PREVIOUS EPOCH':epoch===S.epoch?'CURRENT EPOCH':'FUTURE EPOCH';
   return '<div class="section-label">Epoch '+epoch+' · '+epochNames[index]+' <span class="tag">'+status+'</span></div>'+nodes.map(t=>{
    const done=S.tech.includes(t.id),ready=t.requires.every(id=>S.tech.includes(id)),locked=S.epoch<(t.epoch||1)||S.age<t.age-1||!ready,afford=S.resources.knowledge>=t.cost;
    return '<div class="tech-item '+(done?'unlocked':locked?'locked':'')+'"><div class="tech-head"><b>'+t.icon+' '+t.name+'</b><span class="tag">'+(done?'Discovered':'Epoch '+(t.epoch||1))+'</span></div><p>'+t.desc+'</p><button class="secondary" data-tech="'+t.id+'" '+(done||locked||!afford?'disabled':'')+'>'+(done?'✓ Researched':locked?'Prerequisites needed':!afford?'Need '+t.cost+' research data':'Research · 🧬 '+t.cost)+'</button></div>';
   }).join('');
  }).join('');
  return '<div class="section-label">Technology discoveries</div><div class="metric"><span>Available research data</span><strong>🧬 '+fmt(S.resources.knowledge)+'</strong></div><div class="command-subtabs" role="group" aria-label="Filter research options"><button type="button" class="command-subtab '+(researchFilter==='current'?'active':'')+'" data-research-filter="current">Current epoch</button><button type="button" class="command-subtab '+(researchFilter==='all'?'active':'')+'" data-research-filter="all">Full technology tree <span>'+techs.length+'</span></button></div><p class="tiny">There are two progression tracks: research advances your technology era; conquering three worlds advances the campaign epoch. Technologies remain with your expedition between planets.</p>'+eraGuidance+campaignGuidance+groups;
 }
function diplomacyAction(id,action){
 const f=S.factions[id];if(!f)return;
 f.relation=clamp(Number(f.relation)||0, -100,100);
 f.tradeTurns=Math.max(0,Number(f.tradeTurns)||0);
 f.pactTurns=Math.max(0,Number(f.pactTurns)||0);
 if(action==='gift'){
  if(!spend({food:15,wood:5})){toast('A diplomatic gift costs 15 food and 5 alloys.');return;}
  const giftBonus=f.trait==='agriculture'?18:f.trait==='industry'?12:15;
  f.relation=clamp(f.relation+giftBonus,-100,100);
  logEvent('🎁 Your gift has improved relations with '+f.name+'.','good');
  toast('Gift sent to '+f.name+'.');
 }else if(action==='trade'){
  if(f.relation<10){toast('Relations must reach +10 before a trade agreement.');return;}
  if(f.tradeTurns>0){toast('A trade agreement is already active.');return;}
  if(!spend({wood:10})){toast('A trade mission costs 10 alloys.');return;}
  f.tradeTurns=5;
  logEvent('🤝 A five-year provisions-for-minerals trade agreement has begun with '+f.name+'.','good');
  toast('Trade agreement signed with '+f.name+'.');
 }else if(action==='pact'){
  if(f.relation<25){toast('Relations must reach +25 before a non-aggression pact.');return;}
  if(f.pactTurns>0){toast('A non-aggression pact is already active.');return;}
  if(!spend({wood:15,stone:10})){toast('A non-aggression pact costs 15 alloys and 10 minerals.');return;}
  f.pactTurns=5;
  logEvent('🕊️ A five-year non-aggression pact has been signed with '+f.name+'.','good');
  toast('Non-aggression pact signed with '+f.name+'.');
 }
 renderAll();saveGame(false);
}
function renderDiplomacy(){
 return '<div class="section-label">Diplomatic relations</div><p class="tiny">Rival factions are independent powers. Gifts improve relations; trade agreements exchange your provisions for their minerals each cycle for five years.</p>'+
 ['iron','azure','gold'].map(id=>{
  const f=S.factions[id],relation=clamp(Number(f.relation)||0,-100,100),trade=Math.max(0,Number(f.tradeTurns)||0),pact=Math.max(0,Number(f.pactTurns)||0);
  const standing=relation>=60?'Friendly':relation>=25?'Warm':relation>=10?'Open to trade':relation<=-40?'Hostile':'Wary';
  const personality=f.trait==='fortification'?'Militaristic · values strong borders':f.trait==='industry'?'Industrial · values resources and trade':'Agrarian · values food and stability';
  const diplomaticEffect=relation>=60?'Will avoid attacking your borders':relation<=-40?'More likely to launch border attacks':'May challenge your frontier';
  return '<div class="tech-item"><div class="tech-head"><b>'+f.name+'</b><span class="tag">'+standing+'</span></div>'+
   '<div class="metric"><span>Relations</span><strong>'+ (relation>0?'+':'')+relation+' / 100</strong></div>'+
   '<div class="meter"><i style="width:'+((relation+100)/2)+'%"></i></div>'+
   '<div class="metric"><span>Trade status</span><strong>'+(trade>0?trade+' years remaining':'No agreement')+'</strong></div>'+
   '<div class="metric"><span>Peace treaty</span><strong>'+(pact>0?pact+' years remaining':'No pact')+'</strong></div>'+ 
   '<div class="metric"><span>Personality</span><strong>'+personality+'</strong></div>'+
   '<p class="tiny">'+diplomaticEffect+'</p>'+
   '<div class="metric"><span>Faction strength</span><strong>'+ageNames[f.age-1]+' · '+f.army+' marines</strong></div>'+
   '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">'+
   '<button class="secondary" data-diplomacy="gift" data-faction="'+id+'">Send gift · 🧪 15 · ⚙️ 5</button>'+
   '<button class="secondary" data-diplomacy="trade" data-faction="'+id+'" '+(relation<10||trade>0?'disabled':'')+'>Offer trade · ⚙️ 10</button>'+
   '<button class="secondary" data-diplomacy="pact" data-faction="'+id+'" '+(relation<25||pact>0?'disabled':'')+'>Non-aggression · ⚙️ 15 · 💎 10</button></div></div>';
 }).join('')+
 '<p class="tiny">Trade terms: each cycle you supply 2 provisions and receive 2 minerals. Agreements end after five years or if either side cannot meet the exchange. Non-aggression pacts require +25 relations and prevent border attacks for five years.</p>';
}
function renderArmy(){
 const owned=S.regions.filter(r=>r.owner==='player'),totalGarrison=owned.reduce((n,r)=>n+r.garrison,0),frontier=owned.filter(r=>findAdjacentOwner(S.regions.indexOf(r),'enemy').length>0).length,selected=S.regions[S.selected],mix=ensureUnitMix(selected);
 const roster=militaryUnits.map(u=>'<div class="metric"><span>'+u.icon+' '+u.name+'</span><strong>'+mix[u.id]+'</strong></div>').join('');
 const recruitCost=S.age>=2?{food:14,wood:3,iron:1}:{food:12,wood:3};
 const recruitDisabled=selected.owner!=='player'||selected.localPopulation<=totalAssigned(selected.localJobs||{})||!canAfford(recruitCost);
 const training=militaryUnits.filter(u=>u.id!=='militia').map(u=>'<button class="action-card" data-train-unit="'+u.id+'" '+(selected.owner!=='player'||S.age<u.age||!(selected.buildings?.barracks>0)||mix.militia<1||!canAfford(u.cost)?'disabled':'')+'><span class="art">'+u.icon+'</span><span class="copy"><b>Train '+u.name+'</b><small>'+u.desc+(S.age<u.age?' · Requires '+ageNames[u.age-1]:!(selected.buildings?.barracks>0)?' · Requires barracks':'')+'</small></span><span class="cost">'+costText(u.cost)+'</span></button>').join('');
 return '<div class="section-label">Planetary defence & marine command</div><div class="metric"><span>Marines across system</span><strong>🧑‍🚀 '+S.jobs.marines+'</strong></div><div class="metric"><span>Total planetary garrison</span><strong>'+totalGarrison+'</strong></div><div class="metric"><span>Frontier sectors</span><strong>'+frontier+'</strong></div><div class="divider"></div><div class="section-label">Forces in '+selected.name+'</div>'+roster+'<div class="section-label">Recruit marines</div><p class="tiny">Recruit a planetary marine from this sector’s unassigned crew.</p><button class="primary" id="recruit-btn" '+(recruitDisabled?'disabled':'')+'>Recruit marine · '+costText(recruitCost)+'</button><div class="section-label">Train specialist units</div><p class="tiny">Specialists replace standard marines one-for-one. A local marine barracks is required.</p><div class="action-list">'+training+'</div><div class="divider"></div><div class="section-label">Battle doctrine</div><div class="metric"><span>Attack modifier</span><strong>×'+(1.35+S.age*.82+(S.tech.includes('tactics')?.35:0)).toFixed(2)+'</strong></div><p class="tiny">Select a neighbouring enemy sector on the planet. An attack launches from the adjacent friendly sector with the strongest garrison. Leave at least one defender behind.</p><p class="tiny">Capturing an enemy region transfers surviving marines into its garrison. Losing a battle costs marines, but also weakens the target.</p>';
}
function renderOrbitalFleet(){
 const owned=S.regions.filter(r=>r.owner==='player'),shipyards=owned.reduce((n,r)=>n+(r.buildings?.shipyard||0),0);
 const selected=S.regions[S.selected],orbital=S.orbitalFleet||{sector:0,ships:{scout:1,frigate:0,carrier:0,destroyer:0},order:null,target:null,travelYears:0,missions:0};
 const shipCount=orbitalFleetCount(orbital),shipStrength=orbitalFleetStrength(orbital),docked=orbital.sector===S.selected;
 const shipyardHere=selected.owner==='player'&&(selected.buildings?.shipyard||0)>0&&docked;
 const shipCards=orbitalShips.map(u=>'<div class="metric"><span>'+u.icon+' '+u.name+'</span><strong>'+(orbital.ships?.[u.id]||0)+'</strong></div>').join('');
 const shipBuild=orbitalShips.map(u=>'<button class="action-card" data-build-ship="'+u.id+'" '+(!shipyardHere||!u.requires.every(id=>S.tech.includes(id))||!canAfford(u.cost)?'disabled':'')+'><span class="art">'+u.icon+'</span><span class="copy"><b>Construct '+u.name+'</b><small>'+(u.requires.length&&!u.requires.every(id=>S.tech.includes(id))?'Requires '+u.requires.map(id=>techs.find(t=>t.id===id)?.name||id).join(', '):'Built at an orbital shipyard · joins the independent fleet')+'</small></span><span class="cost">'+costText(u.cost)+'</span></button>').join('');
 const destinations=S.regions.map((r,i)=>({r,i})).filter(x=>x.i!==orbital.sector);
 const fleetOrders=destinations.map(({r,i})=>r.owner==='enemy'
  ?'<button class="secondary fleet-dispatch" data-fleet-bombard="'+i+'" '+(shipStrength<orbitalDefenceRating(r)*.75||orbital.order?'disabled':'')+'>⚔️ Bombard '+r.name+'</button>'
  :r.owner==='player'
   ?'<button class="secondary fleet-dispatch" data-fleet-move="'+i+'" '+(orbital.order?'disabled':'')+'>🚀 Move to '+r.name+'</button>'
   :'').join('');
 const orderLabel=orbital.order==='bombard'?'Bombardment en route':orbital.order==='move'?'Transferring between sectors':'On station';
 return '<div class="section-label">Independent orbital fleet</div><div class="metric"><span>Fleet station</span><strong>'+S.regions[orbital.sector].name+'</strong></div><div class="metric"><span>Vessels / strike rating</span><strong>🚀 '+shipCount+' / '+shipStrength+'</strong></div><div class="metric"><span>Orbital shipyards</span><strong>'+shipyards+'</strong></div><div class="metric"><span>Current orders</span><strong>'+orderLabel+(orbital.travelYears?' · '+orbital.travelYears+' cycle':'')+'</strong></div>'+shipCards+'<p class="tiny">The orbital fleet is independent from planetary garrisons. Move to a friendly sector or bombard rival-held sectors. Orbital fire weakens defences but cannot capture territory — marines must still secure it.</p><div class="section-label">Ship construction</div>'+(shipyardHere?'<div class="action-list">'+shipBuild+'</div>':'<p class="tiny">'+(selected.owner!=='player'?'Select a friendly sector with an orbital shipyard.':!docked?'Move the fleet to this sector before constructing ships.':'Build an orbital shipyard here to construct vessels.')+'</p>')+'<div class="section-label">Fleet orders</div>'+(!shipCount?'<p class="tiny">No operational vessels remain. The empty fleet can still be towed to a friendly shipyard for reconstruction.</p>'+fleetOrders.split('</button>').filter(Boolean).filter(x=>x.includes('data-fleet-move')).map(x=>x+'</button>').join(''):orbital.order?'<p class="tiny">Fleet orders are locked until the current transfer or bombardment completes.</p>':fleetOrders||'<p class="tiny">No available fleet destinations.</p>');
}
function renderLeft(){
 const content=$('left-content');if(!content)return;
 const title={overview:'System overview',build:'Construction',research:'Knowledge & discovery',army:'Ground forces',orbital:'Orbital fleet',diplomacy:'Diplomacy & trade'}[S.tab];$('left-title').textContent=title;
 content.innerHTML=S.tab==='overview'?renderOverview():S.tab==='build'?renderBuild():S.tab==='research'?renderResearch():S.tab==='diplomacy'?renderDiplomacy():S.tab==='orbital'?renderOrbitalFleet():renderArmy();
 content.querySelectorAll('[data-job]').forEach(b=>b.addEventListener('click',()=>changeJob(b.dataset.job,Number(b.dataset.delta))));
 content.querySelectorAll('[data-build]').forEach(b=>b.addEventListener('click',()=>buildStructure(b.dataset.build)));
 content.querySelectorAll('[data-build-filter]').forEach(b=>b.addEventListener('click',()=>{buildFilter=b.dataset.buildFilter;renderLeft();}));
 content.querySelectorAll('[data-research-filter]').forEach(b=>b.addEventListener('click',()=>{researchFilter=b.dataset.researchFilter;renderLeft();}));
 content.querySelectorAll('[data-tech]').forEach(b=>b.addEventListener('click',()=>researchTech(b.dataset.tech)));
  const campaignMapButton=content.querySelector('#research-campaign-map');if(campaignMapButton)campaignMapButton.addEventListener('click',openCampaignMap);
  const manageScientistsButton=content.querySelector('#research-manage-scientists');if(manageScientistsButton)manageScientistsButton.addEventListener('click',()=>{const home=S.regions.findIndex(r=>r.owner==='player'&&(r.localPopulation||0)>0);if(home>=0&&S.regions[S.selected].owner!=='player')selectRegion(home);guideTo('overview','[data-job="researchers"][data-delta="1"]');});
 content.querySelectorAll('[data-diplomacy]').forEach(b=>b.addEventListener('click',()=>diplomacyAction(b.dataset.faction,b.dataset.diplomacy)));
 const recruit=$('recruit-btn');if(recruit)recruit.addEventListener('click',recruitSoldier);
  content.querySelectorAll('[data-train-unit]').forEach(b=>b.addEventListener('click',()=>trainMilitaryUnit(b.dataset.trainUnit)));
  content.querySelectorAll('[data-build-ship]').forEach(b=>b.addEventListener('click',()=>buildOrbitalShip(b.dataset.buildShip)));
  content.querySelectorAll('[data-fleet-move]').forEach(b=>b.addEventListener('click',()=>orderOrbitalFleet('move',Number(b.dataset.fleetMove))));
  content.querySelectorAll('[data-fleet-bombard]').forEach(b=>b.addEventListener('click',()=>orderOrbitalFleet('bombard',Number(b.dataset.fleetBombard))));
 const settle=$('settle-sector');if(settle)settle.addEventListener('click',()=>{const home=S.regions[0],target=S.regions[S.selected];if(target.owner!=='player'||home.localPopulation-totalAssigned(home.localJobs||{})<3)return;home.localPopulation-=3;target.localPopulation=(target.localPopulation||0)+3;syncWorkforceTotals();syncRegionVisual(0);syncRegionVisual(S.selected);renderAll();saveGame(false);toast('Three crew transferred to '+target.name+'.');});
}
function changeJob(job,delta){
 const r=S.regions[S.selected];if(r.owner!=='player'||!Object.prototype.hasOwnProperty.call(r.localJobs,job))return;
 if(delta>0&&totalAssigned(r.localJobs)>=r.localPopulation){toast('No unassigned people in this sector. Move settlers here or grow the population.');return;}
 if(delta<0&&r.localJobs[job]<=0){return;}
 if(job==='marines'&&delta<0){ensureUnitMix(r);if(r.garrison<=1){toast('Keep at least one defender in this sector.');return;}r.garrison--;if(r.unitMix.militia>0)r.unitMix.militia--;else{const type=militaryUnits.slice(1).find(u=>r.unitMix[u.id]>0);if(type)r.unitMix[type.id]--;}}
 if(job==='marines'&&delta>0){ensureUnitMix(r);r.garrison++;r.unitMix.militia++;}
 r.localJobs[job]+=delta;syncWorkforceTotals();syncRegionVisual(S.selected);renderAll();saveGame(false);
}
function buildStructure(id){
 const b=buildings.find(x=>x.id===id),r=S.regions[S.selected];
 const reason=constructionBlockReason(b,r);
 if(reason){toast(reason,7000);return false;}
 if(!spend(b.cost)){syncEmpireResources();renderAll();toast('Construction could not be completed. Check your empire stockpiles and try again.',7000);return false;}
 r.buildings=r.buildings||{};r.buildings[id]=(r.buildings[id]||0)+1;
 if(id==='house')r.localHousing=(r.localHousing||0)+6;
 if(id==='tower')r.defence+=1;
 if(id==='fortress')r.defence+=6;
 syncRegionVisual(S.selected);
 logEvent(b.icon+' '+b.name+' completed in '+r.name+'.','good');
 toast(b.name+' built in '+r.name+'.');
 renderAll();saveGame(false);return true;
}
function researchTech(id){
 const t=techs.find(x=>x.id===id);if(!t||S.tech.includes(id))return;
 if(!t.requires.every(x=>S.tech.includes(x))){toast('Research the prerequisites first.');return;}
 if(S.epoch<(t.epoch||1)){toast('Reach epoch '+t.epoch+' before researching this technology.');return;}if(S.age<t.age-1){toast('Advance to '+ageNames[t.age-2]+' first.');return;}
 if(S.resources.knowledge<t.cost){toast('You need more research data.');return;}
 if(!spend({knowledge:t.cost})){toast('Your pooled research data is unavailable.');return;}S.tech.push(id);if(t.age>S.age){S.age=t.age;S.regions.forEach((r,i)=>{rebuildRegionDecor(i);});showChronicle('A new age dawns','Your colony has entered the '+ageNames[S.age-1]+'. New opportunities and stronger enemies await.');logEvent('✨ Your colony has entered the '+ageNames[S.age-1]+'.','good');}else{logEvent('📜 Discovery completed: '+t.name+'.','good');toast(t.name+' discovered.');}
 renderAll();saveGame(false);
}
function recruitSoldier(){
 const r=S.regions[S.selected];if(r.owner!=='player')return;
 if((r.localPopulation||0)<=totalAssigned(r.localJobs||{})){toast('You need an unassigned person in this sector.');return;}
 ensureUnitMix(r);
 const cost=S.age>=2?{food:14,wood:3,iron:1}:{food:12,wood:3};if(!spend(cost)){toast('Not enough resources.');return;}
 r.localJobs.marines++;r.garrison++;r.unitMix.militia++;syncWorkforceTotals();syncRegionVisual(S.selected);logEvent('🛡️ A new soldier has joined '+r.name+'.','good');toast('Soldier recruited in '+r.name+'.');renderAll();saveGame(false);
}
function annualProduction(){
 const foodMultiplier=S.tech.includes('agriculture')?1.25:1,logisticsMultiplier=S.tech.includes('quantum_logistics')?1.12:1;
 for(const [index,r] of S.regions.entries()){
  if(r.owner!=='player')continue;
  const j=r.localJobs||{},b=r.buildings||{},stock=r.localStock||(r.localStock={food:0,wood:0,stone:0,iron:0,knowledge:0});
  const bonus={food:r.resource==='food'?2:0,wood:r.resource==='wood'?2:0,stone:r.resource==='stone'?2:0,iron:r.resource==='iron'?1:0};
  const foodGain=Math.floor(((j.farmers||0)*6.3*foodMultiplier+(b.farm||0)*3)*logisticsMultiplier)+bonus.food;
  const woodGain=Math.floor(((j.woodcutters||0)*3+(b.sawmill||0)*2+bonus.wood)*logisticsMultiplier);
  const stoneGain=Math.floor(((j.miners||0)*2+(b.quarry||0)*2+bonus.stone)*logisticsMultiplier);
  const ironGain=Math.floor(((j.miners||0)*.8+(b.mine||0)*2+bonus.iron)*logisticsMultiplier);
  const loreGain=Math.floor(((j.researchers||0)*2+(b.library||0)*2)*logisticsMultiplier);
  stock.food+=foodGain;stock.wood+=woodGain;stock.stone+=stoneGain;stock.iron+=ironGain;stock.knowledge+=loreGain;
  const foodUse=Math.ceil((r.localPopulation||0)*1.7);stock.food=Math.max(0,stock.food-foodUse);
  if(stock.food===0&&foodGain<foodUse&&(r.localPopulation||0)>0){const losses=Math.min(2,Math.max(1,Math.ceil((foodUse-foodGain)/5)));for(let n=0;n<losses;n++)removePopulation(index);logEvent('🥀 Food shortages in '+r.name+' have caused hardship.','enemy');}
  else if((r.localPopulation||0)<(r.localHousing||0)&&stock.food>35&&S.year%2===0){r.localPopulation++;logEvent('👩‍🚀 A new crew member has joined '+r.name+'.','good');}
 }
 syncWorkforceTotals();syncEmpireResources();
}
function removePopulation(index=0){
 const r=S.regions[index];if(!r||r.owner!=='player'||(r.localPopulation||0)<=0)return;r.localPopulation--;
 const order=['builders','woodcutters','miners','researchers','farmers'],role=order.find(k=>(r.localJobs?.[k]||0)>0);
 if(role)r.localJobs[role]--;
 else if((r.localJobs?.marines||0)>0){
  r.localJobs.marines--;
  if(r.garrison>0){const remaining=copyUnitMix(r);removeUnitCount(remaining,1);setUnitMix(r,remaining);}
 }
 syncWorkforceTotals();syncRegionVisual(index);
}
function settleRivalOutpost(outpost,factionId){
 const faction=S.factions?.[factionId];if(!outpost||!faction)return false;
 outpost.owner='enemy';outpost.faction=factionId;outpost.garrison=1;
 outpost.buildings=outpost.buildings||{};
 // A new settlement has one marine and one civilian worker. The faction-wide
 // population ledger includes both, so its food upkeep grows with its territory.
 outpost.localPopulation=2;outpost.localHousing=Math.max(6,Number(outpost.localHousing)||0);
 outpost.localJobs={farmers:1,woodcutters:0,miners:0,researchers:0,builders:0,marines:1};
 outpost.unitMix={militia:1,spearmen:0,archers:0,knights:0};ensureUnitMix(outpost);
 faction.population=clamp((Number(faction.population)||0)+outpost.localPopulation,0,9999);
 return true;
}
function runEnemyTurn(){
 let enemyAttackLaunched=false;
 const ids=['iron','azure','gold'];
 for(const id of ids){
  const f=S.factions[id];if(!f)continue;
  f.yearAction++;
  const sectors=S.regions.map((r,i)=>({r,i})).filter(x=>x.r.owner==='enemy'&&x.r.faction===id);
  if(!sectors.length)continue;
  // Each rival runs a small independent economy and advances its own technology.
  const owned=sectors.length,foodYield=sectors.filter(x=>x.r.resource==='food').length*3+sectors.reduce((n,x)=>n+(x.r.buildings?.farm||0)*2,0);
  const woodYield=sectors.filter(x=>x.r.resource==='wood').length*3+sectors.reduce((n,x)=>n+(x.r.buildings?.sawmill||0)*2,0);
  const stoneYield=sectors.filter(x=>x.r.resource==='stone').length*2+sectors.reduce((n,x)=>n+(x.r.buildings?.quarry||0)*2,0);
  const ironYield=sectors.filter(x=>x.r.resource==='iron').length*2+sectors.reduce((n,x)=>n+(x.r.buildings?.mine||0)*2,0);
  f.food=clamp(f.food+foodYield-Math.ceil(f.population*.75),0,9999);
  f.wood=clamp(f.wood+woodYield,0,9999);f.stone=clamp(f.stone+stoneYield,0,9999);f.iron=clamp(f.iron+ironYield,0,9999);
  f.lore=clamp(f.lore+Math.max(1,owned),0,9999);
  if(f.age<4&&f.lore>=([0,0,18,42,75][f.age+1]||75)){f.lore-=([0,0,18,42,75][f.age+1]||75);f.age++;logEvent('📜 '+f.name+' has entered the '+ageNames[f.age-1]+'.','enemy');}
  if(S.year%2===0){f.army+=f.trait==='industry'?2:1;const capital=sectors.find(x=>x.r.faction===id&&(x.r.name==='Iron Citadel'||x.r.name==='Azure Watch'||x.r.name==='Golden Citadel'))||sectors[0];capital.r.garrison++;ensureUnitMix(capital.r);}
  // Rival settlements develop useful local industries instead of becoming tower farms.
  // Each faction completes at most one economic/military project every three years.
  if(S.year%3===0){
   const capital=sectors.find(x=>['Iron Citadel','Azure Watch','Golden Citadel'].includes(x.r.name))||sectors[0];
   let project=null;
   if(f.age>=2&&capital&&Object.values(capital.r.buildings||{}).reduce((sum,count)=>sum+Math.max(0,Number(count)||0),0)<16&&!(capital.r.buildings?.barracks)&&f.wood>=24&&f.stone>=18&&f.iron>=4){
    project={sector:capital,type:'barracks',cost:{wood:24,stone:18,iron:4}};
   }else{
    const options=[
     {type:'farm',resource:'food',cost:{wood:15,stone:5},score:f.food<45?5:2},
     {type:'sawmill',resource:'wood',cost:{wood:22,stone:8},score:f.wood<35?5:2},
     {type:'quarry',resource:'stone',cost:{wood:16,stone:12},score:f.stone<30?5:2},
     {type:'mine',resource:'iron',cost:{wood:24,stone:18},score:f.age>=3&&f.iron<24?6:0}
    ].filter(o=>o.score>0&&f.wood>=o.cost.wood&&f.stone>=o.cost.stone&&(o.cost.iron||0)<=f.iron);
    options.sort((a,b)=>b.score-a.score);
    for(const option of options){
     const target=sectors.filter(x=>x.r.resource===option.resource&&Object.values(x.r.buildings||{}).reduce((sum,count)=>sum+Math.max(0,Number(count)||0),0)<16&&!(x.r.buildings?.[option.type]))
      .sort((a,b)=>(a.r.garrison||0)-(b.r.garrison||0))[0];
     if(target){project={sector:target,type:option.type,cost:option.cost};break;}
    }
   }
   if(project){
    f.wood-=project.cost.wood;f.stone-=project.cost.stone;f.iron-=project.cost.iron||0;
    const r=project.sector.r;r.buildings=r.buildings||{};
    r.buildings[project.type]=(r.buildings[project.type]||0)+1;
    syncRegionVisual(project.sector.i);
   }
  }
  // Honour active food-for-stone trade agreements before making new decisions.
  if((f.tradeTurns||0)>0){
   if(f.stone>=2&&adjustSectorStock('food',-2)){
    f.stone-=2;f.food=clamp(f.food+2,0,9999);adjustSectorStock('stone',2);f.tradeTurns--;
    f.relation=clamp((f.relation||0)+1,-100,100);
    if(f.tradeTurns===0)logEvent('📦 The trade agreement with '+f.name+' has ended.','info');
   }else{
    f.tradeTurns=0;logEvent('⚠️ Trade with '+f.name+' has ended because the exchange could not be completed.','enemy');
   }
  }
  // Rivals fortify selectively. A frontier sector gets at most one watchtower;
  // factions must develop their economy rather than endlessly stacking towers.
  if(S.year%6===0){
   const frontier=sectors
    .filter(x=>(x.r.buildings?.tower||0)<1&&(findAdjacentOwner(x.i,'player').length||findAdjacentOwner(x.i,'neutral').length))
    .sort((a,b)=>findAdjacentOwner(b.i,'player').length-findAdjacentOwner(a.i,'player').length)[0];
   if(frontier&&f.stone>=20&&f.wood>=15){
    f.stone-=20;f.wood-=15;
    frontier.r.buildings=frontier.r.buildings||{};
    frontier.r.buildings.tower=1;
    frontier.r.defence=(frontier.r.defence||0)+1;
    syncRegionVisual(frontier.i);
   }
  }
  // Expand into a neighbouring neutral sector when the faction has spare marines.
  if((S.year%2===0||Math.random()<.25)&&f.food>=10){
   const choices=[];sectors.forEach(x=>findAdjacentOwner(x.i,'neutral').forEach(i=>{if(S.regions[i].owner==='neutral'&&x.r.garrison>2)choices.push({source:x.i,target:i,strength:x.r.garrison});}));
   if(choices.length){choices.sort((a,b)=>b.strength-a.strength);const c=choices[0],donor=S.regions[c.source],outpost=S.regions[c.target];donor.garrison--;ensureUnitMix(donor);settleRivalOutpost(outpost,id);f.food-=10;syncRegionVisual(c.source);syncRegionVisual(c.target);logEvent('🚩 '+f.name+' has settled '+S.regions[c.target].name+'.','enemy');}
  }
  // Reinforce exposed sectors and occasionally challenge the player's frontier.
  const thin=sectors.filter(x=>x.r.garrison<3).sort((a,b)=>a.r.garrison-b.r.garrison)[0];
  const donor=sectors.filter(x=>x.r.garrison>3&&(!thin||Math.abs(x.i-thin.i)>1)).sort((a,b)=>b.r.garrison-a.r.garrison)[0];
  if(thin&&donor){const moved=Math.min(2,donor.r.garrison-1);donor.r.garrison-=moved;thin.r.garrison+=moved;ensureUnitMix(donor.r);ensureUnitMix(thin.r);}
  const targets=[];sectors.forEach(x=>findAdjacentOwner(x.i,'player').forEach(target=>{if(x.r.garrison>4)targets.push({source:x.i,target});}));
  // Diplomatic standing now changes military behaviour: friendly factions avoid
  // provoking the player, while hostile factions are more likely to attack.
  const relation=clamp(Number(f.relation)||0,-100,100);
  const pactActive=(Number(f.pactTurns)||0)>0;
  const baseAggression=id==='iron'?.24:.13;
  const aggression=pactActive?0:clamp(baseAggression-(relation/100)*.16,.02,.42);
  if(targets.length&&!enemyAttackLaunched&&!battleInProgress&&Math.random()<aggression){
   targets.sort((a,b)=>getRegionDefence(S.regions[a.target],'player')-getRegionDefence(S.regions[b.target],'player'));
   const t=targets[0];
   if(startCombat(t.source,t.target,'enemy')){
    enemyAttackLaunched=true;f.relation=clamp(relation-8,-100,100);
    logEvent('⚔️ '+f.name+' has broken the peace and attacked your border. Relations have worsened.','enemy');
   }
  }
  if(pactActive){f.pactTurns=Math.max(0,f.pactTurns-1);if(f.pactTurns===0)logEvent('🕊️ The non-aggression pact with '+f.name+' has expired.','info');}
 }
 const iron=S.factions.iron;if(iron)S.enemy={...S.enemy,name:iron.name,age:iron.age,army:iron.army,yearAction:iron.yearAction,mood:'Expanding'};
}
function advanceYear(manual=true){
 if(S.campaignEnded||S.pendingPlanetSelection||battleInProgress)return;
 S.year++;annualProduction();runEnemyTurn();processOrbitalFleetOrders();S.events.unshift({message:'☀️ Year '+S.year+' begins. Your planetary system has gathered its resources.','kind':'info',year:S.year});S.events=S.events.slice(0,5);
 if(S.year%5===0)logEvent('📅 Five years have passed. Review your economy and borders.','info');
 renderAll();saveGame(false);
}
function tickGame(dt){
 if(S.paused||S.campaignEnded||battleInProgress)return;tickAccumulator+=dt*S.speed;const secondsPerYear= S.speed===1?34:S.speed===2?18:8;
 if(tickAccumulator>=secondsPerYear){tickAccumulator=0;advanceYear(false);}
 autoSaveTimer+=dt;if(autoSaveTimer>30){autoSaveTimer=0;saveGame(false);}
}
function orbitalFleetStrength(fleet=S.orbitalFleet){
 if(!fleet?.ships)return 0;
 const raw=orbitalShips.reduce((n,u)=>n+(Math.max(0,Number(fleet.ships[u.id])||0)*u.attack),0);
 const doctrine=1+(S.tech.includes('tactics')?.1:0)+(S.tech.includes('deep_space')?.1:0)+(S.tech.includes('fleet_command')?.2:0)+(S.tech.includes('singularity_drive')?.25:0);
 return Math.round(raw*doctrine);
}
function orbitalFleetCount(fleet=S.orbitalFleet){return orbitalShips.reduce((n,u)=>n+Math.max(0,Number(fleet?.ships?.[u.id])||0),0);}
function orbitalDefenceRating(sector){return (sector?.garrison||0)*1.65+(sector?.defence||0)*2.4+((sector?.buildings?.shipyard||0)*4)+5;}
function buildOrbitalShip(id){
 const type=orbitalShips.find(u=>u.id===id),fleet=S.orbitalFleet,sector=S.regions[S.selected];
 if(!type||!fleet||sector.owner!=='player'||!(sector.buildings?.shipyard>0)||fleet.sector!==S.selected){toast('The fleet and a friendly orbital shipyard must be in the selected sector.');return false;}
 if(!type.requires.every(req=>S.tech.includes(req))){toast('Research the required propulsion and weapons technology first.');return false;}
 if(!spend(type.cost)){toast('Not enough resources to construct this vessel.');return false;}
 fleet.ships[type.id]=(fleet.ships[type.id]||0)+1;logEvent(type.icon+' '+type.name+' commissioned at '+sector.name+'.','good');toast(type.name+' joins your independent fleet.');renderAll();saveGame(false);return true;
}
function orderOrbitalFleet(order,target){
 const fleet=S.orbitalFleet,sector=S.regions[target];
 if(!fleet||!sector||!['move','bombard'].includes(order)||target===fleet.sector||fleet.order)return false;
 if(order==='move'&&sector.owner!=='player'){toast('The fleet can only transfer to a friendly orbital station.');return false;}
 if(order==='bombard'&&sector.owner!=='enemy'){toast('Select a rival-held sector for orbital bombardment.');return false;}if(order==='bombard'&&orbitalFleetStrength(fleet)<orbitalDefenceRating(sector)*.75){toast('The fleet is too weak for this target. Build a stronger strike group first.');return false;}
 fleet.order=order;fleet.target=target;fleet.travelYears=1;
 logEvent((order==='bombard'?'⚔️ Orbital strike group':'🚀 Fleet')+' departed for '+sector.name+'.','info');toast('Fleet orders accepted. Arrival is expected next cycle.');renderAll();saveGame(false);return true;
}
function removeOrbitalShips(fleet,count){
 let remaining=Math.max(0,count);
 for(const type of ['scout','frigate','carrier','destroyer']){
  const lost=Math.min(remaining,Math.max(0,fleet.ships[type]||0));fleet.ships[type]-=lost;remaining-=lost;if(!remaining)break;
 }
}
function resolveOrbitalBombardment(targetIndex){
 const fleet=S.orbitalFleet,target=S.regions[targetIndex];if(!target||target.owner!=='enemy')return;
 const ships=orbitalFleetCount(fleet),attack=orbitalFleetStrength(fleet)*(0.85+Math.random()*.3);
 const defence=orbitalDefenceRating(target);
 const win=attack>=defence;
 const casualties=win?Math.min(target.garrison||0,Math.max(1,Math.floor(attack/15))):Math.min(target.garrison||0,Math.max(0,Math.floor(attack/25)));
 const shieldFactor=S.tech.includes('void_shields')?.65:1;
 const shipLosses=win?Math.min(ships-1,Math.floor(defence/Math.max(1,attack+defence)*ships*.18*shieldFactor)):Math.min(ships,Math.max(1,Math.ceil(defence/Math.max(1,attack+defence)*ships*.45*shieldFactor)));
 if(casualties>0){
  const mix=copyUnitMix(target),survivors=removeUnitCount({...mix},casualties);setUnitMix(target,survivors);
  target.localJobs=target.localJobs||{farmers:0,woodcutters:0,miners:0,researchers:0,builders:0,marines:0};
  target.localJobs.marines=Math.max(0,(target.localJobs.marines||0)-casualties);target.localPopulation=Math.max(0,(target.localPopulation||0)-casualties);
  const rival=factionState(target);rival.army=Math.max(0,(rival.army||0)-casualties);
 }
 if(shipLosses>0)removeOrbitalShips(fleet,shipLosses);
 if(win)target.defence=Math.max(0,(target.defence||0)-Math.max(1,Math.floor(attack/9)));
 if(win&&target.buildings?.tower>0&&attack>defence*1.35)target.buildings.tower=Math.max(0,target.buildings.tower-1);
 fleet.missions=(fleet.missions||0)+1;
 logEvent((win?'💥 Orbital bombardment weakened ':'🛡️ Orbital strike repelled at ')+target.name+'. '+casualties+' enemy marines lost; '+shipLosses+' friendly vessels lost.',win?'good':'enemy');
 toast(win?'Orbital bombardment successful.':'Orbital strike repelled. Fleet losses: '+shipLosses+'.');
 syncWorkforceTotals();syncEmpireResources();syncRegionVisual(targetIndex);
}
function processOrbitalFleetOrders(){
 const fleet=S.orbitalFleet;if(!fleet?.order||fleet.travelYears<=0)return;
 fleet.travelYears--;
 if(fleet.travelYears>0)return;
 const source=fleet.sector,target=fleet.target,order=fleet.order;if(order==='bombard')launchOrbitalStrikeVisual(source,target);fleet.sector=target;fleet.order=null;fleet.target=null;
 if(order==='bombard')resolveOrbitalBombardment(target);
 else logEvent('🚀 Orbital fleet has arrived at '+S.regions[target].name+'.','good');
}
function syncOrbitalFleetVisual(){
 if(!world||!S.orbitalFleet||!regionGroups.length)return;
 const fleet=S.orbitalFleet,signature=fleet.sector+':'+orbitalShips.map(u=>fleet.ships?.[u.id]||0).join(',');
 if(signature===strategicFleetSignature&&strategicFleetVisual?.parent)return;
 if(strategicFleetVisual?.parent)strategicFleetVisual.parent.remove(strategicFleetVisual);
 strategicFleetVisual=null;strategicFleetSignature=signature;
 if(orbitalFleetCount(fleet)<1)return;
 const host=regionGroups[clamp(fleet.sector,0,15)];if(!host)return;
 const group=new THREE.Group();group.name='independent-strategic-fleet';group.position.set(0,4.1,5.4);host.add(group);
 const hull=mat('strategicFleetHull',0x9bd9ee),wing=mat('strategicFleetWing',0x40547d),glow=mat('strategicFleetGlow',0x72e8ff,.22);
 let slot=0;
 for(const type of orbitalShips){
  const count=Math.min(3,Math.max(0,fleet.ships?.[type.id]||0));
  for(let n=0;n<count;n++){
   const ship=new THREE.Group(),scale=type.id==='scout'?.58:type.id==='frigate'?.78:type.id==='carrier'?1.05:1.15;
   mesh(ship,new THREE.ConeGeometry(.24*scale,.95*scale,7),hull,0,0,-.25*scale).rotation.x=Math.PI/2;
   box(ship,0,0,.08*scale,.34*scale,.13*scale,.7*scale,hull);
   for(const side of [-1,1]){box(ship,side*.36*scale,-.03,.08,.64*scale,.055*scale,.26*scale,wing);mesh(ship,new THREE.SphereGeometry(.07*scale,8,6),glow,side*.42*scale,-.02,.26*scale);}
   ship.position.set(((slot%4)-1.5)*.72,Math.sin(slot*1.7)*.16,Math.floor(slot/4)*.58);ship.rotation.y=slot*.22;group.add(ship);slot++;
  }
 }
 strategicFleetVisual=group;
}
function applyPlanetTheme(){
 if(!scene)return;
 const theme=planetTheme();
 scene.background.setHex(theme.sky);if(scene.fog)scene.fog.color.setHex(theme.sky);
 if(distantGiant)distantGiant.material.color.setHex(theme.giant);
 if(mats.spaceVoid)mats.spaceVoid.color.setHex(theme.void);
 if(mats.lunarBedrock)mats.lunarBedrock.color.setHex(theme.bedrock);
 if(mats.lunarRegolith)mats.lunarRegolith.color.setHex(theme.regolith);
 if(planetSurfaceMesh){const previous=planetSurfaceMesh.material.map;planetSurfaceMesh.material.map=createPlanetSurfaceTexture(theme);planetSurfaceMesh.material.needsUpdate=true;if(previous)previous.dispose();}
 const perimeter=world?.getObjectByName('planet-perimeter-ring'),orbitRing=world?.getObjectByName('orbital-navigation-ring');
 if(perimeter){perimeter.material.color.setHex(theme.ring);perimeter.material.emissive.setHex(theme.ring);}
 if(orbitRing){orbitRing.material.color.setHex(theme.ring);orbitRing.material.emissive.setHex(theme.ring);}
}
function launchOrbitalStrikeVisual(sourceIndex,targetIndex){
 if(!world||!regionGroups[sourceIndex]||!regionGroups[targetIndex])return;
 const start=regionGroups[sourceIndex].position.clone();start.y+=11;
 const finish=regionGroups[targetIndex].position.clone();finish.y+=1.8;
 for(let n=0;n<3;n++){
  const bolt=new THREE.Group(),core=mesh(bolt,new THREE.CylinderGeometry(.07,.12,1.9,7),mat('orbitalStrikeCore',0x9deeff),0,0,0),halo=mesh(bolt,new THREE.SphereGeometry(.2,10,8),mat('orbitalStrikeHalo',0x6adfff),0,-.82,0);
  core.rotation.x=Math.PI/2;bolt.position.copy(start);bolt.position.x+=(n-1)*.5;world.add(bolt);
  orbitalStrikeVisuals.push({kind:'bolt',group:bolt,start:start.clone().add(new THREE.Vector3((n-1)*.5,0,0)),finish:finish.clone().add(new THREE.Vector3((n-1)*.8,0,0)),elapsed:0,duration:.85+n*.12});
 }
}
function updateOrbitalStrikeVisuals(dt){
 for(let i=orbitalStrikeVisuals.length-1;i>=0;i--){
  const v=orbitalStrikeVisuals[i];v.elapsed+=dt;const t=clamp(v.elapsed/v.duration,0,1);
  if(v.kind==='bolt'){
   v.group.position.lerpVectors(v.start,v.finish,t);v.group.rotation.x=Math.PI/2;v.group.scale.setScalar(.8+Math.sin(t*Math.PI)*.35);
   if(t>=1){
    world.remove(v.group);const burst=new THREE.Group(),core=mesh(burst,new THREE.SphereGeometry(.65,12,8),new THREE.MeshStandardMaterial({color:0x8feaff,emissive:0x8feaff,transparent:true,opacity:1}),0,0,0),ring=mesh(burst,new THREE.TorusGeometry(.7,.09,6,20),new THREE.MeshStandardMaterial({color:0xb7f6ff,emissive:0xb7f6ff,transparent:true,opacity:1}),0,0,0);ring.rotation.x=Math.PI/2;burst.position.copy(v.finish);world.add(burst);
    orbitalStrikeVisuals.splice(i,1);orbitalStrikeVisuals.push({kind:'impact',group:burst,elapsed:0,duration:.55});
   }
  }else{
   v.group.scale.setScalar(1+t*2.8);v.group.children.forEach(child=>{if(child.material?.transparent!==true)child.material.transparent=true;if(child.material)child.material.opacity=1-t;});
   if(t>=1){world.remove(v.group);orbitalStrikeVisuals.splice(i,1);}
  }
 }
}
function renderCampaignMap(){
 const host=$('campaign-worlds');if(!host)return;
 const cleared=S.worldsCleared||[],unlocked=S.unlockedWorlds||[S.islandIndex];
 host.innerHTML=Array.from({length:TOTAL_ISLANDS},(_,i)=>{
  const completed=cleared.includes(i),current=i===S.islandIndex&&!S.pendingPlanetSelection&&!S.campaignComplete,available=!!S.pendingPlanetSelection&&!completed&&unlocked.includes(i),locked=!completed&&!current&&!available,epoch=Math.min(9,Math.floor(i/3)+1);
  const status=completed?'✓ CONQUERED':current?'● CURRENT':available?'◉ AVAILABLE':'LOCKED';
  return '<button type="button" class="campaign-world '+(completed?'completed':current?'current':available?'available':'locked')+'" data-world="'+i+'" '+(locked?'disabled':'')+'><span class="world-index">WORLD '+String(i+1).padStart(2,'0')+'</span><b>'+islandName(i)+'</b><small>EPOCH '+epoch+' · '+epochNames[epoch-1]+'</small><span class="world-status">'+status+'</span></button>';
 }).join('');
 host.querySelectorAll('[data-world]').forEach(b=>b.addEventListener('click',()=>{const i=Number(b.dataset.world);if((S.worldsCleared||[]).includes(i)){toast(islandName(i)+' has already been conquered.');return;}if(S.pendingPlanetSelection&&(S.unlockedWorlds||[]).includes(i)){selectCampaignWorld(i);return;}if(i===S.islandIndex){$('campaign-map-screen').classList.add('hidden');return;}}));
 $('campaign-progress').textContent=cleared.length+' / '+TOTAL_ISLANDS+' WORLDS CONQUERED';
}
function openCampaignMap(){$('menu-screen').classList.add('hidden');renderCampaignMap();$('campaign-map-screen').classList.remove('hidden');}
function createPlanetRegions(planetIndex){
 const state=((planetIndex+1)*2654435761)>>>0;
 let randomState=state;
 const random=()=>{randomState=(randomState*1664525+1013904223)>>>0;return randomState/4294967296;};
 const pool=regionSeed.slice(1).map(r=>({...r,buildings:{...r.buildings},unitMix:{militia:Math.max(0,r.garrison||0),spearmen:0,archers:0,knights:0},localStock:{food:0,wood:0,stone:0,iron:0,knowledge:0},localPopulation:0,localHousing:0,localJobs:{farmers:0,woodcutters:0,miners:0,researchers:0,builders:0,marines:0}}));
 for(let i=pool.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}
 const frontier=pool.findIndex(r=>r.owner==='enemy');
 if(frontier>0)[pool[0],pool[frontier]]=[pool[frontier],pool[0]];
 const home={...regionSeed[0],buildings:{...regionSeed[0].buildings},unitMix:{militia:Math.max(0,regionSeed[0].garrison||0),spearmen:0,archers:0,knights:0},localStock:{food:0,wood:0,stone:0,iron:0,knowledge:0},localPopulation:0,localHousing:0,localJobs:{farmers:0,woodcutters:0,miners:0,researchers:0,builders:0,marines:0}};
 const regions=[home,...pool],prefix=islandName(planetIndex).split(' ')[0];
 const suffixes=['Landing','Dust Flats','Crystal Reach','Orbital Shelf','Basalt Ridge','Shatterfield','Solar Basin','Command Spire','Silver Crater','Moss Basin','Kingsfall','Redreach','Amber Wastes','Azure Watch','Vega Station','Frontier Gate'];
 const difficulty=Math.floor(planetIndex/3);
 regions.forEach((r,i)=>{
  r.name=prefix+' '+suffixes[i];
  r.desc=islandName(planetIndex)+' · '+r.desc;
  if(i===0){r.owner='player';r.faction='player';}
  else if(r.owner!=='enemy'){r.owner='neutral';r.faction='neutral';}
  if(r.owner==='enemy'){r.garrison+=Math.min(5,difficulty);r.defence+=Math.floor(difficulty/2);}
 });
 return regions;
}
function nextCampaignWorlds(current,cleared){
 const start=Math.floor(current/3)*3,epochWorlds=Array.from({length:3},(_,i)=>start+i).filter(i=>i<TOTAL_ISLANDS-1);
 const remaining=epochWorlds.filter(i=>!cleared.includes(i));
 if(remaining.length)return remaining;
 return start<24?[start+3,start+4,start+5]:[27];
}
function advanceIsland(){
 const current=S.islandIndex;
 S.worldsCleared=Array.isArray(S.worldsCleared)?S.worldsCleared:[];
 if(!S.worldsCleared.includes(current))S.worldsCleared.push(current);
 if(S.worldsCleared.length>=TOTAL_ISLANDS){
  S.worldsCleared=Array.from({length:TOTAL_ISLANDS},(_,i)=>i);S.unlockedWorlds=[];S.pendingPlanetSelection=false;S.campaignEnded=true;S.campaignComplete=true;S.won=true;S.paused=true;
  showChronicle('Mother of Battles conquered','You have united the final system. Your faction has completed the campaign across all nine epochs.');logEvent('🏆 The Mother of Battles is yours. The campaign is complete.','good');saveGame(false);return;
 }
 const survivors=S.regions.filter(r=>r.owner==='player').reduce((n,r)=>n+Math.max(0,Number(r.localPopulation)||0),0);
 const carry={};for(const key of ['food','wood','stone','iron','knowledge'])carry[key]=Math.floor((S.resources[key]||0)*.35);
 S.pendingSurvivors=survivors;S.pendingCarry=carry;S.unlockedWorlds=nextCampaignWorlds(current,S.worldsCleared);S.pendingPlanetSelection=true;S.paused=true;
 logEvent('🪐 '+S.islandName+' secured. Choose the next planetary theatre from the campaign map.','good');
 renderAll();openCampaignMap();toast('Planet secured. Choose your next destination.');saveGame(false);
}
function selectCampaignWorld(index){
 if(!Number.isInteger(index)||index<0||index>=TOTAL_ISLANDS)return false;
 if((S.worldsCleared||[]).includes(index)){toast(islandName(index)+' has already been conquered.');return false;}
 if(!S.pendingPlanetSelection||!(S.unlockedWorlds||[]).includes(index)){toast('That planetary theatre is not currently available.');return false;}
 const survivors=Math.max(2,Number(S.pendingSurvivors)||2),carry={...(S.pendingCarry||{})};
 const next=createPlanetRegions(index);
 next.forEach((r,i)=>{if(i===0){r.owner='player';r.faction='player';r.garrison=Math.min(8,Math.max(2,Math.floor(survivors*.2)));}else if(r.owner!=='enemy'){r.owner='neutral';r.faction='neutral';}});
 const people=survivors;next[0].localPopulation=people;next[0].localHousing=Math.max(24,people);
 const marines=Math.min(next[0].garrison,Math.max(1,Math.floor(people*.2)));
 let crewRemaining=Math.max(0,people-marines);
 const builders=Math.min(2,Math.max(1,Math.floor(people*.12)),crewRemaining);crewRemaining-=builders;
 const farmers=Math.min(4,Math.max(1,Math.floor(people*.25)),crewRemaining);crewRemaining-=farmers;
 const woodcutters=Math.min(2,Math.floor(people*.12),crewRemaining);crewRemaining-=woodcutters;
 const miners=Math.min(2,Math.floor(people*.12),crewRemaining);crewRemaining-=miners;
 const researchers=Math.min(2,Math.floor(people*.1),crewRemaining);
 next[0].localJobs={farmers,woodcutters,miners,researchers,builders,marines};
 next[0].garrison=marines;next[0].unitMix={militia:marines,spearmen:0,archers:0,knights:0};
 next[0].localStock={food:Math.max(45,carry.food||0),wood:Math.max(25,carry.wood||0),stone:Math.max(20,carry.stone||0),iron:carry.iron||0,knowledge:carry.knowledge||0};
 S.islandIndex=index;S.epoch=Math.min(9,Math.floor(index/3)+1);S.islandName=islandName(index);S.age=Math.max(S.age,Math.min(4,S.epoch));S.year=1;S.selected=0;
 S.regions=next;S.resources={food:0,wood:0,stone:0,iron:0,knowledge:0};S.orbitalFleet=S.orbitalFleet||{ships:{scout:1,frigate:0,carrier:0,destroyer:0},missions:0};S.orbitalFleet.sector=0;S.orbitalFleet.order=null;S.orbitalFleet.target=null;S.orbitalFleet.travelYears=0;
 S.factions={iron:{name:'Iron Citadel',age:S.age,food:70,wood:45,stone:35,iron:12,lore:0,population:26,army:14,yearAction:0,trait:'fortification',pactTurns:0},azure:{name:'Azure Dominion',age:S.age,food:65,wood:48,stone:38,iron:10,lore:0,population:22,army:10,yearAction:0,trait:'industry',pactTurns:0},gold:{name:'Solar Combine',age:S.age,food:85,wood:42,stone:28,iron:8,lore:0,population:24,army:12,yearAction:0,trait:'agriculture',pactTurns:0}};
 S.enemy={name:'Iron Citadel',age:S.age,army:14,yearAction:0,mood:'Expanding'};
 S.regions.forEach((r,i)=>{if(i!==0)r.faction=r.owner==='enemy'?(r.faction||'iron'):'neutral';});
 S.pendingPlanetSelection=false;S.pendingSurvivors=0;S.pendingCarry={};S.campaignEnded=false;S.campaignComplete=false;S.won=false;S.paused=false;
 applyPlanetTheme();syncWorkforceTotals();syncEmpireResources();S.regions.forEach((r,i)=>syncRegionVisual(i));setTab('overview');renderAll();$('campaign-map-screen').classList.add('hidden');toast('Expedition launched for '+S.islandName+'.');saveGame(false);return true;
}
function checkCampaignEnd(){
 if(ownedCount('player')===0){S.campaignEnded=true;S.won=false;showChronicle('The planet has fallen','Your people have been defeated. Your campaign ends here.');return;}
 if(!S.regions.some(r=>r.owner==='enemy')){advanceIsland();}
}
function showChronicle(title,body){$('message-title').textContent=title;$('message-body').textContent=body;$('message-screen').classList.remove('hidden');}
function hideChronicle(){$('message-screen').classList.add('hidden');}
function renderAll(){renderAllTop();renderLeft();renderSector();renderBottom();renderEvents();}
function saveGame(show=true){
 if(battleInProgress){if(show)toast('Finish the battle before saving.');return false;}
 try{const data={...S,paused:false};localStorage.setItem(SAVE_KEY,JSON.stringify(data));S.lastSave=Date.now();if(show)toast('Campaign saved in this browser.');return true;}catch(e){if(show)toast('Save failed — browser storage may be unavailable.');return false;}
}
function loadData(data){
 if(!data||![3,4,5,6,7,8].includes(data.version)||!Array.isArray(data.regions)||data.regions.length!==16)throw new Error('This is not a compatible Dave in Space campaign save.');
 const base=freshState();S={...base,...data,version:8,worldsCleared:Array.isArray(data.worldsCleared)?[...new Set(data.worldsCleared.filter(i=>Number.isInteger(i)&&i>=0&&i<28))]:Array.from({length:Number.isInteger(data.islandIndex)?clamp(data.islandIndex,0,27):0},(_,i)=>i),unlockedWorlds:Array.isArray(data.unlockedWorlds)?[...new Set(data.unlockedWorlds.filter(i=>Number.isInteger(i)&&i>=0&&i<28))]:[Number.isInteger(data.islandIndex)?clamp(data.islandIndex,0,27):0],pendingPlanetSelection:!!data.pendingPlanetSelection,pendingSurvivors:Math.max(0,Number(data.pendingSurvivors)||0),pendingCarry:{...(data.pendingCarry||{})},orbitalFleet:{...base.orbitalFleet,...(data.orbitalFleet||{}),ships:{...base.orbitalFleet.ships,...(data.orbitalFleet?.ships||{})}},epoch:data.epoch||1,islandIndex:Number.isInteger(data.islandIndex)?clamp(data.islandIndex,0,27):0,islandName:data.islandName||islandName(Number.isInteger(data.islandIndex)?clamp(data.islandIndex,0,27):0),campaignComplete:!!data.campaignComplete,resources:{...base.resources,...data.resources},jobs:{...base.jobs,...data.jobs},enemy:{...base.enemy,...data.enemy},factions:{...base.factions,...(data.factions||{})},regions:data.regions.map((r,i)=>({...base.regions[i],...r,buildings:{...base.regions[i].buildings,...r.buildings},localStock:{...base.regions[i].localStock,...r.localStock},localJobs:{...base.regions[i].localJobs,...r.localJobs}})),paused:false};
 if(S.campaignComplete)S.worldsCleared=Array.from({length:TOTAL_ISLANDS},(_,i)=>i);
 Object.keys(S.orbitalFleet.ships).forEach(id=>{S.orbitalFleet.ships[id]=Math.max(0,Math.floor(Number(S.orbitalFleet.ships[id])||0));});S.orbitalFleet.sector=clamp(Math.floor(Number(S.orbitalFleet.sector)||0),0,15);if(!['move','bombard',null].includes(S.orbitalFleet.order)||!Number.isInteger(S.orbitalFleet.target)||S.orbitalFleet.target<0||S.orbitalFleet.target>15){S.orbitalFleet.order=null;S.orbitalFleet.target=null;S.orbitalFleet.travelYears=0;}S.orbitalFleet.travelYears=Math.max(0,Math.floor(Number(S.orbitalFleet.travelYears)||0));S.orbitalFleet.missions=Math.max(0,Math.floor(Number(S.orbitalFleet.missions)||0));
 if(!data.factions){S.factions.iron={...S.factions.iron,age:S.enemy.age,army:S.enemy.army};S.regions.forEach(r=>{if(r.owner==='enemy'&&!['iron','azure','gold'].includes(r.faction))r.faction='iron';});}
 if(data.jobs?.marines==null&&Number.isFinite(data.jobs?.soldiers))S.jobs.marines=data.jobs.soldiers;
 delete S.jobs.soldiers;
 S.regions.forEach(r=>{if(r.localJobs?.marines==null&&Number.isFinite(r.localJobs?.soldiers))r.localJobs.marines=r.localJobs.soldiers;delete r.localJobs.soldiers;});
 const hasStocks=S.regions.some(r=>Object.values(r.localStock||{}).some(v=>v>0));
 if(!hasStocks){const home=S.regions.find(r=>r.owner==='player')||S.regions[0];home.localStock={...S.resources};}
 if(data.version<5||!data.regions.some(r=>Number.isFinite(r.localPopulation))){
  const home=S.regions.find(r=>r.owner==='player')||S.regions[0];
  S.regions.forEach(r=>{r.localPopulation=0;r.localHousing=0;r.localJobs={farmers:0,woodcutters:0,miners:0,researchers:0,builders:0,marines:0};});
  home.localPopulation=data.population||18;home.localHousing=data.housing||24;home.localJobs={...base.jobs,...data.jobs,marines:data.jobs?.marines??data.jobs?.soldiers??base.jobs.marines};delete home.localJobs.soldiers;
 }
 Object.values(S.factions).forEach(f=>{f.relation=Number.isFinite(f.relation)?clamp(f.relation,-100,100):0;f.tradeTurns=Math.max(0,Number(f.tradeTurns)||0);f.pactTurns=Math.max(0,Number(f.pactTurns)||0);});
 S.regions.forEach(r=>{r.garrison=Math.max(0,Math.floor(Number(r.garrison)||0));r.localPopulation=Math.max(0,Number(r.localPopulation)||0);r.localHousing=Math.max(0,Number(r.localHousing)||0);r.localJobs={...base.jobs,...r.localJobs};for(const role of roles)r.localJobs[role.id]=Math.max(0,Math.floor(Number(r.localJobs[role.id])||0));if(r.owner==='player'&&r.localPopulation<r.localHousing&&totalAssigned(r.localJobs)>=r.localPopulation){const free=Math.max(0,Math.min(2,r.localPopulation-1));for(const role of ['farmers','woodcutters']){const take=Math.min(free,r.localJobs[role]||0);if(take>0){r.localJobs[role]-=take;break;}}}if(r.owner==='player'){const soldierDelta=r.garrison-r.localJobs.marines;if(soldierDelta!==0){r.localJobs.marines=r.garrison;r.localPopulation=Math.max(totalAssigned(r.localJobs),r.localPopulation+soldierDelta);r.localHousing=Math.max(r.localHousing,r.localPopulation);}}ensureUnitMix(r);});
 applyPlanetTheme();syncWorkforceTotals();syncEmpireResources();S.regions.forEach((r,i)=>syncRegionVisual(i));renderAll();saveGame(false);if(S.pendingPlanetSelection)openCampaignMap();
}
function continueSaved(){
 try{const raw=localStorage.getItem(SAVE_KEY);if(!raw){toast('No saved campaign found.');return false;}loadData(JSON.parse(raw));$('start-screen').classList.add('hidden');$('intro-screen').classList.add('hidden');toast('Campaign loaded.');return true;}catch(e){toast('Could not load save: '+e.message);return false;}
}
function exportSave(){
 const data=JSON.stringify(S,null,2),blob=new Blob([data],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='dave-in-space-save.json';a.click();URL.revokeObjectURL(url);toast('Save exported.');
}
function importSave(file){
 const reader=new FileReader();reader.onload=()=>{try{loadData(JSON.parse(reader.result));$('menu-screen').classList.add('hidden');toast('Save imported.');}catch(e){toast('Import failed: '+e.message);}};reader.readAsText(file);
}
function newCampaign(){S=freshState();S.paused=false;applyPlanetTheme();S.regions.forEach((r,i)=>syncRegionVisual(i));setTab('overview');renderAll();saveGame(false);$('start-screen').classList.add('hidden');$('intro-screen').classList.add('hidden');$('menu-screen').classList.add('hidden');toast('Your new planetary campaign begins.');logEvent('🌅 Your landing party has established its first outpost. The planet awaits.','good');}
function setPaused(paused){if(S.pendingPlanetSelection&&!paused){openCampaignMap();toast('Choose your next planet before resuming the campaign.');return;}S.paused=paused;$('pause-btn').textContent=paused?'▶':'Ⅱ';if(paused)toast('Game paused.');}
function wireUI(){
 const disabledObserver=new MutationObserver(records=>{for(const record of records){if(record.type==='childList'){record.addedNodes.forEach(node=>{if(node.nodeType===1){if(node.matches?.('button[disabled]'))syncDisabledActionFeedback(node.parentElement||document);syncDisabledActionFeedback(node);if(battleInProgress){const buttons=node.matches?.('button')?[node]:Array.from(node.querySelectorAll?.('button')||[]);buttons.forEach(b=>{b.dataset.battleLocked='true';b.setAttribute('aria-disabled','true');});}}});}else if(record.type==='attributes'&&record.target.matches('button')){const b=record.target;if(b.disabled){b.dataset.actionFeedbackManaged='true';b.setAttribute('aria-disabled','true');b.disabled=false;}else if(b.dataset.actionFeedbackManaged==='true')b.removeAttribute('aria-disabled');}}});
 disabledObserver.observe(document.body,{subtree:true,childList:true});
 document.addEventListener('click',event=>{const button=event.target.closest?.('button[aria-disabled="true"]');if(!button)return;event.preventDefault();event.stopImmediatePropagation();toast(actionHint(button),9000,actionGuidance(button));},true);
 syncDisabledActionFeedback();
 document.querySelectorAll('.tab').forEach(b=>b.addEventListener('click',()=>setTab(b.dataset.tab)));
 document.querySelectorAll('[data-speed]').forEach(b=>b.addEventListener('click',()=>{if(S.pendingPlanetSelection){openCampaignMap();toast('Choose your next planet before resuming the campaign.');return;}S.speed=Number(b.dataset.speed);S.paused=false;renderAllTop();}));
 $('choose-desktop').addEventListener('click',()=>setDisplayMode('desktop'));
 $('choose-mobile').addEventListener('click',()=>setDisplayMode('mobile'));
 $('menu-desktop').addEventListener('click',()=>setDisplayMode('desktop'));
 $('menu-mobile').addEventListener('click',()=>setDisplayMode('mobile'));
 $('intro-enter').addEventListener('click',()=>{$('intro-screen').classList.add('hidden');$('start-screen').classList.remove('hidden');});
 $('back-to-intro').addEventListener('click',()=>{$('start-screen').classList.add('hidden');$('intro-screen').classList.remove('hidden');});
 $('new-game').addEventListener('click',newCampaign);$('continue-game').addEventListener('click',continueSaved);
 $('pause-btn').addEventListener('click',()=>setPaused(!S.paused));$('save-btn').addEventListener('click',()=>saveGame(true));$('menu-btn').addEventListener('click',()=>$('menu-screen').classList.remove('hidden'));
 $('menu-resume').addEventListener('click',()=>$('menu-screen').classList.add('hidden'));$('open-campaign-map').addEventListener('click',openCampaignMap);$('campaign-map-close').addEventListener('click',()=>$('campaign-map-screen').classList.add('hidden'));$('menu-save').addEventListener('click',()=>saveGame(true));$('export-save').addEventListener('click',exportSave);$('import-save').addEventListener('click',()=>$('import-file').click());$('import-file').addEventListener('change',e=>{if(e.target.files[0])importSave(e.target.files[0]);e.target.value='';});
 $('menu-new').addEventListener('click',()=>{if(confirm('Start a new campaign? Export your current save first if you want to keep it.'))newCampaign();});
 $('next-year').addEventListener('click',()=>{if(S.pendingPlanetSelection){openCampaignMap();toast('Choose your next planet first.');}else if(!S.paused)advanceYear(true);else toast('Unpause the game to advance time.');});
 $('mobile-manage').addEventListener('click',()=>{const p=$('left-panel');const opening=!p.classList.contains('mobile-open');p.classList.toggle('mobile-open',opening);$('right-panel').classList.remove('mobile-open');});
 $('mobile-sector').addEventListener('click',()=>{const p=$('right-panel');const opening=!p.classList.contains('mobile-open');p.classList.toggle('mobile-open',opening);$('left-panel').classList.remove('mobile-open');});
 $('context-action').addEventListener('click',()=>{const r=S.regions[S.selected];if(r.owner==='neutral'){if(!claimRegion(S.selected))toast('Cannot claim this region yet.');}else if(r.owner==='enemy'){const src=attackSource(S.selected,'player');if(src>=0)startCombat(src,S.selected,'player');}else setTab('build');});
 $('help-btn').addEventListener('click',()=>$('help-screen').classList.remove('hidden'));$('help-close').addEventListener('click',()=>$('help-screen').classList.add('hidden'));
 $('message-ok').addEventListener('click',hideChronicle);
 document.addEventListener('keydown',e=>{if(e.target&&['INPUT','TEXTAREA'].includes(e.target.tagName))return;if(e.code==='Space'){e.preventDefault();setPaused(!S.paused);}if(e.key.toLowerCase()==='n'&&!S.paused)advanceYear(true);if(e.key==='Escape'){['menu-screen','help-screen','campaign-map-screen'].forEach(id=>$(id).classList.add('hidden'));}});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)saveGame(false);});
}
setDisplayMode(displayMode,false);
// Wire the interface before creating WebGL. If a mobile browser cannot initialise
// its graphics context, the start/menu controls must still remain responsive.
wireUI();
try{init3D();}catch(error){console.error('Dave in Space 3D initialisation failed:',error);toast('3D graphics could not start. Try refreshing or using another browser.');}
renderAll();renderEvents();
document.documentElement.dataset.gameReady='true';
if(safeStorageGet(SAVE_KEY))$('continue-game').textContent='Continue saved game';
