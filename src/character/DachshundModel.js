import * as THREE from 'three';
import { DachshundMaterials } from './DachshundMaterials.js?v=5';

export class DachshundModel {
    constructor() {
        this.materials = new DachshundMaterials();
        this.group = new THREE.Group();
        this.parts = {};
        this.build();
    }

    getGroup() {
        return this.group;
    }

    build() {
        this.buildBody();
        this.buildHead();
        this.buildLegs();
        this.buildTail();
    }

    buildBody() {
        // Elongated dachshund body using a lathe profile
        const points = [];
        const segments = 20;
        const bodyLength = 3.0;

        for (let i = 0; i <= segments; i++) {
            const t = i / segments;
            const z = (t - 0.5) * bodyLength;
            // Profile: wider at chest, narrower at rear and front
            let radius;
            if (t < 0.3) {
                // Front taper (toward head)
                radius = 0.35 + 0.25 * Math.sin(t / 0.3 * Math.PI * 0.5);
            } else if (t < 0.7) {
                // Middle body
                radius = 0.6 - 0.05 * Math.cos((t - 0.3) / 0.4 * Math.PI);
            } else {
                // Rear taper
                radius = 0.55 * (1 - Math.pow((t - 0.7) / 0.3, 1.5));
            }
            radius = Math.max(radius, 0.05);
            points.push(new THREE.Vector2(radius, z));
        }

        const bodyGeo = new THREE.LatheGeometry(points, 24);

        // Apply vertex color gradient: teal on top, pink on sides/bottom
        const colors = new Float32Array(bodyGeo.attributes.position.count * 3);
        const topColor = new THREE.Color(0x2dd4a8);
        const bottomColor = new THREE.Color(0xe91e8c);
        const pos = bodyGeo.attributes.position;

        for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i);
            const y = pos.getY(i);
            const z = pos.getZ(i);
            // In lathe geometry, Y is the axis. We want top = teal, bottom = pink
            // Compute angle from Y axis to determine top/bottom
            const angle = Math.atan2(x, z); // not quite right for lathe
            // Actually the lathe revolves around Y. The "up" direction of the character
            // We need to know which vertex is on top. The lathe axis is Y (up in body local).
            // x,z form the radial direction. We want vertices where x > 0 to be "top"
            // Actually for a lathe around Y, the profile is in (radius, height) = (x, y).
            // After lathe, x varies, z varies, y = the height parameter.
            // "Top" of the dachshund = positive X in the lathe output (or we can check based on angle)

            // The lathe revolves profile around Y axis. So vertices go in a circle in XZ plane.
            // Top of dachshund = +X direction (we'll orient the group so X is up locally, or just use the angle)
            // Let's say the lathe's 0 angle starts at +X. So angle 0 = top.
            const radialAngle = Math.atan2(z, x); // angle in XZ plane
            // Top is where the vertex is highest in the radial direction
            // Normalize: top (angle ~0) = teal, bottom (angle ~PI) = pink
            const blend = (Math.cos(radialAngle) + 1) * 0.5; // 1 at top, 0 at bottom
            const smoothBlend = blend * blend * (3 - 2 * blend); // smoothstep

            const color = new THREE.Color().lerpColors(bottomColor, topColor, smoothBlend);
            colors[i * 3] = color.r;
            colors[i * 3 + 1] = color.g;
            colors[i * 3 + 2] = color.b;
        }
        bodyGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

        // Use the body material but with vertex colors
        const bodyMat = this.materials.bodyMaterial.clone();
        bodyMat.vertexColors = true;
        bodyMat.onBeforeCompile = this.materials.bodyMaterial.onBeforeCompile;

        const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
        bodyMesh.rotation.x = Math.PI / 2; // Rotate so the lathe Y axis becomes Z (forward)
        bodyMesh.castShadow = true;
        bodyMesh.receiveShadow = true;
        this.parts.body = bodyMesh;
        this.group.add(bodyMesh);

        // Close the rear opening (LatheGeometry leaves ends open)
        // The body opening at world Z=-1.5 is a circle of radius 0.35 in the XY plane
        const rearCapGeo = new THREE.CircleGeometry(0.35, 24);
        const rearCapMat = bodyMat.clone();
        rearCapMat.side = THREE.DoubleSide;
        const rearCapMesh = new THREE.Mesh(rearCapGeo, rearCapMat);
        rearCapMesh.position.set(0, 0, -1.5);
        rearCapMesh.castShadow = true;
        this.parts.bodyRearCap = rearCapMesh;
        this.group.add(rearCapMesh);
    }

    // Returns the Y coordinate of the body surface bottom at a given (worldX, worldZ)
    getBodyBottomY(worldX, worldZ) {
        const t = (worldZ + 1.5) / 3.0;
        let r;
        if (t < 0.3) {
            r = 0.35 + 0.25 * Math.sin(t / 0.3 * Math.PI * 0.5);
        } else if (t < 0.7) {
            r = 0.6 - 0.05 * Math.cos((t - 0.3) / 0.4 * Math.PI);
        } else {
            r = 0.55 * (1 - Math.pow((t - 0.7) / 0.3, 1.5));
        }
        r = Math.max(r, 0.05);
        const xAbs = Math.abs(worldX);
        if (xAbs >= r) return 0;
        return -Math.sqrt(r * r - xAbs * xAbs);
    }

    buildHead() {
        const headGroup = new THREE.Group();
        headGroup.position.set(0, 0, 1.5); // Front of body

        // Head sphere
        const headGeo = new THREE.SphereGeometry(0.4, 16, 16);
        headGeo.scale(1, 0.85, 1.1);
        const headMesh = new THREE.Mesh(headGeo, this.materials.bodyMaterial);
        headMesh.castShadow = true;
        headGroup.add(headMesh);

        // Snout
        const snoutGeo = new THREE.CylinderGeometry(0.12, 0.18, 0.45, 12);
        const snoutMesh = new THREE.Mesh(snoutGeo, this.materials.bodyMaterial);
        snoutMesh.rotation.x = Math.PI / 2;
        snoutMesh.position.set(0, -0.05, 0.4);
        snoutMesh.castShadow = true;
        headGroup.add(snoutMesh);

        // Nose
        const noseGeo = new THREE.SphereGeometry(0.08, 8, 8);
        const noseMesh = new THREE.Mesh(noseGeo, this.materials.noseMaterial);
        noseMesh.position.set(0, -0.02, 0.63);
        headGroup.add(noseMesh);

        // Eyes
        const eyeGeo = new THREE.SphereGeometry(0.09, 12, 12);
        const pupilGeo = new THREE.SphereGeometry(0.045, 8, 8);

        for (const side of [-1, 1]) {
            const eyeGroup = new THREE.Group();
            eyeGroup.position.set(side * 0.22, 0.1, 0.22);

            const eye = new THREE.Mesh(eyeGeo, this.materials.eyeMaterial);
            eyeGroup.add(eye);

            const pupil = new THREE.Mesh(pupilGeo, this.materials.pupilMaterial);
            pupil.position.set(side * 0.03, 0, 0.06);
            eyeGroup.add(pupil);

            headGroup.add(eyeGroup);
        }
        this.parts.leftEye = headGroup.children[headGroup.children.length - 2];
        this.parts.rightEye = headGroup.children[headGroup.children.length - 1];

        // Horn
        const hornGeo = new THREE.ConeGeometry(0.06, 0.35, 8);
        const hornMesh = new THREE.Mesh(hornGeo, this.materials.hornMaterial);
        hornMesh.position.set(0, 0.38, 0.05);
        hornMesh.rotation.x = -0.15;
        hornMesh.castShadow = true;
        headGroup.add(hornMesh);
        this.parts.horn = hornMesh;

        // Ears (floppy)
        const earShape = new THREE.Shape();
        earShape.moveTo(0, 0);
        earShape.quadraticCurveTo(0.15, 0.05, 0.25, -0.1);
        earShape.quadraticCurveTo(0.2, -0.3, 0.05, -0.35);
        earShape.quadraticCurveTo(-0.05, -0.25, 0, 0);

        const earGeo = new THREE.ShapeGeometry(earShape);

        for (const side of [-1, 1]) {
            const earMesh = new THREE.Mesh(earGeo, this.materials.earMaterial);
            earMesh.position.set(side * 0.35, 0.05, -0.05);
            earMesh.rotation.y = side * 0.4;
            earMesh.rotation.z = side * -0.3;
            earMesh.scale.set(side, 1, 1);
            headGroup.add(earMesh);
        }
        this.parts.leftEar = headGroup.children[headGroup.children.length - 2];
        this.parts.rightEar = headGroup.children[headGroup.children.length - 1];

        this.parts.head = headGroup;
        this.group.add(headGroup);
    }

    buildLegs() {
        this.parts.legs = [];
        const legPositions = [
            { x: -0.3, z: 0.8 },   // front-left
            { x: 0.3, z: 0.8 },    // front-right
            { x: -0.3, z: -0.8 },  // rear-left
            { x: 0.3, z: -0.8 },   // rear-right
        ];

        for (const pos of legPositions) {
            const legGroup = new THREE.Group();
            // Position so the top of the upper leg cylinder meets the body surface
            const bodyBottomY = this.getBodyBottomY(pos.x, pos.z);
            const groupY = bodyBottomY - 0.075; // embed 0.05 inside body for seamless join
            legGroup.position.set(pos.x, groupY, pos.z);

            // Hip joint sphere for a smooth body-to-leg transition
            const hipGeo = new THREE.SphereGeometry(0.09, 8, 8);
            const hipMesh = new THREE.Mesh(hipGeo, this.materials.legMaterial);
            hipMesh.position.set(0, 0.125, 0); // top of upper leg cylinder
            legGroup.add(hipMesh);

            // Upper leg
            const upperGeo = new THREE.CylinderGeometry(0.07, 0.06, 0.25, 8);
            const upperMesh = new THREE.Mesh(upperGeo, this.materials.legMaterial);
            upperMesh.castShadow = true;
            legGroup.add(upperMesh);

            // Paw
            const pawGeo = new THREE.SphereGeometry(0.08, 8, 8);
            pawGeo.scale(1, 0.6, 1.2);
            const pawMesh = new THREE.Mesh(pawGeo, this.materials.legMaterial);
            pawMesh.position.set(0, -0.15, 0);
            legGroup.add(pawMesh);

            this.parts.legs.push(legGroup);
            this.group.add(legGroup);
        }
    }

    buildTail() {
        const curve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, 0, -1.5),
            new THREE.Vector3(0, 0.15, -1.75),
            new THREE.Vector3(0, 0.35, -1.9),
            new THREE.Vector3(0, 0.5, -1.85),
        ]);

        const tailGeo = new THREE.TubeGeometry(curve, 12, 0.04, 6, false);
        const tailMesh = new THREE.Mesh(tailGeo, this.materials.bodyMaterial);
        tailMesh.castShadow = true;
        this.parts.tail = tailMesh;
        this.group.add(tailMesh);
    }
}
