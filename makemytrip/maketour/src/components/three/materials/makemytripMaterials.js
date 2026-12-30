import * as THREE from 'three';

/**
 * Shared MakeMyTrip Three.js PBR & luminous travel materials palette.
 */
export function createMakeMyTripMaterials() {
  const hullLight = new THREE.MeshStandardMaterial({
    color: 0xf3f6fa,
    metalness: 0.45,
    roughness: 0.25,
  });

  const hullDark = new THREE.MeshStandardMaterial({
    color: 0x49636b,
    metalness: 0.65,
    roughness: 0.35,
  });

  const mistGlow = new THREE.MeshStandardMaterial({
    color: 0xb8dde1,
    emissive: 0x6eaeb5,
    emissiveIntensity: 0.85,
    metalness: 0.3,
    roughness: 0.2,
  });

  const coralAccent = new THREE.MeshStandardMaterial({
    color: 0xf36b4a,
    emissive: 0xf36b4a,
    emissiveIntensity: 0.65,
    metalness: 0.25,
    roughness: 0.3,
  });

  const glassWindow = new THREE.MeshPhysicalMaterial({
    color: 0xb8dde1,
    emissive: 0x1e3c45,
    emissiveIntensity: 0.4,
    roughness: 0.1,
    metalness: 0.1,
    transparent: true,
    opacity: 0.78,
  });

  const wireframeMist = new THREE.MeshBasicMaterial({
    color: 0xb8dde1,
    wireframe: true,
    transparent: true,
    opacity: 0.18,
  });

  return {
    hullLight,
    hullDark,
    mistGlow,
    coralAccent,
    glassWindow,
    wireframeMist,
  };
}
