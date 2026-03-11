"use client";

import dynamic from "next/dynamic";
import { useState, useEffect } from "react";

const Scene = dynamic(() => import("@/components/Scene"), { ssr: false });


export default function Murm() {
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    return (
<main className="relative w-screen h-screen overflow-hidden">
      {/* 3D canvas — full bleed */}
      {mounted && <Scene />}

      {/* Title overlay — appears then fades away */}
      <div
        className="pointer-events-none absolute inset-0 flex flex-col items-center justify-end pb-16"
        style={{ zIndex: 10 }}
      >
        <h1
          className="text-center tracking-[0.35em] uppercase opacity-0"
          style={{
            fontFamily: "'Cormorant', Georgia, serif",
            fontSize: "clamp(1.4rem, 4vw, 3rem)",
            fontWeight: 300,
            color: "rgba(200, 184, 160, 0.7)",
            letterSpacing: "0.35em",
            animation: "titleFade 6s ease-in-out forwards",
          }}
        >
          Murmuration
        </h1>
        <p
          className="mt-3 text-center opacity-0"
          style={{
            fontFamily: "'Cormorant', Georgia, serif",
            fontSize: "clamp(0.7rem, 1.5vw, 1rem)",
            fontWeight: 300,
            color: "rgba(200, 184, 160, 0.4)",
            letterSpacing: "0.25em",
            animation: "subtitleFade 6s ease-in-out 0.5s forwards",
          }}
        >
          4,000 starlings at dusk
        </p>
      </div>

      <style jsx>{`
        @keyframes titleFade {
          0% {
            opacity: 0;
            transform: translateY(10px);
          }
          15% {
            opacity: 0.7;
            transform: translateY(0);
          }
          70% {
            opacity: 0.7;
          }
          100% {
            opacity: 0;
          }
        }
        @keyframes subtitleFade {
          0% {
            opacity: 0;
            transform: translateY(8px);
          }
          15% {
            opacity: 0.4;
            transform: translateY(0);
          }
          70% {
            opacity: 0.4;
          }
          100% {
            opacity: 0;
          }
        }
      `}</style>
    </main>
    )
}