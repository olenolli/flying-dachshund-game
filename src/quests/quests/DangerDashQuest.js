import * as THREE from 'three';

export class DangerDashQuest {
    constructor(scene) {
        this.scene = scene;
        this.obstacles = [];
        this.completed = false;
        this.started = false;
        this.group = new THREE.Group();
        this.startTime = 0;
        this.duration = 30; // seconds to survive
        this.elapsed = 0;
        this.hitCount = 0;
        this.maxHits = 3;
        this.arenaRadius = 40;
        this.arenaCenter = new THREE.Vector3(80, 25, -80);
    }

    start() {
        this.started = true;
        this.completed = false;
        this.hitCount = 0;
        this.elapsed = 0;

        this.createArena();
        this.createObstacles();
        this.scene.add(this.group);
    }

    createArena() {
        // Translucent boundary sphere so player knows the arena bounds
        const boundaryGeo = new THREE.SphereGeometry(this.arenaRadius, 24, 16);
        const boundaryMat = new THREE.MeshBasicMaterial({
            color: 0xff4444,
            transparent: true,
            opacity: 0.03,
            side: THREE.BackSide,
            depthWrite: false,
        });
        const boundary = new THREE.Mesh(boundaryGeo, boundaryMat);
        boundary.position.copy(this.arenaCenter);
        this.group.add(boundary);

        // Finish marker (goal ring at the far side)
        const goalGeo = new THREE.TorusGeometry(4, 0.3, 12, 24);
        const goalMat = new THREE.MeshStandardMaterial({
            color: 0x44ff44,
            emissive: 0x44ff44,
            emissiveIntensity: 0.5,
            metalness: 0.5,
            roughness: 0.3,
        });
        this.goalRing = new THREE.Mesh(goalGeo, goalMat);
        this.goalRing.position.set(
            this.arenaCenter.x + 35,
            this.arenaCenter.y + 5,
            this.arenaCenter.z
        );
        this.goalRing.rotation.y = Math.PI / 2;
        this.group.add(this.goalRing);
    }

    createObstacles() {
        // Flying balls
        const ballGeo = new THREE.SphereGeometry(1.2, 12, 12);
        const ballMat = new THREE.MeshPhysicalMaterial({
            color: 0xff2222,
            emissive: 0xff0000,
            emissiveIntensity: 0.4,
            metalness: 0.6,
            roughness: 0.3,
        });

        for (let i = 0; i < 12; i++) {
            const ball = new THREE.Mesh(ballGeo, ballMat);
            const orbitRadius = 8 + Math.random() * 20;
            const orbitSpeed = 0.5 + Math.random() * 1.5;
            const orbitPhase = Math.random() * Math.PI * 2;
            const orbitY = (Math.random() - 0.5) * 20;
            const orbitAxis = Math.random() > 0.5 ? 'xz' : 'yz';

            ball.castShadow = true;
            this.obstacles.push({
                mesh: ball,
                type: 'ball',
                orbitRadius,
                orbitSpeed,
                orbitPhase,
                orbitY,
                orbitAxis,
                radius: 1.2,
            });
            this.group.add(ball);
        }

        // Stationary spikes
        const spikeGeo = new THREE.ConeGeometry(0.8, 3, 6);
        const spikeMat = new THREE.MeshStandardMaterial({
            color: 0x888888,
            metalness: 0.8,
            roughness: 0.3,
            emissive: 0x442222,
            emissiveIntensity: 0.2,
        });

        for (let i = 0; i < 10; i++) {
            const spike = new THREE.Mesh(spikeGeo, spikeMat);
            const angle = Math.random() * Math.PI * 2;
            const dist = 5 + Math.random() * 25;
            spike.position.set(
                this.arenaCenter.x + Math.cos(angle) * dist,
                this.arenaCenter.y + (Math.random() - 0.5) * 20,
                this.arenaCenter.z + Math.sin(angle) * dist
            );
            spike.rotation.set(
                Math.random() * Math.PI,
                Math.random() * Math.PI,
                Math.random() * Math.PI
            );
            spike.castShadow = true;
            this.obstacles.push({
                mesh: spike,
                type: 'spike',
                radius: 1.5,
            });
            this.group.add(spike);
        }
    }

    update(delta, elapsed, playerPos) {
        if (!this.started || this.completed) return;

        this.elapsed += delta;

        // Update flying balls
        for (const obs of this.obstacles) {
            if (obs.type === 'ball') {
                const t = elapsed * obs.orbitSpeed + obs.orbitPhase;
                if (obs.orbitAxis === 'xz') {
                    obs.mesh.position.set(
                        this.arenaCenter.x + Math.cos(t) * obs.orbitRadius,
                        this.arenaCenter.y + obs.orbitY + Math.sin(t * 0.7) * 3,
                        this.arenaCenter.z + Math.sin(t) * obs.orbitRadius
                    );
                } else {
                    obs.mesh.position.set(
                        this.arenaCenter.x + Math.cos(t * 0.5) * obs.orbitRadius * 0.5,
                        this.arenaCenter.y + Math.sin(t) * obs.orbitRadius * 0.6,
                        this.arenaCenter.z + Math.sin(t * 0.8) * obs.orbitRadius
                    );
                }
            }

            // Collision check
            const dist = playerPos.distanceTo(obs.mesh.position);
            if (dist < obs.radius + 1.0) {
                // Hit! Flash red
                if (!obs.hitCooldown) {
                    this.hitCount++;
                    obs.hitCooldown = 1.0;
                    this.spawnHitEffect(playerPos);

                    if (this.hitCount >= this.maxHits) {
                        // Failed - restart
                        this.hitCount = 0;
                        this.elapsed = 0;
                    }
                }
            }
            if (obs.hitCooldown) {
                obs.hitCooldown -= delta;
                if (obs.hitCooldown <= 0) obs.hitCooldown = 0;
            }
        }

        // Spin spikes for visual effect
        for (const obs of this.obstacles) {
            if (obs.type === 'spike') {
                obs.mesh.rotation.y += delta * 2;
            }
        }

        // Pulse goal ring
        this.goalRing.material.emissiveIntensity = 0.3 + Math.sin(elapsed * 3) * 0.2;

        // Check if player reached the goal
        const goalDist = playerPos.distanceTo(this.goalRing.position);
        if (goalDist < 5) {
            this.completed = true;
        }
    }

    spawnHitEffect(position) {
        const count = 20;
        const geo = new THREE.BufferGeometry();
        const positions = new Float32Array(count * 3);
        const velocities = [];

        for (let i = 0; i < count; i++) {
            positions[i * 3] = position.x;
            positions[i * 3 + 1] = position.y;
            positions[i * 3 + 2] = position.z;
            velocities.push(new THREE.Vector3(
                (Math.random() - 0.5) * 15,
                (Math.random() - 0.5) * 15,
                (Math.random() - 0.5) * 15,
            ));
        }

        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

        const mat = new THREE.PointsMaterial({
            color: 0xff0000,
            size: 0.5,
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
            if (life > 0.6) {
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
            mat.opacity = 1 - life / 0.6;
            requestAnimationFrame(animate);
        };
        animate();
    }

    reset() {
        if (this.group.parent) {
            this.group.parent.remove(this.group);
        }
        for (const obs of this.obstacles) {
            obs.mesh.geometry?.dispose();
            obs.mesh.material?.dispose();
        }
        this.obstacles = [];
        this.group = new THREE.Group();
        this.hitCount = 0;
        this.elapsed = 0;
        this.completed = false;
        this.started = false;
        this.goalRing = null;
    }

    isCompleted() {
        return this.completed;
    }

    getProgress() {
        if (!this.started) return null;
        return {
            hits: this.hitCount,
            maxHits: this.maxHits,
            text: `Hits: ${this.hitCount}/${this.maxHits} — Reach the green ring!`,
        };
    }
}
