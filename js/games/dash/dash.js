// Dash Game Module
// Escape the maze while being chased

import { Player } from '../../shared/player.js';
import { Renderer } from '../../shared/renderer.js';
import { UI } from '../../shared/ui.js';
import { Audio } from '../../engine/audio.js';
import { Input } from '../../engine/input.js';
import { Save } from '../../engine/persistence.js';
import { Particles } from '../../engine/particles.js';

const TILE_SIZE = 40;
const MAZE_WIDTH = 20;  // tiles
const MAZE_HEIGHT = 50; // tiles per segment

export const DashGame = {
    id: 'dash',
    name: 'Dash',
    description: 'Escape the maze, outrun the chaser',

    // Game state
    maze: [],
    mazeOffset: 0,
    scrollSpeed: 1.5,

    chaser: {
        x: 0,
        y: 0,
        speed: 0.8,
        size: 28,
        pulsePhase: 0,
        graceTimer: 0  // Frames before chaser starts moving
    },

    dash: {
        active: false,
        timer: 0,
        duration: 12,      // frames
        distance: 120,     // pixels
        direction: { x: 0, y: 0 },
        cooldown: 0,
        cooldownMax: 15    // short cooldown to prevent spam
    },

    stats: {
        score: 0,
        distance: 0,
        gemsCollectedRun: 0,
        level: 1
    },

    gems: [],
    engine: null,

    init(engine) {
        this.engine = engine;
        this.reset();

        // Setup input handlers
        Input.onSpace = () => this.onSpacePressed();
    },

    reset() {
        this.maze = [];
        this.mazeOffset = 0;
        this.scrollSpeed = 1.5;
        this.gems = [];

        this.chaser = {
            x: 0,
            y: 0,
            speed: 0.8,
            size: 28,
            pulsePhase: 0,
            graceTimer: 180  // 3 seconds at 60fps before chaser moves
        };

        this.dash = {
            active: false,
            timer: 0,
            duration: 12,
            distance: 120,
            direction: { x: 0, y: 0 },
            cooldown: 0,
            cooldownMax: 15
        };

        this.stats = {
            score: 0,
            distance: 0,
            gemsCollectedRun: 0,
            level: 1
        };
    },

    onStart(engine) {
        const canvas = engine.canvas;

        // Generate initial maze
        this.generateMaze();

        // Start maze offset so player begins near bottom of maze
        this.mazeOffset = (MAZE_HEIGHT - 15) * TILE_SIZE;

        // Find a valid starting position for player (center of screen)
        const startTileX = Math.floor(MAZE_WIDTH / 2);
        Player.reset(
            startTileX * TILE_SIZE + TILE_SIZE / 2,
            canvas.height * 0.7
        );
        Player.colorIndex = -1; // White color (no color cycling)

        // Position chaser well below screen to give player time
        this.chaser.x = Player.x;
        this.chaser.y = canvas.height + 400;

        UI.setHUDVisible(true);
        // Hide shift meter - Dash doesn't use it
        UI.hideShiftMeter();
        this.updateHUD();
    },

    onSpacePressed() {
        if (this.engine && this.engine.state === 'PLAYING') {
            this.triggerDash();
        } else if (this.engine && this.engine.state === 'GAMEOVER') {
            this.engine.restartCurrentGame();
        }
    },

    triggerDash() {
        if (this.dash.active || this.dash.cooldown > 0) return;

        // Get dash direction from current input
        let dx = 0, dy = 0;
        if (Input.keys.up) dy = -1;
        if (Input.keys.down) dy = 1;
        if (Input.keys.left) dx = -1;
        if (Input.keys.right) dx = 1;

        // Default to up if no direction held
        if (dx === 0 && dy === 0) {
            dy = -1;
        }

        // Normalize diagonal
        if (dx !== 0 && dy !== 0) {
            const len = Math.sqrt(dx * dx + dy * dy);
            dx /= len;
            dy /= len;
        }

        this.dash.active = true;
        this.dash.timer = this.dash.duration;
        this.dash.direction = { x: dx, y: dy };
        this.dash.cooldown = this.dash.cooldownMax;

        Audio.playSound('dash');

        // Create dash particles
        Particles.create(Player.x, Player.y, '#FFFFFF', 8, 3);
    },

    generateMaze() {
        // Generate a maze using a modified recursive backtracker
        // Creates corridors that generally allow upward movement

        const height = MAZE_HEIGHT;
        const width = MAZE_WIDTH;

        // Initialize with walls
        const grid = [];
        for (let y = 0; y < height; y++) {
            grid[y] = [];
            for (let x = 0; x < width; x++) {
                grid[y][x] = 1; // 1 = wall
            }
        }

        // Carve paths using recursive backtracker
        const stack = [];
        const startX = Math.floor(width / 2);
        const startY = height - 2;

        grid[startY][startX] = 0;
        stack.push({ x: startX, y: startY });

        while (stack.length > 0) {
            const current = stack[stack.length - 1];
            const neighbors = this.getUnvisitedNeighbors(grid, current.x, current.y, width, height);

            if (neighbors.length === 0) {
                stack.pop();
            } else {
                // Bias toward going up
                neighbors.sort((a, b) => {
                    if (a.y < current.y && b.y >= current.y) return -1;
                    if (b.y < current.y && a.y >= current.y) return 1;
                    return Math.random() - 0.5;
                });

                const next = neighbors[Math.random() < 0.7 ? 0 : Math.floor(Math.random() * neighbors.length)];

                // Carve path
                const midX = current.x + (next.x - current.x) / 2;
                const midY = current.y + (next.y - current.y) / 2;
                grid[Math.floor(midY)][Math.floor(midX)] = 0;
                grid[next.y][next.x] = 0;

                stack.push(next);
            }
        }

        // Ensure borders are walls except entry/exit
        for (let y = 0; y < height; y++) {
            grid[y][0] = 1;
            grid[y][width - 1] = 1;
        }

        // Create wider corridors by removing some walls
        for (let y = 2; y < height - 2; y++) {
            for (let x = 2; x < width - 2; x++) {
                if (grid[y][x] === 1) {
                    // Count adjacent open spaces
                    let openCount = 0;
                    if (grid[y-1][x] === 0) openCount++;
                    if (grid[y+1][x] === 0) openCount++;
                    if (grid[y][x-1] === 0) openCount++;
                    if (grid[y][x+1] === 0) openCount++;

                    // Remove wall if it would widen a corridor
                    if (openCount >= 2 && Math.random() < 0.3) {
                        grid[y][x] = 0;
                    }
                }
            }
        }

        // Clear starting area at bottom (5 rows of open space in center)
        for (let y = height - 6; y < height; y++) {
            for (let x = Math.floor(width / 2) - 3; x <= Math.floor(width / 2) + 3; x++) {
                if (x > 0 && x < width - 1) {
                    grid[y][x] = 0;
                }
            }
        }

        // Add some gems in open areas
        for (let y = 5; y < height - 5; y++) {
            for (let x = 2; x < width - 2; x++) {
                if (grid[y][x] === 0 && Math.random() < 0.02) {
                    this.gems.push({
                        x: x * TILE_SIZE + TILE_SIZE / 2,
                        y: y * TILE_SIZE + TILE_SIZE / 2,
                        size: 15,
                        collected: false
                    });
                }
            }
        }

        this.maze = grid;
    },

    getUnvisitedNeighbors(grid, x, y, width, height) {
        const neighbors = [];
        const directions = [
            { dx: 0, dy: -2 },  // up
            { dx: 0, dy: 2 },   // down
            { dx: -2, dy: 0 },  // left
            { dx: 2, dy: 0 }    // right
        ];

        for (const dir of directions) {
            const nx = x + dir.dx;
            const ny = y + dir.dy;

            if (nx > 0 && nx < width - 1 && ny > 0 && ny < height - 1) {
                if (grid[ny][nx] === 1) {
                    neighbors.push({ x: nx, y: ny });
                }
            }
        }

        return neighbors;
    },

    update(speedMult, engine) {
        const canvas = engine.canvas;

        // Update dash cooldown
        if (this.dash.cooldown > 0) {
            this.dash.cooldown--;
        }

        // Handle dash movement
        if (this.dash.active) {
            this.dash.timer--;

            const dashSpeed = this.dash.distance / this.dash.duration;
            const newX = Player.x + this.dash.direction.x * dashSpeed;
            const newY = Player.y + this.dash.direction.y * dashSpeed;

            // Check collision before moving
            if (!this.checkWallCollision(newX, newY, Player.size / 2)) {
                Player.x = newX;
                Player.y = newY;
            } else {
                // Hit wall, end dash early
                this.dash.active = false;
                this.dash.timer = 0;
            }

            if (this.dash.timer <= 0) {
                this.dash.active = false;
            }

            // Dash particles
            if (engine.frameCount % 2 === 0) {
                Particles.create(Player.x, Player.y, '#FFFFFF', 2, 2);
            }
        } else {
            // Normal movement
            const moveSpeed = 4 * speedMult;
            let dx = 0, dy = 0;

            if (Input.keys.up) dy = -moveSpeed;
            if (Input.keys.down) dy = moveSpeed;
            if (Input.keys.left) dx = -moveSpeed;
            if (Input.keys.right) dx = moveSpeed;

            // Check X movement
            if (dx !== 0 && !this.checkWallCollision(Player.x + dx, Player.y, Player.size / 2)) {
                Player.x += dx;
            }

            // Check Y movement
            if (dy !== 0 && !this.checkWallCollision(Player.x, Player.y + dy, Player.size / 2)) {
                Player.y += dy;
            }
        }

        // Clamp player to screen
        Player.x = Math.max(Player.size / 2, Math.min(canvas.width - Player.size / 2, Player.x));
        Player.y = Math.max(Player.size / 2, Math.min(canvas.height - Player.size / 2, Player.y));

        // Scroll maze down
        this.mazeOffset += this.scrollSpeed * speedMult;
        this.stats.distance += this.scrollSpeed * speedMult;
        this.stats.score = Math.floor(this.stats.distance / 10);

        // Update chaser
        this.updateChaser(speedMult, canvas);

        // Check if chaser caught player
        const chaserDist = Math.sqrt(
            Math.pow(Player.x - this.chaser.x, 2) +
            Math.pow(Player.y - this.chaser.y, 2)
        );
        if (chaserDist < (Player.size / 2 + this.chaser.size / 2)) {
            engine.gameOver();
            return;
        }

        // Update gems
        this.updateGems();

        // Increase difficulty over time
        if (this.stats.distance > this.stats.level * 1000) {
            this.stats.level++;
            this.scrollSpeed += 0.2;
            this.chaser.speed += 0.1;
        }

        // Update trail
        Player.updateTrail(engine.frameCount);

        this.updateHUD();
    },

    checkWallCollision(x, y, radius) {
        // Convert world position to tile position
        const tileX = Math.floor(x / TILE_SIZE);
        const tileY = Math.floor((y + this.mazeOffset) / TILE_SIZE);

        // Check surrounding tiles
        for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
                const checkX = tileX + dx;
                const checkY = tileY + dy;

                if (checkY >= 0 && checkY < this.maze.length &&
                    checkX >= 0 && checkX < MAZE_WIDTH) {
                    if (this.maze[checkY][checkX] === 1) {
                        // Wall tile - check actual collision
                        const wallLeft = checkX * TILE_SIZE;
                        const wallRight = wallLeft + TILE_SIZE;
                        const wallTop = checkY * TILE_SIZE - this.mazeOffset;
                        const wallBottom = wallTop + TILE_SIZE;

                        // Circle-rect collision
                        const closestX = Math.max(wallLeft, Math.min(x, wallRight));
                        const closestY = Math.max(wallTop, Math.min(y, wallBottom));
                        const dist = Math.sqrt(Math.pow(x - closestX, 2) + Math.pow(y - closestY, 2));

                        if (dist < radius) {
                            return true;
                        }
                    }
                }
            }
        }
        return false;
    },

    updateChaser(speedMult, canvas) {
        // Grace period - chaser doesn't move yet
        if (this.chaser.graceTimer > 0) {
            this.chaser.graceTimer--;
            return;
        }

        // Chaser moves toward player
        const dx = Player.x - this.chaser.x;
        const dy = Player.y - this.chaser.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist > 0) {
            const speed = this.chaser.speed * speedMult;

            // Move toward player, but also check walls
            let moveX = (dx / dist) * speed;
            let moveY = (dy / dist) * speed;

            // Chaser is slightly affected by walls but can clip through slowly
            if (!this.checkWallCollision(this.chaser.x + moveX, this.chaser.y, this.chaser.size / 3)) {
                this.chaser.x += moveX;
            } else {
                this.chaser.x += moveX * 0.3; // Slow through walls
            }

            if (!this.checkWallCollision(this.chaser.x, this.chaser.y + moveY, this.chaser.size / 3)) {
                this.chaser.y += moveY;
            } else {
                this.chaser.y += moveY * 0.3;
            }
        }

        // Also push chaser up with scroll (so it doesn't fall behind too much)
        this.chaser.y -= this.scrollSpeed * speedMult * 0.3;

        // Keep chaser below screen initially, gradually let it catch up
        this.chaser.y = Math.min(this.chaser.y, canvas.height + 100);

        // Pulse animation
        this.chaser.pulsePhase += 0.1;
    },

    updateGems() {
        for (let i = this.gems.length - 1; i >= 0; i--) {
            const gem = this.gems[i];

            // Adjust gem position for scroll
            const gemScreenY = gem.y - this.mazeOffset;

            // Check collection
            const dx = Player.x - gem.x;
            const dy = Player.y - gemScreenY;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist < (Player.size / 2 + gem.size / 2)) {
                this.stats.gemsCollectedRun++;
                Save.addGems(1);
                Particles.create(gem.x, gemScreenY, '#00E5FF', 10, 5);
                Audio.playSound('gem');
                this.gems.splice(i, 1);
                continue;
            }

            // Remove gems that scrolled off screen
            if (gemScreenY > this.engine.canvas.height + 50) {
                this.gems.splice(i, 1);
            }
        }
    },

    onGameOver(engine) {
        Save.setHighScore(this.id, this.stats.score);
    },

    updateHUD() {
        const global = Save.getGlobal();
        UI.updateHUD({
            levelText: `LEVEL ${this.stats.level}`,
            score: this.stats.score,
            gems: global.totalGems,
            progress: (this.stats.distance % 1000) / 1000
        });
    },

    draw(ctx, engine) {
        const global = Save.getGlobal();

        // Draw maze
        this.drawMaze(ctx);

        // Draw gems
        this.gems.forEach(gem => {
            const screenY = gem.y - this.mazeOffset;
            if (screenY > -50 && screenY < engine.canvas.height + 50) {
                ctx.save();
                ctx.translate(gem.x, screenY);
                ctx.fillStyle = '#00E5FF';
                ctx.shadowBlur = 15;
                ctx.shadowColor = '#00E5FF';
                ctx.beginPath();
                for (let i = 0; i < 6; i++) {
                    ctx.lineTo(
                        gem.size / 2 * Math.cos(i * Math.PI / 3),
                        gem.size / 2 * Math.sin(i * Math.PI / 3)
                    );
                }
                ctx.closePath();
                ctx.fill();
                ctx.restore();
            }
        });

        // Draw chaser
        this.drawChaser(ctx);

        // Draw trail (white)
        Renderer.drawTrail(ctx, Player, global.equippedTrail, engine.frameCount, 1, global.equippedShape);

        // Draw player (white)
        ctx.save();

        // Dash stretch effect
        if (this.dash.active) {
            const stretch = 1 + (this.dash.timer / this.dash.duration) * 0.5;
            const angle = Math.atan2(this.dash.direction.y, this.dash.direction.x);
            ctx.translate(Player.x, Player.y);
            ctx.rotate(angle);
            ctx.scale(stretch, 1 / stretch);
            ctx.translate(-Player.x, -Player.y);
        }

        Renderer.drawPlayer(ctx, Player, global.equippedShape, '#FFFFFF');
        ctx.restore();
    },

    drawMaze(ctx) {
        const startTileY = Math.floor(this.mazeOffset / TILE_SIZE);
        const endTileY = startTileY + Math.ceil(this.engine.canvas.height / TILE_SIZE) + 2;

        ctx.fillStyle = '#1a1a2e';

        for (let tileY = startTileY; tileY < endTileY && tileY < this.maze.length; tileY++) {
            if (tileY < 0) continue;

            const screenY = tileY * TILE_SIZE - this.mazeOffset;

            for (let tileX = 0; tileX < MAZE_WIDTH; tileX++) {
                if (this.maze[tileY] && this.maze[tileY][tileX] === 1) {
                    const screenX = tileX * TILE_SIZE;

                    // Draw wall with slight gradient
                    ctx.fillStyle = '#1a1a2e';
                    ctx.fillRect(screenX, screenY, TILE_SIZE, TILE_SIZE);

                    // Wall edge highlight
                    ctx.fillStyle = '#2a2a4e';
                    ctx.fillRect(screenX, screenY, TILE_SIZE, 2);
                    ctx.fillRect(screenX, screenY, 2, TILE_SIZE);
                }
            }
        }

        // Draw border walls
        ctx.fillStyle = '#0f0f1a';
        ctx.fillRect(0, 0, TILE_SIZE * 0.5, this.engine.canvas.height);
        ctx.fillRect(this.engine.canvas.width - TILE_SIZE * 0.5, 0, TILE_SIZE * 0.5, this.engine.canvas.height);
    },

    drawChaser(ctx) {
        const pulse = Math.sin(this.chaser.pulsePhase) * 0.2 + 1;
        const size = this.chaser.size * pulse;

        ctx.save();
        ctx.translate(this.chaser.x, this.chaser.y);

        // Glow
        ctx.shadowBlur = 30;
        ctx.shadowColor = '#FF0055';

        // Body
        ctx.fillStyle = '#FF0055';
        ctx.beginPath();
        ctx.arc(0, 0, size / 2, 0, Math.PI * 2);
        ctx.fill();

        // Inner eye
        ctx.fillStyle = '#FF3377';
        ctx.beginPath();
        ctx.arc(0, 0, size / 4, 0, Math.PI * 2);
        ctx.fill();

        // Menacing core
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(0, 0, size / 8, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    },

    getHUDConfig() {
        return {
            showWorldLevel: true,
            showScore: true,
            showGems: true,
            showProgress: true,
            showShiftMeter: false
        };
    }
};
