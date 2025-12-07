// UI module
// Handles DOM manipulation for menus, HUD, and screens

import { SHAPES, TRAILS, Renderer } from './renderer.js';

export const UI = {
    // Cached element references
    elements: {},

    init() {
        // Cache all UI elements
        this.elements = {
            startScreen: document.getElementById('startScreen'),
            shopScreen: document.getElementById('shopScreen'),
            infoScreen: document.getElementById('infoScreen'),
            levelScreen: document.getElementById('levelScreen'),
            gameOverScreen: document.getElementById('gameOverScreen'),
            victoryScreen: document.getElementById('victoryScreen'),
            topHud: document.getElementById('topHud'),
            shiftIndicator: document.getElementById('shiftIndicator'),
            testExitHint: document.getElementById('testExitHint'),
            warpOverlay: document.getElementById('warpOverlay'),
            worldProgressBar: document.getElementById('worldProgressBar'),
            levelIndicator: document.getElementById('levelIndicator'),
            scoreIndicator: document.getElementById('scoreIndicator'),
            gemIndicator: document.getElementById('gemIndicator'),
            levelTitle: document.getElementById('levelTitle'),
            levelMessage: document.getElementById('levelMessage'),
            victoryScore: document.getElementById('victoryScore'),
            victoryGems: document.getElementById('victoryGems'),
            highScoreDisplay: document.getElementById('highScoreDisplay'),
            gameOverScore: document.getElementById('gameOverScore'),
            gameOverHighScore: document.getElementById('gameOverHighScore'),
            gameSelector: document.getElementById('gameSelector'),
            shopGrid: document.getElementById('shopGrid'),
            trailGrid: document.getElementById('trailGrid'),
            shopGemCount: document.getElementById('shopGemCount')
        };
    },

    showScreen(screenId) {
        const el = this.elements[screenId];
        if (el) el.classList.remove('hidden');
    },

    hideScreen(screenId) {
        const el = this.elements[screenId];
        if (el) el.classList.add('hidden');
    },

    hideAllScreens() {
        const screens = ['startScreen', 'shopScreen', 'infoScreen', 'levelScreen', 'gameOverScreen', 'victoryScreen'];
        screens.forEach(id => this.hideScreen(id));
        this.hideTestHint();
    },

    showTestHint() {
        if (this.elements.testExitHint) {
            this.elements.testExitHint.classList.remove('hidden');
        }
    },

    hideTestHint() {
        if (this.elements.testExitHint) {
            this.elements.testExitHint.classList.add('hidden');
        }
    },

    setHUDVisible(visible) {
        if (this.elements.topHud) {
            this.elements.topHud.style.display = visible ? 'flex' : 'none';
        }
        if (this.elements.shiftIndicator) {
            this.elements.shiftIndicator.style.display = visible ? 'block' : 'none';
        }
    },

    hideHUD() {
        this.setHUDVisible(false);
    },

    hideShiftMeter() {
        if (this.elements.shiftIndicator) {
            this.elements.shiftIndicator.style.display = 'none';
        }
    },

    setWarpOverlay(active) {
        if (this.elements.warpOverlay) {
            this.elements.warpOverlay.style.opacity = active ? 1 : 0;
        }
    },

    updateHUD(data) {
        if (this.elements.levelIndicator && data.levelText) {
            this.elements.levelIndicator.innerText = data.levelText;
        }
        if (this.elements.scoreIndicator && data.score !== undefined) {
            this.elements.scoreIndicator.innerText = `SCORE: ${data.score}`;
        }
        if (this.elements.gemIndicator && data.gems !== undefined) {
            this.elements.gemIndicator.innerText = `💎 ${data.gems}`;
        }
        if (this.elements.worldProgressBar && data.progress !== undefined) {
            this.elements.worldProgressBar.style.width = `${Math.min(data.progress * 100, 100)}%`;
        }
    },

    updateShiftMeter(charge, maxCharge, isActive) {
        const el = this.elements.shiftIndicator;
        if (!el) return;

        if (isActive) {
            el.className = 'active';
            el.innerText = 'TIME DILATION ACTIVE';
        } else if (charge >= maxCharge) {
            el.className = 'ready';
            el.innerText = 'SHIFT READY [PRESS SHIFT]';
        } else {
            el.className = '';
            el.innerText = `${charge} / ${maxCharge}`;
        }
    },

    showLevelTransition(title, message, messageColor = '#fff') {
        if (this.elements.levelTitle) {
            this.elements.levelTitle.innerText = title;
        }
        if (this.elements.levelMessage) {
            this.elements.levelMessage.innerText = message;
            this.elements.levelMessage.style.color = messageColor;
        }
        this.showScreen('levelScreen');
    },

    hideLevelTransition() {
        this.hideScreen('levelScreen');
    },

    showVictory(score, gems) {
        if (this.elements.victoryScore) {
            this.elements.victoryScore.innerText = score;
        }
        if (this.elements.victoryGems) {
            this.elements.victoryGems.innerText = gems;
        }
        this.showScreen('victoryScreen');
    },

    showGameOver(score, highScore) {
        if (this.elements.gameOverScore) {
            this.elements.gameOverScore.innerText = `Score: ${score}`;
        }
        if (this.elements.gameOverHighScore) {
            this.elements.gameOverHighScore.innerText = `High Score: ${highScore}`;
        }
        this.showScreen('gameOverScreen');
    },

    renderGameSelector(games, save) {
        const container = this.elements.gameSelector;
        if (!container) return;

        container.innerHTML = '';

        games.forEach(game => {
            const gameData = save.getGameData(game.id);
            const card = document.createElement('div');
            card.className = 'game-card';
            card.innerHTML = `
                <div class="game-card-title">${game.name}</div>
                <div class="game-card-desc">${game.description}</div>
                <div class="game-card-score">High Score: ${gameData.highScore}</div>
                <button class="btn" onclick="startGame('${game.id}')">PLAY</button>
            `;
            container.appendChild(card);
        });
    },

    renderShop(globalData, engine) {
        // Update gem count
        if (this.elements.shopGemCount) {
            this.elements.shopGemCount.innerText = globalData.totalGems;
        }

        // Render shapes
        if (this.elements.shopGrid) {
            this.elements.shopGrid.innerHTML = '';
            SHAPES.forEach(shape => {
                const isOwned = globalData.ownedShapes.includes(shape.id);
                const isEquipped = globalData.equippedShape === shape.id;

                const el = document.createElement('div');
                el.className = 'shop-item';
                if (isOwned) el.classList.add('owned');
                if (isEquipped) el.classList.add('equipped');

                const statusText = isEquipped ? 'EQUIPPED' : (isOwned ? 'OWNED' : `${shape.price} 💎`);

                el.innerHTML = `
                    <div class="item-name">${shape.name}</div>
                    <div style="font-size: 30px; margin: 10px;">${Renderer.getShapeEmoji(shape.id)}</div>
                    <div class="price-tag">${statusText}</div>
                `;

                el.onclick = () => this.handleShopItemClick(shape, 'shape', globalData, engine);
                this.elements.shopGrid.appendChild(el);
            });
        }

        // Render trails
        if (this.elements.trailGrid) {
            this.elements.trailGrid.innerHTML = '';
            TRAILS.forEach(trail => {
                const isOwned = globalData.ownedTrails.includes(trail.id);
                const isEquipped = globalData.equippedTrail === trail.id;

                const el = document.createElement('div');
                el.className = 'shop-item';
                if (isOwned) el.classList.add('owned');
                if (isEquipped) el.classList.add('equipped');

                const statusText = isEquipped ? 'EQUIPPED' : (isOwned ? 'OWNED' : `${trail.price} 💎`);

                el.innerHTML = `
                    <div class="item-name">${trail.name}</div>
                    <button class="btn test-btn" style="font-size: 12px; padding: 5px 10px; margin: 8px 0;">TEST</button>
                    <div class="price-tag">${statusText}</div>
                `;

                // Test button handler
                el.querySelector('.test-btn').onclick = (e) => {
                    e.stopPropagation();
                    engine.startTrailTest(trail.id);
                };

                el.onclick = () => this.handleShopItemClick(trail, 'trail', globalData, engine);
                this.elements.trailGrid.appendChild(el);
            });
        }
    },

    handleShopItemClick(item, type, globalData, engine) {
        const { Save } = engine.constructor === Object ? { Save: null } : require('../engine/persistence.js');

        if (type === 'shape') {
            if (globalData.ownedShapes.includes(item.id)) {
                // Already owned, equip it
                globalData.equippedShape = item.id;
            } else if (globalData.totalGems >= item.price) {
                // Buy and equip
                globalData.totalGems -= item.price;
                globalData.ownedShapes.push(item.id);
                globalData.equippedShape = item.id;
            } else {
                return; // Can't afford
            }
        } else {
            if (globalData.ownedTrails.includes(item.id)) {
                globalData.equippedTrail = item.id;
            } else if (globalData.totalGems >= item.price) {
                globalData.totalGems -= item.price;
                globalData.ownedTrails.push(item.id);
                globalData.equippedTrail = item.id;
            } else {
                return;
            }
        }

        // Save and re-render
        localStorage.setItem('chromaArcadeData', JSON.stringify({ global: globalData, games: {} }));
        this.renderShop(globalData, engine);
    }
};
