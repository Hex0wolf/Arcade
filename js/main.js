// Main entry point
// Initializes engine and registers games

import { Engine } from './engine/core.js';
import { ChromaGame } from './games/chroma/chroma.js';
import { DashGame } from './games/dash/dash.js';

// Register all games
Engine.registerGame(ChromaGame);
Engine.registerGame(DashGame);

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    Engine.init();
});
