import * as THREE from 'three';

export class CloudRaceQuest {
    constructor(scene) {
        this.scene = scene;
        this.checkpoints = [];
        this.collected = 0;
        this.completed = false;
        this.started = false;
        this.group = new THREE.Group();
        this.totalCheckpoints = 8;
    }

    start() {
        this.started = true;
        this.collected = 0;
        this.completed = false;

        const archGeo = new THREE.TorusGeometry(5, 0.3, 12, 24);

        // Scatter checkpoints across the sky
        const positions = [
            [30, 52, -30], [-40, 48, 40], [70, 58, 10],
            [-20, 62, -70], [50, 45, 60], [-60, 55, -20],
            [10, 50, 80], [-80, 48, 50],
        ];

        for (let i = 0; i < this.totalCheckpoints; i++) {
            const [x, y, z] = positions[i];

            const mat = new THREE.MeshStandardMaterial({
                color: 0x88ccff,
                emissive: 0x88ccff,
                emissiveIntensity: 0.4,
                metalness: 0.6,
                roughness: 0.2,
            });

            const arch = new THREE.Mesh(archGeo, mat);
            arch.position.set(x, y, z);
            // Random orientation for variety
            arch.rotation.set(
                Math.random() * 0.5,
                Math.random() * Math.PI * 2,
                Math.random() * 0.5
            );

            // Glow ring
            const glowGeo = new THREE.TorusGeometry(5, 0.8, 8, 24);
            const glowMat = new THREE.MeshBasicMaterial({
                color: 0x88ccff,
                transparent: true,
                opacity: 0.12,
                blending: THREE.AdditiveBlending,
                depthWrite: false,
            });
            const glow = new THREE.Mesh(glowGeo, glowMat);
            arch.add(glow);

            this.checkpoints.push({
                mesh: arch,
                material: mat,
                glowMaterial: glowMat,
                passed: false,
                position: new THREE.Vector3(x, y, z),
                radius: 5,
            });

            this.group.add(arch);
        }

        this.scene.add(this.group);
    }

    update(delta, elapsed, playerPos) {
        if (!this.started || this.completed) return;

        for (let i = 0; i < this.checkpoints.length; i++) {
            const cp = this.checkpoints[i];
            if (cp.passed) continue;

            // Pulse
            cp.material.emissiveIntensity = 0.3 + Math.sin(elapsed * 3 + i * 0.7) * 0.2;
            cp.glowMaterial.opacity = 0.08 + Math.sin(elapsed * 3 + i * 0.7) * 0.04;

            // Check if player flew through
            const dist = playerPos.distanceTo(cp.position);
            if (dist < cp.radius + 2) {
                cp.passed = true;
                this.collected++;
                // Turn green
                cp.material.color.setHex(0x44ff44);
                cp.material.emissive.setHex(0x44ff44);
                cp.material.emissiveIntensity = 0.6;
                cp.glowMaterial.color.setHex(0x44ff44);
                cp.glowMaterial.opacity = 0.2;

                this.spawnPassEffect(cp.position);

                if (this.collected >= this.totalCheckpoints) {
                    this.completed = true;
                }
            }
        }
    }

    spawnPassEffect(position) {
        const count = 30;
        const geo = new THREE.BufferGeometry();
        const positions = new Float32Array(count * 3);
        const velocities = [];

        for (let i = 0; i < count; i++) {
            positions[i * 3] = position.x;
            positions[i * 3 + 1] = position.y;
            positions[i * 3 + 2] = position.z;
            velocities.push(new THREE.Vector3(
                (Math.random() - 0.5) * 10,
                (Math.random() - 0.5) * 10,
                (Math.random() - 0.5) * 10,
            ));
        }

        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

        const mat = new THREE.PointsMaterial({
            color: 0x44ff44,
            size: 0.4,
            transparent: true,
            opacity: 1,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
        });

        const particles = new THREE.Points(geo, mat);
        this.scene.add(particles);

        let life = 0;
        const animate = () => {
            life += 0.016;
            if (life > 1) {
                this.scene.remove(particles);
                geo.dispose();
                mat.dispose();
                return;
            }
            const posAttr = geo.attributes.position;
            for (let i = 0; i < count; i++) {
                posAttr.setX(i, posAttr.getX(i) + velocities[i].x * 0.016);
                posAttr.setY(i, posAttr.getY(i) + velocities[i].y * 0.016);
                posAttr.setZ(i, posAttr.getZ(i) + velocities[i].z * 0.016);
            }
            posAttr.needsUpdate = true;
            mat.opacity = 1 - life;
            requestAnimationFrame(animate);
        };
        animate();
    }

    reset() {
        if (this.group.parent) {
            this.group.parent.remove(this.group);
        }
        for (const cp of this.checkpoints) {
            cp.mesh.geometry?.dispose();
            cp.material?.dispose();
            cp.glowMaterial?.dispose();
        }
        this.checkpoints = [];
        this.group = new THREE.Group();
        this.collected = 0;
        this.completed = false;
        this.started = false;
    }

    isCompleted() {
        return this.completed;
    }

    getProgress() {
        if (!this.started) return null;
        return {
            current: this.collected,
            total: this.totalCheckpoints,
            text: `Checkpoints: ${this.collected}/${this.totalCheckpoints}`,
        };
    }
}
