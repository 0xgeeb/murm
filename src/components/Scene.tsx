"use client";

import { Canvas } from "@react-three/fiber";
import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";
import Murmuration from "./Murmuration";
import TwilightSky from "./TwilightSky";

export default function Scene() {
  return (
    <Canvas
      camera={{ fov: 55, near: 0.5, far: 800, position: [0, 20, 80] }}
      gl={{
        antialias: true,
        toneMapping: 3, // ACESFilmicToneMapping
        toneMappingExposure: 1.1,
      }}
      dpr={[1, 1.5]}
      style={{ background: "#0b0d2a" }}
    >
      {/* Ambient fill — cool twilight */}
      <ambientLight intensity={0.25} color="#8090c0" />

      {/* Horizon glow — warm directional from below-horizon */}
      <directionalLight
        position={[30, -5, -20]}
        intensity={1.8}
        color="#e8934a"
      />

      {/* Overhead moonlight — cool blue */}
      <directionalLight
        position={[-10, 60, 10]}
        intensity={0.4}
        color="#a0b8e0"
      />

      {/* Counter-fill so birds read as silhouettes from camera side */}
      <directionalLight
        position={[0, 10, 60]}
        intensity={0.15}
        color="#4a2040"
      />

      <TwilightSky />
      <Murmuration />

      {/* Fog to blend distant birds into the sky */}
      <fog attach="fog" args={["#1a1540", 80, 350]} />

      <EffectComposer>
        <Bloom
          intensity={0.3}
          luminanceThreshold={0.6}
          luminanceSmoothing={0.9}
          mipmapBlur
        />
        <Vignette offset={0.3} darkness={0.7} />
      </EffectComposer>
    </Canvas>
  );
}
