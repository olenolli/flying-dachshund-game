import * as THREE from 'three';

export class StarCollectorQuest {
    constructor(scene) {
        this.scene = scene;
        this.stars = [];
        this.collected = 0;
        this.completed = false;
        this.started = false;
        this.group = new THREE.Group();
        this.totalStars = 12;
        this.center = new THREE.Vector3(120, 20, 60);
    }

    start() {
        this.started = true;
        this.collected = 0;
        this.completed = false;

        const starGeo = new THREE.OctahedronGeometry(0.8, 0);

        for (let i = 0; i < this.totalStars; i++) {
            const angle = (i / this.totalStars) * Math.PI * 2;
            const radius = 8 + Math.random() * 18;
            const height = 18 + Math.random() * 12;

            const mat = new THREE.MeshStandardMaterial({
                color: 0x44ffdd,
                emissive: 0x44ffdd,
                emissiveIntensity: 0.6,
                metalness: 0.7,
                roughness: 0.2,
            });

            const star = new THREE.Mesh(starGeo, mat);
            star.position.set(
                this.center.x + Math.cos(angle) * radius,
                height,
                this.center.z + Math.sin(angle) * radius
            );
            star.castShadow = true;

            // Glow
            const glowGeo = new THREE.OctahedronGeometry(1.2, 0);
            const glowMat = new THREE.MeshBasicMaterial({
                color: 0x44ffdd,
                transparent: true,
                opacity: 0.15,
                blending: THREE.AdditiveBlending,
                depthWrite: false,
            });
            const glow = new THREE.Mesh(glowGeo, glowMat);
            star.add(glow);

            this.stars.push({
                mesh: star,
                material: mat,
                glowMaterial: glowMat,
                collected: false,
                baseY: height,
                spinOffset: Math.random() * Math.PI * 2,
            });

            this.group.add(star);
        }

        this.scene.add(this.group);
    }

    update(delta, elapsed, playerPos) {
        if (!this.started || this.completed) return;

        for (let i = 0; i < this.stars.length; i++) {
            const star = this.stars[i];
            if (star.collected) continue;

            // Spin and bob
            star.mesh.rotation.y = elapsed * 1.5 + star.spinOffset;
            star.mesh.rotation.x = Math.sin(elapsed * 0.8 + star.spinOffset) * 0.3;
            star.mesh.position.y = star.baseY + Math.sin(elapsed * 1.2 + star.spinOffset) * 1.5;

            // Pulse glow
            star.material.emissiveIntensity = 0.4 + Math.sin(elapsed * 3 + i) * 0.2;

            // Collection check
            const dist = playerPos.distanceTo(star.mesh.position);
            if (dist < 3) {
                star.collected = true;
                star.mesh.visible = false;
                this.collected++;
                this.spawnCollectEffect(star.mesh.position);

                if (this.collected >= this.totalStars) {
                    this.completed = true;
                }
            }
        }
    }

    spawnCollectEffect(position) {
        const count = 25;
        const geo = new THREE.BufferGeometry();
        const positions = new Float32Array(count * 3);
        const velocities = [];

        for (let i = 0; i < count; i++) {
            positions[i * 3] = position.x;
            positions[i * 3 + 1] = position.y;
            positions[i * 3 + 2] = position.z;
            velocities.push(new THREE.Vector3(
                (Math.random() - 0.5) * 8,
                (Math.random() - 0.5) * 8,
                (Math.random() - 0.5) * 8,
            ));
        }

        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

        const mat = new THREE.PointsMaterial({
            color: 0x44ffdd,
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
            if (life > 0.8) {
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
            mat.opacity = 1 - life / 0.8;
            requestAnimationFrame(animate);
        };
        animate();
    }

    reset() {
        if (this.group.parent) {
            this.group.parent.remove(this.group);
        }
        for (const star of this.stars) {
            star.mesh.geometry?.dispose();
            star.material?.dispose();
            star.glowMaterial?.dispose();
        }
        this.stars = [];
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
            total: this.totalStars,
            text: `Stars: ${this.collected}/${this.totalStars}`,
        };
    }
}
