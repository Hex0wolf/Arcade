// Player module
// Handles player state, physics, and movement

export const Player = {
    x: 100,
    y: 200,
    vx: 0,
    vy: 0,
    size: 30,
    colorIndex: 0,
    trail: [],

    // Physics constants
    accel: 1.0,
    drag: 0.9,
    maxSpeedX: 6,
    maxSpeedY: 7,

    reset(x, y) {
        this.x = x;
        this.y = y;
        this.vx = 0;
        this.vy = 0;
        this.colorIndex = 0;
        this.trail = [];
    },

    update(speedMult, bounds, keys) {
        // Apply input
        if (keys.up) this.vy -= this.accel;
        if (keys.down) this.vy += this.accel;
        if (keys.left) this.vx -= this.accel;
        if (keys.right) this.vx += this.accel;

        // Apply drag
        this.vx *= this.drag;
        this.vy *= this.drag;

        // Clamp velocity
        this.vx = Math.max(-this.maxSpeedX, Math.min(this.maxSpeedX, this.vx));
        this.vy = Math.max(-this.maxSpeedY, Math.min(this.maxSpeedY, this.vy));

        // Apply velocity
        this.x += this.vx * speedMult;
        this.y += this.vy * speedMult;

        // Clamp position to bounds
        if (bounds) {
            if (this.y < bounds.minY) { this.y = bounds.minY; this.vy = 0; }
            if (this.y > bounds.maxY) { this.y = bounds.maxY; this.vy = 0; }
            if (this.x < bounds.minX) { this.x = bounds.minX; this.vx = 0; }
            if (this.x > bounds.maxX) { this.x = bounds.maxX; this.vx = 0; }
        }
    },

    updateTrail(frameCount) {
        if (frameCount % 5 === 0) {
            this.trail.push({
                x: this.x,
                y: this.y,
                colorIndex: this.colorIndex
            });
            if (this.trail.length > 15) {
                this.trail.shift();
            }
        }
    },

    cycleColor(maxColors) {
        this.colorIndex = (this.colorIndex + 1) % maxColors;
    },

    // Get bounding box for collision detection
    getBounds() {
        return {
            left: this.x - this.size / 2,
            right: this.x + this.size / 2,
            top: this.y - this.size / 2,
            bottom: this.y + this.size / 2
        };
    }
};
