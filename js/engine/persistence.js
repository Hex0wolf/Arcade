// Persistence module for localStorage
// Handles saving/loading with migration from old format

const STORAGE_KEY = 'chromaArcadeData';
const OLD_STORAGE_KEY = 'phaseShiftData';

const defaultData = {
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
};

export const Save = {
    data: null,

    load() {
        // Try loading new format first
        let saved = localStorage.getItem(STORAGE_KEY);

        if (saved) {
            this.data = this.mergeDefaults(JSON.parse(saved));
            return this.data;
        }

        // Try migrating from old format
        const oldSaved = localStorage.getItem(OLD_STORAGE_KEY);
        if (oldSaved) {
            this.data = this.migrateOldFormat(JSON.parse(oldSaved));
            this.save();
            return this.data;
        }

        // Use defaults
        this.data = JSON.parse(JSON.stringify(defaultData));
        return this.data;
    },

    save() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    },

    // Merge saved data with defaults to handle new properties
    mergeDefaults(saved) {
        const merged = JSON.parse(JSON.stringify(defaultData));

        // Merge global
        if (saved.global) {
            Object.assign(merged.global, saved.global);
        }

        // Merge games
        if (saved.games) {
            for (const gameId in saved.games) {
                if (!merged.games[gameId]) {
                    merged.games[gameId] = { highScore: 0 };
                }
                Object.assign(merged.games[gameId], saved.games[gameId]);
            }
        }

        return merged;
    },

    // Migrate from old phaseShiftData format
    migrateOldFormat(old) {
        const migrated = JSON.parse(JSON.stringify(defaultData));

        migrated.global.totalGems = old.totalGems || 0;
        migrated.global.ownedShapes = old.ownedSkins || ['arrow'];
        migrated.global.equippedShape = old.equippedSkin || 'arrow';
        migrated.global.ownedTrails = old.ownedTrails || ['default'];
        migrated.global.equippedTrail = old.equippedTrail || 'default';

        migrated.games.chroma.highScore = old.highScore || 0;

        return migrated;
    },

    // Convenience getters/setters
    getGlobal() {
        return this.data.global;
    },

    getGameData(gameId) {
        if (!this.data.games[gameId]) {
            this.data.games[gameId] = { highScore: 0 };
        }
        return this.data.games[gameId];
    },

    setHighScore(gameId, score) {
        const gameData = this.getGameData(gameId);
        if (score > gameData.highScore) {
            gameData.highScore = score;
            this.save();
            return true;
        }
        return false;
    },

    addGems(amount) {
        this.data.global.totalGems += amount;
        this.save();
    },

    spendGems(amount) {
        if (this.data.global.totalGems >= amount) {
            this.data.global.totalGems -= amount;
            this.save();
            return true;
        }
        return false;
    },

    ownsShape(shapeId) {
        return this.data.global.ownedShapes.includes(shapeId);
    },

    ownsTrail(trailId) {
        return this.data.global.ownedTrails.includes(trailId);
    },

    buyShape(shapeId) {
        if (!this.ownsShape(shapeId)) {
            this.data.global.ownedShapes.push(shapeId);
            this.save();
        }
    },

    buyTrail(trailId) {
        if (!this.ownsTrail(trailId)) {
            this.data.global.ownedTrails.push(trailId);
            this.save();
        }
    },

    equipShape(shapeId) {
        this.data.global.equippedShape = shapeId;
        this.save();
    },

    equipTrail(trailId) {
        this.data.global.equippedTrail = trailId;
        this.save();
    }
};
