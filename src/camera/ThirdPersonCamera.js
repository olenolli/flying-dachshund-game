import * as THREE from 'three';
import { clamp } from '../utils/MathUtils.js?v=5';

export class ThirdPersonCamera {
    constructor(camera, target) {
        this.camera = camera;
        this.target = target;

        // Base offsets
        this.baseDistance = 12;
        this.baseHeight = 4;
        this.lookAheadOffset = 5;

        // Speed-responsive range
        this.maxSpeedDistance = 17;
        this.maxSpeedHeight = 5.5;
        this.baseFOV = 60;
        this.maxSpeedFOV = 68;
        this.maxSpeed = 18;

        // Smooth follow — extra inertia for cinematic feel
        this.currentPosition = new THREE.Vector3();
        this.currentLookAt = new THREE.Vector3();
        this.positionDamping = 0.03;  // slower = more inertia
        this.lookAtDamping = 0.05;    // lookAt can be slightly faster
    }

    update(delta, velocity, isAccelerating, isBraking) {
        const targetPos = this.target.position;
        const yaw = this.target.rotation.y;

        // Speed factor for dynamic distance/FOV
        const speed = velocity ? Math.sqrt(velocity.x * velocity.x + velocity.z * velocity.z + velocity.y * velocity.y) : 0;
        const speedRatio = clamp(speed / this.maxSpeed, 0, 1);

        const distance = this.baseDistance + speedRatio * (this.maxSpeedDistance - this.baseDistance);
        const height = this.baseHeight + speedRatio * (this.maxSpeedHeight - this.baseHeight);

        // Position camera behind the character (using yaw only — camera stays level)
        const idealPosition = new THREE.Vector3(
            targetPos.x - Math.sin(yaw) * distance,
            targetPos.y + height,
            targetPos.z - Math.cos(yaw) * distance
        );

        // Look at a point ahead of the character
        const lookAtPoint = new THREE.Vector3(
            targetPos.x + Math.sin(yaw) * this.lookAheadOffset,
            targetPos.y + 1,
            targetPos.z + Math.cos(yaw) * this.lookAheadOffset
        );

        // Dynamic damping: tight when accelerating/braking, cinematic when cruising
        let posDamp = this.positionDamping;
        let lookDamp = this.lookAtDamping;
        if (isAccelerating || isBraking) {
            posDamp = 0.25;  // very tight — camera snaps to position
            lookDamp = 0.30;
        }

        const posLerp = 1 - Math.pow(posDamp, delta);
        const lookLerp = 1 - Math.pow(lookDamp, delta);
        this.currentPosition.lerp(idealPosition, posLerp);
        this.currentLookAt.lerp(lookAtPoint, lookLerp);

        this.camera.position.copy(this.currentPosition);
        this.camera.lookAt(this.currentLookAt);

        // Dynamic FOV
        const targetFOV = this.baseFOV + speedRatio * (this.maxSpeedFOV - this.baseFOV);
        this.camera.fov += (targetFOV - this.camera.fov) * posLerp;
        this.camera.updateProjectionMatrix();
    }
}
