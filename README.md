<p align="center">
  <img src="docs/readme/banner.webp" alt="Grimoire: a Dungeons & Dragons companion bound like an illuminated manuscript">
</p>

**Grimoire** keeps your fifth edition characters, the free rules and a table of 3D dice in one carved and gilded book. It runs in the browser, installs like an app and works without a network. There is no account: your characters never leave your computer.

<p align="center">
  <a href="#characters">Characters</a> ·
  <a href="#the-sheet">The sheet</a> ·
  <a href="#compendium">Compendium</a> ·
  <a href="#dice">Dice</a> ·
  <a href="#install">Install</a> ·
  <a href="#develop">Develop</a> ·
  <a href="#credits">Credits</a>
</p>

<img src="docs/readme/divider.webp" alt="">

## Characters

Import a filled-in PDF character sheet and your adventurer joins the ledger. Search by name, race or class, or pick a class from the arches. Give each one a picture and it stands in the niche.

<img src="docs/readme/characters.webp" alt="The list of characters, with a paladin selected and shown under a carved arch">

> [!NOTE]
> One PDF layout is supported for now, and characters with a single class. Other sheets are refused with a message instead of being read wrongly.

<img src="docs/readme/classes.webp" alt="The twelve classes, each with a miniature from a medieval manuscript">

## The sheet

Everything you need at the table, behind ten arches:

| | | |
|---|---|---|
| <img src="grimoire/src/assets/carved/medal-overview.webp" width="44" alt=""> | **Overview** | Saving throws and skills. Select one to roll it. |
| <img src="grimoire/src/assets/carved/medal-features.webp" width="44" alt=""> | **Features** | What your class can do, and how many uses are left. |
| <img src="grimoire/src/assets/carved/medal-combat.webp" width="44" alt=""> | **Combat** | Attacks, with rolls to hit and for damage. |
| <img src="grimoire/src/assets/carved/medal-spells.webp" width="44" alt=""> | **Spells** | Spells, slots and concentration. |
| <img src="grimoire/src/assets/carved/medal-conditions.webp" width="44" alt=""> | **Conditions** | What ails you, with the rules for it, and exhaustion. |
| <img src="grimoire/src/assets/carved/medal-inventory.webp" width="44" alt=""> | **Inventory** | Items and coins. |
| <img src="grimoire/src/assets/carved/medal-companions.webp" width="44" alt=""> | **Companions** | Familiars, mounts and hirelings. |
| <img src="grimoire/src/assets/carved/medal-journal.webp" width="44" alt=""> | **Journal** | Session notes and quests. |
| <img src="grimoire/src/assets/carved/medal-people.webp" width="44" alt=""> | **People** | The people, factions and places you meet. |
| <img src="grimoire/src/assets/carved/medal-story.webp" width="44" alt=""> | **Story** | Ideals, bonds, flaws and where you come from. |

Ivy grows along the hit point bar as you heal, and its leaves fall when you are hurt. A natural 20 earns a wreath.

<img src="docs/readme/sheet.webp" alt="A paladin's sheet, with a natural 20 for initiative crowned by a wreath of ivy">

<img src="docs/readme/divider.webp" alt="">

## Compendium

The free rules of 2014, 1426 articles in all: spells, monsters, equipment, magic items, classes, races, rules and conditions. Search them together, follow the links between them, and read them beside miniatures from medieval manuscripts.

<img src="docs/readme/compendium.webp" alt="The article for the adult red dragon, beside a dragon from a medieval bestiary">

<img src="docs/readme/bestiary.webp" alt="A dragon, a griffin, a salamander in the fire and three skeletons, from medieval manuscripts">

## Dice

Choose up to twenty dice, add a modifier and throw them on the table. They are real 3D dice that tumble and collide, and the number is whatever lands face up. Rolls made from a sheet are listed here too.

<img src="docs/readme/dice.webp" alt="Six red dice on a blue table, with their total beside them">

<img src="docs/readme/divider.webp" alt="">

## Install

You need [Node.js](https://nodejs.org) 22.18 or later (24.12 or later if you use version 24).

```sh
git clone https://github.com/TMarcelinoSantos/Grimoire.git
cd Grimoire/grimoire
npm install
npm run app
```

Press **Install app** at the top right, in Chrome, Edge or Brave. After that Grimoire opens like any other app, and the command can be stopped.

**To update,** run `npm run app` again, open the app, close it and open it once more.

> [!IMPORTANT]
> Characters are saved in the browser that made them. Clearing the browser's data for `localhost:4747` deletes them.

## Develop

Run these inside `grimoire/`:

| Command | What it does |
|---|---|
| `npm run dev` | Serves the project at `localhost:5173` and shows changes at once |
| `npm run app` | Builds the final version and serves it at `localhost:4747` |
| `npm run test:unit` | Runs the tests |
| `npm run lint` | Checks the code and fixes what it can |

The two addresses do not share characters.

Made with [Vue](https://vuejs.org), [TypeScript](https://www.typescriptlang.org), [Vite](https://vite.dev) and [Tailwind CSS](https://tailwindcss.com). [Dexie](https://dexie.org) stores the characters, [PDF.js](https://mozilla.github.io/pdf.js/) reads the sheets, and [three.js](https://threejs.org) with [Rapier](https://rapier.rs) throws the dice. The compendium is written by `node scripts/build-compendium.mjs`.

## Credits

**Rules.** This work includes material taken from the System Reference Document 5.1 ("SRD 5.1") by Wizards of the Coast LLC and available at https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at https://creativecommons.org/licenses/by/4.0/legalcode. The texts in `grimoire/src/data` were taken from [5e-database](https://github.com/5e-bits/5e-database) and shortened.

**Miniatures.** Details of medieval manuscripts, in the public domain. Each one is listed with its source in [SOURCES.md](grimoire/src/assets/illuminations/SOURCES.md).

**Item pictures.** The reliefs in `grimoire/src/assets/items` and the dragon on `medal-monsters.webp` were made from [game-icons.net](https://game-icons.net) icons by Lorc, Delapouite, Skoll, Lucas, Willdabeast, Carl Olsen, John Redman, Sbed and Zajkonur, licensed under the [Creative Commons Attribution 3.0 License](https://creativecommons.org/licenses/by/3.0/).

**Letters.** [Grenze](https://fonts.google.com/specimen/Grenze) and [Grenze Gotisch](https://fonts.google.com/specimen/Grenze+Gotisch) by Omnibus-Type, under the SIL Open Font License 1.1.

Grimoire is a fan project. It is not made or endorsed by Wizards of the Coast.

<p align="center">
  <img src="docs/readme/colophon.webp" alt="May your twenties be natural and your ink never run dry.">
</p>
