"use client";

import { useEffect, useRef } from "react";

/**
 * Soft drifting particles with faint connecting lines, drawn on one canvas behind
 * the page. Kept cheap on purpose because public pages must stay fast:
 * - starts after the page is idle, so it never delays the first paint
 * - all particle data lives in typed arrays allocated once (no per-frame garbage)
 * - pauses while the tab is hidden; draws one still frame for "reduce motion" users
 * - particle count scales with screen area and is capped; pixel ratio capped at 2
 * - phones and tablets animate at ~30 fps; Save-Data and low-memory devices get a still frame
 */

const MAX_PARTICLES = 70;
const SCREEN_AREA_PER_PARTICLE = 18_000;
const LINK_DISTANCE = 120;
const SPEED_PX_PER_SECOND = 14;
const MAX_PIXEL_RATIO = 2;
const MAX_FRAME_SECONDS = 0.05; // avoids a jump after the tab was in the background
const PARTICLE_RGB = "13, 148, 136"; // teal, close to the theme primary
const START_DELAY_MS = 300;
const START_IDLE_TIMEOUT_MS = 2000;
const TOUCH_FRAME_INTERVAL_MS = 1000 / 30;

type DeviceHints = Navigator & {
  connection?: { saveData?: boolean };
  deviceMemory?: number;
};

/** Devices where an animation costs more than it adds: draw one still frame instead. */
function prefersStillFrame(): boolean {
  const hints = navigator as DeviceHints;
  return (
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    hints.connection?.saveData === true ||
    (hints.deviceMemory !== undefined && hints.deviceMemory <= 2) ||
    (navigator.hardwareConcurrency !== undefined && navigator.hardwareConcurrency <= 2)
  );
}

export function ParticleBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) {
      return;
    }

    const reduceMotion = prefersStillFrame();
    // Touch screens are mostly phones: half the frame rate keeps the main thread free for taps.
    const frameInterval = window.matchMedia("(pointer: coarse)").matches
      ? TOUCH_FRAME_INTERVAL_MS
      : 0;
    const positionX = new Float32Array(MAX_PARTICLES);
    const positionY = new Float32Array(MAX_PARTICLES);
    const velocityX = new Float32Array(MAX_PARTICLES);
    const velocityY = new Float32Array(MAX_PARTICLES);
    const radius = new Float32Array(MAX_PARTICLES);
    let particleCount = 0;
    let width = 0;
    let height = 0;
    let frameId = 0;
    let lastTime = 0;

    function resize() {
      if (!canvas || !context) {
        return;
      }
      const pixelRatio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * pixelRatio);
      canvas.height = Math.floor(height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

      const wantedCount = Math.min(
        MAX_PARTICLES,
        Math.floor((width * height) / SCREEN_AREA_PER_PARTICLE),
      );
      // Only create new particles; existing ones keep moving so a resize is not jarring.
      for (let index = particleCount; index < wantedCount; index++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = SPEED_PX_PER_SECOND * (0.4 + Math.random() * 0.6);
        positionX[index] = Math.random() * width;
        positionY[index] = Math.random() * height;
        velocityX[index] = Math.cos(angle) * speed;
        velocityY[index] = Math.sin(angle) * speed;
        radius[index] = 0.8 + Math.random() * 1.6;
      }
      particleCount = wantedCount;
    }

    function draw() {
      if (!context) {
        return;
      }
      context.clearRect(0, 0, width, height);

      // Lines first so dots sit on top. Pairwise check is fine for <= 70 particles.
      context.lineWidth = 1;
      for (let first = 0; first < particleCount; first++) {
        for (let second = first + 1; second < particleCount; second++) {
          const deltaX = positionX[first] - positionX[second];
          const deltaY = positionY[first] - positionY[second];
          const distanceSquared = deltaX * deltaX + deltaY * deltaY;
          if (distanceSquared > LINK_DISTANCE * LINK_DISTANCE) {
            continue;
          }
          const strength = 1 - Math.sqrt(distanceSquared) / LINK_DISTANCE;
          context.strokeStyle = `rgba(${PARTICLE_RGB}, ${(strength * 0.12).toFixed(3)})`;
          context.beginPath();
          context.moveTo(positionX[first], positionY[first]);
          context.lineTo(positionX[second], positionY[second]);
          context.stroke();
        }
      }

      context.fillStyle = `rgba(${PARTICLE_RGB}, 0.32)`;
      for (let index = 0; index < particleCount; index++) {
        context.beginPath();
        context.arc(positionX[index], positionY[index], radius[index], 0, Math.PI * 2);
        context.fill();
      }
    }

    function move(seconds: number) {
      for (let index = 0; index < particleCount; index++) {
        positionX[index] += velocityX[index] * seconds;
        positionY[index] += velocityY[index] * seconds;
        // Wrap around the edges for an endless, even drift.
        if (positionX[index] < -10) positionX[index] = width + 10;
        if (positionX[index] > width + 10) positionX[index] = -10;
        if (positionY[index] < -10) positionY[index] = height + 10;
        if (positionY[index] > height + 10) positionY[index] = -10;
      }
    }

    function tick(time: number) {
      if (frameInterval > 0 && lastTime !== 0 && time - lastTime < frameInterval) {
        frameId = requestAnimationFrame(tick);
        return;
      }
      const seconds = lastTime === 0 ? 0 : Math.min((time - lastTime) / 1000, MAX_FRAME_SECONDS);
      lastTime = time;
      move(seconds);
      draw();
      frameId = requestAnimationFrame(tick);
    }

    function start() {
      if (frameId !== 0) {
        return;
      }
      lastTime = 0;
      frameId = requestAnimationFrame(tick);
    }

    function stop() {
      cancelAnimationFrame(frameId);
      frameId = 0;
    }

    function handleVisibilityChange() {
      if (document.hidden) {
        stop();
      } else {
        start();
      }
    }

    let resizeTimer = 0;
    function handleResize() {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        resize();
        if (reduceMotion) {
          draw();
        }
      }, 150);
    }

    // Start once the browser is idle after load, so the animation never competes
    // with the page's first paint or first input.
    let idleHandle = 0;
    const startTimer = window.setTimeout(() => {
      if ("requestIdleCallback" in window) {
        idleHandle = window.requestIdleCallback(begin, { timeout: START_IDLE_TIMEOUT_MS });
      } else {
        begin();
      }
    }, START_DELAY_MS);

    function begin() {
      if (!canvas) {
        return;
      }
      resize();
      canvas.dataset.ready = "true";
      if (reduceMotion) {
        draw();
        return;
      }
      start();
      document.addEventListener("visibilitychange", handleVisibilityChange);
    }
    window.addEventListener("resize", handleResize);

    return () => {
      window.clearTimeout(startTimer);
      if (idleHandle !== 0) {
        window.cancelIdleCallback(idleHandle);
      }
      window.clearTimeout(resizeTimer);
      stop();
      window.removeEventListener("resize", handleResize);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 h-full w-full opacity-0 transition-opacity duration-1000 data-[ready=true]:opacity-100 print:hidden"
    />
  );
}
