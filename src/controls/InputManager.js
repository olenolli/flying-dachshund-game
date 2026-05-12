export class InputManager {
    constructor() {
        this.keys = {};
        this.gameStarted = false;
        this.onGameStart = null;

        this.setupKeyboard();
    }

    setupKeyboard() {
        window.addEventListener('keydown', (e) => {
            this.keys[e.code] = true;

            // Start game on first keypress
            if (!this.gameStarted) {
                this.gameStarted = true;
                if (this.onGameStart) this.onGameStart();
            }
        });
        window.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
        });
    }

    // Up arrow = pitch down (dive), Down arrow = pitch up (climb) — inverted stick
    getPitchInput() {
        let pitch = 0;
        if (this.keys['ArrowUp']) pitch += 1;    // pitch down (dive)
        if (this.keys['ArrowDown']) pitch -= 1;  // pitch up (climb)
        return pitch;
    }

    // Left = roll left, Right = roll right
    getRollInput() {
        let roll = 0;
        if (this.keys['ArrowLeft']) roll -= 1;
        if (this.keys['ArrowRight']) roll += 1;
        return roll;
    }

    getThrottleInput() {
        return this.keys['KeyA'] ? 1 : 0;
    }

    getBrakeInput() {
        return this.keys['KeyZ'] ? 1 : 0;
    }
}
