# Dave in Space

A free, browser-based isometric space-conquest strategy game. The design takes inspiration from the sector map, enlarged sector view, compact command panels and campaign progression of classic Mega-Lo-Mania, while using original science-fiction art and terminology.

## Play

https://cstephens12354-bit.github.io/island-age/

## Current prototype

- 4×4 planetary sector map with ownership and garrison indicators.
- Select a sector to centre the enlarged tactical view on it.
- Nine distinct planetary theatres with epoch-specific skies, distant gas giants, surface palettes and terrain features including volcanic fissures, alien flora, crystal spires, oceanic coral and ruined structures.
- Procedurally modelled habitat modules, hydroponics domes, alloy foundries, mineral extractors, defence platforms, marine barracks, armouries and orbital command bastions.
- Small hovering spacecraft appear above controlled sectors, with animated movement.
- Orbital shipyards can be constructed as dedicated installations.
- Friendly adjacent sectors can exchange spare marines by shipyard-enabled fleet redeployment, with an animated shuttle travelling between them.
- Sector battle animations now include spacecraft formations, armoured marines and pulse-gun energy bolts.
- Planetary crew wear space suits and visors; battle units use original marine and powered-armour models.
- Rival faction AI, sector claims, reinforcements and battles.
- Crew allocation, provisions, alloys, minerals, rare metals and research data.
- Nine campaign epochs and a 28-planet campaign, with a deterministic shuffled sector layout and rising rival garrisons on later planets.
- Local browser saves, manual save, export and import.
- Strategic campaign map showing all 28 worlds, current objectives, conquered systems, available destinations and locked future theatres. After a victory, choose the next planet from the unlocked worlds; conquer all three planets in an epoch to unlock the next group.
- Independent orbital fleet with scout, frigate, carrier and destroyer classes; vessels are constructed at shipyards and require their corresponding research.
- Fleet movement between friendly sectors and orbital bombardment missions against rival-held sectors. Orbital victories weaken garrisons and defences but do not replace marine occupation. Strike orders are strength-checked against the target, and a destroyed fleet can be towed back to a friendly shipyard for rebuilding.
- Orbital fleets persist between planetary campaigns and relocate with the expeditionary force.
- Nine epoch-specific technology tiers now unlock in campaign order; research persists between worlds. Late-game doctrines improve production, fleet strike strength and ship survivability.
- The independent fleet is represented in the 3D sector view and can be ordered to transfer or bombard on a one-cycle travel order; bombardments have animated orbital strike and impact effects.

## Current campaign rules

- A neutral sector can be claimed from an adjacent friendly sector with at least two marines, leaving one behind.
- An assault needs at least three marines in an adjacent friendly sector: two can attack while one remains to defend the launch point.
- Fleet redeployment moves all spare marines to an adjacent friendly sector and requires an orbital shipyard at either end.
- Independent orbital fleets can transfer to any friendly sector and bombard enemy positions; space superiority weakens defences but planetary marines still have to take the ground.
- Sector stocks are local; the resource HUD shows the combined stock across all Dave-controlled sectors. Multi-resource purchases first check all required stockpiles, so failed purchases cannot partially deduct resources.
- Clearing all rival-held sectors opens the campaign map. Choose any remaining available planet in the current epoch; after all three are conquered, the next epoch's worlds unlock. The Mother of Battles is unlocked after the first 27 worlds.
- Survivors and a portion of pooled resources carry forward to the selected world, while researched technologies persist across the expedition.

## Design direction

The game is intended to feel like a classic early-1990s isometric strategy title: readable miniature units, a plan-view sector map, one detailed sector at a time, and contextual command controls. The long-term campaign is about taking control of planets and orbital territory, not building a medieval civilisation.

The current simulation still carries some inherited economic and combat rules under the new space presentation. Dedicated spacecraft classes, independent fleet movement between planetary systems, strategic orbital battles, multiple planet maps, epoch-specific technology trees and a proper planet selection flow remain future development work. Patrol craft and battle formations are currently visual representations tied to the existing sector garrisons; they are not yet independently controllable fleets.

## Controls

- Select a tile in the planetary grid to inspect its sector. Every new planet has a deterministic rearrangement of its sector map and a named planetary theatre.
- Use the game speed and pause controls to manage time.
- Use the command tabs to manage construction, research, forces and diplomacy.
- Use the on-screen zoom controls or mouse/touch gestures to adjust the tactical view.
- Saves are stored locally in the browser; export a backup to move progress to another device.

## Zero-cost architecture

- Static HTML, CSS and JavaScript.
- Three.js 0.187.0 loaded from the jsDelivr public CDN.
- GitHub Pages hosting.
- No paid game engine, backend, database, paid assets, analytics or external account.

## Credits and inspiration

An original project inspired by the strategic structure of Mega-Lo-Mania. It does not use Mega-Lo-Mania artwork, music, branding or proprietary assets.
