import * as THREE from 'three';
import { clamp } from '../utils/MathUtils.js?v=5';

export class PlayerController {
    constructor(playerGroup, inputManager) {
        this.player = playerGroup;
        this.input = inputManager;
        this.velocity = new THREE.Vector3();

        // Speed
        this.currentSpeed = 8; // start with some speed
        this.maxSpeed = 18;
        this.minSpeed = 3;
        this.throttleAccel = 8;  // units/s² when holding A
        this.drag = 1.5;        // decel/s when coasting
        this.brakeDrag = 5;     // decel/s when holding Z

        // Orientation
        this.pitch = 0;         // radians, positive = nose down
        this.yaw = 0;           // radians
        this.roll = 0;          // radians, positive = roll right

        // Rates
        this.pitchRate = 1.2;   // rad/s at full input
        this.rollRate = 2.0;    // rad/s at full input
        this.yawFromRoll = 1.2; // yaw rate multiplier from roll angle
        this.rollReturn = 2.5;  // roll auto-center rate (rad/s)

        // Limits
        this.maxPitch = 1.2;    // ~70°
        this.maxRoll = 1.05;    // ~60°
        this.minAltitude = 1;
        this.maxAltitude = 150;

        // Damping
        this.pitchDamping = 0.04;
        this.rollDamping = 0.04;

        // State
        this.currentPitchRate = 0;
        this.currentRollRate = 0;
        this.isBraking = false;

        // Terrain
        this.terrainMeshes = [];
        this.raycaster = new THREE.Raycaster();

        // Forward direction vector (reusable)
        this._forward = new THREE.Vector3();
        this._quat = new THREE.Quaternion();
    }

    setTerrainMeshes(meshes) {
        this.terrainMeshes = meshes || [];
    }

    update(delta) {
        const pitchInput = this.input.getPitchInput();
        const rollInput = this.input.getRollInput();
        const throttle = this.input.getThrottleInput();
        const brake = this.input.getBrakeInput();

        // --- Speed ---
        if (throttle) {
            this.currentSpeed += this.throttleAccel * delta;
        } else if (brake) {
            this.currentSpeed -= this.brakeDrag * delta;
        } else {
            this.currentSpeed -= this.drag * delta;
        }
        this.currentSpeed = clamp(this.currentSpeed, this.minSpeed, this.maxSpeed);
        this.isBraking = brake > 0;

        // --- Pitch ---
        const targetPitchRate = pitchInput * this.pitchRate;
        const pitchLerp = 1 - Math.pow(this.pitchDamping, delta);
        this.currentPitchRate += (targetPitchRate - this.currentPitchRate) * pitchLerp;
        this.pitch += this.currentPitchRate * delta;
        this.pitch = clamp(this.pitch, -this.maxPitch, this.maxPitch);

        // Pitch auto-centers gently when no input
        if (Math.abs(pitchInput) < 0.1) {
            this.pitch *= (1 - 0.3 * delta);
        }

        // --- Roll ---
        if (Math.abs(rollInput) > 0.1) {
            const targetRollRate = rollInput * this.rollRate;
            const rollLerp = 1 - Math.pow(this.rollDamping, delta);
            this.currentRollRate += (targetRollRate - this.currentRollRate) * rollLerp;
            this.roll += this.currentRollRate * delta;
        } else {
            // Auto-center roll
            this.currentRollRate *= 0.9;
            if (Math.abs(this.roll) > 0.01) {
                const centerForce = -this.roll * this.rollReturn * delta;
                this.roll += centerForce;
            } else {
                this.roll = 0;
            }
        }
        this.roll = clamp(this.roll, -this.maxRoll, this.maxRoll);

        // --- Yaw from roll (banked turn) ---
        this.yaw -= Math.sin(this.roll) * this.yawFromRoll * delta;

        // --- Compute forward direction from yaw and pitch ---
        // Forward vector: start with (0, 0, 1) and rotate by pitch then yaw
        this._quat.setFromEuler(new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ'));
        this._forward.set(0, 0, 1).applyQuaternion(this._quat);

        // --- Velocity ---
        this.velocity.copy(this._forward).multiplyScalar(this.currentSpeed);

        // --- Apply position ---
        this.player.position.x += this.velocity.x * delta;
        this.player.position.y += this.velocity.y * delta;
        this.player.position.z += this.velocity.z * delta;

        // --- Ground collision ---
        const groundHeight = this.getGroundHeight(this.player.position);
        this.player.position.y = clamp(
            this.player.position.y,
            groundHeight + this.minAltitude,
            this.maxAltitude
        );

        // If we hit ground, flatten pitch upward
        if (this.player.position.y <= groundHeight + this.minAltitude + 0.1 && this.pitch > 0) {
            this.pitch *= 0.8; // reduce downward pitch near ground
        }

        // --- Apply rotation to the player group ---
        // Use Euler YXZ order: yaw first, then pitch, then roll
        this.player.rotation.order = 'YXZ';
        this.player.rotation.y = this.yaw;
        this.player.rotation.x = this.pitch;
        this.player.rotation.z = this.roll;
    }

    getGroundHeight(position) {
        if (this.terrainMeshes.length === 0) return -10;

        this.raycaster.set(
            new THREE.Vector3(position.x, position.y + 2, position.z),
            new THREE.Vector3(0, -1, 0)
        );

        const intersects = this.raycaster.intersectObjects(this.terrainMeshes, true);
        if (intersects.length > 0) {
            return intersects[0].point.y;
        }
        return -10;
    }
}
