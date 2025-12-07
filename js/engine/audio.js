// Audio module using Web Audio API
// All sounds are procedurally generated

export const Audio = {
    ctx: null,

    init() {
        if (!this.ctx) {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        }
    },

    ensureContext() {
        if (!this.ctx) {
            this.init();
        }
    },

    playSound(type) {
        this.ensureContext();
        if (!this.ctx) return;

        const oscillator = this.ctx.createOscillator();
        const gainNode = this.ctx.createGain();
        oscillator.connect(gainNode);
        gainNode.connect(this.ctx.destination);

        gainNode.gain.setValueAtTime(0.2, this.ctx.currentTime);

        switch (type) {
            case 'cycle':
                oscillator.type = 'triangle';
                oscillator.frequency.setValueAtTime(250, this.ctx.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.2);
                break;

            case 'pass':
                oscillator.type = 'sine';
                oscillator.frequency.setValueAtTime(600, this.ctx.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.1);
                break;

            case 'gem':
                oscillator.type = 'square';
                oscillator.frequency.setValueAtTime(800, this.ctx.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.1);
                break;

            case 'shift':
                oscillator.type = 'sawtooth';
                oscillator.frequency.setValueAtTime(150, this.ctx.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.8);
                break;

            case 'fail':
                oscillator.type = 'sawtooth';
                oscillator.frequency.setValueAtTime(200, this.ctx.currentTime);
                oscillator.frequency.linearRampToValueAtTime(50, this.ctx.currentTime + 0.5);
                gainNode.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.5);
                break;

            case 'explosion':
                oscillator.type = 'sawtooth';
                gainNode.gain.setValueAtTime(0.5, this.ctx.currentTime);
                oscillator.frequency.setValueAtTime(120, this.ctx.currentTime);
                oscillator.frequency.exponentialRampToValueAtTime(30, this.ctx.currentTime + 0.5);
                gainNode.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.5);
                break;

            case 'intro':
                oscillator.type = 'sawtooth';
                gainNode.gain.setValueAtTime(0.01, this.ctx.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.3, this.ctx.currentTime + 0.5);
                oscillator.frequency.setValueAtTime(80, this.ctx.currentTime);
                oscillator.frequency.linearRampToValueAtTime(1000, this.ctx.currentTime + 2.8);
                gainNode.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 3);
                break;

            case 'dash':
                // Quick whoosh sound for dash
                oscillator.type = 'sawtooth';
                gainNode.gain.setValueAtTime(0.3, this.ctx.currentTime);
                oscillator.frequency.setValueAtTime(400, this.ctx.currentTime);
                oscillator.frequency.exponentialRampToValueAtTime(100, this.ctx.currentTime + 0.15);
                gainNode.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.15);
                break;

            default:
                return;
        }

        oscillator.start();
        oscillator.stop(this.ctx.currentTime + 1);
    }
};
