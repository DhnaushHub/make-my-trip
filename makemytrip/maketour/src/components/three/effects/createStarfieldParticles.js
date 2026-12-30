import * as THREE from 'three';

/**
 * Atmospheric starfield + orbital dust particles in JavaScript
 */
export function createStarfieldParticles(count = 420) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const cMist = new THREE.Color(0xb8dde1);
  const cCoral = new THREE.Color(0xf36b4a);
  const cWhite = new THREE.Color(0x7f9da2);

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    positions[i3] = (Math.random() - 0.5) * 34;
    positions[i3 + 1] = (Math.random() - 0.5) * 22;
    positions[i3 + 2] = (Math.random() - 0.5) * 24 - 4;

    const palette = i % 11 === 0 ? cCoral : i % 3 === 0 ? cMist : cWhite;
    colors[i3] = palette.r;
    colors[i3 + 1] = palette.g;
    colors[i3 + 2] = palette.b;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const material = new THREE.PointsMaterial({
    size: 0.065,
    vertexColors: true,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
  });

  const points = new THREE.Points(geometry, material);
  points.name = 'makemytrip-orbital-dust';
  return points;
}
