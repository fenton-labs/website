import * as THREE from 'three';

export class starfieldClass {
  constructor(effectController = {}) {
    this.starCount = effectController.starCount ?? 2000;
    this.range = effectController.starRange ?? 5000;
    this.starfieldPosition = effectController.starfieldPosition ?? new THREE.Vector3(0, 0, -100);
    this.starSizeScale = effectController.starSizeScale ?? 1;
    this.twinkleAmount = Math.max(
      effectController.parameters?.twinkleAmount ?? 0,
      0
    );

    this.geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(this.starCount * 3);
    const phases = new Float32Array(this.starCount);
    const frequencies = new Float32Array(this.starCount);
    const sizes = new Float32Array(this.starCount);

    for (let i = 0; i < this.starCount; i++) {
      positions[i * 3] = this.starfieldPosition.x + (Math.random() - 0.5) * this.range;
      positions[i * 3 + 1] = this.starfieldPosition.y + (Math.random() - 0.5) * this.range;
      positions[i * 3 + 2] = this.starfieldPosition.z + (Math.random() - 0.5) * this.range;

      phases[i] = Math.random() * Math.PI * 2;
      frequencies[i] = 1.2 + Math.random() * 3.8;
      sizes[i] = 1.5 + Math.random() * 3.5 * this.starSizeScale;
    }

    this.geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    this.geometry.setAttribute('aFrequency', new THREE.BufferAttribute(frequencies, 1));
    this.geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

    this.material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uTwinkleAmount: { value: this.twinkleAmount },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
        uColor: { value: effectController.starColor ?? new THREE.Color(0xffffff) }
      },
      vertexShader: `
        uniform float uTime;
        uniform float uTwinkleAmount;
        uniform float uPixelRatio;
        attribute float aPhase;
        attribute float aFrequency;
        attribute float aSize;
        varying float vBrightness;

        void main() {
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);

          float effectiveFrequency = aFrequency * (1.0 + uTwinkleAmount);
          float wave = sin(uTime * effectiveFrequency + aPhase);
          float shimmer = 0.5 + wave * 0.5;
          vBrightness = uTwinkleAmount > 0.0 ? 0.35 + shimmer * 0.65 : 1.0;

          gl_Position = projectionMatrix * mvPosition;
            gl_PointSize = clamp(250.0 / max(-mvPosition.z, 1.0), 0.55, 2.5) * uPixelRatio * aSize;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        varying float vBrightness;

        void main() {
          vec2 centered = gl_PointCoord - 0.5;
          float distanceFromCenter = length(centered);
          if (distanceFromCenter > 0.5) discard;

          float core = 1.0 - smoothstep(0.0, 0.5, distanceFromCenter);
          gl_FragColor = vec4(uColor, core * vBrightness);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    this.object = new THREE.Points(this.geometry, this.material);
  }

  twinkle(twinkleAmount = this.twinkleAmount, time = 0) {
    this.twinkleAmount = Math.max(Number(twinkleAmount) || 0, 0);
    this.material.uniforms.uTwinkleAmount.value = this.twinkleAmount;
    this.material.uniforms.uTime.value = time;
  }

  update(twinkleAmount = this.twinkleAmount, time = 0) {
    this.twinkle(twinkleAmount, time);
  }

  getObject() {
    return this.object;
  }

  dispose() {
    this.geometry.dispose();
    this.material.dispose();
  }
}
