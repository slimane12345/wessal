"use client";

import React, { useId } from "react";

interface WessalLogoProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_MAP = {
  sm: "h-8 w-8",
  md: "h-10 w-10",
  lg: "h-12 w-12",
};

export function WessalLogo({ size = "md", className = "" }: WessalLogoProps) {
  const uid = useId().replace(/:/g, "");
  const bgId = `wessal-bg-${uid}`;
  const shineId = `wessal-shine-${uid}`;
  const sparkId = `wessal-spark-${uid}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={`${SIZE_MAP[size]} shrink-0 drop-shadow-xs ${className}`}
    >
      <defs>
        <linearGradient id={bgId} x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#10B981" />
          <stop offset="52%" stopColor="#059669" />
          <stop offset="100%" stopColor="#0F766E" />
        </linearGradient>
        <linearGradient id={shineId} x1="8" y1="4" x2="48" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={sparkId} x1="27" y1="10" x2="37" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>

      <rect x="2" y="2" width="60" height="60" rx="16" fill={`url(#${bgId})`} />
      <rect
        x="2.75"
        y="2.75"
        width="58.5"
        height="58.5"
        rx="15.25"
        stroke="#FFFFFF"
        strokeOpacity="0.24"
        strokeWidth="1.5"
      />
      <path
        d="M18 4H46C53.732 4 60 10.268 60 18V26C45 20 26 19 4 28V18C4 10.268 10.268 4 18 4Z"
        fill={`url(#${shineId})`}
      />

      {/* Interlocking W Monogram (Wessal Brand <-> Creator Bridge) */}
      <path
        d="M14.5 23.5L22.2 44.5C23.1 46.9 26.5 46.9 27.4 44.5L32 32.5L36.6 44.5C37.5 46.9 40.9 46.9 41.8 44.5L49.5 23.5"
        stroke="#FFFFFF"
        strokeWidth="5.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="32" cy="32.5" r="2.6" fill="#A7F3D0" />

      {/* Golden Creative Spark */}
      <path
        d="M32 10.5L33.7 15.1L38.3 16.8L33.7 18.5L32 23.1L30.3 18.5L25.7 16.8L30.3 15.1L32 10.5Z"
        fill={`url(#${sparkId})`}
      />
    </svg>
  );
}
