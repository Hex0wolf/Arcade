// Renderer module
// Handles drawing player shapes and trails

export const COLORS = {
    RED: '#FF0055',
    BLUE: '#00E5FF',
    GREEN: '#00FF00',
    YELLOW: '#FFFF00'
};

export const COLOR_KEYS = ['RED', 'BLUE', 'GREEN', 'YELLOW'];

export const SHAPES = [
    { id: 'arrow', name: 'Arrow', price: 0 },
    { id: 'cube', name: 'Cube', price: 10 },
    { id: 'sphere', name: 'Sphere', price: 20 },
    { id: 'star', name: 'Star', price: 30 }
];

export const TRAILS = [
    { id: 'default', name: 'Default', price: 0 },
    { id: 'laser', name: 'Laser', price: 20 },
    { id: 'spark', name: 'Spark', price: 25 },
    { id: 'helix', name: 'Helix', price: 35 },
    { id: 'ghost', name: 'Ghost', price: 50 }
];

export const Renderer = {
    getColorByIndex(index) {
        return COLORS[COLOR_KEYS[index]] || COLORS.RED;
    },

    drawPlayer(ctx, player, shapeId, color) {
        ctx.save();
        ctx.translate(player.x, player.y);
        ctx.shadowBlur = 20;
        ctx.shadowColor = color;
        ctx.fillStyle = color;
        this.drawShape(ctx, shapeId, player.size, player.vy);
        ctx.restore();
    },

    drawShape(ctx, shapeId, size, vy = 0) {
        if (shapeId === 'cube') {
            ctx.fillRect(-size / 2, -size / 2, size, size);
            ctx.fillStyle = '#FFF';
            ctx.fillRect(-size / 4, -size / 4, size / 2, size / 2);
        } else if (shapeId === 'sphere') {
            ctx.beginPath();
            ctx.arc(0, 0, size / 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#FFF';
            ctx.beginPath();
            ctx.arc(0, 0, size / 4, 0, Math.PI * 2);
            ctx.fill();
        } else if (shapeId === 'star') {
            this.drawStar(ctx, 0, 0, 5, size / 2, size / 4);
            ctx.fillStyle = '#FFF';
            this.drawStar(ctx, 0, 0, 5, size / 4, size / 8);
        } else {
            // Arrow (default)
            const rotation = Math.atan2(vy, 10);
            ctx.rotate(rotation);
            ctx.beginPath();
            ctx.moveTo(size / 2, 0);
            ctx.lineTo(-size / 2, -size / 2);
            ctx.lineTo(-size / 4, 0);
            ctx.lineTo(-size / 2, size / 2);
            ctx.fill();
            ctx.fillStyle = '#FFF';
            ctx.beginPath();
            ctx.moveTo(size / 4, 0);
            ctx.lineTo(-size / 4, -size / 4);
            ctx.lineTo(-size / 6, 0);
            ctx.lineTo(-size / 4, size / 4);
            ctx.fill();
        }
    },

    drawStar(ctx, cx, cy, spikes, outerRadius, innerRadius) {
        let rot = Math.PI / 2 * 3;
        let x = cx, y = cy;
        const step = Math.PI / spikes;
        ctx.beginPath();
        ctx.moveTo(cx, cy - outerRadius);
        for (let i = 0; i < spikes; i++) {
            x = cx + Math.cos(rot) * outerRadius;
            y = cy + Math.sin(rot) * outerRadius;
            ctx.lineTo(x, y);
            rot += step;
            x = cx + Math.cos(rot) * innerRadius;
            y = cy + Math.sin(rot) * innerRadius;
            ctx.lineTo(x, y);
            rot += step;
        }
        ctx.lineTo(cx, cy - outerRadius);
        ctx.closePath();
        ctx.fill();
    },

    drawTrail(ctx, player, trailId, frameCount, availableColors, shapeId) {
        ctx.save();

        if (trailId === 'default') {
            // Default: fading circles
            for (let i = 0; i < player.trail.length - 3; i++) {
                const pos = player.trail[i];
                ctx.fillStyle = this.getColorByIndex(pos.colorIndex);
                ctx.globalAlpha = i / 15;
                const radius = player.size / 2 * (i / 15);
                ctx.beginPath();
                ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
                ctx.fill();
            }
        } else if (trailId === 'laser') {
            // Laser: connected glowing line
            if (player.trail.length > 1) {
                const playerColor = this.getColorByIndex(player.colorIndex);
                ctx.strokeStyle = playerColor;
                ctx.shadowBlur = 15;
                ctx.shadowColor = playerColor;
                ctx.lineWidth = 4;
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                ctx.beginPath();
                ctx.moveTo(player.trail[0].x, player.trail[0].y);
                for (let i = 1; i < player.trail.length; i++) {
                    ctx.globalAlpha = i / player.trail.length;
                    ctx.lineTo(player.trail[i].x, player.trail[i].y);
                }
                ctx.lineTo(player.x, player.y);
                ctx.stroke();

                // Inner bright core
                ctx.strokeStyle = '#FFFFFF';
                ctx.lineWidth = 2;
                ctx.shadowBlur = 0;
                ctx.globalAlpha = 0.6;
                ctx.beginPath();
                ctx.moveTo(player.trail[0].x, player.trail[0].y);
                for (let i = 1; i < player.trail.length; i++) {
                    ctx.lineTo(player.trail[i].x, player.trail[i].y);
                }
                ctx.lineTo(player.x, player.y);
                ctx.stroke();
            }
        } else if (trailId === 'spark') {
            // Spark: scattered particles flying off
            for (let i = 0; i < player.trail.length; i++) {
                const pos = player.trail[i];
                const sparkCount = 3;
                for (let s = 0; s < sparkCount; s++) {
                    const offsetX = (Math.sin(frameCount * 0.3 + i + s * 2) * 15) * (1 - i / player.trail.length);
                    const offsetY = (Math.cos(frameCount * 0.4 + i + s * 3) * 15) * (1 - i / player.trail.length);
                    ctx.fillStyle = this.getColorByIndex(pos.colorIndex);
                    ctx.globalAlpha = (i / player.trail.length) * 0.8;
                    ctx.beginPath();
                    ctx.arc(pos.x + offsetX, pos.y + offsetY, 2 + (i / player.trail.length) * 2, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        } else if (trailId === 'helix') {
            // Helix: two intertwining spiral trails
            for (let i = 0; i < player.trail.length - 1; i++) {
                const pos = player.trail[i];
                const nextPos = player.trail[i + 1];
                const progress = i / player.trail.length;
                const angle = i * 0.5;
                const radius = 8 * progress;

                // Calculate perpendicular offset
                const dx = nextPos.x - pos.x;
                const dy = nextPos.y - pos.y;
                const len = Math.sqrt(dx * dx + dy * dy) || 1;
                const perpX = -dy / len;
                const perpY = dx / len;

                // First helix strand
                const offset1 = Math.sin(angle) * radius;
                ctx.fillStyle = this.getColorByIndex(pos.colorIndex);
                ctx.globalAlpha = progress * 0.9;
                ctx.beginPath();
                ctx.arc(pos.x + perpX * offset1, pos.y + perpY * offset1, 3 + progress * 3, 0, Math.PI * 2);
                ctx.fill();

                // Second helix strand
                const offset2 = Math.sin(angle + Math.PI) * radius;
                ctx.globalAlpha = progress * 0.6;
                ctx.beginPath();
                ctx.arc(pos.x + perpX * offset2, pos.y + perpY * offset2, 2 + progress * 2, 0, Math.PI * 2);
                ctx.fill();
            }
        } else if (trailId === 'ghost') {
            // Ghost: fading silhouettes of player shape
            for (let i = 0; i < player.trail.length - 2; i += 2) {
                const pos = player.trail[i];
                const progress = i / player.trail.length;
                ctx.save();
                ctx.translate(pos.x, pos.y);
                ctx.globalAlpha = progress * 0.5;
                ctx.fillStyle = this.getColorByIndex(pos.colorIndex);
                ctx.shadowBlur = 10;
                ctx.shadowColor = this.getColorByIndex(pos.colorIndex);
                const scale = 0.3 + progress * 0.7;
                ctx.scale(scale, scale);
                this.drawShape(ctx, shapeId, player.size, 0);
                ctx.restore();
            }
        }

        ctx.restore();
        ctx.globalAlpha = 1.0;
    },

    getShapeEmoji(id) {
        if (id === 'arrow') return '➤';
        if (id === 'cube') return '■';
        if (id === 'sphere') return '●';
        if (id === 'star') return '★';
        return '?';
    }
};
