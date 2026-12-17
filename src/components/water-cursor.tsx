"use client";

import React, { useEffect, useRef } from "react";
import { useTheme } from "next-themes";

interface Ripple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  speed: number;
  lineWidth: number;
  isClick: boolean;
}

export function WaterCursor() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { resolvedTheme } = useTheme();
  const themeRef = useRef<string>("dark");

  useEffect(() => {
    themeRef.current = resolvedTheme || "dark";
  }, [resolvedTheme]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduced.matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ripples: Ripple[] = [];
    let rafId: number | null = null;
    let lastX = -999;
    let lastY = -999;
    let lastSpawnTime = 0;

    // Smooth trailing liquid droplet halo
    const pointer = { x: -999, y: -999, active: false };
    const trail = { x: -999, y: -999 };

    const spawnRipple = (x: number, y: number, isClick = false) => {
      if (ripples.length > 48) {
        ripples.shift();
      }
      ripples.push({
        x,
        y,
        radius: isClick ? 6 : 4,
        maxRadius: isClick ? 115 : 68,
        alpha: isClick ? 0.58 : 0.36,
        speed: isClick ? 2.8 : 1.75,
        lineWidth: isClick ? 2.2 : 1.4,
        isClick,
      });

      // Secondary harmonic wave for realistic water surface tension
      if (isClick) {
        ripples.push({
          x,
          y,
          radius: 2,
          maxRadius: 78,
          alpha: 0.42,
          speed: 1.9,
          lineWidth: 1.2,
          isClick: false,
        });
      }
    };

    const startLoop = () => {
      if (rafId === null) {
        rafId = requestAnimationFrame(render);
      }
    };

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      const isDark = themeRef.current !== "light";
      const primaryRgb = isDark ? "163, 230, 53" : "22, 163, 74"; // Neon lime / turf emerald
      const secondaryRgb = isDark ? "56, 189, 248" : "14, 165, 233"; // Cool water highlight

      // Update & draw smooth liquid cursor aura
      if (pointer.active) {
        if (trail.x < -500) {
          trail.x = pointer.x;
          trail.y = pointer.y;
        } else {
          trail.x += (pointer.x - trail.x) * 0.22;
          trail.y += (pointer.y - trail.y) * 0.22;
        }

        const glow = ctx.createRadialGradient(
          trail.x,
          trail.y,
          1,
          trail.x,
          trail.y,
          36
        );
        glow.addColorStop(0, `rgba(${secondaryRgb}, ${isDark ? 0.14 : 0.1})`);
        glow.addColorStop(0.55, `rgba(${primaryRgb}, ${isDark ? 0.08 : 0.06})`);
        glow.addColorStop(1, "rgba(0, 0, 0, 0)");

        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(trail.x, trail.y, 36, 0, Math.PI * 2);
        ctx.fill();
      }

      // Update & draw expanding water ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        r.radius += r.speed;
        r.speed *= 0.968;
        r.alpha *= 0.955;

        const progress = r.radius / r.maxRadius;
        if (progress >= 1 || r.alpha < 0.015) {
          ripples.splice(i, 1);
          continue;
        }

        const fade = r.alpha * (1 - progress * 0.7);

        // Outer crisp water crest
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${primaryRgb}, ${fade})`;
        ctx.lineWidth = Math.max(0.5, r.lineWidth * (1 - progress * 0.55));
        ctx.stroke();

        // Inner water refraction ring
        if (r.radius > 10) {
          ctx.beginPath();
          ctx.arc(r.x, r.y, r.radius * 0.72, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(${secondaryRgb}, ${fade * 0.55})`;
          ctx.lineWidth = 0.85;
          ctx.stroke();
        }
      }

      if (ripples.length > 0 || pointer.active) {
        rafId = requestAnimationFrame(render);
      } else {
        rafId = null;
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;

      const now = performance.now();
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      const dist = Math.hypot(dx, dy);

      if (dist >= 22 && now - lastSpawnTime >= 32) {
        spawnRipple(e.clientX, e.clientY, false);
        lastX = e.clientX;
        lastY = e.clientY;
        lastSpawnTime = now;
      }
      startLoop();
    };

    const handlePointerDown = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
      spawnRipple(e.clientX, e.clientY, true);
      lastX = e.clientX;
      lastY = e.clientY;
      lastSpawnTime = performance.now();
      startLoop();
    };

    const handlePointerLeave = () => {
      pointer.active = false;
    };

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerdown", handlePointerDown, { passive: true });
    document.addEventListener("mouseleave", handlePointerLeave);

    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("mouseleave", handlePointerLeave);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[60] no-print"
    />
  );
}
