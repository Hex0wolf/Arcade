// Input handling module
// Tracks keyboard state for WASD, Space, Shift, Escape

export const Input = {
    keys: {
        up: false,
        down: false,
        left: false,
        right: false,
        space: false,
        shift: false,
        escape: false
    },

    // Callbacks that games can hook into
    onSpace: null,
    onShift: null,
    onEscape: null,

    init() {
        document.addEventListener('keydown', (e) => this.handleKeyDown(e));
        document.addEventListener('keyup', (e) => this.handleKeyUp(e));

        // Prevent default for game keys
        window.addEventListener('keydown', (e) => {
            if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
                e.preventDefault();
            }
        }, false);
    },

    handleKeyDown(e) {
        switch (e.code) {
            case 'ArrowUp':
            case 'KeyW':
                this.keys.up = true;
                break;
            case 'ArrowDown':
            case 'KeyS':
                this.keys.down = true;
                break;
            case 'ArrowLeft':
            case 'KeyA':
                this.keys.left = true;
                break;
            case 'ArrowRight':
            case 'KeyD':
                this.keys.right = true;
                break;
            case 'Space':
                this.keys.space = true;
                if (this.onSpace) this.onSpace();
                break;
            case 'ShiftLeft':
            case 'ShiftRight':
                this.keys.shift = true;
                if (this.onShift) this.onShift();
                break;
            case 'Escape':
                this.keys.escape = true;
                if (this.onEscape) this.onEscape();
                break;
        }
    },

    handleKeyUp(e) {
        switch (e.code) {
            case 'ArrowUp':
            case 'KeyW':
                this.keys.up = false;
                break;
            case 'ArrowDown':
            case 'KeyS':
                this.keys.down = false;
                break;
            case 'ArrowLeft':
            case 'KeyA':
                this.keys.left = false;
                break;
            case 'ArrowRight':
            case 'KeyD':
                this.keys.right = false;
                break;
            case 'Space':
                this.keys.space = false;
                break;
            case 'ShiftLeft':
            case 'ShiftRight':
                this.keys.shift = false;
                break;
            case 'Escape':
                this.keys.escape = false;
                break;
        }
    },

    // Reset all keys (useful when changing screens)
    reset() {
        this.keys.up = false;
        this.keys.down = false;
        this.keys.left = false;
        this.keys.right = false;
        this.keys.space = false;
        this.keys.shift = false;
        this.keys.escape = false;
    }
};
