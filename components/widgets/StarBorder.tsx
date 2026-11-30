"use client";

import React, { useState } from "react";
import Box from "@mui/material/Box";
import { SxProps, Theme } from "@mui/material";
import { keyframes } from "@emotion/react";

export interface StarBorderProps {
  children: React.ReactNode;
  as?: React.ElementType;
  duration?: number; // Speed in seconds for 1 complete lap (default 5.5s)
  direction?: "clockwise" | "counterclockwise";
  thickness?: number; // Border line thickness in px (default 1.6px - sleek & delicate)
  radius?: number | string; // Corner radius (default 9999px for pills)
  glow?: number; // Glow strength multiplier (default 0.8)
  hover?: "lap" | "pause" | "none";
  clickPulse?: boolean;
  theme?: "dark" | "light" | "auto";
  className?: string;
  style?: React.CSSProperties;
  sx?: SxProps<Theme>;
  onClick?: (e: React.MouseEvent<any>) => void;
  disabled?: boolean;
  type?: "button" | "submit" | "reset";
  href?: string;
  target?: string;
  rel?: string;
  [key: string]: any;
}

// 360-degree rotating beam animation (Symmetrical square rotation centered at 50% 50%)
const spinClockwise = keyframes`
  0% {
    transform: translate(-50%, -50%) rotate(0deg);
  }
  100% {
    transform: translate(-50%, -50%) rotate(360deg);
  }
`;

const spinCounterClockwise = keyframes`
  0% {
    transform: translate(-50%, -50%) rotate(360deg);
  }
  100% {
    transform: translate(-50%, -50%) rotate(0deg);
  }
`;

// Click pulse ripple
const clickPulseEffect = keyframes`
  0% {
    transform: scale(0.98);
  }
  50% {
    transform: scale(1.015);
  }
  100% {
    transform: scale(1);
  }
`;

export default function StarBorder({
  children,
  as = "div",
  duration = 5.5, // 5.5s calm & smooth rotation
  direction = "clockwise",
  thickness = 2.4, // 2.4px clearly visible, luminous & refined thickness
  radius = 9999,
  glow = 0.8,
  hover = "lap",
  clickPulse = true,
  theme = "light",
  className,
  style,
  sx,
  onClick,
  disabled = false,
  type,
  href,
  target,
  rel,
  ...rest
}: StarBorderProps) {
  const [isPulsing, setIsPulsing] = useState(false);

  const radiusValue =
    typeof radius === "number"
      ? radius >= 999
        ? "9999px"
        : `${radius}px`
      : radius;

  const handleClick = (e: React.MouseEvent<any>) => {
    if (disabled) {
      e.preventDefault();
      return;
    }
    if (clickPulse) {
      setIsPulsing(true);
      setTimeout(() => setIsPulsing(false), 400);
    }
    onClick?.(e);
  };

  const spinAnimation = direction === "clockwise" ? spinClockwise : spinCounterClockwise;
  const isLight = theme === "light";

  // EXACT 5 Navbar Palette Colors (10% richer/darker for crisp, unmissable contrast on white & black):
  // 1. #C3A3FF (Navbar Lavender: rgba(205, 175, 255))
  // 2. #F5DF75 (Navbar Soft Gold: rgba(255, 235, 140))
  // 3. #F5A3DF (Navbar Rose Pink: rgba(255, 180, 235))
  // 4. #6BD4FA (Navbar Sky Cyan: rgba(135, 225, 255))
  // 5. #8CA5FA (Navbar Periwinkle: rgba(160, 185, 255))
  // 6. #FFFFFF  (Pure Specular White leading tip)
  const navbarRainbowConic = `conic-gradient(from 0deg at 50% 50%,
    transparent 0deg,
    transparent 200deg,
    rgba(195, 163, 255, 0.25) 220deg,
    #C3A3FF 245deg,
    #F5DF75 275deg,
    #F5A3DF 305deg,
    #6BD4FA 332deg,
    #8CA5FA 352deg,
    #FFFFFF 360deg
  )`;

  return (
    <Box
      component={as}
      type={as === "button" ? type || "button" : undefined}
      href={href}
      target={target}
      rel={rel}
      disabled={disabled}
      onClick={handleClick}
      className={`star-border-container ${className || ""}`}
      style={{
        ...style,
        borderRadius: radiusValue,
      }}
      sx={{
        position: "relative",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        boxSizing: "border-box",
        p: `${thickness}px`, // 1.6px delicate border thickness reveals the rotating rainbow beam
        cursor: disabled ? "not-allowed" : "pointer",
        textDecoration: "none",
        color: "inherit",
        overflow: "hidden", // Masks the rotating square to the exact button pill shape
        isolation: "isolate",
        borderRadius: radiusValue,
        transition: "transform 0.25s ease, box-shadow 0.25s ease",
        animation: isPulsing ? `${clickPulseEffect} 0.4s ease-out` : undefined,
        boxShadow: isLight
          ? `0 0 ${glow * 10}px rgba(195, 163, 255, 0.35), 0 2px 8px rgba(0, 0, 0, 0.04)`
          : `0 0 ${glow * 14}px rgba(195, 163, 255, 0.45), 0 4px 16px rgba(0, 0, 0, 0.35)`,
        "&:hover": {
          boxShadow: isLight
            ? `0 0 ${glow * 16}px rgba(195, 163, 255, 0.6), 0 4px 14px rgba(0, 0, 0, 0.08)`
            : `0 0 ${glow * 20}px rgba(195, 163, 255, 0.65), 0 6px 20px rgba(0, 0, 0, 0.45)`,
        },
        "&:hover .star-border-beam": {
          animationDuration: hover === "lap" ? `${duration * 0.45}s` : undefined,
          animationPlayState: hover === "pause" ? "paused" : "running",
        },
        ...sx,
      }}
      {...rest}
    >
      {/* 1. Underlying static subtle border outline track */}
      <Box
        sx={{
          position: "absolute",
          inset: 0,
          borderRadius: "inherit",
          border: `${thickness}px solid`,
          borderColor: isLight
            ? "rgba(195, 163, 255, 0.2)"
            : "rgba(255, 255, 255, 0.12)",
          pointerEvents: "none",
          zIndex: 0,
        }}
      />

      {/* 2. Soft Ambient Stardust Glow Layer (Symmetrical 700px Square) */}
      <Box
        className="star-border-beam"
        sx={{
          position: "absolute",
          top: "50%",
          left: "50%",
          width: 700,
          height: 700,
          minWidth: 700,
          minHeight: 700,
          transform: "translate(-50%, -50%)",
          background: navbarRainbowConic,
          animation: `${spinAnimation} ${duration}s linear infinite`,
          filter: `blur(${Math.max(3, glow * 6)}px)`,
          opacity: 0.9,
          pointerEvents: "none",
          zIndex: 0,
        }}
      />

      {/* 3. Sharp Rotating Laser Beam Layer (Symmetrical 700px Square, 100% Uniform across all 4 sides) */}
      <Box
        className="star-border-beam"
        sx={{
          position: "absolute",
          top: "50%",
          left: "50%",
          width: 700,
          height: 700,
          minWidth: 700,
          minHeight: 700,
          transform: "translate(-50%, -50%)",
          background: navbarRainbowConic,
          animation: `${spinAnimation} ${duration}s linear infinite`,
          pointerEvents: "none",
          zIndex: 0,
        }}
      />

      {/* 4. Child Button Content (Renders ON TOP of the beam at zIndex: 1 with solid background) */}
      <Box
        sx={{
          position: "relative",
          zIndex: 1, // On top of the rotating beam! The text is 100% clean and never covered!
          width: "100%",
          height: "100%",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: `calc(${radiusValue} - ${thickness}px)`,
          bgcolor: isLight ? "#FFFFFF" : "#1A1A1A",
          overflow: "hidden",
        }}
      >
        {children}
      </Box>
    </Box>
  );
}
