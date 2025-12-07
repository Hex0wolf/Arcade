// Core engine module
// Manages game state, canvas, main loop, and screen shake

import { Input } from './input.js';
import { Audio } from './audio.js';
import { Save } from './persistence.js';
import { Particles } from './particles.js';
import { Player } from '../shared/player.js';
import { Renderer } from '../shared/renderer.js';
import { UI } from '../shared/ui.js';

export const Engine = {
    // Canvas
    canvas: null,
    ctx: null,

    // State
    state: 'MENU', // MENU, PLAYING, GAMEOVER, SHOP, INFO, TEST_TRAIL, INTRO, TRANSITION, VICTORY
    currentGame: null,
    registeredGames: {},

    // Timing
    frameCount: 0,
    lastTime: 0,
    deltaTime: 0,

    // Screen shake
    screenShake: {
        timer: 0,
        magnitude: 0
    },

    // Slow motion
    slowMo: {
        active: false,
        timer: 0,
        duration: 360,
        factor: 0.4
    },

    // Intro animation
    introOrbs: [],
    introCallback: null,

    // Trail test
    testTrailId: null,

    init() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');

        Input.init();
        Save.load();
        UI.init();

        // Setup input callbacks
        Input.onEscape = () => this.handleEscape();

        this.setupMenuHandlers();
        this.updateMenuUI();
        this.loop();
    },

    registerGame(game) {
        this.registeredGames[game.id] = game;
    },

    setupMenuHandlers() {
        // These are called from HTML onclick
        window.startGame = (gameId) => this.startGame(gameId);
        window.restartGame = () => this.restartCurrentGame();
        window.goToMenu = () => this.returnToMenu();
        window.openShop = () => this.openShop();
        window.closeShop = () => this.closeShop();
        window.openInfo = () => this.openInfo();
        window.closeInfo = () => this.closeInfo();
        window.startTrailTest = (trailId) => this.startTrailTest(trailId);
    },

    startGame(gameId) {
        Audio.init();

        const game = this.registeredGames[gameId];
        if (!game) {
            console.error(`Game '${gameId}' not found`);
            return;
        }

        this.currentGame = game;
        game.init(this);

        UI.hideAllScreens();
        this.triggerIntroAnimation(() => {
            game.onStart(this);
            this.state = 'PLAYING';
        });
    },

    restartCurrentGame() {
        if (this.currentGame) {
            this.startGame(this.currentGame.id);
        }
    },

    returnToMenu() {
        this.state = 'MENU';
        this.currentGame = null;
        this.slowMo.active = false;
        UI.hideAllScreens();
        UI.showScreen('startScreen');
        UI.hideHUD();
        this.updateMenuUI();
    },

    openShop() {
        this.state = 'SHOP';
        UI.hideAllScreens();
        UI.showScreen('shopScreen');
        UI.renderShop(Save.getGlobal(), this);
    },

    closeShop() {
        this.state = 'MENU';
        UI.hideAllScreens();
        UI.showScreen('startScreen');
    },

    openInfo() {
        this.state = 'INFO';
        UI.hideAllScreens();
        UI.showScreen('infoScreen');
    },

    closeInfo() {
        this.state = 'MENU';
        UI.hideAllScreens();
        UI.showScreen('startScreen');
    },

    startTrailTest(trailId) {
        Audio.init();
        this.testTrailId = trailId;
        this.state = 'TEST_TRAIL';

        UI.hideAllScreens();
        UI.showTestHint();

        Player.reset(this.canvas.width / 2, this.canvas.height / 2);
        Particles.clear();
    },

    exitTrailTest() {
        this.state = 'MENU';
        this.testTrailId = null;
        Player.trail = [];
        Input.reset();
        UI.hideTestHint();
        this.openShop();
    },

    handleEscape() {
        if (this.state === 'TEST_TRAIL') {
            this.exitTrailTest();
        }
    },

    triggerIntroAnimation(callback) {
        this.state = 'INTRO';
        this.introCallback = callback;
        Audio.playSound('intro');

        this.introOrbs = [];
        for (let i = 0; i < 50; i++) {
            const angle = Math.random() * Math.PI * 2;
            const radius = Math.random() * 200 + 400;
            this.introOrbs.push({
                x: this.canvas.width / 2 + Math.cos(angle) * radius,
                y: this.canvas.height / 2 + Math.sin(angle) * radius,
                size: Math.random() * 3 + 1,
                color: Renderer.getColorByIndex(Math.floor(Math.random() * 4))
            });
        }

        setTimeout(() => {
            if (this.state !== 'INTRO') return;
            this.introOrbs = [];

            Player.reset(this.canvas.width / 2, this.canvas.height / 2);

            this.triggerScreenShake(30, 12);
            Audio.playSound('explosion');
            Particles.create(Player.x, Player.y, '#FFFFFF', 50, 20);

            if (this.introCallback) {
                this.introCallback();
                this.introCallback = null;
            }
        }, 3000);
    },

    triggerScreenShake(duration, magnitude) {
        this.screenShake.timer = duration;
        this.screenShake.magnitude = magnitude;
    },

    triggerSlowMo() {
        this.slowMo.active = true;
        this.slowMo.timer = this.slowMo.duration;
        UI.setWarpOverlay(true);
        Audio.playSound('shift');
    },

    gameOver() {
        Audio.playSound('fail');
        this.state = 'GAMEOVER';
        this.slowMo.active = false;
        UI.setWarpOverlay(false);

        let score = 0;
        let highScore = 0;

        if (this.currentGame) {
            this.currentGame.onGameOver(this);
            score = this.currentGame.stats?.score || 0;
            const gameData = Save.getGameData(this.currentGame.id);
            highScore = gameData.highScore || 0;
        }

        UI.showGameOver(score, highScore);
    },

    triggerVictory(score, gemsCollected) {
        this.state = 'VICTORY';

        if (this.currentGame) {
            Save.setHighScore(this.currentGame.id, score);
        }

        UI.showVictory(score, gemsCollected);
    },

    updateMenuUI() {
        const games = Object.values(this.registeredGames);
        UI.renderGameSelector(games, Save);
    },

    getSpeedMultiplier() {
        return this.slowMo.active ? this.slowMo.factor : 1.0;
    },

    loop(timestamp = 0) {
        this.deltaTime = timestamp - this.lastTime;
        this.lastTime = timestamp;
        this.frameCount++;

        this.update();
        this.draw();

        requestAnimationFrame((t) => this.loop(t));
    },

    update() {
        // Screen shake decay
        if (this.screenShake.timer > 0) {
            this.screenShake.timer--;
        }

        // Slow motion decay
        if (this.slowMo.active) {
            this.slowMo.timer--;
            if (this.slowMo.timer <= 0) {
                this.slowMo.active = false;
                UI.setWarpOverlay(false);
            }
        }

        const speedMult = this.getSpeedMultiplier();

        // Intro animation
        if (this.state === 'INTRO') {
            this.introOrbs.forEach(orb => {
                const dx = (this.canvas.width / 2) - orb.x;
                const dy = (this.canvas.height / 2) - orb.y;
                orb.x += dx * 0.05;
                orb.y += dy * 0.05;
            });
            return;
        }

        // Trail test mode
        if (this.state === 'TEST_TRAIL') {
            Player.update(speedMult, {
                minX: Player.size / 2,
                maxX: this.canvas.width - Player.size / 2,
                minY: Player.size / 2,
                maxY: this.canvas.height - Player.size / 2
            }, Input.keys);
            Player.updateTrail(this.frameCount);
            Particles.update(speedMult);
            return;
        }

        // Menu states - no update needed
        if (this.state === 'MENU' || this.state === 'SHOP' || this.state === 'INFO' || this.state === 'GAMEOVER' || this.state === 'VICTORY') {
            return;
        }

        // Game states
        if (this.state === 'PLAYING' || this.state === 'TRANSITION') {
            if (this.currentGame) {
                this.currentGame.update(speedMult, this);
            }
            Particles.update(speedMult);
        }
    },

    draw() {
        this.ctx.save();

        // Apply screen shake
        if (this.screenShake.timer > 0) {
            const dx = (Math.random() - 0.5) * this.screenShake.magnitude;
            const dy = (Math.random() - 0.5) * this.screenShake.magnitude;
            this.ctx.translate(dx, dy);
        }

        const isGameplay = this.state === 'PLAYING' || this.state === 'TRANSITION';
        const isTestMode = this.state === 'TEST_TRAIL';

        // Update HUD visibility
        UI.setHUDVisible(isGameplay);

        // Check game's HUD config for shift meter visibility
        if (isGameplay && this.currentGame && this.currentGame.getHUDConfig) {
            const hudConfig = this.currentGame.getHUDConfig();
            if (hudConfig.showShiftMeter === false) {
                UI.hideShiftMeter();
            }
        }

        // Background
        if (isGameplay || isTestMode) {
            this.ctx.fillStyle = 'rgba(5, 5, 5, 0.5)';
        } else {
            this.ctx.fillStyle = '#050505';
        }
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Intro animation
        if (this.state === 'INTRO') {
            this.introOrbs.forEach(orb => {
                this.ctx.fillStyle = orb.color;
                this.ctx.beginPath();
                this.ctx.arc(orb.x, orb.y, orb.size, 0, Math.PI * 2);
                this.ctx.fill();
            });
        }

        // Trail test mode
        if (isTestMode) {
            const global = Save.getGlobal();
            const trailId = this.testTrailId;
            const playerColor = Renderer.getColorByIndex(Player.colorIndex);

            Renderer.drawTrail(this.ctx, Player, trailId, this.frameCount, 4, global.equippedShape);
            Renderer.drawPlayer(this.ctx, Player, global.equippedShape, playerColor);
            Particles.draw(this.ctx);
        }

        // Game rendering
        if (isGameplay && this.currentGame) {
            this.currentGame.draw(this.ctx, this);
            Particles.draw(this.ctx);
        }

        this.ctx.restore();
    }
};
