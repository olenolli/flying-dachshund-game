import * as THREE from 'three';

export class LightingSetup {
    constructor(scene, renderer) {
        this.scene = scene;
        this.renderer = renderer;
        this.playerTarget = new THREE.Vector3();
        this.setup();
    }

    setup() {
        // Directional sun light — white-warm for blue sky
        this.sunLight = new THREE.DirectionalLight(0xfffff0, 1.8);
        this.sunLight.position.set(50, 80, 30);
        this.sunLight.castShadow = true;
        this.sunLight.shadow.mapSize.width = 2048;
        this.sunLight.shadow.mapSize.height = 2048;
        this.sunLight.shadow.camera.near = 0.5;
        this.sunLight.shadow.camera.far = 200;
        this.sunLight.shadow.camera.left = -60;
        this.sunLight.shadow.camera.right = 60;
        this.sunLight.shadow.camera.top = 60;
        this.sunLight.shadow.camera.bottom = -60;
        this.sunLight.shadow.bias = -0.0005;
        this.scene.add(this.sunLight);
        this.scene.add(this.sunLight.target);

        // Hemisphere light — sky blue top, green-brown ground
        this.hemiLight = new THREE.HemisphereLight(0x88bbee, 0x4a7043, 1.8);
        this.scene.add(this.hemiLight);

        // Ambient fill — light blue-white
        this.ambientLight = new THREE.AmbientLight(0xa0b8d0, 1.8);
        this.scene.add(this.ambientLight);

        // Fill light from below-behind to brighten shadow-facing surfaces
        this.fillLight = new THREE.DirectionalLight(0xb0c0d0, 1.0);
        this.fillLight.position.set(-30, -20, -20);
        this.scene.add(this.fillLight);
        this.scene.add(this.fillLight.target);

        // Secondary fill light from opposite side
        this.fillLight2 = new THREE.DirectionalLight(0xc0b0a0, 0.6);
        this.fillLight2.position.set(20, 10, -40);
        this.scene.add(this.fillLight2);
        this.scene.add(this.fillLight2.target);

        // Environment map for uniform PBR illumination from all directions
        const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
        const envScene = new THREE.Scene();
        envScene.background = new THREE.Color(0x90b8d8);
        this.scene.environment = pmremGenerator.fromScene(envScene, 0.04).texture;
        pmremGenerator.dispose();
    }

    update(playerPosition) {
        // Move shadow camera to follow player
        this.sunLight.target.position.copy(playerPosition);
        this.sunLight.position.set(
            playerPosition.x + 50,
            playerPosition.y + 80,
            playerPosition.z + 30
        );

        this.fillLight.target.position.copy(playerPosition);
        this.fillLight.position.set(
            playerPosition.x - 30,
            playerPosition.y - 20,
            playerPosition.z - 20
        );

        this.fillLight2.target.position.copy(playerPosition);
        this.fillLight2.position.set(
            playerPosition.x + 20,
            playerPosition.y + 10,
            playerPosition.z - 40
        );
    }
}
