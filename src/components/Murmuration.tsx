"use client";

import { useRef, useMemo, useCallback } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { BoidsFlock, DEFAULT_PARAMS } from "@/lib/boids";

const _dummy = new THREE.Object3D();
const _dir = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _quat = new THREE.Quaternion();
const _mat = new THREE.Matrix4();

/** Simple elongated bird shape — a wedge/chevron */
function createBirdGeometry(): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  // Bird pointing along +Z
  const verts = new Float32Array([
    // body center line
    0, 0, 0.5,     // 0: nose
    0, 0, -0.3,    // 1: tail
    // wings
    -0.35, 0, -0.15, // 2: left wing tip
    0.35, 0, -0.15,  // 3: right wing tip
    // slight body height
    0, 0.06, 0,    // 4: top
    0, -0.04, 0,   // 5: bottom
  ]);

  const indices = new Uint16Array([
    // top surfaces
    0, 2, 4,
    0, 4, 3,
    // bottom surfaces
    0, 5, 2,
    0, 3, 5,
    // tail top
    2, 1, 4,
    4, 1, 3,
    // tail bottom
    2, 5, 1,
    1, 5, 3,
  ]);

  geo.setAttribute("position", new THREE.BufferAttribute(verts, 3));
  geo.setIndex(new THREE.BufferAttribute(indices, 1));
  geo.computeVertexNormals();
  return geo;
}

export default function Murmuration() {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const flockRef = useRef<BoidsFlock | null>(null);
  const flockCenterSmoothed = useRef(new THREE.Vector3(0, 15, 0));
  const cameraAngle = useRef(0);

  const count = DEFAULT_PARAMS.count;

  // Create flock on first render
  if (!flockRef.current) {
    flockRef.current = new BoidsFlock(DEFAULT_PARAMS);
  }
  const flock = flockRef.current;

  const birdGeo = useMemo(() => createBirdGeometry(), []);

  // Dark silhouette material with subtle sheen
  const material = useMemo(() => {
    return new THREE.MeshStandardMaterial({
      color: new THREE.Color(0x0a0a0a),
      roughness: 0.7,
      metalness: 0.1,
      side: THREE.DoubleSide,
    });
  }, []);

  const updateInstances = useCallback(() => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const positions = flock.positions;
    const velocities = flock.velocities;

    for (let i = 0; i < count; i++) {
      const idx = i * 3;
      const px = positions[idx];
      const py = positions[idx + 1];
      const pz = positions[idx + 2];
      const vx = velocities[idx];
      const vy = velocities[idx + 1];
      const vz = velocities[idx + 2];

      _dummy.position.set(px, py, pz);

      // Orient bird along velocity
      _dir.set(vx, vy, vz).normalize();
      _quat.setFromUnitVectors(new THREE.Vector3(0, 0, 1), _dir);
      _dummy.quaternion.copy(_quat);

      // Slight scale variation based on index for organic feel
      const s = 0.7 + (i % 7) * 0.07;
      _dummy.scale.setScalar(s);

      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
    }

    mesh.instanceMatrix.needsUpdate = true;
  }, [flock, count]);

  useFrame((state, delta) => {
    // Clamp delta to avoid huge jumps on tab-switch
    const dt = Math.min(delta, 0.05);

    // Step simulation
    flock.update(dt);

    // Update instances
    updateInstances();

    // Smooth camera that orbits around the flock center
    const center = flock.getFlockCenter();
    flockCenterSmoothed.current.lerp(center, 0.02);

    cameraAngle.current += dt * 0.06;
    const camRadius = 75;
    const camHeight = 22;
    const fc = flockCenterSmoothed.current;

    state.camera.position.set(
      fc.x + Math.cos(cameraAngle.current) * camRadius,
      fc.y + camHeight + Math.sin(cameraAngle.current * 0.3) * 8,
      fc.z + Math.sin(cameraAngle.current) * camRadius
    );
    state.camera.lookAt(fc.x, fc.y, fc.z);
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[birdGeo, material, count]}
      frustumCulled={false}
    />
  );
}
