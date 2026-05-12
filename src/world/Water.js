import * as THREE from 'three';

export class Water {
    constructor() {
        this.waterfalls = [];
        this.waterSurfaces = [];
    }

    createWaterfall(position, height = 20, width = 5) {
        const group = new THREE.Group();
        group.position.copy(position);

        // Waterfall plane with scrolling UV
        const fallGeo = new THREE.PlaneGeometry(width, height, 4, 16);
        const fallMat = new THREE.ShaderMaterial({
            uniforms: {
                time: { value: 0 },
                color1: { value: new THREE.Color(0x6ec6f0) },
                color2: { value: new THREE.Color(0xffffff) },
            },
            vertexShader: `
                varying vec2 vUv;
                varying float vY;
                void main() {
                    vUv = uv;
                    vY = position.y;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `,
            fragmentShader: `
                uniform float time;
                uniform vec3 color1;
                uniform vec3 color2;
                varying vec2 vUv;
                varying float vY;
                void main() {
                    float scroll = fract(vUv.y - time * 0.8);
                    float noise = fract(sin(dot(vUv * 20.0 + time, vec2(12.9898, 78.233))) * 43758.5453);
                    float foam = smoothstep(0.6, 0.9, noise * scroll);
                    vec3 col = mix(color1, color2, foam);
                    float alpha = 0.6 + foam * 0.3;
                    gl_FragColor = vec4(col, alpha);
                }
            `,
            transparent: true,
            side: THREE.DoubleSide,
            depthWrite: false,
        });

        const waterfall = new THREE.Mesh(fallGeo, fallMat);
        waterfall.position.y = -height / 2;
        group.add(waterfall);

        // Mist particles at base
        const mistGeo = new THREE.BufferGeometry();
        const mistCount = 50;
        const mistPositions = new Float32Array(mistCount * 3);
        const mistSizes = new Float32Array(mistCount);

        for (let i = 0; i < mistCount; i++) {
            mistPositions[i * 3] = (Math.random() - 0.5) * width * 1.5;
            mistPositions[i * 3 + 1] = -height + Math.random() * 3;
            mistPositions[i * 3 + 2] = (Math.random() - 0.5) * 3;
            mistSizes[i] = 1 + Math.random() * 2;
        }

        mistGeo.setAttribute('position', new THREE.BufferAttribute(mistPositions, 3));
        mistGeo.setAttribute('size', new THREE.BufferAttribute(mistSizes, 1));

        const mistMat = new THREE.PointsMaterial({
            color: 0xddeeff,
            size: 2,
            transparent: true,
            opacity: 0.3,
            sizeAttenuation: true,
            depthWrite: false,
        });

        const mist = new THREE.Points(mistGeo, mistMat);
        group.add(mist);

        this.waterfalls.push({ mesh: waterfall, material: fallMat });
        return group;
    }

    createPond(position, radius = 5) {
        const pondGeo = new THREE.CircleGeometry(radius, 32);
        const pondMat = new THREE.MeshPhysicalMaterial({
            color: 0x3a8abd,
            metalness: 0.1,
            roughness: 0.1,
            clearcoat: 1.0,
            clearcoatRoughness: 0.05,
            transparent: true,
            opacity: 0.7,
        });

        const pond = new THREE.Mesh(pondGeo, pondMat);
        pond.rotation.x = -Math.PI / 2;
        pond.position.copy(position);
        pond.position.y += 0.1; // Slightly above terrain
        pond.receiveShadow = true;

        this.waterSurfaces.push(pond);
        return pond;
    }

    update(elapsed) {
        for (const wf of this.waterfalls) {
            wf.material.uniforms.time.value = elapsed;
        }
    }
}
