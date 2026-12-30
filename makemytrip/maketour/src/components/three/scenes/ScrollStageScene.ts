import * as THREE from 'three';
import { createStarfieldParticles } from '../effects/createStarfieldParticles';
import { ThreeSceneMode } from '../../../types/travel';

const MODE_PALETTES: Record<ThreeSceneMode, { primary: number; secondary: number }> = {
  hero: { primary: 0x8ad8e6, secondary: 0xf44e2b },
  flights: { primary: 0x99e2f2, secondary: 0xff6b45 },
  trains: { primary: 0x6ec3d4, secondary: 0xff9f68 },
  hotels: { primary: 0xffc978, secondary: 0x8ad8e6 },
  buses: { primary: 0x5fe3b0, secondary: 0x8ad8e6 },
  cabs: { primary: 0xf44e2b, secondary: 0x8b7cff },
  globe: { primary: 0x8ad8e6, secondary: 0xf44e2b },
};

/**
 * Lightweight, 60fps-optimized 3D Shader Wave + Particle Backdrop.
 * Caps pixel ratio, pauses when tab is hidden, and uses low-vertex shader waves
 * so page scrolling remains buttery-smooth.
 */
export class ScrollStageScene {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  starfield: THREE.Points;
  waveMesh: THREE.Mesh;
  waveMaterial: THREE.ShaderMaterial;
  activeMode: ThreeSceneMode = 'hero';
  private pointerX = 0;
  private pointerY = 0;
  private animId = 0;
  private disposed = false;
  private smoothScroll = 0;

  constructor(container: HTMLElement) {
    this.scene = new THREE.Scene();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
    this.camera.position.set(0, 1.4, 6.4);

    this.renderer = new THREE.WebGLRenderer({
      antialias: false,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.display = 'block';
    container.appendChild(this.renderer.domElement);

    // Compact particle count for crisp performance
    this.starfield = createStarfieldParticles(180);
    this.scene.add(this.starfield);

    // 3D Kinetic Shader Wave
    this.waveMaterial = new THREE.ShaderMaterial({
      transparent: true,
      wireframe: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uScroll: { value: 0 },
        uColorA: { value: new THREE.Color(0x8ad8e6) },
        uColorB: { value: new THREE.Color(0xf44e2b) },
      },
      vertexShader: `
        uniform float uTime;
        uniform float uScroll;
        varying float vElevation;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 pos = position;
          float wave1 = sin(pos.x * 0.65 + uTime * 0.75 + uScroll * 4.5) * 0.42;
          float wave2 = cos(pos.y * 0.85 - uTime * 0.6 + uScroll * 3.0) * 0.32;
          pos.z += wave1 + wave2;
          vElevation = pos.z;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        varying float vElevation;
        varying vec2 vUv;
        void main() {
          float mixFactor = clamp((vElevation + 0.8) * 0.62, 0.0, 1.0);
          vec3 color = mix(uColorA, uColorB, mixFactor);
          float edgeFade = smoothstep(0.0, 0.25, vUv.x) * smoothstep(1.0, 0.75, vUv.x)
                         * smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.75, vUv.y);
          gl_FragColor = vec4(color, 0.2 * edgeFade);
        }
      `,
    });

    const planeGeo = new THREE.PlaneGeometry(18, 12, 34, 22);
    this.waveMesh = new THREE.Mesh(planeGeo, this.waveMaterial);
    this.waveMesh.rotation.x = -Math.PI * 0.36;
    this.waveMesh.position.set(0, -1.2, -1.5);
    this.scene.add(this.waveMesh);

    this.onPointerMove = this.onPointerMove.bind(this);
    this.onVisibilityChange = this.onVisibilityChange.bind(this);
    window.addEventListener('pointermove', this.onPointerMove, { passive: true });
    document.addEventListener('visibilitychange', this.onVisibilityChange);
  }

  private onPointerMove(e: PointerEvent) {
    this.pointerX = (e.clientX / window.innerWidth - 0.5) * 2;
    this.pointerY = (e.clientY / window.innerHeight - 0.5) * 2;
  }

  private onVisibilityChange() {
    // No-op hook; tick skips rendering while document.hidden is true
  }

  resize(width: number, height: number) {
    if (!width || !height || this.disposed) return;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  start(
    getState: () => {
      progress: number;
      mode: ThreeSceneMode;
      reducedMotion: boolean;
    }
  ) {
    const clock = new THREE.Clock();

    const tick = () => {
      if (this.disposed) return;
      this.animId = window.requestAnimationFrame(tick);

      if (document.hidden) return;

      const t = clock.getElapsedTime();
      const { progress, mode, reducedMotion } = getState();

      // Smoothly interpolate scroll value for fluid WebGL motion
      this.smoothScroll += (progress - this.smoothScroll) * 0.08;

      if (this.activeMode !== mode) {
        this.activeMode = mode;
        const pal = MODE_PALETTES[mode] || MODE_PALETTES.hero;
        this.waveMaterial.uniforms.uColorA.value.setHex(pal.primary);
        this.waveMaterial.uniforms.uColorB.value.setHex(pal.secondary);
      }

      this.waveMaterial.uniforms.uTime.value = reducedMotion ? 0 : t;
      this.waveMaterial.uniforms.uScroll.value = this.smoothScroll;

      const targetCamX = this.pointerX * 0.38 + Math.sin(this.smoothScroll * Math.PI * 2) * 0.48;
      const targetCamY = 1.4 - this.pointerY * 0.2 - this.smoothScroll * 0.55;
      this.camera.position.x += (targetCamX - this.camera.position.x) * 0.06;
      this.camera.position.y += (targetCamY - this.camera.position.y) * 0.06;
      this.camera.lookAt(0, -0.4, -1.5);

      this.starfield.rotation.y = (reducedMotion ? 0 : t * 0.015) + this.smoothScroll * 0.55;
      this.starfield.rotation.x = this.smoothScroll * 0.2;

      this.renderer.render(this.scene, this.camera);
    };

    tick();
  }

  dispose() {
    this.disposed = true;
    window.removeEventListener('pointermove', this.onPointerMove);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    if (this.animId) window.cancelAnimationFrame(this.animId);
    this.waveMesh.geometry.dispose();
    this.waveMaterial.dispose();
    this.starfield.geometry.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
  }
}
