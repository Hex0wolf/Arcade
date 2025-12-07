# Claude Code Instructions for Chroma Arcade

## Project Overview

Chroma Arcade is a multi-game arcade platform built with vanilla HTML, CSS, and JavaScript. It uses a modular ES6 architecture where multiple games share common systems (player, shapes, trails, gems).

## Tech Stack

- **Rendering**: Canvas API
- **Audio**: Web Audio API (procedurally generated SFX, no audio files)
- **Persistence**: localStorage (key: `chromaArcadeData`)
- **Modules**: ES6 modules (requires local HTTP server)
- **Dependencies**: None (vanilla JS)

## Project Structure

```
/
├── index.html                    # Main entry point
├── css/
│   └── main.css                  # All styles
├── js/
│   ├── main.js                   # Entry point, game registration
│   ├── engine/
│   │   ├── core.js               # Game loop, state machine, canvas
│   │   ├── input.js              # Keyboard input handling
│   │   ├── audio.js              # Web Audio API sound generation
│   │   ├── persistence.js        # localStorage save/load
│   │   └── particles.js          # Particle effects system
│   ├── shared/
│   │   ├── player.js             # Player state and physics
│   │   ├── renderer.js           # Shape/trail rendering, definitions
│   │   ├── ui.js                 # DOM manipulation, screens, shop
│   │   └── shop.js               # Re-exports shapes/trails
│   └── games/
│       └── chroma/
│           └── chroma.js         # Chroma game implementation
├── README.md
└── claude.md
```

## Key Architecture

### Engine (js/engine/)

**core.js** - Central game engine:
- State machine: `MENU`, `PLAYING`, `GAMEOVER`, `SHOP`, `INFO`, `TEST_TRAIL`, `INTRO`, `TRANSITION`, `VICTORY`
- Game loop with requestAnimationFrame
- Screen shake, slow-mo effects
- Game registration and switching

**input.js** - Keyboard handling:
- Tracks WASD, Space, Shift, Escape
- Provides callbacks: `onSpace`, `onShift`, `onEscape`

**audio.js** - Procedural sound:
- Web Audio API oscillators
- Sound types: cycle, pass, gem, shift, fail, explosion, intro

**persistence.js** - Save system:
- New schema with global + per-game data
- Automatic migration from old format

**particles.js** - Visual effects:
- Particle creation, update, draw, clear

### Shared Systems (js/shared/)

**player.js** - Player entity:
- Position, velocity, physics
- Trail history
- Color cycling

**renderer.js** - Visual rendering:
- SHAPES: arrow, cube, sphere, star
- TRAILS: default, laser, spark, helix, ghost
- `drawPlayer()`, `drawTrail()` functions

**ui.js** - DOM management:
- Screen show/hide
- HUD updates
- Game selector rendering
- Shop rendering with TEST buttons

### Game Interface

Each game exports an object implementing:

```javascript
{
    id: 'game-id',
    name: 'Display Name',
    description: 'Short description',

    init(engine),              // Setup on registration
    reset(),                   // Reset for new run
    onStart(engine),           // Called when game begins
    update(speedMult, engine), // Game logic tick
    draw(ctx, engine),         // Render game elements
    onGameOver(engine),        // Called on death
    getHUDConfig()             // HUD visibility config
}
```

### Persistence Schema

```javascript
{
    global: {
        totalGems: 0,
        ownedShapes: ['arrow'],
        equippedShape: 'arrow',
        ownedTrails: ['default'],
        equippedTrail: 'default'
    },
    games: {
        chroma: { highScore: 0 }
    }
}
```

## Development Guidelines

- ES6 modules require a local HTTP server to run
- No external dependencies - keep it vanilla JS
- All audio is procedurally generated
- Maintain backward compatibility with save data
- New games should follow the game interface contract
- Shapes and trails are shared across all games

## Running Locally

```bash
python3 -m http.server 8080
# or
npx serve
```

Then open `http://localhost:8080`

## Adding a New Game

1. Create `js/games/your-game/your-game.js`
2. Implement the game interface
3. Register in `js/main.js`:
   ```javascript
   import { YourGame } from './games/your-game/your-game.js';
   Engine.registerGame(YourGame);
   ```
4. The game card will automatically appear on the main menu
