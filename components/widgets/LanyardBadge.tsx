"use client";

import React, { useEffect, useRef, useState } from "react";
import Box from "@mui/material/Box";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export interface LanyardBadgeProps {
  /** Layout height of the resting band area */
  height?: number | { xs?: number; sm?: number; md?: number; lg?: number };
  /** Show interactive pill hint below card */
  showHint?: boolean;
}

const CARD_W = 2.04;
const CARD_H = 2.88;
const CARD_R = 0.15;
const CARD_THICKNESS = 0.068;
const ROPE_SEGMENTS = 18;
const ANCHOR_Y = 2.68;
const STRAP_REST_LEN = 1.50;

/** Rounded rectangle path centered at (0,0) with top punched lanyard slot */
function createRoundedCardShape(
  width: number,
  height: number,
  radius: number,
  withSlot: boolean
): THREE.Shape {
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw, hh);
  const shape = new THREE.Shape();

  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  if (withSlot) {
    const slotW = 0.38;
    const slotH = 0.082;
    const slotY = hh - 0.175;
    const sr = slotH / 2;
    const sx = slotW / 2 - sr;

    const hole = new THREE.Path();
    hole.moveTo(-sx, slotY - sr);
    hole.lineTo(sx, slotY - sr);
    hole.absarc(sx, slotY, sr, -Math.PI / 2, Math.PI / 2, false);
    hole.lineTo(-sx, slotY + sr);
    hole.absarc(-sx, slotY, sr, Math.PI / 2, (Math.PI * 3) / 2, false);
    shape.holes.push(hole);
  }

  return shape;
}

/** Pill slot rim collar path (adds crisp metallic grommet inside the slot) */
function createSlotRimGeometry(): THREE.ExtrudeGeometry {
  const outer = new THREE.Shape();
  const ow = 0.425;
  const oh = 0.122;
  const or = oh / 2;
  const ox = ow / 2 - or;

  outer.moveTo(-ox, -or);
  outer.lineTo(ox, -or);
  outer.absarc(ox, 0, or, -Math.PI / 2, Math.PI / 2, false);
  outer.lineTo(-ox, or);
  outer.absarc(-ox, 0, or, Math.PI / 2, (Math.PI * 3) / 2, false);

  const iw = 0.37;
  const ih = 0.078;
  const ir = ih / 2;
  const ix = iw / 2 - ir;
  const hole = new THREE.Path();
  hole.moveTo(-ix, -ir);
  hole.lineTo(ix, -ir);
  hole.absarc(ix, 0, ir, -Math.PI / 2, Math.PI / 2, false);
  hole.lineTo(-ix, ir);
  hole.absarc(-ix, 0, ir, Math.PI / 2, (Math.PI * 3) / 2, false);
  outer.holes.push(hole);

  const geom = new THREE.ExtrudeGeometry(outer, {
    depth: CARD_THICKNESS + 0.044,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 3,
    curveSegments: 24,
  });
  geom.translate(0, 0, -(CARD_THICKNESS + 0.044) / 2);
  return geom;
}

/** Extruded rounded capsule for realistic 3D metal strap clamp clip */
function createClampGeometry(w: number, h: number, depth: number, r: number): THREE.ExtrudeGeometry {
  const hw = w / 2;
  const hh = h / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.016,
    bevelSegments: 4,
    curveSegments: 18,
  });
  geom.translate(0, 0, -depth / 2);
  return geom;
}

/** Build a ShapeGeometry with exact [0..1] planar UVs aligned edge-to-edge */
function createNormalizedFaceGeometry(width: number, height: number, radius: number): THREE.ShapeGeometry {
  const shape = createRoundedCardShape(width, height, radius, true);
  const geom = new THREE.ShapeGeometry(shape, 32);
  const pos = geom.attributes.position;
  const uvs = new Float32Array(pos.count * 2);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uvs[i * 2] = x / width + 0.5;
    uvs[i * 2 + 1] = y / height + 0.5;
  }

  geom.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  return geom;
}

/** Generate High-DPI Crisp Full-Bleed Front Portrait Texture (100% pure clean photo, zero shadow/vignette) */
function createFrontTexture(portraitImg: HTMLImageElement | null): THREE.CanvasTexture {
  const W = 1024;
  const H = 1446;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, W, H);

  if (portraitImg && portraitImg.complete && portraitImg.naturalWidth > 0) {
    const iw = portraitImg.naturalWidth;
    const ih = portraitImg.naturalHeight;
    const targetAspect = W / H;
    const imgAspect = iw / ih;

    let srcW = iw;
    let srcH = ih;
    if (imgAspect > targetAspect) {
      srcW = ih * targetAspect;
    } else {
      srcH = iw / targetAspect;
    }

    // 1.07x crop cleanly trims bottom-right corner mark while framing full upper-torso suit
    const zoom = 1.07;
    srcW /= zoom;
    srcH /= zoom;

    const srcX = (iw - srcW) * 0.46;
    const srcY = Math.max(0, (ih - srcH) * 0.16);

    ctx.save();
    ctx.filter = "brightness(1.12) contrast(1.04) saturate(1.05)";
    ctx.drawImage(portraitImg, srcX, srcY, srcW, srcH, 0, 0, W, H);
    ctx.restore();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 16;
  texture.needsUpdate = true;
  return texture;
}

/** Generate Sleek Apple-Pro Matte Obsidian Back Texture */
function createBackTexture(logoImg: HTMLImageElement | null): THREE.CanvasTexture {
  const W = 1024;
  const H = 1448;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#141821");
  bg.addColorStop(0.5, "#0B0F17");
  bg.addColorStop(1, "#181E29");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = "rgba(255, 255, 255, 0.025)";
  ctx.lineWidth = 1.5;
  for (let x = 0; x < W; x += 6) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }

  const glow = ctx.createRadialGradient(W / 2, H * 0.44, 20, W / 2, H * 0.44, 420);
  glow.addColorStop(0, "rgba(195, 163, 255, 0.14)");
  glow.addColorStop(0.5, "rgba(107, 212, 250, 0.06)");
  glow.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  if (logoImg && logoImg.complete && logoImg.naturalWidth > 0) {
    ctx.save();
    ctx.filter = "brightness(0) invert(1)";
    const lw = 280;
    const lh = (logoImg.naturalHeight / logoImg.naturalWidth) * lw;
    ctx.drawImage(logoImg, W / 2 - lw / 2, H * 0.44 - lh / 2, lw, lh);
    ctx.restore();
  } else {
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "700 120px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("DG", W / 2, H * 0.44);
  }

  ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
  ctx.font = "600 32px Inter, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("SENIOR ACCOUNTANT & AUDITOR", W / 2, H * 0.66);

  ctx.fillStyle = "rgba(148, 163, 184, 0.85)";
  ctx.font = "500 24px Inter, system-ui, sans-serif";
  ctx.fillText("M.Com • MCA • BCA  |  10+ Years Experience", W / 2, H * 0.715);

  const foil = ctx.createLinearGradient(W * 0.28, 0, W * 0.72, 0);
  foil.addColorStop(0, "rgba(195, 163, 255, 0)");
  foil.addColorStop(0.25, "#C3A3FF");
  foil.addColorStop(0.5, "#F5DF75");
  foil.addColorStop(0.75, "#6BD4FA");
  foil.addColorStop(1, "rgba(140, 165, 250, 0)");
  ctx.fillStyle = foil;
  ctx.fillRect(W * 0.28, H * 0.76, W * 0.44, 3);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 16;
  texture.needsUpdate = true;
  return texture;
}

/** Generate Jet-Black Woven Ribbon Texture with Unstretched Crisp White DG Emblem */
function createStrapTexture(logoImg: HTMLImageElement | null): THREE.CanvasTexture {
  const W = 256;
  const H = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  // Rich jet-black woven nylon fabric
  ctx.fillStyle = "#0F1014";
  ctx.fillRect(0, 0, W, H);

  // Fine tactile cross-hatch fabric weave
  ctx.strokeStyle = "rgba(255, 255, 255, 0.038)";
  ctx.lineWidth = 1.4;
  for (let y = -W; y < H + W; y += 6) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y + W * 0.32);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(W, y);
    ctx.lineTo(0, y + W * 0.32);
    ctx.stroke();
  }

  // Subtle stitched edge border
  ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
  ctx.fillRect(10, 0, 2, H);
  ctx.fillRect(W - 12, 0, 2, H);

  // Single crisp white DG mark centered cleanly in the visible segment above the clamp
  const emblemPositions = [725];
  for (const cy of emblemPositions) {
    if (logoImg && logoImg.complete && logoImg.naturalWidth > 0) {
      ctx.save();
      ctx.filter = "brightness(0) invert(1)";
      ctx.globalAlpha = 0.94;
      const lw = 168;
      const lh = (logoImg.naturalHeight / logoImg.naturalWidth) * lw;
      ctx.drawImage(logoImg, W / 2 - lw / 2, cy - lh / 2, lw, lh);
      ctx.restore();
    } else {
      ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
      ctx.font = "700 44px Georgia, serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("DG", W / 2, cy);
    }
  }

  // Soft atmospheric fog-like top dissolve directly on the strap (zero harsh rectangular cutoff!)
  ctx.save();
  ctx.globalCompositeOperation = "destination-in";
  const fogAlpha = ctx.createLinearGradient(0, 0, 0, H);
  fogAlpha.addColorStop(0.0, "rgba(0, 0, 0, 0)");
  fogAlpha.addColorStop(0.08, "rgba(0, 0, 0, 0.06)");
  fogAlpha.addColorStop(0.16, "rgba(0, 0, 0, 0.24)");
  fogAlpha.addColorStop(0.25, "rgba(0, 0, 0, 0.58)");
  fogAlpha.addColorStop(0.34, "rgba(0, 0, 0, 0.88)");
  fogAlpha.addColorStop(0.42, "rgba(0, 0, 0, 1)");
  fogAlpha.addColorStop(1.0, "rgba(0, 0, 0, 1)");
  ctx.fillStyle = fogAlpha;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1, 1); // Exact 1:4 ratio matches strap geometry width:length (no distortion!)
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 16;
  texture.needsUpdate = true;
  return texture;
}

export default function LanyardBadge({
  height = { xs: 400, sm: 460, md: 500 },
}: LanyardBadgeProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [readyToInit, setReadyToInit] = useState(false);

  // Defer RoomEnvironment WebGL compilation until Hero paints cleanly OR section approaches viewport
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let timer: ReturnType<typeof setTimeout> | null = null;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setReadyToInit(true);
          io.disconnect();
        }
      },
      { rootMargin: "500px" }
    );
    io.observe(container);

    const idleWindow = window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    let idleId: number | null = null;
    if (idleWindow.requestIdleCallback) {
      idleId = idleWindow.requestIdleCallback(() => setReadyToInit(true), { timeout: 650 });
    } else {
      timer = setTimeout(() => setReadyToInit(true), 450);
    }

    return () => {
      io.disconnect();
      if (idleId !== null) idleWindow.cancelIdleCallback?.(idleId);
      if (timer !== null) clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    if (!readyToInit) return;
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    let width = canvas.clientWidth || window.innerWidth;
    let viewportH = canvas.clientHeight || 1100;

    // 1. Scene, Camera & Full-Bleed Transparent Renderer
    // Oversized 100vw x 1100px canvas lets the card swing/drag freely while keeping crisp compact card scale!
    const scene = new THREE.Scene();
    const getCameraZ = (aspect: number) => {
      if (aspect < 0.7) {
        // Ensure card fits with comfortable horizontal margin even on narrow 320px-420px phones
        return Math.min(20.5, Math.max(15.2, 1.95 / (0.3153 * Math.max(aspect, 0.3))));
      }
      return aspect < 1.0 ? 17.5 : 16.4;
    };
    const initialAspect = width / viewportH;
    const camera = new THREE.PerspectiveCamera(35, initialAspect, 0.1, 60);
    camera.position.set(0, -0.35, getCameraZ(initialAspect));

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.4));
    renderer.setSize(width, viewportH);
    renderer.toneMapping = THREE.NoToneMapping;

    // 2. Clean Studio Lighting (Zero muddy shadows on portrait + metallic bevel reflections on hardware)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.92);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 0.85);
    keyLight.position.set(-3.5, 4.8, 6.0);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xdbeafe, 0.55);
    rimLight.position.set(2.5, 3.0, -5.0);
    scene.add(rimLight);

    // 3. Load Portrait & Monogram Images and build Textures
    const portraitImg = new Image();
    portraitImg.crossOrigin = "anonymous";
    const logoImg = new Image();
    logoImg.crossOrigin = "anonymous";

    let frontTexture = createFrontTexture(null);
    let backTexture = createBackTexture(null);
    let strapTexture = createStrapTexture(null);

    const rebuildTextures = () => {
      const nextFront = createFrontTexture(portraitImg);
      frontMaterial.map = nextFront;
      frontMaterial.needsUpdate = true;
      frontTexture.dispose();
      frontTexture = nextFront;

      const nextBack = createBackTexture(logoImg);
      backMaterial.map = nextBack;
      backMaterial.needsUpdate = true;
      backTexture.dispose();
      backTexture = nextBack;

      const nextStrap = createStrapTexture(logoImg);
      strapMaterial.map = nextStrap;
      strapMaterial.needsUpdate = true;
      strapTexture.dispose();
      strapTexture = nextStrap;
    };

    portraitImg.onload = rebuildTextures;
    logoImg.onload = rebuildTextures;
    portraitImg.src = "/DG-Profile/DG.png";
    logoImg.src = "/LogoNav.png";

    // 4. Shared Hardware Materials (No top wall pin — ribbon emerges naturally from behind!)
    const metalMaterial = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.94,
      roughness: 0.16,
      envMapIntensity: 1.35,
    });
    const slateMetalMaterial = new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.84,
      roughness: 0.24,
      envMapIntensity: 1.15,
    });

    // 6. Build 3D Badge Assembly (Pivot anchored at top clasp loop!)
    const badgePivot = new THREE.Group();
    scene.add(badgePivot);

    const cardGroup = new THREE.Group();
    // Tight compact attachment: card top edge sits at y = -0.215 below clamp seam, slot center at y = -0.390
    cardGroup.position.set(0, -(CARD_H / 2 + 0.215), 0);
    badgePivot.add(cardGroup);

    // 6A. Beveled Brushed Titanium 3D Rim/Core
    const coreShape = createRoundedCardShape(CARD_W, CARD_H, CARD_R, true);
    const coreGeom = new THREE.ExtrudeGeometry(coreShape, {
      depth: CARD_THICKNESS,
      bevelEnabled: true,
      bevelThickness: 0.022,
      bevelSize: 0.022,
      bevelSegments: 6,
      curveSegments: 28,
    });
    coreGeom.translate(0, 0, -CARD_THICKNESS / 2);

    const coreMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xcbd5e1,
      metalness: 0.84,
      roughness: 0.18,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.25,
    });
    const coreMesh = new THREE.Mesh(coreGeom, coreMaterial);
    cardGroup.add(coreMesh);

    // 6B. Full-Bleed Crystal-Clear Portrait Front Face (Exact original colors, zero shadow/fog!)
    const faceGeom = createNormalizedFaceGeometry(CARD_W, CARD_H, CARD_R);
    const frontMaterial = new THREE.MeshBasicMaterial({
      map: frontTexture,
    });
    const frontMesh = new THREE.Mesh(faceGeom, frontMaterial);
    frontMesh.position.z = CARD_THICKNESS / 2 + 0.023;
    cardGroup.add(frontMesh);

    // 6C. Matte Anodized Obsidian Back Face (Crisp deep black without white studio wash!)
    const backMaterial = new THREE.MeshStandardMaterial({
      map: backTexture,
      roughness: 0.65,
      metalness: 0.06,
      envMapIntensity: 0.12,
    });
    const backMesh = new THREE.Mesh(faceGeom, backMaterial);
    backMesh.rotation.y = Math.PI;
    backMesh.position.z = -(CARD_THICKNESS / 2 + 0.023);
    cardGroup.add(backMesh);

    // 6D. Dark Satin Rim Liner inside Top Punch Slot (makes brushed steel key ring pop sharply!)
    const slotRimMaterial = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.45,
      metalness: 0.25,
    });
    const slotRimGeom = createSlotRimGeometry();
    const slotRimMesh = new THREE.Mesh(slotRimGeom, slotRimMaterial);
    slotRimMesh.position.set(0, CARD_H / 2 - 0.175, 0);
    cardGroup.add(slotRimMesh);

    // 6E. Authentic Interlocked Hardware Assembly (No gaps, chunky realistic metal tones!)
    const clampSteelMaterial = new THREE.MeshStandardMaterial({
      color: 0x475569,
      metalness: 0.58,
      roughness: 0.36,
      envMapIntensity: 0.72,
    });
    const ringSteelMaterial = new THREE.MeshStandardMaterial({
      color: 0xb8c2cc,
      metalness: 0.82,
      roughness: 0.24,
      envMapIntensity: 0.95,
    });

    // Sleek beveled gunmetal Buckle Clamp gripping the woven black strap cleanly inside y = 0..-0.155
    const clampGeom = createClampGeometry(0.4, 0.16, 0.082, 0.032);
    const clampMesh = new THREE.Mesh(clampGeom, clampSteelMaterial);
    clampMesh.position.set(0, -0.075, 0);
    badgePivot.add(clampMesh);

    // Sturdy embedded Eyelet Loop emerging seamlessly from the bottom of the clamp (y = -0.172)
    const topLoopGeom = new THREE.TorusGeometry(0.038, 0.015, 16, 32);
    const topLoopMesh = new THREE.Mesh(topLoopGeom, ringSteelMaterial);
    topLoopMesh.position.set(0, -0.172, 0);
    topLoopMesh.rotation.set(0, 0.28, 0);
    badgePivot.add(topLoopMesh);

    // Chunky compact 3D Split Key Ring hooking firmly through eyelet (-0.172) & card slot (-0.390)
    const mainRingGeom = new THREE.TorusGeometry(0.098, 0.021, 18, 48);
    const mainRingMesh = new THREE.Mesh(mainRingGeom, ringSteelMaterial);
    mainRingMesh.position.set(0, -0.285, 0);
    mainRingMesh.rotation.set(0.08, Math.PI / 2 - 0.52, 0);
    badgePivot.add(mainRingMesh);

    // 7. Jet-Black Woven Lanyard Ribbon (Transparent top dissolves softly like fog/mist!)
    const strapMaterial = new THREE.MeshStandardMaterial({
      map: strapTexture,
      transparent: true,
      roughness: 0.72,
      metalness: 0.05,
      envMapIntensity: 0.22,
      side: THREE.DoubleSide,
    });

    // Subtle soft atmospheric fog cloud right behind the strap entry for realistic depth
    const fogCanvas = document.createElement("canvas");
    fogCanvas.width = 256;
    fogCanvas.height = 128;
    const fctx = fogCanvas.getContext("2d")!;
    const fgrad = fctx.createRadialGradient(128, 64, 6, 128, 64, 120);
    fgrad.addColorStop(0, "rgba(148, 163, 184, 0.22)");
    fgrad.addColorStop(0.45, "rgba(203, 213, 225, 0.12)");
    fgrad.addColorStop(1, "rgba(250, 251, 253, 0)");
    fctx.fillStyle = fgrad;
    fctx.fillRect(0, 0, 256, 128);
    const fogCloudTex = new THREE.CanvasTexture(fogCanvas);
    fogCloudTex.colorSpace = THREE.SRGBColorSpace;
    const fogCloudGeom = new THREE.PlaneGeometry(1.45, 0.68);
    const fogCloudMat = new THREE.MeshBasicMaterial({
      map: fogCloudTex,
      transparent: true,
      depthWrite: false,
    });
    const fogCloudMesh = new THREE.Mesh(fogCloudGeom, fogCloudMat);
    fogCloudMesh.position.set(0, ANCHOR_Y - 0.16, -0.08);
    scene.add(fogCloudMesh);

    const STRAP_SAMPLES = 56;
    const STRAP_HALF_W = 0.145;
    const strapVerts = new Float32Array((STRAP_SAMPLES + 1) * 2 * 3);
    const strapUvs = new Float32Array((STRAP_SAMPLES + 1) * 2 * 2);
    const strapIndices: number[] = [];

    for (let i = 0; i <= STRAP_SAMPLES; i++) {
      const v = 1 - i / STRAP_SAMPLES;
      strapUvs[i * 4 + 0] = 0;
      strapUvs[i * 4 + 1] = v;
      strapUvs[i * 4 + 2] = 1;
      strapUvs[i * 4 + 3] = v;

      if (i < STRAP_SAMPLES) {
        const a = i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        strapIndices.push(a, b, c, b, d, c);
      }
    }

    const strapGeom = new THREE.BufferGeometry();
    strapGeom.setAttribute("position", new THREE.BufferAttribute(strapVerts, 3));
    strapGeom.setAttribute("uv", new THREE.BufferAttribute(strapUvs, 2));
    strapGeom.setIndex(strapIndices);

    const strapMesh = new THREE.Mesh(strapGeom, strapMaterial);
    scene.add(strapMesh);

    // 8. Verlet Elastic Rope Physics + Full-Viewport Window Dragging
    interface RopeNode {
      pos: THREE.Vector3;
      oldPos: THREE.Vector3;
    }

    const segLen = STRAP_REST_LEN / ROPE_SEGMENTS;
    const nodes: RopeNode[] = [];
    for (let i = 0; i <= ROPE_SEGMENTS; i++) {
      const p = new THREE.Vector3(0, ANCHOR_Y - i * segLen, 0);
      nodes.push({ pos: p.clone(), oldPos: p.clone() });
    }

    nodes[ROPE_SEGMENTS].oldPos.x -= 0.055;

    let rotX = 0.04;
    let rotY = -0.18;
    let rotZ = 0.04;
    let velRotX = 0;
    let velRotY = 0;
    let velRotZ = -0.25;
    let targetFlipY = 0;

    let hoverNormX = 0;
    let hoverNormY = 0;
    let isPointerNearCard = false;

    const raycaster = new THREE.Raycaster();
    const pointerNDC = new THREE.Vector2();
    const dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const dragHitPoint = new THREE.Vector3();
    const dragOffset = new THREE.Vector3();

    let dragging = false;
    let activePointerId: number | null = null;
    let downTime = 0;
    let downScreenX = 0;
    let downScreenY = 0;
    let lastDragTarget = new THREE.Vector3(0, ANCHOR_Y - STRAP_REST_LEN, 0);
    let dragVelocity = new THREE.Vector3();

    const updatePointerNDC = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      hoverNormX = THREE.MathUtils.clamp(pointerNDC.x, -1, 1);
      hoverNormY = THREE.MathUtils.clamp(pointerNDC.y, -1, 1);
    };

    const hitTestCard = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      if (
        clientX < rect.left ||
        clientX > rect.right ||
        clientY < rect.top ||
        clientY > rect.bottom
      ) {
        return [];
      }
      updatePointerNDC(clientX, clientY);
      raycaster.setFromCamera(pointerNDC, camera);
      return raycaster.intersectObjects(
        [coreMesh, frontMesh, backMesh, clampMesh, mainRingMesh, topLoopMesh],
        false
      );
    };

    const setGlobalCursor = (cursor: string) => {
      document.body.style.cursor = cursor;
    };

    let isVisible = true;
    let lastHoverRaycast = 0;

    const onWindowPointerDown = (e: PointerEvent) => {
      if (!isVisible) return;
      const hits = hitTestCard(e.clientX, e.clientY);
      if (hits.length === 0) return;

      e.preventDefault();
      dragging = true;
      activePointerId = e.pointerId;
      setGlobalCursor("grabbing");

      downTime = performance.now();
      downScreenX = e.clientX;
      downScreenY = e.clientY;

      raycaster.setFromCamera(pointerNDC, camera);
      raycaster.ray.intersectPlane(dragPlane, dragHitPoint);
      const endPos = nodes[ROPE_SEGMENTS].pos;
      dragOffset.copy(endPos).sub(dragHitPoint);
      lastDragTarget.copy(endPos);
      dragVelocity.set(0, 0, 0);
    };

    const onWindowPointerMove = (e: PointerEvent) => {
      if (!dragging) {
        if (e.pointerType !== "mouse" || !isVisible) return;
        const now = performance.now();
        if (now - lastHoverRaycast < 36) return;
        lastHoverRaycast = now;

        const rect = canvas.getBoundingClientRect();
        const insideBand =
          e.clientX >= rect.left &&
          e.clientX <= rect.right &&
          e.clientY >= rect.top &&
          e.clientY <= rect.bottom;

        if (insideBand) {
          isPointerNearCard = true;
          const hits = hitTestCard(e.clientX, e.clientY);
          setGlobalCursor(hits.length > 0 ? "grab" : "");
        } else if (isPointerNearCard) {
          isPointerNearCard = false;
          setGlobalCursor("");
        }
        return;
      }

      if (e.pointerId !== activePointerId) return;

      updatePointerNDC(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNDC, camera);
      if (raycaster.ray.intersectPlane(dragPlane, dragHitPoint)) {
        const nextTarget = dragHitPoint.clone().add(dragOffset);

        // Free across the ENTIRE screen width & oversized vertical frustum!
        const visHalfH = camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
        const visHalfW = visHalfH * camera.aspect;
        nextTarget.x = THREE.MathUtils.clamp(nextTarget.x, -visHalfW + 0.3, visHalfW - 0.3);
        nextTarget.y = THREE.MathUtils.clamp(
          nextTarget.y,
          camera.position.y - visHalfH + 1.2,
          camera.position.y + visHalfH - 0.4
        );

        dragVelocity.subVectors(nextTarget, lastDragTarget);
        lastDragTarget.copy(nextTarget);
      }
    };

    const onWindowPointerUp = (e: PointerEvent) => {
      if (!dragging || e.pointerId !== activePointerId) return;
      dragging = false;
      activePointerId = null;

      const hits = hitTestCard(e.clientX, e.clientY);
      setGlobalCursor(hits.length > 0 ? "grab" : "");

      const elapsed = performance.now() - downTime;
      const dist = Math.hypot(e.clientX - downScreenX, e.clientY - downScreenY);

      if (elapsed < 280 && dist < 10) {
        targetFlipY = targetFlipY === 0 ? Math.PI : 0;
        velRotY += 3.8;
        velRotZ += 0.22;
      } else {
        const endNode = nodes[ROPE_SEGMENTS];
        endNode.oldPos.copy(endNode.pos).sub(dragVelocity.clone().multiplyScalar(0.85));
        velRotY += dragVelocity.x * 4.5;
      }
    };

    // Prevent page scroll while actively dragging the card on touch screens
    const onTouchMoveGuard = (e: TouchEvent) => {
      if (dragging) e.preventDefault();
    };

    window.addEventListener("pointerdown", onWindowPointerDown);
    window.addEventListener("pointermove", onWindowPointerMove);
    window.addEventListener("pointerup", onWindowPointerUp);
    window.addEventListener("pointercancel", onWindowPointerUp);
    window.addEventListener("touchmove", onTouchMoveGuard, { passive: false });

    // 9. Zero-GC Physics & Render Loop (Paused automatically off-screen / hidden tab!)
    let rafId = 0;
    const clock = new THREE.Clock();
    const curvePoints = Array.from({ length: ROPE_SEGMENTS + 1 }, () => new THREE.Vector3());
    const curve = new THREE.CatmullRomCurve3(curvePoints);
    const sampledPoints = Array.from({ length: STRAP_SAMPLES + 1 }, () => new THREE.Vector3());

    // Pre-allocated scratch vectors (eliminates 3000+ per-second heap allocations)
    const _clampSeat = new THREE.Vector3();
    const _clampLead = new THREE.Vector3();
    const _clampRight = new THREE.Vector3();
    const _tangent = new THREE.Vector3();
    const _twisted = new THREE.Vector3();
    const _side = new THREE.Vector3();

    const animate = () => {
      if (!isVisible || document.hidden) {
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.033);
      const elapsed = clock.elapsedTime;

      const breezeX = Math.sin(elapsed * 1.15) * 0.00055;

      for (let i = 1; i <= ROPE_SEGMENTS; i++) {
        const node = nodes[i];
        const vx = (node.pos.x - node.oldPos.x) * 0.985;
        const vy = (node.pos.y - node.oldPos.y) * 0.985;
        const vz = (node.pos.z - node.oldPos.z) * 0.985;

        node.oldPos.copy(node.pos);
        node.pos.x += vx + breezeX;
        node.pos.y += vy - 24.0 * dt * dt;
        node.pos.z += vz * 0.94;
      }

      nodes[0].pos.set(0, ANCHOR_Y, 0);
      if (dragging) {
        nodes[ROPE_SEGMENTS].pos.lerp(lastDragTarget, 0.72);
      }

      const anchorToEnd = nodes[ROPE_SEGMENTS].pos.distanceTo(nodes[0].pos);
      const currentSegLen = dragging
        ? Math.max(segLen, (anchorToEnd * 0.96) / ROPE_SEGMENTS)
        : segLen;

      for (let iter = 0; iter < 12; iter++) {
        nodes[0].pos.set(0, ANCHOR_Y, 0);
        if (dragging) {
          nodes[ROPE_SEGMENTS].pos.lerp(lastDragTarget, 0.55);
        }

        for (let i = 0; i < ROPE_SEGMENTS; i++) {
          const n1 = nodes[i];
          const n2 = nodes[i + 1];
          const dx = n2.pos.x - n1.pos.x;
          const dy = n2.pos.y - n1.pos.y;
          const dz = n2.pos.z - n1.pos.z;
          const dist = Math.sqrt(dx * dx + dy * dy + dz * dz) || 0.0001;
          const diff = (dist - currentSegLen) / dist;
          const stiffness = dragging ? 0.75 : 0.96;

          if (i === 0) {
            n2.pos.x -= dx * diff * stiffness;
            n2.pos.y -= dy * diff * stiffness;
            n2.pos.z -= dz * diff * stiffness;
          } else if (dragging && i === ROPE_SEGMENTS - 1) {
            n1.pos.x += dx * diff * stiffness;
            n1.pos.y += dy * diff * stiffness;
            n1.pos.z += dz * diff * stiffness;
          } else {
            const half = diff * 0.5 * stiffness;
            n1.pos.x += dx * half;
            n1.pos.y += dy * half;
            n1.pos.z += dz * half;
            n2.pos.x -= dx * half;
            n2.pos.y -= dy * half;
            n2.pos.z -= dz * half;
          }
        }
      }

      const claspPos = nodes[ROPE_SEGMENTS].pos;
      const prevNode = nodes[ROPE_SEGMENTS - 2].pos;
      const ropeAngleZ = Math.atan2(claspPos.x - prevNode.x, prevNode.y - claspPos.y);

      const endVelX = claspPos.x - nodes[ROPE_SEGMENTS].oldPos.x;
      const endVelY = claspPos.y - nodes[ROPE_SEGMENTS].oldPos.y;

      const targetZ = ropeAngleZ * 0.85 - endVelX * 1.3;
      velRotZ += ((targetZ - rotZ) * 36.0 - velRotZ * 6.0) * dt;
      rotZ += velRotZ * dt;

      const hoverPitch = isPointerNearCard && !dragging ? -hoverNormY * 0.14 : 0;
      const targetX = THREE.MathUtils.clamp(endVelY * 1.8 + hoverPitch, -0.34, 0.34);
      velRotX += ((targetX - rotX) * 28.0 - velRotX * 6.2) * dt;
      rotX += velRotX * dt;

      const ambientYaw = Math.sin(elapsed * 0.85) * 0.12;
      const hoverYaw = isPointerNearCard && !dragging ? hoverNormX * 0.28 : ambientYaw;
      const twistTarget = targetFlipY + hoverYaw + (dragging ? dragVelocity.x * 1.8 : endVelX * 2.4);
      velRotY += ((twistTarget - rotY) * 24.0 - velRotY * 5.0) * dt;
      rotY += velRotY * dt;

      badgePivot.position.copy(claspPos);
      badgePivot.rotation.set(rotX, rotY, rotZ);

      _clampSeat.set(0, -0.04, 0);
      badgePivot.localToWorld(_clampSeat);
      _clampLead.set(0, 0.14, 0);
      badgePivot.localToWorld(_clampLead);

      for (let i = 0; i < ROPE_SEGMENTS - 1; i++) {
        curvePoints[i].copy(nodes[i].pos);
      }
      curvePoints[ROPE_SEGMENTS - 1].copy(nodes[ROPE_SEGMENTS - 1].pos).lerp(_clampLead, 0.72);
      curvePoints[ROPE_SEGMENTS].copy(_clampSeat);

      for (let i = 0; i <= STRAP_SAMPLES; i++) {
        curve.getPoint(i / STRAP_SAMPLES, sampledPoints[i]);
      }

      const posAttr = strapGeom.attributes.position as THREE.BufferAttribute;
      _clampRight.set(1, 0, 0).applyQuaternion(badgePivot.quaternion);

      for (let i = 0; i <= STRAP_SAMPLES; i++) {
        const pt = sampledPoints[i];
        const nextPt = sampledPoints[i < STRAP_SAMPLES ? i + 1 : STRAP_SAMPLES];
        const prevPt = sampledPoints[i > 0 ? i - 1 : 0];
        _tangent.subVectors(nextPt, prevPt).normalize();

        const t = i / STRAP_SAMPLES;
        const twistT = THREE.MathUtils.clamp((t - 0.24) / 0.76, 0, 1);
        const s = twistT * twistT * (3 - 2 * twistT);
        const twistAngle = rotY * s;
        _twisted.set(Math.cos(twistAngle), 0, -Math.sin(twistAngle));
        const clampBlend = THREE.MathUtils.smoothstep(t, 0.68, 1.0);
        _twisted.lerp(_clampRight, clampBlend);
        _side
          .copy(_twisted)
          .addScaledVector(_tangent, -_twisted.dot(_tangent))
          .normalize()
          .multiplyScalar(STRAP_HALF_W);

        const foldWaveZ = Math.sin(s * Math.PI) * Math.sin(rotY * 0.5) * 0.026 * (1 - clampBlend);

        posAttr.setXYZ(i * 2, pt.x - _side.x, pt.y - _side.y, pt.z - _side.z + foldWaveZ);
        posAttr.setXYZ(i * 2 + 1, pt.x + _side.x, pt.y + _side.y, pt.z + _side.z - foldWaveZ);
      }
      posAttr.needsUpdate = true;
      strapGeom.computeVertexNormals();

      renderer.render(scene, camera);
    };

    const startLoop = () => {
      if (!rafId && isVisible && !document.hidden) {
        clock.getDelta();
        rafId = requestAnimationFrame(animate);
      }
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
        if (isVisible) {
          startLoop();
        } else if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      { rootMargin: "200px" }
    );
    io.observe(container);

    const onVisibility = () => {
      if (document.hidden && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      } else if (!document.hidden && isVisible) {
        startLoop();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    startLoop();

    // 10. ResizeObserver
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const cw = entry.contentRect.width;
        const ch = entry.contentRect.height;
        if (cw > 0 && ch > 0) {
          width = cw;
          viewportH = ch;
          const aspect = cw / ch;
          camera.aspect = aspect;
          camera.position.z = getCameraZ(aspect);
          camera.updateProjectionMatrix();
          renderer.setSize(cw, ch);
        }
      }
    });
    ro.observe(canvas);

    return () => {
      cancelAnimationFrame(rafId);
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      ro.disconnect();
      setGlobalCursor("");
      window.removeEventListener("pointerdown", onWindowPointerDown);
      window.removeEventListener("pointermove", onWindowPointerMove);
      window.removeEventListener("pointerup", onWindowPointerUp);
      window.removeEventListener("pointercancel", onWindowPointerUp);
      window.removeEventListener("touchmove", onTouchMoveGuard);

      frontTexture.dispose();
      backTexture.dispose();
      strapTexture.dispose();
      fogCloudTex.dispose();
      fogCloudGeom.dispose();
      fogCloudMat.dispose();
      coreGeom.dispose();
      faceGeom.dispose();
      slotRimGeom.dispose();
      mainRingGeom.dispose();
      topLoopGeom.dispose();
      clampGeom.dispose();
      strapGeom.dispose();
      coreMaterial.dispose();
      frontMaterial.dispose();
      backMaterial.dispose();
      slotRimMaterial.dispose();
      clampSteelMaterial.dispose();
      ringSteelMaterial.dispose();
      metalMaterial.dispose();
      slateMetalMaterial.dispose();
      strapMaterial.dispose();
      envRT.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, [readyToInit]);

  return (
    <Box
      ref={containerRef}
      sx={{
        position: "relative",
        width: "100%",
        height,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        userSelect: "none",
        overflow: "visible",
      }}
    >
      {/* Full-viewport-width & oversized-height transparent canvas (pointer-events: none so text/page clicks never block!) */}
      <Box
        component="canvas"
        ref={canvasRef}
        sx={{
          position: "absolute",
          left: "50%",
          top: "50%",
          transform: "translate(-50%, -50%)",
          width: "100vw",
          height: { xs: "820px", sm: "980px", md: "1100px" },
          pointerEvents: "none",
          display: "block",
          zIndex: 10,
        }}
      />
    </Box>
  );
}
