import * as THREE from 'three';

export class Sky {
    constructor(scene) {
        this.scene = scene;
        this.setup();
    }

    setup() {
        // Gradient sky — sunny late morning blue
        const skyGeo = new THREE.SphereGeometry(500, 32, 32);
        const skyMat = new THREE.ShaderMaterial({
            uniforms: {
                topColor: { value: new THREE.Color(0x3a7ac0) },     // soft morning blue
                horizonColor: { value: new THREE.Color(0xf0c8a0) }, // warm peach-gold
                bottomColor: { value: new THREE.Color(0x88bcd8) },  // pale blue
                offset: { value: 20 },
                exponent: { value: 0.5 }
            },
            vertexShader: `
                varying vec3 vWorldPosition;
                void main() {
                    vec4 worldPos = modelMatrix * vec4(position, 1.0);
                    vWorldPosition = worldPos.xyz;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `,
            fragmentShader: `
                uniform vec3 topColor;
                uniform vec3 horizonColor;
                uniform vec3 bottomColor;
                uniform float offset;
                uniform float exponent;
                varying vec3 vWorldPosition;
                void main() {
                    float h = normalize(vWorldPosition + offset).y;
                    if (h > 0.0) {
                        float t = pow(h, exponent);
                        gl_FragColor = vec4(mix(horizonColor, topColor, t), 1.0);
                    } else {
                        float t = pow(-h, exponent * 0.5);
                        gl_FragColor = vec4(mix(horizonColor, bottomColor, t), 1.0);
                    }
                }
            `,
            side: THREE.BackSide,
            depthWrite: false
        });
        this.skyMesh = new THREE.Mesh(skyGeo, skyMat);
        this.scene.add(this.skyMesh);

        // Sun disc — higher position for late morning
        const sunGeo = new THREE.CircleGeometry(10, 32);
        const sunMat = new THREE.MeshBasicMaterial({
            color: 0xfffef0,
            transparent: true,
            opacity: 0.95
        });
        this.sunMesh = new THREE.Mesh(sunGeo, sunMat);
        this.sunMesh.position.set(100, 400, 50).normalize().multiplyScalar(480);
        this.sunMesh.lookAt(0, 0, 0);
        this.scene.add(this.sunMesh);

        // Sun corona — inner glow
        const glowTexture = this.createGlowTexture();
        const innerGlow = new THREE.Sprite(new THREE.SpriteMaterial({
            map: glowTexture,
            color: 0xfffbe6,
            transparent: true,
            opacity: 0.35,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
        }));
        innerGlow.scale.set(80, 80, 1);
        this.sunMesh.add(innerGlow);

        // Outer corona
        const outerGlow = new THREE.Sprite(new THREE.SpriteMaterial({
            map: glowTexture,
            color: 0xffeebb,
            transparent: true,
            opacity: 0.15,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
        }));
        outerGlow.scale.set(160, 160, 1);
        this.sunMesh.add(outerGlow);

        // Fog — match blue sky
        this.scene.fog = new THREE.FogExp2(0xc0d8e8, 0.0015);
        this.lowFogColor = new THREE.Color(0xc0d0d8);
        this.highFogColor = new THREE.Color(0xa8c8e0);
    }

    createGlowTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 128;
        canvas.height = 128;
        const ctx = canvas.getContext('2d');
        const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
        gradient.addColorStop(0, 'rgba(255,251,230,1)');
        gradient.addColorStop(0.2, 'rgba(255,240,200,0.6)');
        gradient.addColorStop(0.5, 'rgba(255,220,160,0.2)');
        gradient.addColorStop(1, 'rgba(255,200,100,0)');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 128, 128);
        const texture = new THREE.CanvasTexture(canvas);
        return texture;
    }

    update(playerPosition, elapsed) {
        this.skyMesh.position.copy(playerPosition);
        this.sunMesh.position.set(
            playerPosition.x + 240,
            playerPosition.y + 420,
            playerPosition.z + 120
        );
        this.sunMesh.lookAt(playerPosition);

        // Altitude-dependent fog
        if (playerPosition) {
            const altFactor = Math.min(Math.max(playerPosition.y / 150, 0), 1);
            this.scene.fog.density = 0.002 - altFactor * 0.0015;
            const fogColor = new THREE.Color();
            fogColor.lerpColors(this.lowFogColor, this.highFogColor, altFactor);
            this.scene.fog.color.copy(fogColor);
        }
    }
}
