import * as THREE from 'three';

export class DachshundMaterials {
    constructor() {
        this.createMaterials();
    }

    createMaterials() {
        // Body - pink-magenta with glitter effect
        this.bodyMaterial = new THREE.MeshPhysicalMaterial({
            color: 0xe91e8c,
            metalness: 0.3,
            roughness: 0.35,
            clearcoat: 0.8,
            clearcoatRoughness: 0.15,
        });
        // Inject glitter into body shader
        this.bodyMaterial.onBeforeCompile = (shader) => {
            shader.vertexShader = shader.vertexShader.replace(
                '#include <common>',
                `#include <common>
                varying vec3 vWorldPos;
                varying vec3 vViewDir;`
            );
            shader.vertexShader = shader.vertexShader.replace(
                '#include <worldpos_vertex>',
                `#include <worldpos_vertex>
                vWorldPos = (modelMatrix * vec4(position, 1.0)).xyz;
                vViewDir = normalize(cameraPosition - vWorldPos);`
            );
            shader.fragmentShader = shader.fragmentShader.replace(
                '#include <common>',
                `#include <common>
                varying vec3 vWorldPos;
                varying vec3 vViewDir;`
            );
            shader.fragmentShader = shader.fragmentShader.replace(
                '#include <dithering_fragment>',
                `#include <dithering_fragment>
                // Glitter sparkle
                vec3 sparklePos = vWorldPos * 60.0;
                float sparkle = fract(sin(dot(sparklePos, vec3(12.9898, 78.233, 45.164))) * 43758.5453);
                float viewAngle = max(dot(normalize(vViewDir), vNormal), 0.0);
                float sparkleIntensity = pow(viewAngle, 12.0) * step(0.92, sparkle);
                gl_FragColor.rgb += vec3(1.0, 0.85, 0.95) * sparkleIntensity * 1.5;`
            );
        };

        // Teal-green for gradient regions
        this.tealMaterial = new THREE.MeshPhysicalMaterial({
            color: 0x2dd4a8,
            metalness: 0.15,
            roughness: 0.4,
            clearcoat: 0.5,
        });

        // Blue legs
        this.legMaterial = new THREE.MeshStandardMaterial({
            color: 0x4488dd,
            metalness: 0.1,
            roughness: 0.5,
        });

        // Silver eyes
        this.eyeMaterial = new THREE.MeshPhysicalMaterial({
            color: 0xc0c0c0,
            metalness: 0.9,
            roughness: 0.1,
            clearcoat: 1.0,
        });

        // Pupil
        this.pupilMaterial = new THREE.MeshStandardMaterial({
            color: 0x111111,
            metalness: 0.0,
            roughness: 0.3,
        });

        // Horn - pearlescent
        this.hornMaterial = new THREE.MeshPhysicalMaterial({
            color: 0xd4d4e8,
            metalness: 0.7,
            roughness: 0.15,
            iridescence: 0.6,
            iridescenceIOR: 1.5,
        });

        // Ear - softer pink
        this.earMaterial = new THREE.MeshPhysicalMaterial({
            color: 0xd4187a,
            metalness: 0.15,
            roughness: 0.6,
            clearcoat: 0.3,
            side: THREE.DoubleSide,
        });

        // Nose
        this.noseMaterial = new THREE.MeshStandardMaterial({
            color: 0x222222,
            metalness: 0.2,
            roughness: 0.4,
        });
    }
}
