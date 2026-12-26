"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import {
  createAoGradientTexture,
  createBookCoverTexture,
  createBookSpineTexture,
  createOakTexture,
  createPageBlockTexture,
} from "@/lib/bookshelf-textures";
import { createPixarLamp, type PixarLampRig } from "@/lib/pixar-lamp";
import { MEDAL_META, resolveMedal } from "@/lib/quiz";
import type { BookshelfGroup, BookshelfItem } from "./Bookshelf";

export interface BookshelfStageRow {
  groups: BookshelfGroup[];
}

interface Bookshelf3DProps {
  ariaLabel: string;
  rows: BookshelfStageRow[];
  selectedId: string | null;
  onSelect: (book: BookshelfItem, themeLabel: string) => void;
  /** Optional Info Card rendered inside the relative 3D stage container (Priority Delta B). */
  infoCard?: React.ReactNode;
}

interface BookRuntime {
  book: BookshelfItem;
  themeLabel: string;
  group: THREE.Group;
  restY: number;
  restZ: number;
  restRotZ: number;
  curY: number;
  curZ: number;
  curRotY: number;
}

interface PlateAnchor {
  id: string;
  rowIdx: number;
  slug: string;
  label: string;
  count: number;
  worldPos: THREE.Vector3;
}

interface ProjectedPlate {
  id: string;
  slug: string;
  label: string;
  count: number;
  x: number;
  y: number;
  scale: number;
}

interface CursorTooltip {
  book: BookshelfItem;
  themeLabel: string;
  x: number;
  y: number;
}

const FOV = 32;
const DEPTH = 1.05;
const BOARD_THICKNESS = 0.095;
const SIDE_THICKNESS = 0.11;
const ROW_HEIGHT = 1.38;
const BOOK_DEPTH = 0.78;

const STATUS_LABEL = {
  unread: "To read",
  reading: "Reading now",
  done: "Read",
} as const;

function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/** Builds a 3D brass L-shaped / arched bookend placed between theme groups (Priority Delta C). */
function createBrassBookend(brassMat: THREE.MeshStandardMaterial): THREE.Group {
  const g = new THREE.Group();
  // Vertical brass plate
  const upright = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.56, 0.46), brassMat);
  upright.position.set(0, 0.28, 0.04);
  upright.castShadow = true;
  upright.receiveShadow = true;
  g.add(upright);

  // Decorative brass arch finial
  const arch = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.032, 20, 1, false, 0, Math.PI), brassMat);
  arch.rotation.z = Math.PI / 2;
  arch.rotation.y = Math.PI / 2;
  arch.position.set(0, 0.56, 0.04);
  g.add(arch);

  // Base foot
  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.022, 0.46), brassMat);
  foot.position.set(0.055, 0.011, 0.04);
  g.add(foot);
  return g;
}

/** Builds a 3D lathe-turned ceramic vase with botanical stems. */
function createCeramicVase(colorHex: string): THREE.Group {
  const g = new THREE.Group();
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.09, 0.0),
    new THREE.Vector2(0.135, 0.11),
    new THREE.Vector2(0.14, 0.25),
    new THREE.Vector2(0.085, 0.37),
    new THREE.Vector2(0.055, 0.45),
    new THREE.Vector2(0.068, 0.5),
  ];
  const body = new THREE.Mesh(
    new THREE.LatheGeometry(pts, 24),
    new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.42, metalness: 0.05 }),
  );
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const stemMat = new THREE.MeshStandardMaterial({ color: "#687a52", roughness: 0.7 });
  const leafMat = new THREE.MeshStandardMaterial({ color: "#8ea375", roughness: 0.6 });

  const stemSpecs = [
    { rx: 0.08, rz: 0.14, h: 0.56 },
    { rx: -0.06, rz: -0.18, h: 0.48 },
    { rx: 0.12, rz: -0.05, h: 0.42 },
  ];
  stemSpecs.forEach((sp, i) => {
    const stemGroup = new THREE.Group();
    stemGroup.position.set(0, 0.45, 0);
    stemGroup.rotation.set(sp.rx, i * 1.1, sp.rz);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.009, sp.h, 8), stemMat);
    stem.position.y = sp.h / 2;
    stemGroup.add(stem);

    for (let l = 1; l <= 3; l++) {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), leafMat);
      leaf.scale.set(0.45, 1.35, 0.2);
      leaf.position.set(l % 2 === 0 ? 0.032 : -0.032, (sp.h * l) / 3.4, 0);
      leaf.rotation.z = l % 2 === 0 ? -0.55 : 0.55;
      stemGroup.add(leaf);
    }
    g.add(stemGroup);
  });

  return g;
}

const VASE_HEX: Record<"terracotta" | "ochre" | "slate", string> = {
  terracotta: "#d45e3d",
  ochre: "#dfb24c",
  slate: "#486882",
};

type WarmthPreset = "warm" | "neutral" | "cool";

const WARMTH_COLORS: Record<WarmthPreset, { lamp: number; bulb: number; sun: number }> = {
  warm: { lamp: 0xffd79e, bulb: 0xffcf88, sun: 0xffe4be },
  neutral: { lamp: 0xfff1dc, bulb: 0xffecd0, sun: 0xfff4e4 },
  cool: { lamp: 0xe3eeff, bulb: 0xdceaff, sun: 0xedf4ff },
};
type EarnedMedal = Exclude<ReturnType<typeof resolveMedal>, null>;

function createStarShape(outerR: number, innerR: number, points = 5): THREE.Shape {
  const shape = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

/**
 * Builds a 3D metallic medallion that sits proud of the book cover (+Z = outward face).
 * Sized to pop visibly like a glued-on seal while clearing GAP_BOOK (0.024).
 */
function createGluedMedalMesh(
  medal: EarnedMedal,
  track: <T extends { dispose: () => void }>(obj: T) => T,
  radius = 0.11,
  maxDepth = 0.018,
): THREE.Group {
  const group = new THREE.Group();
  const meta = MEDAL_META[medal];
  const coinThickness = maxDepth * 0.62;

  const faceMat = track(
    new THREE.MeshStandardMaterial({
      color: meta.fill,
      emissive: meta.rim,
      emissiveIntensity: 0.14,
      metalness: 0.84,
      roughness: 0.24,
    }),
  );

  const rimMat = track(
    new THREE.MeshStandardMaterial({
      color: meta.rim,
      emissive: meta.rim,
      emissiveIntensity: 0.1,
      metalness: 0.88,
      roughness: 0.2,
    }),
  );

  // 1. Soft contact shadow directly on the book cover to sell the "glued-on" lift
  const shadowMesh = new THREE.Mesh(
    track(new THREE.CircleGeometry(radius * 1.16, 28)),
    track(
      new THREE.MeshBasicMaterial({
        color: 0x000000,
        transparent: true,
        opacity: 0.36,
        depthWrite: false,
      }),
    ),
  );
  shadowMesh.position.set(0.004, -0.006, 0.001);
  group.add(shadowMesh);

  // 2. Beveled metallic coin base (slightly flared at the back where it meets the cover)
  const coinGeo = track(new THREE.CylinderGeometry(radius, radius * 1.05, coinThickness, 32));
  coinGeo.rotateX(Math.PI / 2);
  const coin = new THREE.Mesh(coinGeo, faceMat);
  coin.position.z = coinThickness / 2 + 0.001;
  coin.castShadow = true;
  coin.receiveShadow = true;
  group.add(coin);

  // 3. Raised outer bezel rim
  const rim = new THREE.Mesh(
    track(new THREE.TorusGeometry(radius * 0.88, maxDepth * 0.2, 10, 32)),
    rimMat,
  );
  rim.position.z = coinThickness + 0.001;
  rim.castShadow = true;
  group.add(rim);

  // 4. Embossed 3D star relief rising from the center
  const starGeo = track(
    new THREE.ExtrudeGeometry(createStarShape(radius * 0.56, radius * 0.25), {
      depth: maxDepth * 0.28,
      bevelEnabled: true,
      bevelThickness: maxDepth * 0.08,
      bevelSize: radius * 0.025,
      bevelSegments: 2,
    }),
  );
  const star = new THREE.Mesh(starGeo, rimMat);
  star.position.z = coinThickness + 0.001;
  star.castShadow = true;
  group.add(star);

  return group;
}
export function Bookshelf3D({ ariaLabel, rows, selectedId, onSelect, infoCard }: Bookshelf3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const selectedIdRef = useRef<string | null>(selectedId);
  const onSelectRef = useRef(onSelect);

  const [plates, setPlates] = useState<ProjectedPlate[]>([]);
  const [tooltip, setTooltip] = useState<CursorTooltip | null>(null);

  // Manual light control system (left Pixar lamp, dimmer 0-100, colour warmth)
  const [lightCtrl, setLightCtrl] = useState<{
    lampOn: boolean;
    brightness: number;
    warmth: WarmthPreset;
  }>({
    lampOn: true,
    brightness: 55,
    warmth: "warm",
  });

  const lightCtrlRef = useRef(lightCtrl);

  const lightRigRef = useRef<{
    renderer: THREE.WebGLRenderer;
    hemi: THREE.HemisphereLight;
    sun: THREE.DirectionalLight;
    fill: THREE.DirectionalLight;
    frontFill: THREE.DirectionalLight;
    lamp: PixarLampRig;
  } | null>(null);

  useEffect(() => {
    lightCtrlRef.current = lightCtrl;
    const rig = lightRigRef.current;
    if (!rig) return;
    const b = lightCtrl.brightness / 100; // 0..1
    const palette = WARMTH_COLORS[lightCtrl.warmth];

    rig.renderer.toneMappingExposure = 0.62 + b * 0.56; // 0.62 .. 1.18
    rig.hemi.intensity = 0.16 + b * 0.36;
    rig.sun.intensity = 0.45 + b * 1.15;
    rig.sun.color.setHex(palette.sun);
    rig.fill.intensity = 0.1 + b * 0.24;
    rig.frontFill.intensity = 0.06 + b * 0.22;

    const lampPower = 2.2 + b * 6.0;
    rig.lamp.spotLight.intensity = lightCtrl.lampOn ? lampPower : 0;
    rig.lamp.spotLight.color.setHex(palette.lamp);
    rig.lamp.bulbMat.emissive.setHex(palette.bulb);
    rig.lamp.bulbMat.emissiveIntensity = lightCtrl.lampOn ? 0.9 + b * 2.0 : 0.04;
  }, [lightCtrl]);

  useEffect(() => {
    selectedIdRef.current = selectedId;
  }, [selectedId]);

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  // Flat list for keyboard / screen-reader / E2E accessibility parity
  const accessibleBooks = rows.flatMap((r) =>
    r.groups.flatMap((g) => g.books.map((book) => ({ book, themeLabel: g.label }))),
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const disposables: { dispose: () => void }[] = [];
    const track = <T extends { dispose: () => void }>(obj: T): T => {
      disposables.push(obj);
      return obj;
    };

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.8;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    container.appendChild(renderer.domElement);

    // Quiet, moody private-library lighting (no bright studio RoomEnvironment)
    const hemi = new THREE.HemisphereLight(0xefe6d8, 0x1a130e, 0.3);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xffe9cc, 0.95);
    sun.position.set(-4, 9, 6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    scene.add(sun);

    const fillLight = new THREE.DirectionalLight(0xd5deeb, 0.18);
    fillLight.position.set(6, 2, 6);
    scene.add(fillLight);

    const frontFill = new THREE.DirectionalLight(0xfff0dc, 0.12);
    frontFill.position.set(0, 2, 9);
    frontFill.castShadow = false;
    scene.add(frontFill);

    // Procedural oak textures: shelf/sides #4a3a30, vertical back panel #2c231e (Priority Delta C)
    const oak = createOakTexture("#4a3a30", false);
    track(oak.map);
    track(oak.bumpMap);

    const backWood = createOakTexture("#2c231e", true);
    track(backWood.map);
    track(backWood.bumpMap);

    const oakMat = track(
      new THREE.MeshStandardMaterial({
        map: oak.map,
        bumpMap: oak.bumpMap,
        bumpScale: 0.016,
        roughness: 0.78,
        metalness: 0.04,
      }),
    );

    const backMat = track(
      new THREE.MeshStandardMaterial({
        map: backWood.map,
        bumpMap: backWood.bumpMap,
        bumpScale: 0.014,
        roughness: 0.88,
        metalness: 0.02,
      }),
    );

    const brassMat = track(
      new THREE.MeshStandardMaterial({
        color: "#b8903e",
        metalness: 0.72,
        roughness: 0.34,
      }),
    );

    const pageTex = track(createPageBlockTexture());
    const pageMat = track(
      new THREE.MeshStandardMaterial({
        map: pageTex,
        roughness: 0.9,
        metalness: 0.0,
      }),
    );

    // Deep fake-AO corner shadows
    const aoTopTex = track(createAoGradientTexture("top-down", 0.68));
    const aoBottomTex = track(createAoGradientTexture("bottom-up", 0.48));
    const aoLeftTex = track(createAoGradientTexture("left-right", 0.6));
    const aoRightTex = track(createAoGradientTexture("right-left", 0.6));

    const makeAoMat = (tex: THREE.CanvasTexture) =>
      track(
        new THREE.MeshBasicMaterial({
          map: tex,
          transparent: true,
          opacity: 0.92,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      );
    const aoTopMat = makeAoMat(aoTopTex);
    const aoBottomMat = makeAoMat(aoBottomTex);
    const aoLeftMat = makeAoMat(aoLeftTex);
    const aoRightMat = makeAoMat(aoRightTex);

    // Measure row widths to size the bookcase cleanly around all volumes
    const computeBookDims = (book: BookshelfItem) => {
      const h = hashString(book.id);
      if (book.orientation === "horizontal") {
        return { w: 0.78, h: 0.16, d: BOOK_DEPTH };
      }
      const bw = 0.22 + (h % 5) * 0.018;
      const bh = 0.84 + ((h >> 4) % 7) * 0.042;
      return { w: bw, h: bh, d: BOOK_DEPTH };
    };

    const GAP_BOOK = 0.024;
    const GAP_GROUP = 0.18;
    const VASE_SPAN = 0.34;
    const BOOKEND_SPAN = 0.18;
    const PAD_X = 0.26;

    const rowWidths = rows.map((row) => {
      let total = PAD_X * 2;
      row.groups.forEach((group, gi) => {
        const upright = group.books.filter((b) => b.orientation !== "horizontal");
        const stacked = group.books.filter((b) => b.orientation === "horizontal");
        upright.forEach((b, bi) => {
          total += computeBookDims(b).w + (bi > 0 ? GAP_BOOK : 0);
        });
        if (stacked.length > 0) {
          total += (upright.length > 0 ? 0.09 : 0) + 0.78;
        }
        if (gi < row.groups.length - 1) {
          total += GAP_GROUP + BOOKEND_SPAN + (group.vaseColor ? VASE_SPAN : 0);
        }
      });
      return total;
    });

    const innerWidth = Math.max(4.4, ...rowWidths);
    const caseWidth = innerWidth + SIDE_THICKNESS * 2;
    const numRows = Math.max(1, rows.length);
    const caseHeight = numRows * ROW_HEIGHT + (numRows + 1) * BOARD_THICKNESS;
    const cy = caseHeight / 2;

    const bookcase = new THREE.Group();
    scene.add(bookcase);

    // Back panel (#2c231e vertical oak grain)
    const backMesh = new THREE.Mesh(
      track(new THREE.BoxGeometry(caseWidth - 0.02, caseHeight - 0.02, 0.05)),
      backMat,
    );
    backMesh.position.set(0, cy, -DEPTH / 2 + 0.025);
    backMesh.receiveShadow = true;
    bookcase.add(backMesh);

    // Left & right side panels (#4a3a30 oak grain)
    const sideGeo = track(new THREE.BoxGeometry(SIDE_THICKNESS, caseHeight, DEPTH));
    const leftSide = new THREE.Mesh(sideGeo, oakMat);
    leftSide.position.set(-innerWidth / 2 - SIDE_THICKNESS / 2, cy, 0);
    leftSide.castShadow = true;
    leftSide.receiveShadow = true;
    bookcase.add(leftSide);

    const rightSide = new THREE.Mesh(sideGeo, oakMat);
    rightSide.position.set(innerWidth / 2 + SIDE_THICKNESS / 2, cy, 0);
    rightSide.castShadow = true;
    rightSide.receiveShadow = true;
    bookcase.add(rightSide);

    // Horizontal shelf boards (bottom, dividers, top crown)
    const boardGeo = track(new THREE.BoxGeometry(innerWidth, BOARD_THICKNESS, DEPTH));
    for (let r = 0; r <= numRows; r++) {
      const y = BOARD_THICKNESS / 2 + r * (ROW_HEIGHT + BOARD_THICKNESS);
      const board = new THREE.Mesh(boardGeo, oakMat);
      board.position.set(0, y, 0);
      board.castShadow = true;
      board.receiveShadow = true;
      bookcase.add(board);
    }

    // Build rows (top row is rows[0], bottom row is rows[numRows - 1])
    const bookRuntimes: BookRuntime[] = [];
    const pickables: THREE.Object3D[] = [];
    const plateAnchors: PlateAnchor[] = [];

    rows.forEach((row, rowIdx) => {
      const shelfLevelFromBottom = numRows - 1 - rowIdx;
      const floorY = BOARD_THICKNESS + shelfLevelFromBottom * (ROW_HEIGHT + BOARD_THICKNESS);
      const ceilingY = floorY + ROW_HEIGHT;
      const cubbyCenterY = floorY + ROW_HEIGHT / 2;

      // Fake-AO gradient planes inside this cubby (Priority Delta C)
      const aoBackZ = -DEPTH / 2 + 0.056;
      const aoCeil = new THREE.Mesh(track(new THREE.PlaneGeometry(innerWidth - 0.02, 0.36)), aoTopMat);
      aoCeil.position.set(0, ceilingY - 0.18, aoBackZ);
      bookcase.add(aoCeil);

      const aoBase = new THREE.Mesh(track(new THREE.PlaneGeometry(innerWidth - 0.02, 0.24)), aoBottomMat);
      aoBase.position.set(0, floorY + 0.12, aoBackZ);
      bookcase.add(aoBase);

      const aoLeft = new THREE.Mesh(track(new THREE.PlaneGeometry(0.28, ROW_HEIGHT)), aoLeftMat);
      aoLeft.position.set(-innerWidth / 2 + 0.14, cubbyCenterY, aoBackZ + 0.002);
      bookcase.add(aoLeft);

      const aoRight = new THREE.Mesh(track(new THREE.PlaneGeometry(0.28, ROW_HEIGHT)), aoRightMat);
      aoRight.position.set(innerWidth / 2 - 0.14, cubbyCenterY, aoBackZ + 0.002);
      bookcase.add(aoRight);

      // Floor AO contact shadow along the shelf plank
      const aoFloor = new THREE.Mesh(track(new THREE.PlaneGeometry(innerWidth - 0.04, DEPTH * 0.85)), aoTopMat);
      aoFloor.rotation.x = -Math.PI / 2;
      aoFloor.position.set(0, floorY + 0.003, -0.04);
      bookcase.add(aoFloor);

      // Lay out theme groups centred horizontally on the shelf
      const usedWidth = rowWidths[rowIdx];
      let cursorX = -usedWidth / 2 + PAD_X;

      row.groups.forEach((group, gi) => {
        const groupStartX = cursorX;
        const upright = group.books.filter((b) => b.orientation !== "horizontal");
        const stacked = group.books.filter((b) => b.orientation === "horizontal");

        upright.forEach((book, bi) => {
          const { w, h, d } = computeBookDims(book);
          const hash = hashString(book.id);
          // Priority Delta D: small deterministic resting jitter (z up to ~0.08 back, rot.z within ±0.006)
          const restZ = -((hash % 100) / 100) * 0.08;
          const restRotZ = (((hash >> 7) % 100) / 100 - 0.5) * 0.012; // ±0.006 rad
          const restY = floorY + h / 2;

          const spineTex = track(createBookSpineTexture(book));
          const coverTex = track(createBookCoverTexture(book));
          const spineMat = track(
            new THREE.MeshStandardMaterial({ map: spineTex, roughness: 0.62, metalness: 0.04, envMapIntensity: 0.2 }),
          );
          const coverMat = track(
            new THREE.MeshStandardMaterial({ map: coverTex, roughness: 0.68, metalness: 0.03 }),
          );
          const backCoverMat = track(
            new THREE.MeshStandardMaterial({ color: book.cover.color, roughness: 0.72, metalness: 0.03 }),
          );

          // Box materials order: [+x right cover, -x left cover, +y top pages, -y bottom pages, +z spine, -z fore-edge pages]
          const mesh = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), [
            coverMat,
            backCoverMat,
            pageMat,
            pageMat,
            spineMat,
            pageMat,
          ]);
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          mesh.userData = { bookId: book.id };

          const bGroup = new THREE.Group();
          bGroup.add(mesh);

          // Glue 3D Gold / Silver / Bronze medal onto the +X front cover
          const earnedMedal =
            !book.locked && book.status === "done"
              ? resolveMedal(book.medal, book.quizScore)
              : null;
          if (earnedMedal) {
            const medalMesh = createGluedMedalMesh(earnedMedal, track, Math.min(0.115, h * 0.13), 0.018);
            medalMesh.rotation.y = Math.PI / 2; // Face outward along +X cover
            medalMesh.position.set(
              w / 2 + 0.001, // Flush with +X cover surface
              h * 0.24,      // Upper section of the cover
              d * 0.12,      // Slightly toward the spine edge so it's visible as soon as the book pulls out
            );
            bGroup.add(medalMesh);
          }

          const xCenter = cursorX + w / 2;
          bGroup.position.set(xCenter, restY, restZ);
          bGroup.rotation.z = restRotZ;
          bookcase.add(bGroup);

          pickables.push(mesh);
          bookRuntimes.push({
            book,
            themeLabel: group.label,
            group: bGroup,
            restY,
            restZ,
            restRotZ,
            curY: restY,
            curZ: restZ,
            curRotY: 0,
          });

          cursorX += w + (bi < upright.length - 1 ? GAP_BOOK : 0);
        });

        // Horizontally stacked volumes
        if (stacked.length > 0) {
          if (upright.length > 0) cursorX += 0.09;
          const stackW = 0.78;
          const stackH = 0.155;
          let stackY = floorY;

          stacked.forEach((book, si) => {
            const hash = hashString(book.id);
            const restZ = -((hash % 80) / 100) * 0.07;
            const restRotZ = (((hash >> 5) % 100) / 100 - 0.5) * 0.008;
            const restY = stackY + stackH / 2;

            const spineTex = track(createBookSpineTexture(book));
            const coverTex = track(createBookCoverTexture(book));
            // Rotate spine texture 90deg for horizontal laying spine
            spineTex.center.set(0.5, 0.5);
            spineTex.rotation = -Math.PI / 2;

            const spineMat = track(
              new THREE.MeshStandardMaterial({ map: spineTex, roughness: 0.65, metalness: 0.04 }),
            );
            const coverMat = track(
              new THREE.MeshStandardMaterial({ map: coverTex, roughness: 0.7, metalness: 0.03 }),
            );

            const mesh = new THREE.Mesh(track(new THREE.BoxGeometry(stackW, stackH, BOOK_DEPTH)), [
              pageMat,
              pageMat,
              coverMat,
              coverMat,
              spineMat,
              pageMat,
            ]);
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            mesh.userData = { bookId: book.id };

            const bGroup = new THREE.Group();
            bGroup.add(mesh);
            const earnedMedal =
  !book.locked && book.status === "done"
    ? resolveMedal(book.medal, book.quizScore)
    : null;
if (earnedMedal) {
  const isTopOfStack = si === stacked.length - 1;
  const medalMesh = createGluedMedalMesh(
    earnedMedal,
    track,
    0.11,
    isTopOfStack ? 0.018 : 0.006,
  );
  medalMesh.rotation.x = -Math.PI / 2;
  medalMesh.position.set(stackW * 0.22, stackH / 2 + 0.001, BOOK_DEPTH * 0.12);
  bGroup.add(medalMesh);
}
            bGroup.position.set(cursorX + stackW / 2, restY, restZ);
            bGroup.rotation.z = restRotZ;
            bookcase.add(bGroup);

            pickables.push(mesh);
            bookRuntimes.push({
              book,
              themeLabel: group.label,
              group: bGroup,
              restY,
              restZ,
              restRotZ,
              curY: restY,
              curZ: restZ,
              curRotY: 0,
            });

            stackY += stackH + 0.008;
          });

          cursorX += stackW;
        }

        const groupEndX = cursorX;
        const groupCenterX = (groupStartX + groupEndX) / 2;

        // Shelf plate anchor on the front edge of this shelf plank (Priority Delta E)
        plateAnchors.push({
          id: `${rowIdx}-${group.slug || group.label}`,
          rowIdx,
          slug: group.slug,
          label: group.label,
          count: group.liveCount ?? group.books.filter((b) => !b.locked).length,
          worldPos: new THREE.Vector3(groupCenterX, floorY - BOARD_THICKNESS / 2, DEPTH / 2 + 0.015),
        });

        // Priority Delta C: Brass bookend + optional ceramic vase between theme groups
        if (gi < row.groups.length - 1) {
          cursorX += 0.06;
          const bookend = createBrassBookend(brassMat);
          bookend.position.set(cursorX + 0.04, floorY, 0.02);
          bookcase.add(bookend);
          cursorX += BOOKEND_SPAN;

          if (group.vaseColor) {
            const vase = createCeramicVase(VASE_HEX[group.vaseColor]);
            vase.position.set(cursorX + VASE_SPAN / 2 - 0.02, floorY, 0.04);
            bookcase.add(vase);
            cursorX += VASE_SPAN;
          }
          cursorX += GAP_GROUP - 0.06;
        }
      });
    });

    // Shift bookcase right so the left Pixar lamp sits cleanly beside & forward of it with zero overlap
    const shelfOffsetX = 0.52;
    bookcase.position.x = shelfOffsetX;

    // Shift shelf plate world anchors to match the bookcase's X offset
    for (const anchor of plateAnchors) {
      anchor.worldPos.x += shelfOffsetX;
    }

    // Mount single vermilion Pixar lamp to the left and forward of the bookcase
    const leftLamp = createPixarLamp(-1, track);
    leftLamp.group.position.set(shelfOffsetX - caseWidth / 2 - 1.05, 0, 0.48);
    leftLamp.target.position.set(caseWidth * 0.45, cy, -0.35);
    scene.add(leftLamp.group);

    const lampPickables: THREE.Object3D[] = [...leftLamp.pickMeshes];

    lightRigRef.current = {
      renderer,
      hemi,
      sun,
      fill: fillLight,
      frontFill,
      lamp: leftLamp,
    };

    // Apply initial light control state immediately
    {
      const init = lightCtrlRef.current;
      const b = init.brightness / 100;
      const palette = WARMTH_COLORS[init.warmth];
      renderer.toneMappingExposure = 0.62 + b * 0.56;
      hemi.intensity = 0.16 + b * 0.36;
      sun.intensity = 0.45 + b * 1.15;
      sun.color.setHex(palette.sun);
      fillLight.intensity = 0.1 + b * 0.24;
      frontFill.intensity = 0.06 + b * 0.22;
      const lampPower = 2.2 + b * 6.0;
      leftLamp.spotLight.intensity = init.lampOn ? lampPower : 0;
      leftLamp.spotLight.color.setHex(palette.lamp);
      leftLamp.bulbMat.emissive.setHex(palette.bulb);
      leftLamp.bulbMat.emissiveIntensity = init.lampOn ? 0.9 + b * 2.0 : 0.04;
    }

    // Priority Delta A: OrbitControls & exact fit() camera framing (bookcase + left lamp, zero overlap)
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableZoom = false; // Custom cursor-directed wheel zoom below
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.minAzimuthAngle = -0.55;
    controls.maxAzimuthAngle = 0.55;
    controls.minPolarAngle = Math.PI / 2 - 0.4;
    controls.maxPolarAngle = Math.PI / 2 + 0.3;

    const homeTarget = new THREE.Vector3(0, cy, 0);
    let homeDist = 8;
    const totalWidthWithLamp = caseWidth + 1.55;

    const fit = () => {
      const rect = container.getBoundingClientRect();
      const width = Math.max(1, rect.width);
      const height = Math.max(1, rect.height);
      const aspect = width / height;

      renderer.setSize(width, height, false);
      camera.aspect = aspect;
      camera.updateProjectionMatrix();

      // Priority Delta A exact framing math (H, W incl. 0.14 / 0.36 margins, mins H 3.2, W 4.4)
      const H = Math.max(3.2, caseHeight + 0.14 * 2);
      const W = Math.max(4.4, totalWidthWithLamp + 0.36 * 2);
      const t = Math.tan((FOV * Math.PI) / 360);
      const d = Math.max(H / 2 / t, W / 2 / (t * aspect)) * 1.02 + DEPTH / 2;

      homeDist = d;
      camera.position.set(0, cy + 0.1, d);
      controls.target.set(0, cy, 0);
      controls.minDistance = Math.min(2.2, d * 0.3);
      controls.maxDistance = d * 1.001;
      controls.update();
    };

    fit();

    const ro = new ResizeObserver(() => fit());
    ro.observe(container);

    // Raycasting, hover tracking, click selection (books + lamp), and cursor-directed wheel zoom
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2(-99, -99);
    const zoomPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -(DEPTH / 2) * 0.8);
    let hoveredBookId: string | null = null;
    let pointerDownPos: { x: number; y: number } | null = null;

    const runtimeById = new Map(bookRuntimes.map((r) => [r.book.id, r]));

    const updatePointerNdc = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const pickBook = (): BookRuntime | null => {
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(pickables, false);
      if (hits.length === 0) return null;
      const id = hits[0].object.userData?.bookId as string | undefined;
      return id ? (runtimeById.get(id) ?? null) : null;
    };

    const isLampHit = (): boolean => {
      raycaster.setFromCamera(pointerNdc, camera);
      return raycaster.intersectObjects(lampPickables, false).length > 0;
    };

    const onPointerMove = (e: PointerEvent) => {
      updatePointerNdc(e.clientX, e.clientY);
      const hit = pickBook();
      if (hit) {
        hoveredBookId = hit.book.id;
        renderer.domElement.style.cursor = "pointer";
        setTooltip({
          book: hit.book,
          themeLabel: hit.themeLabel,
          x: e.clientX,
          y: e.clientY,
        });
      } else {
        hoveredBookId = null;
        setTooltip(null);
        renderer.domElement.style.cursor = isLampHit() ? "pointer" : "grab";
      }
    };

    const onPointerLeave = () => {
      hoveredBookId = null;
      setTooltip(null);
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!pointerDownPos) return;
      const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      pointerDownPos = null;
      if (moved > 6) return; // User orbited the camera

      updatePointerNdc(e.clientX, e.clientY);
      const hit = pickBook();
      if (hit) {
        setTooltip(null);
        onSelectRef.current(hit.book, hit.themeLabel);
        return;
      }
      if (isLampHit()) {
        setLightCtrl((prev) => ({ ...prev, lampOn: !prev.lampOn }));
      }
    };

    // Priority Delta A: Wheel zoom-in toward cursor on z = DEPTH/2*0.8; zoom-out drifts to home view
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      updatePointerNdc(e.clientX, e.clientY);

      const dir = new THREE.Vector3().subVectors(camera.position, controls.target);
      const dist = dir.length();
      const zoomingIn = e.deltaY < 0;

      if (zoomingIn) {
        const nextDist = Math.max(controls.minDistance, dist * 0.88);
        raycaster.setFromCamera(pointerNdc, camera);
        const hitPt = new THREE.Vector3();
        if (raycaster.ray.intersectPlane(zoomPlane, hitPt)) {
          // Clamp focus point within the bookcase bounds
          hitPt.x = THREE.MathUtils.clamp(hitPt.x, -caseWidth * 0.45, caseWidth * 0.45);
          hitPt.y = THREE.MathUtils.clamp(hitPt.y, 0.2, caseHeight - 0.2);
          controls.target.lerp(hitPt, 0.22);
        }
        dir.normalize().multiplyScalar(nextDist);
        camera.position.copy(controls.target).add(dir);
      } else {
        const nextDist = Math.min(controls.maxDistance, dist * 1.14);
        const homeRatio = Math.min(1, (nextDist - controls.minDistance) / Math.max(0.1, homeDist - controls.minDistance));
        controls.target.lerp(homeTarget, 0.24 + homeRatio * 0.25);
        dir.normalize().multiplyScalar(nextDist);
        camera.position.copy(controls.target).add(dir);
      }
      controls.update();
    };

    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerleave", onPointerLeave);
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointerup", onPointerUp);
    renderer.domElement.addEventListener("wheel", onWheel, { passive: false });

    // Reduced motion check (Priority Delta D: snap if prefers-reduced-motion)
    const reducedMotionMql = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reducedMotion = reducedMotionMql.matches;
    const onMotionChange = (ev: MediaQueryListEvent) => {
      reducedMotion = ev.matches;
    };
    reducedMotionMql.addEventListener("change", onMotionChange);

    // Shelf plate projection with neighbour collision avoidance (Priority Delta E)
    let lastPlateSignature = "";
    const projVec = new THREE.Vector3();

    const updateShelfPlates = () => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const scale = Math.max(0.75, Math.min(1.15, rect.height / 760));
      const byRow = new Map<number, (ProjectedPlate & { estWidth: number })[]>();

      for (const anchor of plateAnchors) {
        projVec.copy(anchor.worldPos).project(camera);
        const x = (projVec.x * 0.5 + 0.5) * rect.width;
        const y = (-projVec.y * 0.5 + 0.5) * rect.height;
        const estWidth = (anchor.label.length * 8.5 + 48) * scale;
        const list = byRow.get(anchor.rowIdx) ?? [];
        list.push({
          id: anchor.id,
          slug: anchor.slug,
          label: anchor.label,
          count: anchor.count,
          x,
          y,
          scale,
          estWidth,
        });
        byRow.set(anchor.rowIdx, list);
      }

      // Resolve horizontal collisions between neighbouring plates on each shelf row
      const resolved: ProjectedPlate[] = [];
      for (const list of byRow.values()) {
        list.sort((a, b) => a.x - b.x);
        for (let i = 1; i < list.length; i++) {
          const prev = list[i - 1];
          const curr = list[i];
          const minSep = (prev.estWidth + curr.estWidth) / 2 + 10;
          if (curr.x - prev.x < minSep) {
            const overlap = minSep - (curr.x - prev.x);
            prev.x -= overlap / 2;
            curr.x += overlap / 2;
          }
        }
        for (const p of list) {
          const clampedX = Math.max(p.estWidth / 2 + 8, Math.min(rect.width - p.estWidth / 2 - 8, p.x));
          resolved.push({
            id: p.id,
            slug: p.slug,
            label: p.label,
            count: p.count,
            x: Math.round(clampedX * 10) / 10,
            y: Math.round(p.y * 10) / 10,
            scale: Math.round(p.scale * 100) / 100,
          });
        }
      }

      const sig = resolved.map((p) => `${p.id}:${Math.round(p.x)}:${Math.round(p.y)}:${p.scale}`).join("|");
      if (sig !== lastPlateSignature) {
        lastPlateSignature = sig;
        setPlates(resolved);
      }
    };

    // Main animation loop (Priority Delta D: k = min(1, dt * 8))
    let rafId = 0;
    let lastTime = performance.now();

    const animate = (now: number) => {
      rafId = window.requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const k = reducedMotion ? 1 : Math.min(1, dt * 8);
      const selId = selectedIdRef.current;

      for (const rt of bookRuntimes) {
        const isSel = selId === rt.book.id;
        const isHov = hoveredBookId === rt.book.id;

        const targetZ = isSel ? rt.restZ + 0.55 : isHov ? rt.restZ + 0.16 : rt.restZ;
        const targetY = isSel ? rt.restY + 0.08 : rt.restY;
        const targetRotY = isSel ? -0.35 : 0;

        rt.curZ += (targetZ - rt.curZ) * k;
        rt.curY += (targetY - rt.curY) * k;
        rt.curRotY += (targetRotY - rt.curRotY) * k;

        rt.group.position.z = rt.curZ;
        rt.group.position.y = rt.curY;
        rt.group.rotation.y = rt.curRotY;
      }

      controls.update();
      renderer.render(scene, camera);
      updateShelfPlates();
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      reducedMotionMql.removeEventListener("change", onMotionChange);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerleave", onPointerLeave);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("wheel", onWheel);
      controls.dispose();
      for (const d of disposables) d.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [rows]);

  // Clamp cursor-following tooltip (Priority Delta D: offset 18px)
  const tooltipPos = tooltip
    ? {
        left: Math.min(
          typeof window !== "undefined" ? window.innerWidth - 316 : tooltip.x + 18,
          tooltip.x + 18,
        ),
        top: Math.min(
          typeof window !== "undefined" ? window.innerHeight - 150 : tooltip.y + 18,
          tooltip.y + 18,
        ),
      }
    : null;

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label={ariaLabel}
      className="relative w-full overflow-hidden rounded-xl border border-rule-strong"
      style={{
        height: "clamp(420px, calc(100dvh - 190px), 1100px)",
        background: "var(--stage-bg)",
      }}
    >
      {/* Accessible keyboard & screen-reader parity list synced with 3D scene */}
      <div className="sr-only" role="list" aria-label={`${ariaLabel} books`}>
        {accessibleBooks.map(({ book, themeLabel }) => (
          <div key={book.id} role="listitem">
            <button
              type="button"
              aria-pressed={selectedId === book.id}
              onClick={() => onSelect(book, themeLabel)}
            >
              {book.locked ? `TO BE UPDATED ${book.code} (Locked)` : `${book.shortTitle} (${book.code})`}
            </button>
          </div>
        ))}
      </div>

      {/* Priority Delta E: Projected Shelf Plates */}
      <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
        {plates.map((plate) => {
          const style: React.CSSProperties = {
            left: `${plate.x}px`,
            top: `${plate.y}px`,
            transform: `translate(-50%, -50%) scale(${plate.scale})`,
            backgroundColor: "#1e1e1c",
            color: "rgba(239, 238, 232, 0.72)",
            borderRadius: "999px",
            padding: "4px 12px",
            boxShadow: "0 2px 6px rgba(0, 0, 0, 0.35)",
          };
          const inner = (
            <>
              <span className="font-display text-[15px] leading-none">{plate.label}</span>
              <span className="font-sans text-[11px] leading-none opacity-60">{plate.count}</span>
            </>
          );
          return plate.slug ? (
            <Link
              key={plate.id}
              href={`/theme/${plate.slug}`}
              style={style}
              className="pointer-events-auto absolute inline-flex items-baseline gap-1.5 whitespace-nowrap transition-opacity hover:opacity-100"
            >
              {inner}
            </Link>
          ) : (
            <span
              key={plate.id}
              style={style}
              className="absolute inline-flex items-baseline gap-1.5 whitespace-nowrap"
            >
              {inner}
            </span>
          );
        })}
      </div>

      {/* Manual Light Control Dock (bottom-left of 3D stage) */}
      <div
        role="region"
        aria-label="Manual light controls"
        className="absolute bottom-3 left-3 z-20 flex flex-wrap items-center gap-2 rounded-full border border-white/12 bg-[#1a1816]/90 px-3.5 py-1.5 text-xs text-[#efeee8] shadow-lg backdrop-blur-sm"
      >
        <button
          type="button"
          aria-pressed={lightCtrl.lampOn}
          onClick={() => setLightCtrl((p) => ({ ...p, lampOn: !p.lampOn }))}
          className={[
            "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[11px] transition-colors",
            lightCtrl.lampOn ? "bg-[#d94626] text-white" : "bg-white/10 text-[#efeee8]/70 hover:bg-white/15",
          ].join(" ")}
        >
          <span aria-hidden="true">{lightCtrl.lampOn ? "●" : "○"}</span>
          <span>Lamp</span>
        </button>

        <label className="inline-flex items-center gap-2 px-1 font-mono text-[11px] text-[#efeee8]/85">
          <span>Light</span>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            aria-label="Shelf light brightness"
            value={lightCtrl.brightness}
            onChange={(e) => setLightCtrl((p) => ({ ...p, brightness: Number(e.target.value) }))}
            className="h-1.5 w-20 accent-[#d94626]"
          />
          <span className="w-8 text-right">{lightCtrl.brightness}%</span>
        </label>

        <div className="inline-flex items-center gap-1 border-l border-white/15 pl-2" role="group" aria-label="Light warmth">
          {(["warm", "neutral", "cool"] as const).map((w) => (
            <button
              key={w}
              type="button"
              aria-pressed={lightCtrl.warmth === w}
              onClick={() => setLightCtrl((p) => ({ ...p, warmth: w }))}
              className={[
                "rounded-full px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider transition-colors",
                lightCtrl.warmth === w
                  ? "bg-[#efeee8] text-[#1e1e1c]"
                  : "text-[#efeee8]/70 hover:text-[#efeee8]",
              ].join(" ")}
            >
              {w}
            </button>
          ))}
        </div>
      </div>

      {/* Priority Delta B: Info Card mounted inside the 3D stage container above canvas */}
      {infoCard}

      {/* Priority Delta D: Cursor-following hover tooltip (offset 18px) */}
      {tooltip && tooltipPos && !selectedId ? (
        (() => {
          const medal =
            !tooltip.book.locked && tooltip.book.status === "done"
              ? resolveMedal(tooltip.book.medal, tooltip.book.quizScore)
              : null;
          const medalStyle = medal ? MEDAL_META[medal] : null;
          return (
            <div
              role="tooltip"
              style={{
                left: `${tooltipPos.left}px`,
                top: `${tooltipPos.top}px`,
                backgroundColor: "#efeee8",
                color: "#1e1e1c",
                borderRadius: "12px",
                boxShadow: "0 12px 28px rgba(0, 0, 0, 0.28)",
              }}
              className="pointer-events-none fixed z-50 w-[290px] max-w-[calc(100vw-2rem)] p-4"
            >
              <span
                className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-sans text-xs font-medium"
                style={
                  medalStyle
                    ? {
                        borderColor: medalStyle.badgeBorder,
                        backgroundColor: medalStyle.badgeBg,
                        color: medalStyle.badgeText,
                      }
                    : {
                        borderColor: "rgba(30,30,28,0.22)",
                        color: "rgba(30,30,28,0.75)",
                      }
                }
              >
                {medalStyle ? (
                  <span
                    aria-hidden="true"
                    className="inline-block h-2.5 w-2.5 rounded-full border"
                    style={{
                      backgroundColor: medalStyle.fill,
                      borderColor: medalStyle.rim,
                    }}
                  />
                ) : null}
                {tooltip.book.locked
                  ? "Locked"
                  : tooltip.book.status === "done" && tooltip.book.quizScore != null
                    ? medalStyle
                      ? `Read ${tooltip.book.quizScore}% - ${medalStyle.label}`
                      : `Read · ${tooltip.book.quizScore}%`
                    : STATUS_LABEL[tooltip.book.status]}
              </span>
              <p className="mt-2 font-display text-xl leading-snug text-[#1e1e1c]">
                {tooltip.book.locked ? "TO BE UPDATED" : tooltip.book.title}
              </p>
              <p className="mt-1 font-sans text-xs" style={{ color: "rgba(30,30,28,0.7)" }}>
                {tooltip.themeLabel} · {tooltip.book.code}
                {!tooltip.book.locked ? ` · ${tooltip.book.sceneCount} scenes` : ""}
              </p>
            </div>
          );
        })()
      ) : null}
    </div>
  );
}
