// Chroma Game Module
// Match colors to pass through walls

import { Player } from '../../shared/player.js';
import { Renderer } from '../../shared/renderer.js';
import { UI } from '../../shared/ui.js';
import { Audio } from '../../engine/audio.js';
import { Input } from '../../engine/input.js';
import { Save } from '../../engine/persistence.js';
import { Particles } from '../../engine/particles.js';

const LEVELS_PER_WORLD = 5;
const MAX_LEVELS = 20;

export const ChromaGame = {
    id: 'chroma',
    name: 'Chroma',
    description: 'Match colors to pass through walls',

    // Game state
    walls: [],
    obstacles: [],
    gems: [],

    stats: {
        score: 0,
        gemsCollectedRun: 0,
        level: 1,
        world: 1,
        subLevel: 1,
        wallsSpawnedInLevel: 0,
        baseSpeed: 5,
        shiftCharge: 0
    },

    levelConfig: {
        wallsToSpawn: 5,
        availableColors: 2,
        spawnObstacles: false
    },

    engine: null,

    init(engine) {
        this.engine = engine;
        this.reset();

        // Setup input handlers
        Input.onSpace = () => this.onSpacePressed();
        Input.onShift = () => this.onShiftPressed();
    },

    reset() {
        this.walls = [];
        this.obstacles = [];
        this.gems = [];

        this.stats = {
            score: 0,
            gemsCollectedRun: 0,
            level: 1,
            world: 1,
            subLevel: 1,
            wallsSpawnedInLevel: 0,
            baseSpeed: 5,
            shiftCharge: 0
        };

        this.levelConfig = {
            wallsToSpawn: 5,
            availableColors: 2,
            spawnObstacles: false
        };

        Player.colorIndex = 0;
    },

    onStart(engine) {
        this.startLevel(1);
        UI.setHUDVisible(true);
    },

    onSpacePressed() {
        if (this.engine && this.engine.state === 'PLAYING') {
            this.cycleColor();
        } else if (this.engine && this.engine.state === 'GAMEOVER') {
            this.engine.restartCurrentGame();
        }
    },

    onShiftPressed() {
        if (this.engine && this.engine.state === 'PLAYING') {
            this.triggerSlowMo();
        }
    },

    cycleColor() {
        Player.cycleColor(this.levelConfig.availableColors);
        Particles.create(Player.x, Player.y, Renderer.getColorByIndex(Player.colorIndex), 8);
        Audio.playSound('cycle');
    },

    triggerSlowMo() {
        if (this.stats.shiftCharge >= 1000) {
            this.stats.shiftCharge -= 1000;
            this.engine.triggerSlowMo();
            this.updateShiftUI();
        }
    },

    startLevel(lvl) {
        this.stats.level = lvl;
        this.stats.world = Math.ceil(lvl / LEVELS_PER_WORLD);
        this.stats.subLevel = ((lvl - 1) % LEVELS_PER_WORLD) + 1;
        this.stats.wallsSpawnedInLevel = 0;

        this.walls = [];
        this.obstacles = [];
        this.gems = [];
        Particles.clear();

        this.stats.baseSpeed = 5 + (lvl * 0.35);
        this.levelConfig.wallsToSpawn = 8 + Math.floor(lvl / 2);

        // Color progression
        if (this.stats.world === 1) {
            this.levelConfig.availableColors = 2;
        } else if (this.stats.world <= 3) {
            this.levelConfig.availableColors = 3;
        } else {
            this.levelConfig.availableColors = 4;
        }

        this.levelConfig.spawnObstacles = (this.stats.world >= 2);

        Player.colorIndex = 0;
        this.engine.state = 'PLAYING';

        UI.hideLevelTransition();
        this.updateHUD();
        this.updateShiftUI();
    },

    update(speedMult, engine) {
        const canvas = engine.canvas;
        const currentSpeed = this.stats.baseSpeed * speedMult;

        // Update player
        Player.update(speedMult, {
            minX: Player.size / 2,
            maxX: canvas.width * 0.6,
            minY: Player.size / 2,
            maxY: canvas.height - Player.size / 2
        }, Input.keys);

        Player.updateTrail(engine.frameCount);

        // Spawning
        if (engine.state === 'PLAYING' && this.stats.wallsSpawnedInLevel < this.levelConfig.wallsToSpawn) {
            const spawnRate = Math.floor(1200 / this.stats.baseSpeed);

            if (engine.frameCount % spawnRate === 0) {
                this.spawnWall(canvas);
            }

            if (this.levelConfig.spawnObstacles) {
                const difficulty = (this.stats.level - 5) / 5;
                const chance = 0.01 + (difficulty * 0.02);
                if (Math.random() < chance) {
                    this.spawnObstacle(canvas);
                }
            }

            const gemChance = 0.005 + (this.stats.level * 0.001);
            if (Math.random() < gemChance) {
                this.spawnGem(canvas);
            }
        }

        // Check level complete
        if (engine.state === 'PLAYING' &&
            this.stats.wallsSpawnedInLevel === this.levelConfig.wallsToSpawn &&
            this.walls.length === 0) {
            this.levelComplete();
        }

        // Update walls
        for (let i = this.walls.length - 1; i >= 0; i--) {
            const wall = this.walls[i];
            wall.x -= currentSpeed;

            // Collision check
            if (!wall.passed &&
                Player.x + Player.size / 2 > wall.x &&
                Player.x - Player.size / 2 < wall.x + wall.width) {

                if (Player.colorIndex === wall.colorIndex) {
                    wall.passed = true;
                    const pts = 50 + (this.stats.level * 10);
                    this.stats.score += pts;
                    this.stats.shiftCharge += pts;
                    this.updateHUD();
                    this.updateShiftUI();
                    Particles.create(Player.x, Player.y, Renderer.getColorByIndex(wall.colorIndex), 5);
                    Audio.playSound('pass');
                } else {
                    engine.gameOver();
                }
            }

            if (wall.x + wall.width < 0) {
                this.walls.splice(i, 1);
            }
        }

        // Update obstacles
        const obstacleSpeed = currentSpeed * 1.3;
        for (let i = this.obstacles.length - 1; i >= 0; i--) {
            const obs = this.obstacles[i];
            obs.x -= obstacleSpeed;

            const dx = Player.x - (obs.x + obs.size / 2);
            const dy = Player.y - (obs.y + obs.size / 2);
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist < (Player.size / 2 + obs.size / 2 - 5)) {
                engine.gameOver();
            }

            if (obs.x + obs.size < 0) {
                this.obstacles.splice(i, 1);
            }
        }

        // Update gems
        for (let i = this.gems.length - 1; i >= 0; i--) {
            const gem = this.gems[i];
            gem.x -= currentSpeed;

            const dx = Player.x - (gem.x + gem.size / 2);
            const dy = Player.y - (gem.y + gem.size / 2);
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist < (Player.size / 2 + gem.size / 2)) {
                this.stats.gemsCollectedRun++;
                Save.addGems(1);
                this.updateHUD();
                Particles.create(gem.x, gem.y, '#FFFFFF', 10, 5);
                this.gems.splice(i, 1);
                Audio.playSound('gem');
            } else if (gem.x + gem.size < 0) {
                this.gems.splice(i, 1);
            }
        }
    },

    spawnWall(canvas) {
        const colorIndex = Math.floor(Math.random() * this.levelConfig.availableColors);
        this.walls.push({
            x: canvas.width,
            y: 0,
            width: 40,
            height: canvas.height,
            colorIndex: colorIndex,
            passed: false
        });
        this.stats.wallsSpawnedInLevel++;
    },

    spawnObstacle(canvas) {
        const size = 35;
        const yPos = Math.random() * (canvas.height - size - 40) + 20;
        this.obstacles.push({ x: canvas.width, y: yPos, size: size });
    },

    spawnGem(canvas) {
        const size = 20;
        const yPos = Math.random() * (canvas.height - size - 40) + 20;
        this.gems.push({ x: canvas.width, y: yPos, size: size });
    },

    levelComplete() {
        this.engine.state = 'TRANSITION';

        if (this.stats.level >= MAX_LEVELS) {
            this.engine.triggerVictory(this.stats.score, this.stats.gemsCollectedRun);
            return;
        }

        const isWorldComplete = (this.stats.level % LEVELS_PER_WORLD === 0);

        if (isWorldComplete) {
            UI.hideLevelTransition();
            const nextWorld = this.stats.world + 1;
            const nextLevel = this.stats.level + 1;

            this.engine.triggerIntroAnimation(() => {
                UI.showLevelTransition(`WORLD ${nextWorld}`, '');
                setTimeout(() => this.startLevel(nextLevel), 1500);
            });
        } else {
            let msg = 'Speed Increasing...';
            let msgColor = '#fff';

            if (this.stats.level === 5) {
                msg = 'ENTERING WORLD 2: RED CUBE HAZARDS DETECTED';
                msgColor = '#FF0055';
            } else if (this.stats.level === 10) {
                msg = 'ENTERING WORLD 3: YELLOW ENERGY DETECTED';
                msgColor = '#FFFF00';
            }

            UI.showLevelTransition(`WORLD ${this.stats.world}-${this.stats.subLevel} COMPLETE`, msg, msgColor);
            setTimeout(() => this.startLevel(this.stats.level + 1), 2000);
        }
    },

    onGameOver(engine) {
        Save.setHighScore(this.id, this.stats.score);
    },

    updateHUD() {
        const global = Save.getGlobal();
        UI.updateHUD({
            levelText: `WORLD ${this.stats.world}-${this.stats.subLevel}`,
            score: this.stats.score,
            gems: global.totalGems,
            progress: this.getWorldProgress()
        });
    },

    updateShiftUI() {
        UI.updateShiftMeter(this.stats.shiftCharge, 1000, this.engine.slowMo.active);
    },

    getWorldProgress() {
        const progressInLevel = this.stats.wallsSpawnedInLevel / this.levelConfig.wallsToSpawn;
        return ((this.stats.subLevel - 1) + progressInLevel) / LEVELS_PER_WORLD;
    },

    draw(ctx, engine) {
        const global = Save.getGlobal();
        const playerColor = Renderer.getColorByIndex(Player.colorIndex);

        // Draw walls
        this.walls.forEach(wall => {
            const wallColor = Renderer.getColorByIndex(wall.colorIndex);
            ctx.fillStyle = wall.passed ? 'rgba(255,255,255,0.1)' : wallColor;
            if (wall.passed) ctx.globalAlpha = 0.1;
            ctx.fillRect(wall.x, 0, wall.width, engine.canvas.height);
            ctx.globalAlpha = 1.0;
            if (!wall.passed) {
                ctx.fillStyle = 'rgba(255,255,255,0.3)';
                ctx.fillRect(wall.x + 10, 0, 5, engine.canvas.height);
            }
        });

        // Draw gems
        this.gems.forEach(gem => {
            ctx.save();
            ctx.translate(gem.x + gem.size / 2, gem.y + gem.size / 2);
            ctx.translate(0, Math.sin(engine.frameCount * 0.1) * 5);
            ctx.fillStyle = '#FFFFFF';
            ctx.shadowBlur = 15;
            ctx.shadowColor = '#00E5FF';
            ctx.beginPath();
            for (let i = 0; i < 6; i++) {
                ctx.lineTo(gem.size / 2 * Math.cos(i * Math.PI / 3), gem.size / 2 * Math.sin(i * Math.PI / 3));
            }
            ctx.fill();
            ctx.restore();
        });

        // Draw obstacles
        this.obstacles.forEach(obs => {
            ctx.fillStyle = '#FF0000';
            ctx.shadowBlur = 20;
            ctx.shadowColor = '#FF0000';
            ctx.fillRect(obs.x, obs.y, obs.size, obs.size);
            ctx.fillStyle = '#FF5555';
            ctx.shadowBlur = 0;
            ctx.fillRect(obs.x + 5, obs.y + 5, obs.size - 10, obs.size - 10);
        });

        // Draw trail
        Renderer.drawTrail(ctx, Player, global.equippedTrail, engine.frameCount, this.levelConfig.availableColors, global.equippedShape);

        // Draw player
        Renderer.drawPlayer(ctx, Player, global.equippedShape, playerColor);
    },

    getHUDConfig() {
        return {
            showWorldLevel: true,
            showScore: true,
            showGems: true,
            showProgress: true,
            showShiftMeter: true
        };
    }
};
