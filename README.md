# Dave in Space

A free, browser-based isometric planetary-conquest strategy game. It takes inspiration from the readable sector map, enlarged tactical view, compact command panels and long-form campaign of classic Mega-Lo-Mania, with original science-fiction art, names and systems.

## Play

**[Launch Dave in Space](https://cstephens12354-bit.github.io/island-age/)**

No account, download, subscription or paid service is required.

## What is in the game

- A 4 × 4 planetary sector grid with ownership, garrison and fleet indicators.
- An enlarged 3D tactical view of the selected sector, with original procedural buildings, crew, marines, spacecraft and battle effects.
- Rival factions that expand, reinforce and fight over neutral and player-held territory.
- A local economy covering provisions, alloys, minerals, rare metals, research data and crew.
- Sector construction, workforce allocation, recruitment, research and diplomacy.
- Nine campaign epochs, each with a distinct planetary theatre, palette and environmental features.
- A 28-world campaign with deterministic sector layouts, escalating opposition and a strategic destination map. Conquer all three worlds in an epoch to unlock the next group.
- A persistent expedition: survivors, a portion of pooled resources, researched technologies and the independent orbital fleet carry between worlds.
- An independent orbital fleet with scout, frigate, carrier and destroyer classes. Build ships at friendly shipyards, move the fleet between friendly sectors and bombard rival positions. Bombardment weakens defences but does not replace ground occupation.
- Nine tiers of research, including late-campaign logistics, fleet command and survivability upgrades.
- Browser-local automatic saves, manual saves, and save export/import.

## How to play

1. Choose Desktop or Mobile at launch.
2. Select sectors on the planetary grid to inspect them in the tactical view.
3. Claim neutral territory, establish production and research, and build up your marine forces.
4. Expand towards rival factions. Keep enough defenders behind when launching an assault.
5. Use the Build, Research, Fleet and Diplomacy panels to develop your position.
6. Clear the rival-held sectors to win the planet. Choose an available destination on the campaign map and continue the expedition.

The Help panel in-game contains the detailed controls and current rules. Use pause and speed controls to manage the simulation; on touch devices, use the compact controls and sector panels.

## Design direction

The goal is a focused, readable strategy game in the spirit of early-1990s isometric conquest games: compact sector decisions, visible territorial expansion, escalating opponents and a long campaign. It is not intended to become a city builder or a generic space shooter.

## Technical architecture

- Static HTML, CSS and JavaScript.
- Three.js 0.187.0 loaded from the jsDelivr public CDN.
- GitHub Pages hosting.
- Browser localStorage for campaign saves.
- No paid game engine, backend, database, paid assets, analytics or external account.

## Development and validation

The repository includes `scripts/validate-game.mjs`, a Node-based static validation suite covering JavaScript syntax and important gameplay invariants. Run it with:

```sh
node scripts/validate-game.mjs
```

The GitHub Actions workflow runs the validation and deploys the static site to GitHub Pages. Automated checks are useful regression protection, but they do not replace hands-on playtesting and balance tuning.

## Credits and inspiration

An original project inspired by the strategic structure of Mega-Lo-Mania. It does not use Mega-Lo-Mania artwork, music, branding or proprietary assets.
