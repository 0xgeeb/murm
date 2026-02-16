"use client";

import { useMemo } from "react";
import * as THREE from "three";

/**
 * A full-dome sky sphere with a hand-painted twilight gradient.
 * Deep indigo up top → warm amber/coral at the horizon → muted earth below.
 */
export default function TwilightSky() {
  const { geometry, material } = useMemo(() => {
    const geo = new THREE.SphereGeometry(500, 32, 32);

    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTopColor: { value: new THREE.Color(0x0b0d2a) },      // deep night
        uMidHighColor: { value: new THREE.Color(0x1a1540) },   // indigo
        uMidColor: { value: new THREE.Color(0x4a2040) },       // plum
        uMidLowColor: { value: new THREE.Color(0xc4522a) },    // burnt orange
        uHorizonColor: { value: new THREE.Color(0xe8934a) },   // amber
        uBelowColor: { value: new THREE.Color(0x1a1a18) },     // dark earth
      },
      vertexShader: /* glsl */ `
        varying vec3 vWorldPosition;
        void main() {
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vWorldPosition = worldPos.xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uTopColor;
        uniform vec3 uMidHighColor;
        uniform vec3 uMidColor;
        uniform vec3 uMidLowColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uBelowColor;

        varying vec3 vWorldPosition;

        void main() {
          float h = normalize(vWorldPosition).y;

          vec3 color;
          if (h > 0.5) {
            color = mix(uMidHighColor, uTopColor, (h - 0.5) * 2.0);
          } else if (h > 0.2) {
            color = mix(uMidColor, uMidHighColor, (h - 0.2) / 0.3);
          } else if (h > 0.05) {
            color = mix(uMidLowColor, uMidColor, (h - 0.05) / 0.15);
          } else if (h > -0.05) {
            color = mix(uHorizonColor, uMidLowColor, (h + 0.05) / 0.1);
          } else {
            color = mix(uBelowColor, uHorizonColor, clamp((h + 0.3) / 0.25, 0.0, 1.0));
          }

          gl_FragColor = vec4(color, 1.0);
        }
      `,
    });

    return { geometry: geo, material: mat };
  }, []);

  return <mesh geometry={geometry} material={material} />;
}
