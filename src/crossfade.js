import { NoBlending, ShaderMaterial, WebGLRenderTarget } from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

export class Crossfade {
  constructor(renderer) {
    this.renderer = renderer;
    this.targetA = new WebGLRenderTarget();
    this.targetB = new WebGLRenderTarget();
    this.targetA.samples = 4;
    this.targetB.samples = 4;
    this.output = new WebGLRenderTarget();
    this.material = new ShaderMaterial({
      uniforms: {
        textureA: { value: null },
        textureB: { value: null },
        progress: { value: 0 },
        linearOutput: { value: false },
      },
      vertexShader: /* glsl */`
        varying vec2 vUv;

        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: /* glsl */`
        uniform sampler2D textureA;
        uniform sampler2D textureB;
        uniform float progress;
        uniform bool linearOutput;
        varying vec2 vUv;

        void main() {
          vec4 color = mix(texture2D(textureA, vUv), texture2D(textureB, vUv), progress);

          // Convert straight color to the canvas color space, then restore premultiplied alpha.
          // This lets the CSS background show through transparent areas of either sketch.
          if (linearOutput) {
            gl_FragColor = color;
          } else {
            gl_FragColor = vec4(color.rgb / max(color.a, 0.00001), color.a);
            #include <colorspace_fragment>
            #include <premultiplied_alpha_fragment>
          }
        }
      `,
      blending: NoBlending,
      depthTest: false,
      depthWrite: false,
      premultipliedAlpha: true,
      toneMapped: false,
    });
    this.quad = new FullScreenQuad(this.material);
  }

  resize(width, height) {
    this.targetA.setSize(width, height);
    this.targetB.setSize(width, height);
    this.output.setSize(width, height);
  }

  render(textureA, textureB, progress, target = null) {
    this.material.uniforms.textureA.value = textureA;
    this.material.uniforms.textureB.value = textureB;
    this.material.uniforms.progress.value = progress;
    this.material.uniforms.linearOutput.value = target !== null;

    this.renderer.setRenderTarget(target);
    this.quad.render(this.renderer);
    return target?.texture;
  }

  dispose() {
    this.targetA.dispose();
    this.targetB.dispose();
    this.output.dispose();
    this.material.dispose();
    this.quad.dispose();
  }
}
