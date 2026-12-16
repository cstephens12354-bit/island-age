# Island Age — Rise of Civilisations

A free, browser-based 3D isometric island strategy game. Build a settlement, manage a workforce, research four technology ages, expand through eight regions and fight the Iron Crown rival civilisation.

## Play

Once deployed with GitHub Pages, open:

https://cstephens12354-bit.github.io/island-age/

## Current campaign features

- **Eight regions:** player homeland, neutral expansion areas and NPC-controlled territory.
- **Rival AI:** Iron Crown expands into neutral land, reinforces its frontier, develops its age and attacks exposed player regions.
- **Sector warfare:** claim neutral regions, attack occupied sectors, transfer reinforcements between adjacent regions and leave garrisons behind to protect borders.
- **Specialist armies:** train Spearmen, Archers and Knights from militia in sectors with a barracks; unit composition affects attack strength.
- **Larger battlefields:** expanded sector tiles and spacing, larger battlefield soldiers and longer battle animations make the action easier to follow.
- **Distinct battlefield units:** militia, spearmen, archers and knights have different equipment and formations; visible army composition is based on the sector garrison.
- **Combat animations:** archers launch visible arrow volleys, knights surge forward in a charge, and engagements last longer so battles are easier to follow.
- **Battle forecasts:** inspect estimated attack strength, enemy defence and a favourable/even/unfavourable assessment before committing troops.
- **Economy:** manage food, timber, stone, iron and Lore.
- **Workforce:** assign people to farming, woodcutting, mining, research, building and military service.
- **Construction:** longhouses, farmsteads, sawmills, quarries, iron mines, barracks, watchtowers, armouries and fortresses.
- **Four ages:** Stone Age, Bronze Age, Iron Age and Kingdom Age, unlocked through a technology research chain.
- **Campaign objective:** capture the Iron Crown citadel to unite the island. Losing all your regions ends the campaign.
- **Save system:** automatic local browser saves, manual save, export and import.
- **3D world:** fixed isometric camera with close zoom, island panning, sector selection and detailed inspection of ownership, garrisons, resources and buildings.

## Controls

- Drag the island to pan around it without changing the isometric angle.
- Use the mouse wheel, pinch gesture or on-screen controls to zoom in close; use the reset-view control to return to the full island.
- Select a region on the island to inspect it.
- Use the tabs for overview, construction, research and military command.
- Use **Next year** to advance manually, or choose a game speed to let time progress.
- **Space** pauses or resumes; **N** advances a year.
- Save games are stored in this browser. Export a save file to keep a portable backup or move it to another device.

## Technology ages

1. **Stone Age:** core settlement, food production, timber and stone industries, basic defences.
2. **Bronze Age:** barracks, bronze working and military tactics.
3. **Iron Age:** iron smelting, iron mines and civil engineering.
4. **Kingdom Age:** steel forging and the strongest era of the campaign.

## Zero-cost architecture

- Static files only: HTML, CSS and JavaScript.
- Three.js 0.187.0 is loaded from the jsDelivr public CDN.
- GitHub Pages is used for static hosting.
- No paid game engine, backend, database, API, analytics, premium assets or external account is required to play.
- The game does require an internet connection to load the Three.js library from the CDN on a fresh visit.

## Project status and scope

This is the first complete playable campaign foundation, not a claim that the entire long-term game vision is finished. The current build has one fixed island map and one NPC faction. Further work can add additional maps, more rival factions, richer diplomacy, deeper unit types, campaign scenarios, audio and more detailed animations. The campaign and combat rules still need extensive play-balancing.

This is an original project inspired by classic sector-based strategy games. It does not include Mega-Lo-Mania artwork, music, branding or other proprietary assets.
