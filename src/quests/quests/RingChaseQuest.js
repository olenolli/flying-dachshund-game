import * as THREE from 'three';

export class RingChaseQuest {
    constructor(scene) {
        this.scene = scene;
        this.rings = [];
        this.currentRing = 0;
        this.completed = false;
        this.started = false;
        this.group = new THREE.Group();
        this.completionTime = 0;
    }

    start() {
        this.started = true;
        this.currentRing = 0;
        this.completed = false;

        // Create rings along a winding path through the canyon
        const ringPositions = this.generateRingPath();

        const ringGeo = new THREE.TorusGeometry(3, 0.2, 12, 24);

        for (let i = 0; i < ringPositions.length; i++) {
            const pos = ringPositions[i];

            // Emissive material
            const ringMat = new THREE.MeshStandardMaterial({
                color: 0xffd700,
                emissive: 0xffd700,
                emissiveIntensity: 0.3,
                metalness: 0.8,
                roughness: 0.2,
            });

            const ring = new THREE.Mesh(ringGeo, ringMat);
            ring.position.copy(pos.position);
            ring.lookAt(pos.lookAt || new THREE.Vector3(pos.position.x, pos.position.y, pos.position.z + 1));

            // Add glow ring
            const glowGeo = new THREE.TorusGeometry(3, 0.6, 8, 24);
            const glowMat = new THREE.MeshBasicMaterial({
                color: 0xffd700,
                transparent: true,
                opacity: 0.15,
                blending: THREE.AdditiveBlending,
                depthWrite: false,
            });
            const glow = new THREE.Mesh(glowGeo, glowMat);
            ring.add(glow);

            this.rings.push({
                mesh: ring,
                material: ringMat,
                glowMaterial: glowMat,
                passed: false,
                position: pos.position,
                radius: 3,
            });

            this.group.add(ring);
        }

        // Dim all rings except the first
        this.updateRingVisuals();
        this.scene.add(this.group);
    }

    generateRingPath() {
        const positions = [];
        const count = 12;

        // Canyon is at (-60, -5, 100) rotated by 0.15π
        // Walls are at z=±15 local (30 unit gap), 100 units long, 30 tall
        // Ring path must stay well inside: local z ∈ [-10, 10], local x ∈ [-40, 40], y ∈ [2, 22]
        const canyonX = -60;
        const canyonY = -5;
        const canyonZ = 100;
        const rot = Math.PI * 0.15;
        const cosR = Math.cos(rot);
        const sinR = Math.sin(rot);

        for (let i = 0; i < count; i++) {
            const t = i / (count - 1);

            // Gentle S-curve through the canyon length
            const localX = -35 + t * 70; // progress along canyon (-35 to +35)
            // Side-to-side weave (gentle, flyable with banking)
            const localZ = Math.sin(t * Math.PI * 2) * 8;
            // Vertical undulation
            const localY = 12 + Math.sin(t * Math.PI * 2.5 + 0.5) * 7;

            // Transform to world space (rotate by canyon rotation)
            const worldX = canyonX + localX * cosR - localZ * sinR;
            const worldZ = canyonZ + localX * sinR + localZ * cosR;
            const worldY = canyonY + localY;

            // Compute lookAt for next ring
            let lookAt;
            if (i < count - 1) {
                const nt = (i + 1) / (count - 1);
                const nlx = -35 + nt * 70;
                const nlz = Math.sin(nt * Math.PI * 2) * 8;
                const nly = 12 + Math.sin(nt * Math.PI * 2.5 + 0.5) * 7;
                const nwx = canyonX + nlx * cosR - nlz * sinR;
                const nwz = canyonZ + nlx * sinR + nlz * cosR;
                const nwy = canyonY + nly;
                lookAt = new THREE.Vector3(nwx, nwy, nwz);
            } else {
                lookAt = new THREE.Vector3(worldX + sinR * 5, worldY, worldZ + cosR * 5);
            }

            positions.push({
                position: new THREE.Vector3(worldX, worldY, worldZ),
                lookAt,
            });
        }

        return positions;
    }

    updateRingVisuals() {
        for (let i = 0; i < this.rings.length; i++) {
            const ring = this.rings[i];
            if (ring.passed) {
                ring.mesh.visible = false;
            } else if (i === this.currentRing) {
                // Active ring: bright
                ring.material.emissiveIntensity = 0.8;
                ring.glowMaterial.opacity = 0.3;
            } else {
                // Future ring: dim
                ring.material.emissiveIntensity = 0.15;
                ring.glowMaterial.opacity = 0.05;
            }
        }
    }

    update(delta, elapsed, playerPos) {
        if (!this.started || this.completed) return;

        // Check if player passed through current ring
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
                    this.completionTime = elapsed;
                }
            }

            // Pulse active ring
            if (!ring.passed) {
                ring.material.emissiveIntensity = 0.5 + Math.sin(elapsed * 4) * 0.3;
                ring.glowMaterial.opacity = 0.2 + Math.sin(elapsed * 4) * 0.1;
            }
        }

        // Animate trail particles between current and next ring
        // (visual indicator of direction)
    }

    spawnPassEffect(position) {
        // Particle burst effect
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
            color: 0xffd700,
            size: 0.4,
            transparent: true,
            opacity: 1,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
        });

        const particles = new THREE.Points(geo, mat);
        this.scene.add(particles);

        // Animate and remove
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
        // Dispose ring geometries/materials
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
            total: this.rings.length,
            text: `Ring ${Math.min(this.currentRing + 1, this.rings.length)}/${this.rings.length}`,
        };
    }
}
