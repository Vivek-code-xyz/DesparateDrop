"use client";

import { useState } from "react";

// Matte white 3D parcel with blue gradient routing band, <=6deg tilt
export function ParcelVisual({ tipped = false }: { tipped?: boolean }) {
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  return (
    <div
      onMouseMove={(e) => {
        if (tipped) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        setTilt({ x: -ny * 6, y: nx * 6 });
      }}
      onMouseLeave={() => setTilt({ x: 0, y: 0 })}
      className="relative w-44 h-28 sm:w-52 sm:h-32 select-none"
      aria-hidden="true"
    >
      <div
        className="w-full h-full rounded-[12px] border border-[#dce1ee] relative overflow-hidden transition-transform duration-150 ease-out"
        style={{
          background: "linear-gradient(145deg, #ffffff 0%, #eaedf5 100%)",
          boxShadow: "0 16px 32px -12px rgba(15, 18, 32, 0.32)",
          transform: tipped
            ? "rotate(-14deg) translateY(8px)"
            : `perspective(700px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
        }}
      >
        <div className="brand-gradient-bg absolute inset-x-0 top-1/2 -translate-y-1/2 h-7 flex items-center justify-between px-3.5 text-white">
          <span className="font-[family-name:var(--font-mono)] text-[10px] font-semibold tracking-[0.1em]">
            DROP-01
          </span>
          <span className="font-[family-name:var(--font-mono)] text-[10px] font-semibold">
            1x CLAIM
          </span>
        </div>

        <div className="absolute top-2.5 left-3 text-[9px] font-[family-name:var(--font-mono)] tracking-[0.1em] text-[#545a70]">
          PARCEL
        </div>
        <div className="absolute bottom-2.5 right-3 text-[9px] font-[family-name:var(--font-mono)] text-[#848a9e]">
          TTL 07:00
        </div>
      </div>
    </div>
  );
}
