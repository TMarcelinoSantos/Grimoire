# grimoire

This template should help get you started developing with Vue 3 in Vite.

## Recommended IDE Setup

[VS Code](https://code.visualstudio.com/) + [Vue (Official)](https://marketplace.visualstudio.com/items?itemName=Vue.volar) (and disable Vetur).

## Recommended Browser Setup

- Chromium-based browsers (Chrome, Edge, Brave, etc.):
  - [Vue.js devtools](https://chromewebstore.google.com/detail/vuejs-devtools/nhdogjmejiglipccpnnnanhbledajbpd)
  - [Turn on Custom Object Formatter in Chrome DevTools](http://bit.ly/object-formatters)
- Firefox:
  - [Vue.js devtools](https://addons.mozilla.org/en-US/firefox/addon/vue-js-devtools/)
  - [Turn on Custom Object Formatter in Firefox DevTools](https://fxdx.dev/firefox-devtools-custom-object-formatters/)

## Type Support for `.vue` Imports in TS

TypeScript cannot handle type information for `.vue` imports by default, so we replace the `tsc` CLI with `vue-tsc` for type checking. In editors, we need [Volar](https://marketplace.visualstudio.com/items?itemName=Vue.volar) to make the TypeScript language service aware of `.vue` types.

## Customize configuration

See [Vite Configuration Reference](https://vite.dev/config/).

## Project Setup

```sh
npm install
```

### Compile and Hot-Reload for Development

```sh
npm run dev
```

### Install as an App on This Computer

```sh
npm run app
```

Press "Install app" at the top right (Chrome or Edge). After that the app opens from the Start menu, without a network, and this command can be stopped. To update the installed app, run the command again, open the app, close it and open it once more. Characters are kept per address, so the installed app (`localhost:4747`) does not share them with `npm run dev`.

### Type-Check, Compile and Minify for Production

```sh
npm run build
```

### Run Unit Tests with [Vitest](https://vitest.dev/)

```sh
npm run test:unit
```

### Lint with [ESLint](https://eslint.org/)

```sh
npm run lint
```

## Credits

Spell and condition details in `src/data/srd-*.json` and the compendium articles in `src/data/compendium` (written by `node scripts/build-compendium.mjs`) were taken from [5e-database](https://github.com/5e-bits/5e-database) and shortened.

This work includes material taken from the System Reference Document 5.1 ("SRD 5.1") by Wizards of the Coast LLC and available at https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at https://creativecommons.org/licenses/by/4.0/legalcode.

The miniatures in the compendium come from medieval manuscripts in the public domain, listed in `src/assets/illuminations/SOURCES.md`. Item pictures in `src/assets/items` and the dragon on `src/assets/carved/medal-monsters.webp` are reliefs made from [game-icons.net](https://game-icons.net) icons by Lorc, Delapouite, Skoll, Lucas, Willdabeast, Carl Olsen, John Redman, Sbed and Zajkonur, licensed under the [Creative Commons Attribution 3.0 License](https://creativecommons.org/licenses/by/3.0/).
