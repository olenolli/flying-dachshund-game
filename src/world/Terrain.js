import * as THREE from 'three';
import { fbm2D, smoothstep } from '../utils/MathUtils.js?v=5';

export class Terrain {
    constructor() {
        this.meshes = [];
    }

    createFloatingIsland(width, depth, segments, options = {}) {
        const {
            baseHeight = 0,
            noiseScale = 0.05,
            noiseAmplitude = 3,
            edgeFalloff = 0.85,
            color1 = 0x5a8a3c,
            color2 = 0x3d6b2e,
            rockColor = 0x6b5c4a,
            position = new THREE.Vector3(0, 0, 0)
        } = options;

        const group = new THREE.Group();
        group.position.copy(position);

        // Top surface
        const topGeo = new THREE.PlaneGeometry(width, depth, segments, segments);
        const posAttr = topGeo.attributes.position;
        const colors = new Float32Array(posAttr.count * 3);
        const c1 = new THREE.Color(color1);
        const c2 = new THREE.Color(color2);
        const rc = new THREE.Color(rockColor);

        const halfW = width / 2;
        const halfD = depth / 2;

        for (let i = 0; i < posAttr.count; i++) {
            const x = posAttr.getX(i);
            const y = posAttr.getY(i);

            // Distance from center (normalized 0-1)
            const distX = Math.abs(x) / halfW;
            const distY = Math.abs(y) / halfD;
            const dist = Math.sqrt(distX * distX + distY * distY);

            // Edge falloff
            const falloff = 1 - smoothstep(edgeFalloff, 1.0, dist);

            // Noise-based height
            const noise = fbm2D(
                (x + position.x) * noiseScale,
                (y + position.z) * noiseScale,
                3
            );
            const height = noise * noiseAmplitude * falloff + baseHeight;

            posAttr.setZ(i, height);

            // Color: green on top, brown on edges (steep)
            const blend = falloff * 0.7 + noise * 0.3;
            const color = new THREE.Color().lerpColors(rc, c1.clone().lerp(c2, Math.random() * 0.3), blend);
            colors[i * 3] = color.r;
            colors[i * 3 + 1] = color.g;
            colors[i * 3 + 2] = color.b;
        }

        topGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        topGeo.computeVertexNormals();

        const topMat = new THREE.MeshStandardMaterial({
            vertexColors: true,
            metalness: 0.0,
            roughness: 0.85,
        });

        const topMesh = new THREE.Mesh(topGeo, topMat);
        topMesh.rotation.x = -Math.PI / 2;
        topMesh.castShadow = true;
        topMesh.receiveShadow = true;
        group.add(topMesh);

        // Bottom rock (inverted cone shape)
        const bottomPoints = [];
        const bottomSegments = 12;
        for (let i = 0; i <= bottomSegments; i++) {
            const t = i / bottomSegments;
            const radius = (width / 2) * (1 - t * 0.8);
            const y = -t * width * 0.4;
            bottomPoints.push(new THREE.Vector2(radius, y));
        }
        bottomPoints.push(new THREE.Vector2(0.5, -width * 0.45));

        const bottomGeo = new THREE.LatheGeometry(bottomPoints, 16);
        const bottomMat = new THREE.MeshStandardMaterial({
            color: rockColor,
            emissive: 0xb09878,
            emissiveIntensity: 0.45,
            metalness: 0.0,
            roughness: 0.9,
            side: THREE.DoubleSide,
        });
        const bottomMesh = new THREE.Mesh(bottomGeo, bottomMat);
        bottomMesh.castShadow = true;
        group.add(bottomMesh);

        this.meshes.push(group);
        return group;
    }

    createVolcanoIsland(position) {
        const group = new THREE.Group();
        group.position.copy(position);

        // Base island (flat-ish terrain around the volcano)
        const baseGeo = new THREE.CylinderGeometry(20, 22, 3, 32, 4);
        const basePosAttr = baseGeo.attributes.position;
        for (let i = 0; i < basePosAttr.count; i++) {
            const x = basePosAttr.getX(i);
            const y = basePosAttr.getY(i);
            const z = basePosAttr.getZ(i);
            if (y > 0) {
                const dist = Math.sqrt(x * x + z * z);
                const bump = fbm2D(x * 0.15, z * 0.15, 2) * 1.5;
                basePosAttr.setY(i, y + bump);
            }
        }
        baseGeo.computeVertexNormals();

        const baseMat = new THREE.MeshStandardMaterial({
            color: 0x5a4a3a,
            metalness: 0.0,
            roughness: 0.9,
        });
        const baseMesh = new THREE.Mesh(baseGeo, baseMat);
        baseMesh.castShadow = true;
        baseMesh.receiveShadow = true;
        group.add(baseMesh);

        // Volcano cone
        const conePoints = [];
        const coneSegments = 16;
        for (let i = 0; i <= coneSegments; i++) {
            const t = i / coneSegments;
            let radius;
            if (t < 0.85) {
                // Slopes widen from top to base
                radius = 2 + t * 12;
            } else {
                // Crater rim: slightly inward at the very top
                radius = 2 + 0.85 * 12 - (t - 0.85) / 0.15 * 2;
            }
            const y = (1 - t) * 25; // 25 units tall
            conePoints.push(new THREE.Vector2(radius, y));
        }
        const coneGeo = new THREE.LatheGeometry(conePoints, 24);
        // Add vertex colors: dark rock with reddish streaks
        const coneColors = new Float32Array(coneGeo.attributes.position.count * 3);
        const darkRock = new THREE.Color(0x3a2a1a);
        const redStreak = new THREE.Color(0x8a2a0a);
        const lightRock = new THREE.Color(0x6a5a4a);
        const conePos = coneGeo.attributes.position;
        for (let i = 0; i < conePos.count; i++) {
            const x = conePos.getX(i);
            const y = conePos.getY(i);
            const z = conePos.getZ(i);
            const heightT = y / 25;
            const angle = Math.atan2(z, x);
            // Lava streaks flowing down
            const streak = Math.abs(Math.sin(angle * 4 + heightT * 2)) < 0.15 ? 1 : 0;
            const noise = fbm2D(angle * 2, y * 0.1, 2) * 0.5 + 0.5;
            const color = new THREE.Color();
            if (streak && heightT > 0.3) {
                color.lerpColors(darkRock, redStreak, 0.5 + noise * 0.5);
            } else {
                color.lerpColors(darkRock, lightRock, noise * 0.7);
            }
            coneColors[i * 3] = color.r;
            coneColors[i * 3 + 1] = color.g;
            coneColors[i * 3 + 2] = color.b;
        }
        coneGeo.setAttribute('color', new THREE.BufferAttribute(coneColors, 3));
        coneGeo.computeVertexNormals();

        const coneMat = new THREE.MeshStandardMaterial({
            vertexColors: true,
            metalness: 0.1,
            roughness: 0.85,
        });
        const coneMesh = new THREE.Mesh(coneGeo, coneMat);
        coneMesh.position.y = 1.5; // sit on top of base
        coneMesh.castShadow = true;
        coneMesh.receiveShadow = true;
        group.add(coneMesh);

        // Crater lava glow (disc inside the crater)
        const lavaGeo = new THREE.CircleGeometry(3, 16);
        const lavaMat = new THREE.MeshBasicMaterial({
            color: 0xff4400,
            transparent: true,
            opacity: 0.9,
        });
        const lavaMesh = new THREE.Mesh(lavaGeo, lavaMat);
        lavaMesh.rotation.x = -Math.PI / 2;
        lavaMesh.position.y = 25;
        group.add(lavaMesh);

        // Lava glow light
        const lavaLight = new THREE.PointLight(0xff4400, 3, 40, 2);
        lavaLight.position.set(0, 27, 0);
        group.add(lavaLight);

        // Lava glow halo
        const haloGeo = new THREE.CircleGeometry(5, 16);
        const haloMat = new THREE.MeshBasicMaterial({
            color: 0xff6600,
            transparent: true,
            opacity: 0.3,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            side: THREE.DoubleSide,
        });
        const haloMesh = new THREE.Mesh(haloGeo, haloMat);
        haloMesh.rotation.x = -Math.PI / 2;
        haloMesh.position.y = 26;
        group.add(haloMesh);

        // Smoke particles rising from crater
        const smokeCount = 40;
        const smokeGeo = new THREE.BufferGeometry();
        const smokePositions = new Float32Array(smokeCount * 3);
        for (let i = 0; i < smokeCount; i++) {
            smokePositions[i * 3] = (Math.random() - 0.5) * 4;
            smokePositions[i * 3 + 1] = 26 + Math.random() * 20;
            smokePositions[i * 3 + 2] = (Math.random() - 0.5) * 4;
        }
        smokeGeo.setAttribute('position', new THREE.BufferAttribute(smokePositions, 3));
        const smokeMat = new THREE.PointsMaterial({
            color: 0x888888,
            size: 2,
            transparent: true,
            opacity: 0.25,
            depthWrite: false,
        });
        const smokeParticles = new THREE.Points(smokeGeo, smokeMat);
        group.add(smokeParticles);
        this._volcanoSmoke = { geo: smokeGeo, positions: smokePositions, count: smokeCount };

        // Bottom rock (same as floating islands)
        const bottomPoints = [];
        const bottomSegs = 12;
        for (let i = 0; i <= bottomSegs; i++) {
            const t = i / bottomSegs;
            const radius = 22 * (1 - t * 0.7);
            const y = -t * 18;
            bottomPoints.push(new THREE.Vector2(radius, y));
        }
        bottomPoints.push(new THREE.Vector2(1, -20));
        const bottomGeo = new THREE.LatheGeometry(bottomPoints, 16);
        const bottomMat = new THREE.MeshStandardMaterial({
            color: 0x4a3a2a,
            emissive: 0x806040,
            emissiveIntensity: 0.3,
            metalness: 0.0,
            roughness: 0.9,
        });
        const bottomMesh = new THREE.Mesh(bottomGeo, bottomMat);
        bottomMesh.castShadow = true;
        group.add(bottomMesh);

        this.meshes.push(group);
        return group;
    }

    updateVolcanoSmoke(elapsed) {
        if (!this._volcanoSmoke) return;
        const { geo, positions, count } = this._volcanoSmoke;
        const posAttr = geo.attributes.position;
        for (let i = 0; i < count; i++) {
            // Rise and drift
            let y = posAttr.getY(i);
            y += 0.03;
            if (y > 50) {
                y = 26;
                posAttr.setX(i, (Math.random() - 0.5) * 4);
                posAttr.setZ(i, (Math.random() - 0.5) * 4);
            }
            posAttr.setY(i, y);
            // Slight drift
            posAttr.setX(i, posAttr.getX(i) + Math.sin(elapsed + i) * 0.01);
        }
        posAttr.needsUpdate = true;
    }

    createCanyonWalls(length, height, position, rotation = 0) {
        const group = new THREE.Group();
        group.position.copy(position);
        group.rotation.y = rotation;

        // Higher detail geometry for realistic rock texture
        const wallGeo = new THREE.PlaneGeometry(length, height, 64, 32);
        const posAttr = wallGeo.attributes.position;
        const colors = new Float32Array(posAttr.count * 3);

        const baseColor = new THREE.Color(0xa08868);   // warm sandstone
        const creviceColor = new THREE.Color(0x6a5540); // warm dark crevice
        const ridgeColor = new THREE.Color(0xc8b098);   // light warm ridge

        for (let i = 0; i < posAttr.count; i++) {
            const x = posAttr.getX(i);
            const y = posAttr.getY(i);
            // Moderate rock bumps
            const bump = fbm2D(x * 0.1, y * 0.15, 3) * 2.5;
            posAttr.setZ(i, bump);

            // Vertex color: darker in crevices, lighter on ridges
            const normalizedBump = (bump + 2.5) / 5; // 0-1
            const color = new THREE.Color();
            if (normalizedBump < 0.4) {
                color.lerpColors(creviceColor, baseColor, normalizedBump / 0.4);
            } else {
                color.lerpColors(baseColor, ridgeColor, (normalizedBump - 0.4) / 0.6);
            }
            // Add height-based tint (greener moss near top)
            const heightFactor = (y + height / 2) / height;
            if (heightFactor > 0.7) {
                const mossColor = new THREE.Color(0x5a6b4a);
                color.lerp(mossColor, (heightFactor - 0.7) / 0.3 * 0.3);
            }
            colors[i * 3] = color.r;
            colors[i * 3 + 1] = color.g;
            colors[i * 3 + 2] = color.b;
        }

        wallGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        wallGeo.computeVertexNormals();

        const wallMat = new THREE.MeshStandardMaterial({
            vertexColors: true,
            metalness: 0.05,
            roughness: 0.95,
            side: THREE.DoubleSide,
        });

        // Two parallel walls
        const wall1 = new THREE.Mesh(wallGeo, wallMat);
        wall1.position.set(0, height / 2, -15);
        group.add(wall1);

        const wall2 = new THREE.Mesh(wallGeo.clone(), wallMat);
        wall2.position.set(0, height / 2, 15);
        wall2.rotation.y = Math.PI;
        group.add(wall2);

        // Crystal formations on walls
        const crystalGeo = new THREE.OctahedronGeometry(1, 0);
        const crystalMat = new THREE.MeshPhysicalMaterial({
            color: 0x88aaff,
            metalness: 0.3,
            roughness: 0.2,
            clearcoat: 0.8,
            transparent: true,
            opacity: 0.7,
        });

        for (let i = 0; i < 12; i++) {
            const crystal = new THREE.Mesh(crystalGeo, crystalMat);
            const side = i % 2 === 0 ? -14 : 14;
            crystal.position.set(
                (Math.random() - 0.5) * length * 0.8,
                Math.random() * height * 0.7 + 2,
                side + (Math.random() - 0.5) * 2
            );
            crystal.scale.setScalar(0.5 + Math.random() * 1.5);
            crystal.rotation.set(
                Math.random() * Math.PI,
                Math.random() * Math.PI,
                Math.random() * Math.PI
            );
            group.add(crystal);
        }

        this.meshes.push(group);
        return group;
    }

    getAllMeshes() {
        return this.meshes;
    }
}
