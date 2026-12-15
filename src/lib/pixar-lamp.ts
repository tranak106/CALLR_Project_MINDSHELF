"use client";

import * as THREE from "three";

export interface PixarLampRig {
  group: THREE.Group;
  spotLight: THREE.SpotLight;
  target: THREE.Object3D;
  bulbMat: THREE.MeshStandardMaterial;
  pickMeshes: THREE.Object3D[];
}

/**
 * Builds a procedural 3D vermilion-orange articulated architect ("Pixar" / Luxo)
 * lamp with twin parallelogram arms, chrome tension springs, elbow bracket,
 * conical enamelled shade, cream inner reflector, top switch, glowing bulb,
 * and a real Three.js SpotLight aimed into the bookshelf.
 *
 * `side`: -1 for left of the bookcase, +1 for right of the bookcase.
 */
export function createPixarLamp(
  side: -1 | 1,
  track: <T extends { dispose: () => void }>(obj: T) => T,
): PixarLampRig {
  const group = new THREE.Group();
  const pickMeshes: THREE.Object3D[] = [];

  const enamelMat = track(
    new THREE.MeshStandardMaterial({
      color: "#d94626",
      roughness: 0.3,
      metalness: 0.24,
    }),
  );
  const innerShadeMat = track(
    new THREE.MeshStandardMaterial({
      color: "#f4efe4",
      roughness: 0.5,
      metalness: 0.05,
      side: THREE.BackSide,
      emissive: new THREE.Color("#ffdca8"),
      emissiveIntensity: 0.35,
    }),
  );
  const chromeMat = track(
    new THREE.MeshStandardMaterial({
      color: "#cfd4da",
      roughness: 0.25,
      metalness: 0.88,
    }),
  );
  const baseMat = track(
    new THREE.MeshStandardMaterial({
      color: "#2b2522",
      roughness: 0.55,
      metalness: 0.35,
    }),
  );
  const knobMat = track(
    new THREE.MeshStandardMaterial({
      color: "#f2eee6",
      roughness: 0.4,
      metalness: 0.05,
    }),
  );
  const bulbMat = track(
    new THREE.MeshStandardMaterial({
      color: "#fff7e6",
      emissive: new THREE.Color("#ffdfaa"),
      emissiveIntensity: 2.2,
      roughness: 0.2,
    }),
  );

  const tagPick = (mesh: THREE.Mesh) => {
    mesh.userData = { lampSide: side };
    pickMeshes.push(mesh);
    return mesh;
  };

  // Weighted floor/table base + swivel stem
  const base = tagPick(new THREE.Mesh(track(new THREE.CylinderGeometry(0.22, 0.26, 0.07, 28)), baseMat));
  base.position.set(0, 0.035, 0);
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  const collar = tagPick(new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.075, 0.14, 18)), enamelMat));
  collar.position.set(0, 0.13, 0);
  group.add(collar);

  // Articulated arm assembly (mirrored cleanly by `side` so both lamps lean inward toward the shelf)
  const armAssembly = new THREE.Group();
  armAssembly.scale.x = -side; // -1 (left lamp) leans +X; +1 (right lamp) leans -X
  group.add(armAssembly);

  const strutGeoLower = track(new THREE.BoxGeometry(0.022, 1.38, 0.028));
  const strutGeoUpper = track(new THREE.BoxGeometry(0.022, 1.24, 0.028));
  const springGeo = track(new THREE.CylinderGeometry(0.018, 0.018, 0.42, 12));

  // Lower parallelogram arm leaning slightly outward-back then up
  const lowerArm = new THREE.Group();
  lowerArm.position.set(0, 0.2, 0);
  lowerArm.rotation.z = 0.22; // tilts outward slightly like a real Luxo lamp
  armAssembly.add(lowerArm);

  const l1 = tagPick(new THREE.Mesh(strutGeoLower, enamelMat));
  l1.position.set(-0.042, 0.69, 0);
  lowerArm.add(l1);

  const l2 = tagPick(new THREE.Mesh(strutGeoLower, enamelMat));
  l2.position.set(0.042, 0.69, 0);
  lowerArm.add(l2);

  const lowerSpring = new THREE.Mesh(springGeo, chromeMat);
  lowerSpring.position.set(0.065, 0.36, 0);
  lowerArm.add(lowerSpring);

  // Elbow joint bracket
  const elbowPos = new THREE.Vector3(-Math.sin(0.22) * 1.38, 0.2 + Math.cos(0.22) * 1.38, 0);
  const elbow = tagPick(new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.13, 0.05)), enamelMat));
  elbow.position.copy(elbowPos);
  armAssembly.add(elbow);

  const rivetGeo = track(new THREE.CylinderGeometry(0.014, 0.014, 0.06, 10));
  const rivet = new THREE.Mesh(rivetGeo, chromeMat);
  rivet.rotation.x = Math.PI / 2;
  rivet.position.copy(elbowPos);
  armAssembly.add(rivet);

  // Upper parallelogram arm reaching inward over the bookshelf
  const upperArm = new THREE.Group();
  upperArm.position.copy(elbowPos);
  upperArm.rotation.z = -0.78; // reaches inward & upward
  armAssembly.add(upperArm);

  const u1 = tagPick(new THREE.Mesh(strutGeoUpper, enamelMat));
  u1.position.set(-0.036, 0.62, 0);
  upperArm.add(u1);

  const u2 = tagPick(new THREE.Mesh(strutGeoUpper, enamelMat));
  u2.position.set(0.036, 0.62, 0);
  upperArm.add(u2);

  const upperSpring = new THREE.Mesh(springGeo, chromeMat);
  upperSpring.position.set(0, 0.32, 0.025);
  upperArm.add(upperSpring);

  // Wrist & Lamp Head at tip of upper arm
  const headPos = new THREE.Vector3(
    elbowPos.x + Math.sin(0.78) * 1.24,
    elbowPos.y + Math.cos(0.78) * 1.24,
    0.04,
  );

  const headGroup = new THREE.Group();
  headGroup.position.copy(headPos);
  // Aim head inward and slightly downward toward the shelves
  headGroup.rotation.z = 0.62;
  headGroup.rotation.x = -0.18;
  armAssembly.add(headGroup);

  // Cylindrical vented neck
  const neck = tagPick(new THREE.Mesh(track(new THREE.CylinderGeometry(0.095, 0.115, 0.24, 24)), enamelMat));
  neck.position.set(0, 0.18, 0);
  headGroup.add(neck);

  // Small white top switch knob
  const knob = tagPick(new THREE.Mesh(track(new THREE.CylinderGeometry(0.018, 0.02, 0.045, 12)), knobMat));
  knob.position.set(0, 0.315, 0);
  headGroup.add(knob);

  // Conical enamelled shade (outer vermilion + inner cream reflector)
  const shadeGeo = track(new THREE.ConeGeometry(0.32, 0.3, 32, 1, true));
  const outerShade = tagPick(new THREE.Mesh(shadeGeo, enamelMat));
  outerShade.position.set(0, -0.06, 0);
  outerShade.castShadow = true;
  headGroup.add(outerShade);

  const innerShade = new THREE.Mesh(shadeGeo, innerShadeMat);
  innerShade.position.set(0, -0.06, 0);
  innerShade.scale.set(0.985, 0.985, 0.985);
  headGroup.add(innerShade);

  // Glowing bulb inside the shade
  const bulb = new THREE.Mesh(track(new THREE.SphereGeometry(0.085, 16, 12)), bulbMat);
  bulb.position.set(0, -0.06, 0);
  headGroup.add(bulb);

  // Real Three.js SpotLight inside the lamp head
  const spotLight = new THREE.SpotLight(0xffe7c2, 3.8, 14, Math.PI / 2.6, 0.58, 1.35);
  const lightWorldX = headPos.x * -side;
  spotLight.position.set(lightWorldX, headPos.y - 0.1, headPos.z + 0.12);
  spotLight.castShadow = false;
  group.add(spotLight);

  const target = new THREE.Object3D();
  target.position.set(-side * 1.4, headPos.y - 1.1, -0.15);
  group.add(target);
  spotLight.target = target;

  return { group, spotLight, target, bulbMat, pickMeshes };
}
