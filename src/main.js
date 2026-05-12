import * as THREE from 'three';
import { LightingSetup } from './rendering/LightingSetup.js?v=6';
import { PostProcessing } from './rendering/PostProcessing.js?v=6';
import { Sky } from './world/Sky.js?v=6';
import { DachshundModel } from './character/DachshundModel.js?v=6';
import { DachshundAnimator } from './character/DachshundAnimator.js?v=6';
import { InputManager } from './controls/InputManager.js?v=6';
import { PlayerController } from './controls/PlayerController.js?v=6';
import { ThirdPersonCamera } from './camera/ThirdPersonCamera.js?v=6';
import { WorldBuilder } from './world/WorldBuilder.js?v=6';
import { QuestManager } from './quests/QuestManager.js?v=6';
import { HUD } from './ui/HUD.js?v=6';

class Game {
    constructor() {
        this.clock = new THREE.Clock();
        this.startTransitionProgress = 0;
        this.gameStarted = false;
        this.init();
    }

    init() {
        // Renderer
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.outputColorSpace = THREE.SRGBColorSpace;
        this.renderer.toneMapping = THREE.ReinhardToneMapping;
        this.renderer.toneMappingExposure = 1.1; // Start slightly dim, brighten on game start
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        document.getElementById('game-container').appendChild(this.renderer.domElement);

        // Scene
        this.scene = new THREE.Scene();

        // Camera
        this.camera = new THREE.PerspectiveCamera(
            60, window.innerWidth / window.innerHeight, 0.1, 1000
        );
        this.camera.position.set(0, 15, -20);

        // Systems
        this.lighting = new LightingSetup(this.scene, this.renderer);
        this.sky = new Sky(this.scene);

        // Character
        this.dachshund = new DachshundModel();
        this.dachshundGroup = this.dachshund.getGroup();
        this.dachshundGroup.position.set(0, 10, 0);
        this.scene.add(this.dachshundGroup);
        this.animator = new DachshundAnimator(this.dachshund);

        // Controls
        this.inputManager = new InputManager();
        this.playerController = new PlayerController(this.dachshundGroup, this.inputManager);
        this.thirdPersonCamera = new ThirdPersonCamera(this.camera, this.dachshundGroup);

        // Start transition: fade title + brighten on first keypress
        this.inputManager.onGameStart = () => this.startGame();

        // World
        this.worldBuilder = new WorldBuilder(this.scene);

        // Give terrain reference to player controller for ground collision
        this.playerController.setTerrainMeshes(this.worldBuilder.getTerrainMeshes());

        // Post-processing
        this.postProcessing = new PostProcessing(this.renderer, this.scene, this.camera);

        // Quests
        this.questManager = new QuestManager(this.scene, this.dachshundGroup);

        // HUD
        this.hud = new HUD(this.questManager);

        // Resize handler
        window.addEventListener('resize', () => this.onResize());

        // Start
        this.animate();
    }

    startGame() {
        this.gameStarted = true;
        // Fade out the overlay
        const overlay = document.getElementById('click-to-play');
        if (overlay) {
            overlay.classList.add('hidden');
        }
    }

    onResize() {
        const w = window.innerWidth;
        const h = window.innerHeight;
        this.camera.aspect = w / h;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(w, h);
        this.postProcessing.onResize(w, h);
    }

    animate() {
        requestAnimationFrame(() => this.animate());
        const delta = this.clock.getDelta();
        const elapsed = this.clock.getElapsedTime();

        // Start transition: brighten scene
        if (this.gameStarted && this.startTransitionProgress < 1) {
            this.startTransitionProgress = Math.min(1, this.startTransitionProgress + delta / 1.5);
            const t = this.startTransitionProgress;
            const ease = t * t * (3 - 2 * t); // smoothstep
            this.renderer.toneMappingExposure = 1.1 + ease * 0.4; // 1.1 → 1.5
        }

        // Update systems
        this.playerController.update(delta);
        this.thirdPersonCamera.update(
            delta,
            this.playerController.velocity,
            this.inputManager.getThrottleInput() > 0,
            this.inputManager.getBrakeInput() > 0
        );
        this.animator.update(delta, elapsed, this.playerController.velocity, this.playerController.isBraking);
        this.lighting.update(this.dachshundGroup.position);
        this.sky.update(this.dachshundGroup.position, elapsed);
        this.worldBuilder.update(elapsed);
        this.questManager.update(delta, elapsed);
        this.hud.update();

        // Render
        this.postProcessing.render();
    }
}

// Start game
window.__game = new Game();
