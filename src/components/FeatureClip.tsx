"use client";

import { useEffect, useRef } from "react";

interface FeatureClipProps {
  src: string;
  poster: string;
  label: string;
  className?: string;
}

/**
 * Short muted loop of the app. Loads and plays only while on screen, and stays
 * on its poster frame when the visitor prefers reduced motion.
 */
export function FeatureClip({ src, poster, label, className = "" }: FeatureClipProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          video.play().catch(() => {
            // Autoplay can be refused (e.g. Low Power Mode); the poster stays.
          });
        } else {
          video.pause();
        }
      },
      { threshold: 0.35 },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  return (
    <video
      ref={videoRef}
      src={src}
      poster={poster}
      aria-label={label}
      className={className}
      width={480}
      height={854}
      muted
      loop
      playsInline
      preload="none"
    />
  );
}
