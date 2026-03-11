"use client"

import React, { useRef, useMemo, useEffect } from 'react';
import { Canvas, useFrame, extend } from '@react-three/fiber';
import { OrbitControls, Effects } from '@react-three/drei';
import { UnrealBloomPass } from 'three-stdlib';
import * as THREE from 'three';

extend({ UnrealBloomPass });

const ParticleSwarm = () => {
  const meshRef = useRef();
  const count = 20000;
  const speedMult = 1;
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const target = useMemo(() => new THREE.Vector3(), []);
  const pColor = useMemo(() => new THREE.Color(), []);
  const color = pColor; // Alias for user code compatibility
  
  const positions = useMemo(() => {
     const pos = [];
     for(let i=0; i<count; i++) pos.push(new THREE.Vector3((Math.random()-0.5)*100, (Math.random()-0.5)*100, (Math.random()-0.5)*100));
     return pos;
  }, []);

  // Material & Geom
  const material = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
        varying vec2 vUv;
        varying vec3 vColor;
        void main() { 
            vUv = uv; 
            vColor = instanceColor;
            gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); 
        }
    `,
    fragmentShader: `
        varying vec2 vUv;
        varying vec3 vColor;
        uniform float uTime;
        void main() {
            vec2 p = vUv * 2.0 - 1.0;
            for(int i=1; i<4; i++) {
                p.x += 0.3/float(i)*sin(float(i)*3.0*p.y + uTime*0.4);
                p.y += 0.3/float(i)*cos(float(i)*3.0*p.x + uTime*0.4);
            }
            float r = cos(p.x+p.y+1.0)*0.5+0.5;
            float pattern = (sin(p.x+p.y)+cos(p.x+p.y))*0.5+0.5;
            float dist = distance(vUv, vec2(0.5));
            if(dist > 0.5) discard;
            vec3 finalColor = mix(vColor, vec3(r, pattern, 1.0 - r), 0.3);
            gl_FragColor = vec4(finalColor, 1.0);
        }
    `,
    side: 2
}), []);
  const geometry = useMemo(() => new THREE.PlaneGeometry(0.8, 0.8), []);

  const PARAMS = useMemo(() => ({"waveHeight":8.22,"waveSpeed":1.717,"turbulence":3.15,"spread":80,"foamLine":1}), []);
  const addControl = (id, l, min, max, val) => {
      return PARAMS[id] !== undefined ? PARAMS[id] : val;
  };
  const setInfo = () => {};
  const annotate = () => {};

  useFrame((state) => {
    if (!meshRef.current) return;
    const time = state.clock.getElapsedTime() * speedMult;
    const THREE_LIB = THREE;

    if(material.uniforms && material.uniforms.uTime) {
         material.uniforms.uTime.value = time;
    }

    for (let i = 0; i < count; i++) {
        // USER CODE START
        const waveHeight = addControl("waveHeight", "Wave Height", 1, 20, 8);
        const waveSpeed = addControl("waveSpeed", "Wave Speed", 0.1, 5, 1.2);
        const turbulence = addControl("turbulence", "Turbulence", 0, 5, 1.5);
        const spread = addControl("spread", "Ocean Size", 20, 150, 80);
        const foamLine = addControl("foamLine", "Foam Threshold", 0.5, 1.0, 0.85);
        
        const cols = Math.sqrt(count) | 0;
        const row = (i / cols) | 0;
        const col = i % cols;
        
        const nx = (col / cols - 0.5) * 2.0;
        const nz = (row / cols - 0.5) * 2.0;
        
        const x = nx * spread;
        const z = nz * spread;
        
        const t = time * waveSpeed;
        
        const w1 = Math.sin(nx * 3.1 + t * 1.0) * 1.0;
        const w2 = Math.sin(nz * 2.7 + t * 1.3) * 0.8;
        const w3 = Math.sin((nx + nz) * 2.0 + t * 0.9) * 0.6;
        const w4 = Math.cos(nx * 5.2 - t * 1.7) * 0.3;
        const w5 = Math.cos(nz * 4.1 + t * 2.1) * turbulence * 0.2;
        
        const y = (w1 + w2 + w3 + w4 + w5) * waveHeight;
        
        target.set(x, y, z);
        
        const normalizedY = (y / (waveHeight * 2) + 0.5);
        const isCrest = Math.max(0, normalizedY - foamLine);
        const isTrough = 1.0 - Math.min(1.0, normalizedY * 2.0);
        
        const hue = 0.55 + normalizedY * 0.07;
        const sat = 0.7 + isTrough * 0.3;
        const lit = 0.35 + isCrest * 0.55 + normalizedY * 0.15;
        
        color.setHSL(hue, sat, lit);
        
        if (i === 0) {
          setInfo("Ocean Fluid Simulation", "20k particle ocean with layered wave interference, foam crests, and deep troughs. Use sliders to control wave height, speed, turbulence, and ocean size.");
        }
        // USER CODE END

        positions[i].lerp(target, 0.1);
        dummy.position.copy(positions[i]);
        dummy.updateMatrix();
        meshRef.current.setMatrixAt(i, dummy.matrix);
        meshRef.current.setColorAt(i, pColor);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
    if (meshRef.current.instanceColor) meshRef.current.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[geometry, material, count]} />
  );
};

export default function Waves() {
  return (
    <div style={{ width: '100vw', height: '100vh', background: '#000' }}>
      <Canvas camera={{ position: [0, 0, 100], fov: 60 }}>
        <fog attach="fog" args={['#000000', 0.01]} />
        <ParticleSwarm />
        <OrbitControls autoRotate={true} />
        <Effects disableGamma>
            <unrealBloomPass threshold={0} strength={1.8} radius={0.4} />
        </Effects>
      </Canvas>
    </div>
  );
}