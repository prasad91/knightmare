# Knightmare

Two knights, one 8×8 board, and fewer places to land after every turn. Capture your opponent before the board closes in.

**[Play Knightmare](https://hold-your-horses-48.restfulcoati6.chatgpt.site)** · [Run locally](#run-locally) · [Game rules](#game-rules)

## Game rules

- **Jump** like a chess knight. Move two squares in one direction and one sideways. Land on the other knight to win.
- **Lock** the square you leave. Both players can jump over locked squares, but neither can land there until they reopen.
- **Sudden Death** always applies. If you have no legal moves, you lose the round.

With standard opposite corners and knight jumps alone, only the second player can capture. Turn on **Power Move** to give both players a chance to capture. A knight jump switches square color, while a diagonal step keeps the same color. Save it to escape a trap or change the chase.

## Ways to play

At launch choose **Single Game** for one untimed round or **Tournament** for Best of 3, Blitz, or both. Return Home to change modes. Single Game has the four board options below. Tournament has its own format settings. Joining a room uses the host’s mode.

Select **vs CPU** and choose Easy, Medium or Hard, or choose **Host room**. You can also open **Game Room** directly from Home. Share the six-character code with a friend who selects **Game Room → Join room**. Play starts when the guest joins.

The Heather layout keeps the score above the board and the turn below it. Open the three-dot menu for settings, rules, Revive, preferences, and your scorecard. Blitz timers continue while you browse. Home also offers direct access to rules, scores, and preferences.

Combine any of these settings before a match.

| Option | Effect |
| --- | --- |
| Decay | Trail locks reopen after five subsequent moves by either player combined. Each lock shows the remaining count. |
| Minefield | Eight random squares are blocked for the round. Both players keep their opening moves. |
| Power Move (off by default) | Each player gets one diagonal step per round. Tap a diamond to land on an empty, unlocked square. This move cannot capture. |
| Random start | Start each round with the knights well separated on new squares. |

### Tournament options

Choose at least one format in Tournament mode, against the CPU or in a room.

| Option | Effect |
| --- | --- |
| Blitz | Each turn lasts 10 seconds. Running out of time loses the round. |
| Best of 3 | Alternate starters. First to two wins takes the series. |

### Easy and Medium CPU tools

- **Revive** reopens one trail lock per round without spending your turn. Use it before you are trapped. Mines cannot be revived.
- **Hint** outlines a suggested legal move in blue.
- **Threats** marks moves that allow immediate capture with a red exclamation point. Tap the control to toggle warnings.

These tools are unavailable on Hard and in online rooms.

The scorecard tracks wins, losses, draws, streaks, badges and the latest 100 matches. Scores are saved per name in the current browser. A blank name defaults to `noname`. Room opponents can see your chosen name.

## Run locally

Use Node.js 24 or later. The local server uses built-in Node modules, so no dependency installation or cloud account is needed.

```sh
git clone https://github.com/prasad91/knightmare.git
cd knightmare
npm start
```

Open [http://127.0.0.1:8787](http://127.0.0.1:8787). For a multiplayer test, open a second browser profile or private window and join using the room code. Local rooms are held in memory and disappear when the server stops. Restart after editing source files.

Run `npm test` to build the game and exercise the room API, including seat limits, turn order, step usage and synchronized moves. Controller tests also cover navigation, training tools, Blitz, scores, room invitations and rematches.

## How it works

| File | Responsibility |
| --- | --- |
| [src/index.html](src/index.html) | Screen layouts, tutorial and scorecard |
| [src/heather.css](src/heather.css) | Responsive Heather design and board states |
| [src/game.js](src/game.js) | Shared move rules, CPU search, animations, audio and client state |
| [src/server.js](src/server.js) | Room membership, move validation, timers, rematches and revision checks |
| [drizzle/0000_rooms.sql](drizzle/0000_rooms.sql) | Room database schema |
| [build.cjs](build.cjs) | Embeds the client and shared rules in a single Worker module |
| [dev.mjs](dev.mjs) and [database.mjs](database.mjs) | Loopback development server and SQLite adapter |

The browser polls the room API for updates. The server validates moves against the stored round and rejects stale revisions. Room records expire after 24 hours without a state change.

## Hosting

Run `npm run build` to generate `dist/server/index.js`. To host the complete game, use that module as the Cloudflare Worker entry point, bind a D1 database as `DB`, and apply [the SQL migration](drizzle/0000_rooms.sql) to the empty database before serving traffic. The page and the `/room` endpoint share an origin. Static hosting alone cannot run multiplayer rooms.

Keep credentials, database exports and local deployment configuration out of Git.
