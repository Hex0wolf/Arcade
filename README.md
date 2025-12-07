# Chroma Arcade

## 1. Overview

**Chroma Arcade** is a multi-game arcade platform built with vanilla HTML, CSS, and JavaScript. The platform features a modular architecture that allows multiple games to share common systems like player controls, shapes, trails, and gem currency.

The platform uses ES6 modules and requires a local HTTP server to run (due to browser CORS restrictions on module loading from file:// URLs).

## 2. Current Games

### Chroma
A fast-paced, retro-futuristic arcade game where players pilot a shape through a series of colored walls. The core mechanic revolves around changing the player's color to match the upcoming wall, requiring quick reflexes and pattern recognition.

**Controls:**
- **WASD Keys**: Move the player Up, Left, Down, and Right
- **Spacebar**: Cycle to the next available color
- **Shift Key**: Activate the "Shift" slow-time ability

**Gameplay:**
- Match your color to pass through walls
- Avoid red cube hazards (World 2+)
- Collect gems for currency
- Complete 5 sub-levels per world
- Speed increases with progression

**Color Progression:**
- World 1: Red, Blue
- Worlds 2-3: Red, Blue, Green
- World 4+: Red, Blue, Green, Yellow

## 3. Shared Systems

### Player & Movement
All games share the same player movement physics (WASD controls) and visual customization.

### Shop System
A shared shop accessible from the main menu:

**Shapes:**
- Arrow (Default, Free)
- Cube (10 gems)
- Sphere (20 gems)
- Star (30 gems)

**Trails:**
- **Default** (Free): Classic fading circles
- **Laser** (20 gems): Solid glowing line with bright core
- **Spark** (25 gems): Animated scattered particles
- **Helix** (35 gems): Two intertwining spiral strands
- **Ghost** (50 gems): Fading silhouettes of player shape

**Trail Test Mode:** Each trail has a TEST button to preview before purchasing. Press ESC to exit test mode.

### Gems & Currency
Gems are collected during gameplay and persist across all games. They can be spent in the shop on cosmetic upgrades.

### Shift Ability
The slow-time ability charges as you score points (1000 points to fill). Press Shift to activate.

## 4. Running the Game

Since the game uses ES6 modules, you need a local HTTP server:

```bash
# Using Python 3
python3 -m http.server 8080

# Using Node.js (npx)
npx serve

# Using PHP
php -S localhost:8080
```

Then open `http://localhost:8080` in your browser.

## 5. Project Structure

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
│   │   ├── renderer.js           # Shape/trail drawing
│   │   ├── ui.js                 # DOM manipulation, screens
│   │   └── shop.js               # Shop re-exports
│   └── games/
│       └── chroma/
│           └── chroma.js         # Chroma game logic
├── README.md
└── claude.md
```

## 6. Adding New Games

To add a new game, create a module in `js/games/` that exports an object implementing:

```javascript
export const MyGame = {
    id: 'my-game',
    name: 'My Game',
    description: 'Short description',

    init(engine) { },           // Setup game state
    reset() { },                // Reset for new run
    onStart(engine) { },        // Called when game begins
    update(speedMult, engine) { },  // Game logic tick
    draw(ctx, engine) { },      // Render game elements
    onGameOver(engine) { },     // Called on death
    getHUDConfig() { }          // HUD element visibility
};
```

Then register it in `js/main.js`:

```javascript
import { MyGame } from './games/my-game/my-game.js';
Engine.registerGame(MyGame);
```

## 7. Technical Details

### Audio
All sound effects are procedurally generated using the Web Audio API - no audio files needed.

### Persistence
Player data is saved to `localStorage` with the key `chromaArcadeData`:
- Global: gems, owned shapes/trails, equipped items
- Per-game: high scores

### Browser Compatibility
Requires a modern browser with ES6 module support (Chrome, Firefox, Safari, Edge).
