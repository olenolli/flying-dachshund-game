import * as THREE from 'three';

export class QuestTrail {
    constructor(scene, questPosition, color = 0xffd700) {
        this.scene = scene;
        this.questPosition = questPosition.clone();
        this.color = new THREE.Color(color);
        this.visible = false;
        this.particleCount = 20;

        this.buildParticles();
    }

    buildParticles() {
        const count = this.particleCount;
        const positions = new Float32Array(count * 3);
        this.lifetimes = new Float32Array(count);
        this.speeds = new Float32Array(count);

        // Initialize all particles as "dead" (lifetime >= 1)
        for (let i = 0; i < count; i++) {
            positions[i * 3] = 0;
            positions[i * 3 + 1] = -1000; // offscreen
            positions[i * 3 + 2] = 0;
            this.lifetimes[i] = Math.random(); // stagger initial spawns
            this.speeds[i] = 0.2 + Math.random() * 0.15;
        }

        this.geometry = new THREE.BufferGeometry();
        this.geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

        this.material = new THREE.PointsMaterial({
            color: this.color,
            size: 0.6,
            transparent: true,
            opacity: 0.5,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            sizeAttenuation: true,
        });

        this.points = new THREE.Points(this.geometry, this.material);
        this.points.visible = false;
        this.scene.add(this.points);

        // Store spawn origins per particle
        this.origins = [];
        for (let i = 0; i < count; i++) {
            this.origins.push(new THREE.Vector3());
        }
    }

    show() {
        this.visible = true;
        this.points.visible = true;
    }

    hide() {
        this.visible = false;
        this.points.visible = false;
    }

    update(delta, playerPosition) {
        if (!this.visible) return;

        const posAttr = this.geometry.attributes.position;
        const dir = new THREE.Vector3();

        for (let i = 0; i < this.particleCount; i++) {
            this.lifetimes[i] += delta * this.speeds[i];

            if (this.lifetimes[i] >= 1) {
                // Respawn: start near player with random offset
                this.lifetimes[i] = 0;
                const offset = new THREE.Vector3(
                    (Math.random() - 0.5) * 20,
                    (Math.random() - 0.5) * 10,
                    (Math.random() - 0.5) * 20,
                );
                this.origins[i].copy(playerPosition).add(offset);
                this.speeds[i] = 0.2 + Math.random() * 0.15;
            }

            // Interpolate from origin to quest position
            const t = this.lifetimes[i];
            const eased = t * t * (3 - 2 * t); // smoothstep
            const x = this.origins[i].x + (this.questPosition.x - this.origins[i].x) * eased;
            const y = this.origins[i].y + (this.questPosition.y - this.origins[i].y) * eased;
            const z = this.origins[i].z + (this.questPosition.z - this.origins[i].z) * eased;

            posAttr.setXYZ(i, x, y, z);
        }

        posAttr.needsUpdate = true;
    }

    setColor(color) {
        this.color.set(color);
        this.material.color.copy(this.color);
    }

    dispose() {
        this.scene.remove(this.points);
        this.geometry.dispose();
        this.material.dispose();
    }
}
