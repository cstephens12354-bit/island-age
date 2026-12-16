import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const game = readFileSync('game.js', 'utf8');
const html = readFileSync('index.html', 'utf8');

const occurrences = (pattern) => [...game.matchAll(pattern)].length;
const checks = [
  ['one workforce-total helper', occurrences(/\bconst\s+totalAssigned\s*=/g) === 1 && occurrences(/\bfunction\s+totalAssigned\s*\(/g) === 0],
  ['villagers sit on the sector surface', game.includes('group.scale.setScalar(2);group.position.y=-.39;')],
  ['all 18 starting settlers can be shown', game.includes('Math.min(18,sector.localPopulation||0)')],
  ['battle markers use the enlarged sector pitch', /function regionWorldPoint\(index\)\{[^}]*\*25\.6[^}]*\*25\.6/.test(game)],
  ['map camera adapts to portrait and landscape', game.includes('MAP_SCREEN_WIDTH=152,MAP_SCREEN_HEIGHT=106') && game.includes('cameraViewHeight=Math.max(MAP_SCREEN_HEIGHT,MAP_SCREEN_WIDTH/aspect)')],
  ['camera panning uses the current view width', game.includes('cameraViewWidth/(renderer.domElement.clientWidth')],
  ['recruitment initialises a unit roster before adding a soldier', /function recruitSoldier\(\)\{[\s\S]*?ensureUnitMix\(r\);[\s\S]*?r\.unitMix\.militia\+\+/.test(game)],
  ['new campaigns initialise unit compositions', /unitMix:\{militia:Math\.max\(0,r\.garrison\|\|0\),spearmen:0,archers:0,knights:0\}/.test(game)],
  ['recruitment checks the age-specific price', /const recruitCost=S\.age>=2\?\{food:14,wood:3,iron:1\}:\{food:12,wood:3\}/.test(game) && game.includes('canAfford(recruitCost)')],
  ['construction checks local builders', /function renderBuild\(\)[\s\S]*?localJobs\?\.builders/.test(game)],
  ['claims save the campaign and transfer the troop mix', /function claimRegion[\s\S]*?setUnitMix\(sourceRegion,remaining\)[\s\S]*?saveGame\(false\)/.test(game)],
  ['reinforcement preserves troop composition and workforce', /function reinforceRegion[\s\S]*?setUnitMix\(from,remaining\)[\s\S]*?target\.localJobs\.soldiers/.test(game)],
  ['food-shortage losses update military composition', /function removePopulation[\s\S]*?removeUnitCount\(remaining,1\)[\s\S]*?setUnitMix\(r,remaining\)/.test(game)],
  ['rival garrison changes re-normalise unit mixes', game.includes('capital.r.garrison++;ensureUnitMix(capital.r);') && game.includes('ensureUnitMix(donor.r);ensureUnitMix(thin.r);')],
  ['legacy saves reconcile soldier population to garrisons', /function loadData[\s\S]*?const soldierDelta=r.garrison-r.localJobs.soldiers[\s\S]*?r.localHousing=Math.max\(r.localHousing,r.localPopulation\)/.test(game)],
  ['empty outposts cannot gain phantom farmers during migration', game.includes('const free=Math.max(0,Math.min(2,r.localPopulation-1))') && game.includes('if(take>0){r.localJobs[role]-=take;break;}')],
  ['the game script and stylesheet are referenced', html.includes('style.css?v=') && /game\.js\?v=\d+/.test(html)],
];

for (const [name, passed] of checks) {
  assert.ok(passed, 'FAILED: ' + name);
  process.stdout.write('PASS  ' + name + '\n');
}
