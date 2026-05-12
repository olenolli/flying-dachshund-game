import * as THREE from 'three';

export class QuestCue {
    constructor(scene, position, color = 0xffd700) {
        this.scene = scene;
        this.position = position.clone();
        this.group = new THREE.Group();
        this.group.position.copy(position);
        this.visible = false;

        this.baseColor = new THREE.Color(color);
        this.color = new THREE.Color(color);
        this.replayable = false;
        this.buildPillar();
        this.buildParticles();
        this.buildReplayRing();

        this.scene.add(this.group);
        this.group.visible = false;
    }

    buildPillar() {
        const pillarGeo = new THREE.CylinderGeometry(0.3, 0.5, 60, 8);
        const pillarMat = new THREE.MeshBasicMaterial({
            color: this.color,
            transparent: true,
            opacity: 0.08,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            side: THREE.DoubleSide,
        });
        this.pillar = new THREE.Mesh(pillarGeo, pillarMat);
        this.pillar.position.y = 30;
        this.pillarMat = pillarMat;
        this.group.add(this.pillar);
    }

    buildParticles() {
        const count = 60;
        const geometry = new THREE.BufferGeometry();
        const positions = new Float32Array(count * 3);
        this.particleAngles = new Float32Array(count);
        this.particleRadii = new Float32Array(count);
        this.particleSpeeds = new Float32Array(count);
        this.particleYOffsets = new Float32Array(count);

        for (let i = 0; i < count; i++) {
            this.particleAngles[i] = Math.random() * Math.PI * 2;
            this.particleRadii[i] = 3 + Math.random() * 5;
            this.particleSpeeds[i] = 0.3 + Math.random() * 0.5;
            this.particleYOffsets[i] = Math.random() * 4;
            positions[i * 3] = Math.cos(this.particleAngles[i]) * this.particleRadii[i];
            positions[i * 3 + 1] = this.particleYOffsets[i];
            positions[i * 3 + 2] = Math.sin(this.particleAngles[i]) * this.particleRadii[i];
        }

        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

        const material = new THREE.PointsMaterial({
            color: this.color,
            size: 0.5,
            transparent: true,
            opacity: 0.6,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            sizeAttenuation: true,
        });

        this.particles = new THREE.Points(geometry, material);
        this.group.add(this.particles);
    }

    buildReplayRing() {
        const ringGeo = new THREE.TorusGeometry(4, 0.15, 8, 32);
        const ringMat = new THREE.MeshBasicMaterial({
            color: 0xcccccc,
            transparent: true,
            opacity: 0.3,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
        });
        this.replayRing = new THREE.Mesh(ringGeo, ringMat);
        this.replayRing.rotation.x = Math.PI / 2;
        this.replayRing.position.y = 0.5;
        this.replayRing.visible = false;
        this.replayRingMat = ringMat;
        this.group.add(this.replayRing);
    }

    show() {
        this.visible = true;
        this.group.visible = true;
    }

    hide() {
        this.visible = false;
        this.group.visible = false;
    }

    setReplayable(isReplayable) {
        this.replayable = isReplayable;
        this.replayRing.visible = isReplayable;
        if (isReplayable) {
            // Desaturated silvery version of the quest color
            this.color.copy(this.baseColor).lerp(new THREE.Color(0xcccccc), 0.5);
        } else {
            this.color.copy(this.baseColor);
        }
        this.pillarMat.color.copy(this.color);
        this.particles.material.color.copy(this.color);
    }

    update(elapsed, playerDistance) {
        if (!this.visible) return;

        // Pulse pillar opacity
        const pulse = 0.05 + Math.sin(elapsed * 2) * 0.03;
        this.pillarMat.opacity = pulse;

        // Intensify as player gets closer
        const intensity = Math.max(0, 1 - playerDistance / 100);
        this.pillarMat.opacity = pulse + intensity * 0.1;

        // Rotate particles
        const posAttr = this.particles.geometry.attributes.position;
        for (let i = 0; i < this.particleAngles.length; i++) {
            this.particleAngles[i] += this.particleSpeeds[i] * 0.016;
            posAttr.setX(i, Math.cos(this.particleAngles[i]) * this.particleRadii[i]);
            posAttr.setY(i, this.particleYOffsets[i] + Math.sin(elapsed * 1.5 + i) * 0.5);
            posAttr.setZ(i, Math.sin(this.particleAngles[i]) * this.particleRadii[i]);
        }
        posAttr.needsUpdate = true;

        // Spin replay ring
        if (this.replayable && this.replayRing.visible) {
            this.replayRing.rotation.z = elapsed * 0.8;
            this.replayRingMat.opacity = 0.2 + Math.sin(elapsed * 2.5) * 0.1;
        }
    }

    dispose() {
        this.scene.remove(this.group);
    }
}
