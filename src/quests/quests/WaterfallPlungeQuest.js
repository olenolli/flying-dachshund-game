import * as THREE from 'three';

export class WaterfallPlungeQuest {
    constructor(scene) {
        this.scene = scene;
        this.rings = [];
        this.currentRing = 0;
        this.completed = false;
        this.started = false;
        this.group = new THREE.Group();
        this.totalRings = 10;
        this.center = new THREE.Vector3(-80, 40, -45);
    }

    start() {
        this.started = true;
        this.currentRing = 0;
        this.completed = false;

        const ringGeo = new THREE.TorusGeometry(3.5, 0.2, 12, 24);

        // Vertical spiral descending from island height down below
        for (let i = 0; i < this.totalRings; i++) {
            const t = i / (this.totalRings - 1);
            const angle = t * Math.PI * 3; // 1.5 full rotations
            const radius = 8 + Math.sin(t * Math.PI) * 6;
            const height = this.center.y - t * 45; // 40 down to -5

            const x = this.center.x + Math.cos(angle) * radius;
            const y = height;
            const z = this.center.z + Math.sin(angle) * radius;

            const mat = new THREE.MeshStandardMaterial({
                color: 0x4488ff,
                emissive: 0x4488ff,
                emissiveIntensity: 0.3,
                metalness: 0.7,
                roughness: 0.2,
            });

            const ring = new THREE.Mesh(ringGeo, mat);
            ring.position.set(x, y, z);

            // Orient ring horizontally (player flies through vertically/diagonally)
            if (i < this.totalRings - 1) {
                const nextT = (i + 1) / (this.totalRings - 1);
                const nextAngle = nextT * Math.PI * 3;
                const nextRadius = 8 + Math.sin(nextT * Math.PI) * 6;
                const nextH = this.center.y - nextT * 55;
                const nextX = this.center.x + Math.cos(nextAngle) * nextRadius;
                const nextZ = this.center.z + Math.sin(nextAngle) * nextRadius;
                ring.lookAt(new THREE.Vector3(nextX, nextH, nextZ));
            } else {
                ring.rotation.x = Math.PI / 2;
            }

            // Glow
            const glowGeo = new THREE.TorusGeometry(3.5, 0.7, 8, 24);
            const glowMat = new THREE.MeshBasicMaterial({
                color: 0x4488ff,
                transparent: true,
                opacity: 0.12,
                blending: THREE.AdditiveBlending,
                depthWrite: false,
            });
            const glow = new THREE.Mesh(glowGeo, glowMat);
            ring.add(glow);

            this.rings.push({
                mesh: ring,
                material: mat,
                glowMaterial: glowMat,
                passed: false,
                position: new THREE.Vector3(x, y, z),
                radius: 3.5,
            });

            this.group.add(ring);
        }

        this.updateRingVisuals();
        this.scene.add(this.group);
    }

    updateRingVisuals() {
        for (let i = 0; i < this.rings.length; i++) {
            const ring = this.rings[i];
            if (ring.passed) {
                ring.mesh.visible = false;
            } else if (i === this.currentRing) {
                ring.material.emissiveIntensity = 0.8;
                ring.glowMaterial.opacity = 0.25;
            } else {
                ring.material.emissiveIntensity = 0.15;
                ring.glowMaterial.opacity = 0.05;
            }
        }
    }

    update(delta, elapsed, playerPos) {
        if (!this.started || this.completed) return;

        if (this.currentRing < this.rings.length) {
            const ring = this.rings[this.currentRing];
            const distance = playerPos.distanceTo(ring.position);

            if (distance < ring.radius + 1.5) {
                ring.passed = true;
                this.spawnPassEffect(ring.position);
                this.currentRing++;
                this.updateRingVisuals();

                if (this.currentRing >= this.rings.length) {
                    this.completed = true;
                }
            }

            // Pulse active ring
            if (!ring.passed) {
                ring.material.emissiveIntensity = 0.5 + Math.sin(elapsed * 4) * 0.3;
                ring.glowMaterial.opacity = 0.15 + Math.sin(elapsed * 4) * 0.1;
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
            color: 0x4488ff,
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
        for (const ring of this.rings) {
            ring.mesh.geometry?.dispose();
            ring.material?.dispose();
            ring.glowMaterial?.dispose();
        }
        this.rings = [];
        this.group = new THREE.Group();
        this.currentRing = 0;
        this.completed = false;
        this.started = false;
    }

    isCompleted() {
        return this.completed;
    }

    getProgress() {
        if (!this.started) return null;
        return {
            current: this.currentRing,
            total: this.totalRings,
            text: `Ring ${Math.min(this.currentRing + 1, this.totalRings)}/${this.totalRings}`,
        };
    }
}
