import * as THREE from 'three';
import { SPECIMENS, SpecimenId } from '../data/labCatalog';
import { LabMaterialKit } from './equipment';
import {
  createCorkTexture,
  createSpecimenStampTexture,
  createStoneTexture,
  createWoodTexturePair
} from './textures';

export interface SpecimenObject {
  id: SpecimenId;
  group: THREE.Group;
  height: number;
  width: number;
  trayHome: THREE.Vector3;
}

export function buildSpecimenTray(kit: LabMaterialKit, anisotropy: number): {
  group: THREE.Group;
  slots: Record<SpecimenId, THREE.Vector3>;
} {
  const group = new THREE.Group();
  group.name = 'specimen_tray';

  const walnut = createWoodTexturePair('#6d4c3d', '#3e2723', anisotropy, 41);
  const walnutMat = new THREE.MeshStandardMaterial({
    map: walnut.map,
    roughnessMap: walnut.roughnessMap,
    roughness: 0.64,
    metalness: 0.02
  });

  // Soft velvet base pad
  const velvetMat = new THREE.MeshStandardMaterial({
    color: 0x1e3a34,
    roughness: 0.96,
    metalness: 0.0
  });

  const w = 4.6;
  const d = 1.04;
  const bottom = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, d), walnutMat);
  bottom.position.y = 0.04;
  bottom.castShadow = true;
  bottom.receiveShadow = true;
  group.add(bottom);

  const velvet = new THREE.Mesh(new THREE.BoxGeometry(w - 0.24, 0.024, d - 0.24), velvetMat);
  velvet.position.y = 0.088;
  velvet.receiveShadow = true;
  group.add(velvet);

  // Raised perimeter rails
  const wallFB = new THREE.BoxGeometry(w, 0.16, 0.1);
  [-d / 2 + 0.05, d / 2 - 0.05].forEach((z) => {
    const rail = new THREE.Mesh(wallFB, walnutMat);
    rail.position.set(0, 0.08, z);
    rail.castShadow = true;
    group.add(rail);
  });
  const wallLR = new THREE.BoxGeometry(0.1, 0.16, d - 0.2);
  [-w / 2 + 0.05, w / 2 - 0.05].forEach((x) => {
    const rail = new THREE.Mesh(wallLR, walnutMat);
    rail.position.set(x, 0.08, 0);
    rail.castShadow = true;
    group.add(rail);
  });

  // Subtle brass dividers between specimen bays
  const dividerGeo = new THREE.BoxGeometry(0.022, 0.05, d - 0.28);
  for (let i = 1; i < 6; i++) {
    const div = new THREE.Mesh(dividerGeo, kit.brass);
    div.position.set(-w / 2 + 0.12 + (i * (w - 0.24)) / 6, 0.11, 0);
    group.add(div);
  }

  // Contact shadow underneath tray
  const sh = new THREE.Mesh(
    new THREE.PlaneGeometry(w + 0.36, d + 0.36),
    new THREE.MeshBasicMaterial({
      map: kit.contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.45
    })
  );
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.004;
  group.add(sh);

  const slots = {} as Record<SpecimenId, THREE.Vector3>;
  SPECIMENS.forEach((spec, idx) => {
    const lx = -w / 2 + 0.12 + ((idx + 0.5) * (w - 0.24)) / 6;
    slots[spec.id] = new THREE.Vector3(lx, 0.1, 0);
  });

  return { group, slots };
}

function createEyelet(mat: THREE.Material, yTop: number): THREE.Mesh {
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.014, 10, 20), mat);
  ring.position.y = yTop + 0.052;
  ring.castShadow = true;
  return ring;
}

export function buildAllSpecimens(
  kit: LabMaterialKit,
  anisotropy: number,
  trayWorldPos: THREE.Vector3,
  localSlots: Record<SpecimenId, THREE.Vector3>
): Record<SpecimenId, SpecimenObject> {
  const out = {} as Record<SpecimenId, SpecimenObject>;

  // Shared procedural textures
  const oakTex = createWoodTexturePair('#b8844c', '#6c431f', anisotropy, 61);
  const corkTex = createCorkTexture(anisotropy);
  const stoneTex = createStoneTexture(anisotropy);

  SPECIMENS.forEach((spec) => {
    const g = new THREE.Group();
    g.name = `specimen_${spec.id}`;
    let h = 0.46;
    let w = 0.44;

    if (spec.id === 'copper') {
      const tex = createSpecimenStampTexture('#c8714a', 'Cu', '8.96', '#3b180b', anisotropy);
      const cuSide = new THREE.MeshPhysicalMaterial({
        map: tex,
        color: 0xd9845c,
        metalness: 0.92,
        roughness: 0.24,
        anisotropy: 0.5
      });
      const cuTop = new THREE.MeshPhysicalMaterial({
        color: 0xc8714a,
        metalness: 0.92,
        roughness: 0.22
      });
      const cube = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), [
        cuSide,
        cuSide,
        cuTop,
        cuTop,
        cuSide,
        cuSide
      ]);
      cube.position.y = 0.21;
      cube.castShadow = true;
      cube.receiveShadow = true;
      g.add(cube);

      // Machined top collar bevel + hanging eyelet
      const bevel = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.03, 0.36), cuTop);
      bevel.position.y = 0.43;
      g.add(bevel);
      g.add(createEyelet(kit.brass, 0.44));
      h = 0.44;
      w = 0.42;
    } else if (spec.id === 'iron') {
      const ironMat = new THREE.MeshStandardMaterial({
        color: 0x4b5563,
        metalness: 0.85,
        roughness: 0.34
      });
      // Lathe-turned slotted lab weight profile
      const pts = [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(0.21, 0),
        new THREE.Vector2(0.22, 0.05),
        new THREE.Vector2(0.22, 0.42),
        new THREE.Vector2(0.18, 0.46),
        new THREE.Vector2(0.18, 0.5),
        new THREE.Vector2(0, 0.5)
      ];
      const cyl = new THREE.Mesh(new THREE.LatheGeometry(pts, 32), ironMat);
      cyl.castShadow = true;
      cyl.receiveShadow = true;
      g.add(cyl);
      g.add(createEyelet(kit.stainless, 0.5));
      // Accent ring band
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.218, 0.014, 8, 28), kit.brass);
      band.rotation.x = Math.PI / 2;
      band.position.y = 0.22;
      g.add(band);
      h = 0.5;
      w = 0.44;
    } else if (spec.id === 'aluminum') {
      const tex = createSpecimenStampTexture('#d1d8e0', 'Al', '2.70', '#334155', anisotropy);
      const alSide = new THREE.MeshPhysicalMaterial({
        map: tex,
        color: 0xe2e8f0,
        metalness: 0.86,
        roughness: 0.3
      });
      const alPlain = new THREE.MeshPhysicalMaterial({
        color: 0xd8e0ea,
        metalness: 0.88,
        roughness: 0.26
      });
      const prism = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.44), [
        alSide,
        alSide,
        alPlain,
        alPlain,
        alSide,
        alSide
      ]);
      prism.position.y = 0.21;
      prism.castShadow = true;
      prism.receiveShadow = true;
      g.add(prism);
      g.add(createEyelet(kit.stainless, 0.42));
      h = 0.42;
      w = 0.46;
    } else if (spec.id === 'oak') {
      const woodMat = new THREE.MeshStandardMaterial({
        map: oakTex.map,
        roughnessMap: oakTex.roughnessMap,
        roughness: 0.72,
        metalness: 0.0
      });
      const block = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, 0.44), woodMat);
      block.position.y = 0.2;
      block.castShadow = true;
      block.receiveShadow = true;
      g.add(block);
      // Small brass screw eye on top
      g.add(createEyelet(kit.brass, 0.4));
      h = 0.4;
      w = 0.5;
    } else if (spec.id === 'stone') {
      // Sculpted organic pebble using displaced icosahedron
      const geo = new THREE.IcosahedronGeometry(0.24, 2);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vy = pos.getY(i);
        const vz = pos.getZ(i);
        const wave = 0.9 + 0.14 * Math.sin(vx * 9 + vz * 5) + 0.09 * Math.cos(vy * 11 - vx * 6);
        pos.setXYZ(i, vx * 1.12 * wave, vy * 0.84 * wave, vz * 0.95 * wave);
      }
      geo.computeVertexNormals();
      const stoneMat = new THREE.MeshStandardMaterial({
        map: stoneTex,
        roughness: 0.88,
        metalness: 0.04
      });
      const rock = new THREE.Mesh(geo, stoneMat);
      rock.position.y = 0.2;
      rock.castShadow = true;
      rock.receiveShadow = true;
      g.add(rock);
      g.add(createEyelet(kit.brass, 0.38));
      h = 0.39;
      w = 0.48;
    } else if (spec.id === 'cork') {
      // Tapered porous cork stopper
      const corkMat = new THREE.MeshStandardMaterial({
        map: corkTex,
        roughness: 0.94,
        metalness: 0.0
      });
      const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.185, 0.46, 28), corkMat);
      cork.position.y = 0.23;
      cork.castShadow = true;
      cork.receiveShadow = true;
      g.add(cork);
      g.add(createEyelet(kit.brass, 0.46));
      h = 0.46;
      w = 0.48;
    }

    // Tag all child meshes for interactive raycasting
    g.traverse((child) => {
      child.userData.specimenId = spec.id;
      if ((child as THREE.Mesh).isMesh) {
        child.layers.enable(1);
      }
    });

    const slot = localSlots[spec.id];
    const home = new THREE.Vector3(trayWorldPos.x + slot.x, trayWorldPos.y + slot.y, trayWorldPos.z + slot.z);
    g.position.copy(home);

    out[spec.id] = {
      id: spec.id,
      group: g,
      height: h,
      width: w,
      trayHome: home
    };
  });

  return out;
}
