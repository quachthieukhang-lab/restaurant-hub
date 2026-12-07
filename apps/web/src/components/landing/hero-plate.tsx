"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { cn } from "@/components/ui/cn";
import type { PhoScene } from "./pho-scene";

type SceneState = "loading" | "ready" | "fallback";

/** Hình tĩnh khi máy không có WebGL. */
function PlateFallback() {
  return (
    <>
      <div className="absolute inset-[20%] rounded-full border border-latte/40 bg-cream" />
      <div className="absolute inset-[28%] rounded-full border border-dashed border-caramel/60" />
      <div className="absolute inset-[38%] flex flex-col items-center justify-center rounded-full bg-cocoa text-center text-cream">
        <span className="text-[10px] uppercase tracking-[0.35em] text-latte">Cơm nhà</span>
        <span className="mt-1 font-display text-2xl italic">Saffron House</span>
      </div>
    </>
  );
}

/** Tải three.js sau khi trang hiện, dừng vẽ khi khuất màn hình hoặc tab ẩn. */
function usePhoScene(containerRef: React.RefObject<HTMLDivElement | null>): SceneState {
  const [state, setState] = useState<SceneState>("loading");

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const animate = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let scene: PhoScene | null = null;
    let disposed = false;
    const cleanups: (() => void)[] = [];

    Promise.all([import("three"), import("./pho-scene")])
      .then(([three, { createPhoScene }]) => {
        if (disposed) return;
        const created = createPhoScene(three, container, { animate });
        scene = created;
        setState("ready");

        let onScreen = true;
        const sync = () => (onScreen && !document.hidden ? created.start() : created.stop());
        const visibility = new IntersectionObserver(([entry]) => {
          onScreen = entry.isIntersecting;
          sync();
        });
        visibility.observe(container);
        const resize = new ResizeObserver(() => created.resize());
        resize.observe(container);
        const onPointer = (e: PointerEvent) =>
          created.setPointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
        document.addEventListener("visibilitychange", sync);
        if (animate) window.addEventListener("pointermove", onPointer, { passive: true });
        sync();

        cleanups.push(
          () => visibility.disconnect(),
          () => resize.disconnect(),
          () => document.removeEventListener("visibilitychange", sync),
          () => window.removeEventListener("pointermove", onPointer),
        );
      })
      .catch(() => {
        // Không tạo được WebGL context hoặc tải module lỗi: giữ hình tĩnh.
        if (!disposed) setState("fallback");
      });

    return () => {
      disposed = true;
      cleanups.forEach((cleanup) => cleanup());
      scene?.dispose();
    };
  }, [containerRef]);

  return state;
}

/** Bát phở 3D bốc khói trên nền espresso; `children` là các thẻ món đặt quanh bát. */
export function HeroPlate({ children }: { children?: ReactNode }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneState = usePhoScene(containerRef);

  return (
    // Trang trí; các món đã có đầy đủ ở phần thực đơn bên dưới.
    <div className="relative mx-auto aspect-square w-full max-w-[32rem]" aria-hidden>
      <div className="absolute inset-[6%] rounded-full bg-onyx ring-1 ring-gold/20 shadow-[0_60px_120px_-40px_rgb(0_0_0/0.9)]" />
      <div className="absolute inset-[6%] rounded-full bg-[radial-gradient(circle_at_50%_38%,rgb(201_165_107/0.22),transparent_62%)]" />
      {sceneState === "fallback" && <PlateFallback />}
      {sceneState === "loading" && <div className="absolute inset-[30%] animate-pulse rounded-full bg-cream/10" />}
      <div
        ref={containerRef}
        className={cn(
          "absolute inset-0 transition-opacity duration-700 motion-reduce:transition-none",
          sceneState === "ready" ? "opacity-100" : "opacity-0",
        )}
      />
      {children}
    </div>
  );
}
