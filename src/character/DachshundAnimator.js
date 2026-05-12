import * as THREE from 'three';

export class DachshundAnimator {
    constructor(dachshundModel) {
        this.model = dachshundModel;
        this.parts = dachshundModel.parts;
        this.group = dachshundModel.getGroup();
    }

    update(delta, elapsed, velocity, isBraking) {
        const speed = velocity ? velocity.length() : 0;
        this.animateHover(elapsed);
        this.animateLegs(elapsed);
        this.animateEars(elapsed, speed);
        this.animateTail(elapsed, speed);
        if (isBraking) {
            this.animateBrakeWiggle(elapsed);
        }
    }

    animateHover(elapsed) {
        const bobAmount = 0.15;
        const bobSpeed = 1.5;
        if (this.parts.body) {
            this.parts.body.position.y = Math.sin(elapsed * bobSpeed) * bobAmount;
        }
        if (this.parts.head) {
            this.parts.head.position.y = Math.sin(elapsed * bobSpeed + 0.3) * bobAmount * 0.8;
        }
    }

    animateLegs(elapsed) {
        if (!this.parts.legs) return;
        for (let i = 0; i < this.parts.legs.length; i++) {
            const leg = this.parts.legs[i];
            const phase = i * 0.8;
            leg.rotation.x = Math.sin(elapsed * 1.2 + phase) * 0.15;
            leg.rotation.z = Math.sin(elapsed * 0.9 + phase * 1.3) * 0.08;
        }
    }

    animateEars(elapsed, speed) {
        // Faster ear flap at higher speed
        const speedFactor = 1 + speed * 0.08;
        const amp = 0.1 * speedFactor;
        const freq = 2.0 * speedFactor;

        if (this.parts.leftEar) {
            this.parts.leftEar.rotation.x = Math.sin(elapsed * freq) * amp - 0.1;
        }
        if (this.parts.rightEar) {
            this.parts.rightEar.rotation.x = Math.sin(elapsed * freq + 0.5) * amp - 0.1;
        }
    }

    animateTail(elapsed, speed) {
        if (this.parts.tail) {
            const wagSpeed = 3.0 + speed * 0.15;
            this.parts.tail.rotation.y = Math.sin(elapsed * wagSpeed) * 0.2;
            this.parts.tail.rotation.x = Math.sin(elapsed * 1.5) * 0.05;
        }
    }

    animateBrakeWiggle(elapsed) {
        // Whole body wiggles side-to-side to show drag
        const wiggleZ = Math.sin(elapsed * 18) * 0.08;
        const wiggleY = Math.sin(elapsed * 14) * 0.05;

        if (this.parts.body) {
            this.parts.body.rotation.z = wiggleZ;
            this.parts.body.rotation.y = wiggleY;
        }
        // Head follows body with slight delay (phase offset)
        if (this.parts.head) {
            this.parts.head.rotation.z = Math.sin(elapsed * 18 + 0.3) * 0.1;
            this.parts.head.rotation.y = Math.sin(elapsed * 14 + 0.3) * 0.06;
        }
        // Tail whips opposite
        if (this.parts.tail) {
            this.parts.tail.rotation.z = -wiggleZ * 1.5;
        }
        // Legs flail
        if (this.parts.legs) {
            for (let i = 0; i < this.parts.legs.length; i++) {
                const phase = i * 1.2;
                this.parts.legs[i].rotation.z = Math.sin(elapsed * 16 + phase) * 0.12;
            }
        }
        // Ears flap harder
        if (this.parts.leftEar) {
            this.parts.leftEar.rotation.z = Math.sin(elapsed * 20) * 0.15;
        }
        if (this.parts.rightEar) {
            this.parts.rightEar.rotation.z = Math.sin(elapsed * 20 + 0.5) * 0.15;
        }
    }
}
