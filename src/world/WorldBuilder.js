import * as THREE from 'three';
import { Terrain } from './Terrain.js?v=5';
import { Vegetation } from './Vegetation.js?v=5';
import { Water } from './Water.js?v=5';

export class WorldBuilder {
    constructor(scene) {
        this.scene = scene;
        this.terrain = new Terrain();
        this.vegetation = new Vegetation();
        this.water = new Water();
        this.terrainMeshes = [];

        this.build();
    }

    build() {
        this.buildMainIsland();
        this.buildForestIsland();
        this.buildWaterfallIsland();
        this.buildVolcanoIsland();
        this.buildRingCanyon();
        this.buildClouds();
        this.buildDistantIslands();
    }

    buildMainIsland() {
        const island = this.terrain.createFloatingIsland(80, 80, 64, {
            baseHeight: 0,
            noiseScale: 0.04,
            noiseAmplitude: 2.5,
            position: new THREE.Vector3(0, 0, 0),
        });
        this.scene.add(island);
        this.terrainMeshes.push(island);

        // Trees
        this.vegetation.populateIsland(island, 80, 15);

        // Grass
        this.vegetation.createGrassPatches(island, 80, 200);

        // Pond
        const pond = this.water.createPond(new THREE.Vector3(10, 0.3, -8), 6);
        island.add(pond);
    }

    buildForestIsland() {
        const island = this.terrain.createFloatingIsland(50, 50, 48, {
            baseHeight: 0,
            noiseScale: 0.06,
            noiseAmplitude: 2,
            color1: 0x3a6b2e,
            color2: 0x2d5a22,
            position: new THREE.Vector3(120, 15, 60),
        });
        this.scene.add(island);
        this.terrainMeshes.push(island);

        // Dense trees
        this.vegetation.populateIsland(island, 50, 30);
    }

    buildWaterfallIsland() {
        const island = this.terrain.createFloatingIsland(30, 30, 32, {
            baseHeight: 1,
            noiseScale: 0.08,
            noiseAmplitude: 1.5,
            position: new THREE.Vector3(-80, 40, -60),
        });
        this.scene.add(island);
        this.terrainMeshes.push(island);

        // Waterfall
        const waterfall = this.water.createWaterfall(
            new THREE.Vector3(0, 0, 14),
            35, 6
        );
        island.add(waterfall);

        // A few trees
        this.vegetation.populateIsland(island, 30, 5);
    }

    buildVolcanoIsland() {
        const island = this.terrain.createVolcanoIsland(
            new THREE.Vector3(150, 10, -120)
        );
        this.scene.add(island);
        this.terrainMeshes.push(island);
    }

    buildRingCanyon() {
        const canyon = this.terrain.createCanyonWalls(
            100, 30,
            new THREE.Vector3(-60, -5, 100),
            Math.PI * 0.15
        );
        this.scene.add(canyon);

        // Interior fill lights for canyon illumination
        const canyonCenter = new THREE.Vector3(-60, 10, 100);
        const light1 = new THREE.PointLight(0xd0b898, 2.0, 60, 1.5);
        light1.position.set(canyonCenter.x - 15, canyonCenter.y, canyonCenter.z - 10);
        this.scene.add(light1);

        const light2 = new THREE.PointLight(0xc0a888, 1.5, 60, 1.5);
        light2.position.set(canyonCenter.x + 15, canyonCenter.y + 5, canyonCenter.z + 20);
        this.scene.add(light2);
    }

    buildClouds() {
        const cloudMat = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            metalness: 0,
            roughness: 1,
            transparent: true,
            opacity: 0.4,
            depthWrite: false,
        });

        const cloudGeo = new THREE.SphereGeometry(1, 8, 6);

        // Create cloud clusters
        const cloudPositions = [
            [30, 50, -40], [-50, 45, 30], [80, 55, -20],
            [-30, 60, -80], [60, 48, 70], [-70, 52, -30],
            [100, 58, 40], [-40, 42, 100], [20, 65, -100],
            [0, 55, 50], [-100, 50, 0], [50, 62, -60],
        ];

        for (const [cx, cy, cz] of cloudPositions) {
            const cluster = new THREE.Group();
            cluster.position.set(cx, cy, cz);

            const puffCount = 5 + Math.floor(Math.random() * 6);
            for (let i = 0; i < puffCount; i++) {
                const puff = new THREE.Mesh(cloudGeo, cloudMat);
                puff.position.set(
                    (Math.random() - 0.5) * 12,
                    (Math.random() - 0.5) * 3,
                    (Math.random() - 0.5) * 8
                );
                puff.scale.set(
                    2 + Math.random() * 4,
                    1.5 + Math.random() * 2,
                    2 + Math.random() * 3
                );
                cluster.add(puff);
            }

            this.scene.add(cluster);
        }
    }

    buildDistantIslands() {
        // Simple distant silhouettes for depth
        const silMat = new THREE.MeshStandardMaterial({
            color: 0x5a6a7a,
            metalness: 0,
            roughness: 1,
        });

        const distantPositions = [
            [250, 20, -150, 15],
            [-200, 30, 200, 12],
            [180, -10, 250, 18],
            [-250, 45, -100, 10],
        ];

        for (const [x, y, z, size] of distantPositions) {
            const geo = new THREE.DodecahedronGeometry(size, 1);
            geo.scale(1.5, 0.4, 1.2);
            const mesh = new THREE.Mesh(geo, silMat);
            mesh.position.set(x, y, z);
            this.scene.add(mesh);
        }
    }

    getTerrainMeshes() {
        return this.terrainMeshes;
    }

    update(elapsed) {
        this.water.update(elapsed);
        this.terrain.updateVolcanoSmoke(elapsed);
    }
}
