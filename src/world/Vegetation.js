import * as THREE from 'three';
import { fbm2D } from '../utils/MathUtils.js?v=5';

export class Vegetation {
    constructor() {
        this.treeMeshes = [];
    }

    createTree(position, scale = 1) {
        const group = new THREE.Group();
        group.position.copy(position);

        // Trunk
        const trunkGeo = new THREE.CylinderGeometry(0.15 * scale, 0.25 * scale, 2.5 * scale, 8);
        const trunkMat = new THREE.MeshStandardMaterial({
            color: 0x5a3a1a,
            metalness: 0.0,
            roughness: 0.9,
        });
        const trunk = new THREE.Mesh(trunkGeo, trunkMat);
        trunk.position.y = 1.25 * scale;
        trunk.castShadow = true;
        group.add(trunk);

        // Canopy - cluster of spheres
        const canopyMat = new THREE.MeshStandardMaterial({
            color: new THREE.Color().setHSL(0.28 + Math.random() * 0.08, 0.6, 0.35),
            metalness: 0.0,
            roughness: 0.8,
        });

        const canopyPositions = [
            [0, 3.2, 0, 1.2],
            [0.5, 2.8, 0.3, 0.8],
            [-0.4, 2.9, -0.3, 0.9],
            [0.2, 3.5, -0.2, 0.7],
        ];

        for (const [x, y, z, r] of canopyPositions) {
            const geo = new THREE.IcosahedronGeometry(r * scale, 1);
            const mesh = new THREE.Mesh(geo, canopyMat);
            mesh.position.set(x * scale, y * scale, z * scale);
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            group.add(mesh);
        }

        this.treeMeshes.push(group);
        return group;
    }

    populateIsland(islandGroup, width, count, options = {}) {
        const { minRadius = 2, yOffset = 0 } = options;
        const halfW = width / 2;

        for (let i = 0; i < count; i++) {
            // Random position within island radius
            const angle = Math.random() * Math.PI * 2;
            const dist = minRadius + Math.random() * (halfW * 0.7 - minRadius);
            const x = Math.cos(angle) * dist;
            const z = Math.sin(angle) * dist;

            const scale = 0.6 + Math.random() * 0.8;
            const tree = this.createTree(
                new THREE.Vector3(x, yOffset, z),
                scale
            );
            islandGroup.add(tree);
        }
    }

    createGrassPatches(islandGroup, width, count) {
        const grassGeo = new THREE.PlaneGeometry(0.15, 0.5);
        const grassMat = new THREE.MeshStandardMaterial({
            color: 0x4a7a2e,
            metalness: 0,
            roughness: 0.9,
            side: THREE.DoubleSide,
            alphaTest: 0.5,
        });

        const halfW = width / 2;

        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const dist = Math.random() * halfW * 0.8;
            const x = Math.cos(angle) * dist;
            const z = Math.sin(angle) * dist;

            const grass = new THREE.Mesh(grassGeo, grassMat);
            grass.position.set(x, 0.25, z);
            grass.rotation.y = Math.random() * Math.PI;
            grass.rotation.x = (Math.random() - 0.5) * 0.2;
            islandGroup.add(grass);
        }
    }
}
