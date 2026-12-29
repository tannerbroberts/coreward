# Coreward

A free and open source roguelike tower defense for phones and desktops. Hold a wall for 20 waves while you draft weapons, upgrades and combos. There are no ads, purchases, accounts or tracking.

## Play

- Weapons fire on their own. Press and hold to aim the Railgun and Mortar yourself.
- Choose one of three upgrades each time you level up. You get three rerolls per run.
- An enemy's center shows the damage type that hurts it most. Its outline shows the type it resists.
- Three upgrades in each of two weapons can unlock a combo that links them.

Keyboard: `1` `2` `3` choose an upgrade, `R` rerolls, `P` pauses, `F` changes speed, `M` mutes.

## Develop

Needs Node 24 or later.

```sh
npm install
npm run dev
npm run build
npm run balance
```

`npm run balance` plays hundreds of runs without graphics and reports win rates, where runs end and how much damage each weapon does. Pass a run count with `npm run balance -- 500`.

## Add content

Content lives in `src/content` as plain data.

| File | Holds |
|---|---|
| `cards.ts` | Upgrades and combos |
| `enemies.ts` | Enemies, weaknesses and boss phases |
| `skills.ts` | Weapons, damage types and starting stats |
| `stages.ts` | Waves and difficulty growth |

The rules live in `src/sim` and never touch the screen. They use a fixed timestep and seeded randomness, so the same seed gives the same enemies. Drawing, sound and menus live in `src/view`.

Run `npm run balance` before and after a content change. At present, random picks win about 1 run in 4 and sensible picks about 3 in 4.

## License

Code: [AGPL-3.0-or-later](LICENSE). Art, sound and text: [CC BY-SA 4.0](ART-LICENSE.md). If you host a modified version, you must offer its source to your players.
