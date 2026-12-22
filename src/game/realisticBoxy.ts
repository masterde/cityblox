/** PROTOTYPE — Boxy Boo as a worn tin-and-wood jack-in-the-box. Same joints as the original rig. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { AgedKit, springGeometry } from './agedKit';
import { EnemyRig } from './monsters';
import { ProceduralTextureSet } from './textures';

export function createRealisticBoxy(textures: ProceduralTextureSet): EnemyRig {
  const kit = new AgedKit(41);
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const redPaint = kit.agedPaint(512, (c, s) => {
    c.fillStyle = '#8e1a17';
    c.fillRect(0, 0, s, s);
  }, '#5d4029', 0.75);
  const primaryMat = kit.material({ ...redPaint, bumpScale: 2.2, clearcoat: 0.35, clearcoatRoughness: 0.35 });
  const panelPaint = kit.agedPaint(1024, (c, s) => {
    c.fillStyle = '#d7b877';
    c.fillRect(0, 0, s, s);
    c.fillStyle = '#1d3f7c';
    c.fillRect(s * 0.1, s * 0.1, s * 0.8, s * 0.8);
    c.strokeStyle = '#a3241c';
    c.lineWidth = s * 0.018;
    c.strokeRect(s * 0.135, s * 0.135, s * 0.73, s * 0.73);
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = s * (i % 2 ? 0.125 : 0.29);
      c.lineTo(s / 2 + Math.sin((i * Math.PI) / 5) * r, s / 2 - Math.cos((i * Math.PI) / 5) * r);
    }
    c.closePath();
    c.fillStyle = '#dfa62f';
    c.fill();
    c.lineWidth = s * 0.012;
    c.strokeStyle = '#7b3a14';
    c.stroke();
  }, '#7b7268', 1.2);
  const panelMat = kit.material({ ...panelPaint, bumpScale: 2.6, clearcoat: 0.3, clearcoatRoughness: 0.3 });
  const brass = kit.material({ color: 0xa87a35, metalness: 1, roughness: 0.36 });
  const steel = kit.material({ color: 0x9a9a9c, metalness: 1, roughness: 0.28 });
  const darkSteel = kit.material({ color: 0x4a4440, metalness: 1, roughness: 0.45 });
  const black = kit.material({ color: 0x0a0606, roughness: 0.9 }, 'clean');
  const gum = kit.material({ color: 0x4d1014, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.12 }, 'clean');
  const ivory = kit.material({ color: 0xcdb98c, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.2 });
  const ruffleMat = kit.material(
    { color: 0xb9a07a, roughness: 0.9, sheen: 0.6, sheenRoughness: 0.6, side: THREE.DoubleSide },
    'cloth',
  );
  const knobWood = kit.material({ color: 0x8e1a17, roughness: 0.35, clearcoat: 0.6 });
  const rubber = kit.material({ color: 0x17120f, roughness: 0.82 });

  const shadow = new THREE.Mesh(
    kit.own(new THREE.PlaneGeometry(2.2, 2.2)),
    kit.own(new THREE.MeshBasicMaterial({ map: textures.contactShadow, transparent: true, opacity: 0.55, depthWrite: false })),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.05;
  root.add(shadow);

  // --- Box: painted panels, brass corners and rivets, hinged lid thrown open ---
  const boxY = 1.38;
  kit.add(body, new RoundedBoxGeometry(1.12, 1.12, 1.12, 4, 0.05), panelMat, 0, boxY, 0);
  const corner = kit.own(new RoundedBoxGeometry(0.2, 0.2, 0.2, 3, 0.045));
  const rivet = kit.own(new THREE.SphereGeometry(0.018, 10, 8));
  for (const x of [-1, 1]) {
    for (const y of [-1, 1]) {
      for (const z of [-1, 1]) {
        kit.add(body, corner, brass, x * 0.485, boxY + y * 0.485, z * 0.485);
        kit.add(body, rivet, steel, x * 0.5, boxY + y * 0.5, z * 0.588);
        kit.add(body, rivet, steel, x * 0.588, boxY + y * 0.5, z * 0.5);
      }
    }
  }
  for (const y of [-1, 1]) {
    for (const s of [-1, 1]) {
      kit.add(body, new RoundedBoxGeometry(0.78, 0.045, 0.045, 2, 0.015), brass, 0, boxY + y * 0.55, s * 0.555);
      kit.add(body, new RoundedBoxGeometry(0.045, 0.045, 0.78, 2, 0.015), brass, s * 0.555, boxY + y * 0.55, 0);
    }
  }
  kit.add(body, new THREE.CylinderGeometry(0.44, 0.44, 0.02, 36), black, 0, boxY + 0.565, 0);
  const lid = new THREE.Group();
  lid.position.set(0, boxY + 0.58, -0.56);
  lid.rotation.x = -1.95;
  kit.add(lid, new RoundedBoxGeometry(1.12, 0.07, 1.12, 3, 0.03), panelMat, 0, 0, 0.56);
  body.add(lid);
  const hinge = kit.add(body, new THREE.CylinderGeometry(0.035, 0.035, 0.7, 14), brass, 0, boxY + 0.58, -0.58);
  hinge.rotation.z = Math.PI / 2;

  // --- Wind-up crank ---
  const axle = kit.add(body, new THREE.CylinderGeometry(0.045, 0.045, 0.3, 16), brass, 0.7, boxY, 0);
  axle.rotation.z = Math.PI / 2;
  const plate = kit.add(body, new THREE.CylinderGeometry(0.13, 0.13, 0.03, 24), brass, 0.575, boxY, 0);
  plate.rotation.z = Math.PI / 2;
  kit.add(body, new RoundedBoxGeometry(0.05, 0.4, 0.08, 2, 0.02), brass, 0.84, boxY + 0.16, 0);
  const grip = kit.add(body, new THREE.CapsuleGeometry(0.06, 0.14, 8, 16), knobWood, 0.96, boxY + 0.33, 0);
  grip.rotation.z = Math.PI / 2;

  // --- Neck spring and clown ruffle ---
  const neck = kit.add(body, springGeometry(0.52, 0.17, 0.026, 5), steel, 0, 2.42, 0);
  neck.castShadow = true;
  const ruffleGeo = new THREE.RingGeometry(0.14, 0.52, 120, 6);
  const rp = ruffleGeo.attributes.position;
  for (let i = 0; i < rp.count; i++) {
    const x = rp.getX(i);
    const y = rp.getY(i);
    const r = Math.hypot(x, y);
    const out = (r - 0.14) / 0.38;
    rp.setXYZ(i, x, Math.sin(Math.atan2(y, x) * 15) * 0.085 * out - out * out * 0.09, y);
  }
  ruffleGeo.computeVertexNormals();
  kit.add(body, ruffleGeo, ruffleMat, 0, 2.33, 0.04);

  // --- Head ---
  const head = new THREE.Group();
  head.position.set(0, 2.62, 0.08);
  body.add(head);
  kit.add(head, new RoundedBoxGeometry(0.84, 0.5, 0.78, 5, 0.1), primaryMat, 0, 0.13, 0);
  kit.add(head, new RoundedBoxGeometry(0.66, 0.06, 0.6, 2, 0.02), gum, 0, -0.125, 0.03);
  const brow = kit.add(head, new RoundedBoxGeometry(0.72, 0.09, 0.14, 3, 0.04), primaryMat, 0, 0.335, 0.37);
  brow.rotation.x = 0.35;
  kit.add(head, new THREE.SphereGeometry(0.075, 20, 16), knobWood, 0, 0.03, 0.42);

  const irisMap = kit.canvas(512, 256, (c) => {
    c.fillStyle = '#cfc2a0';
    c.fillRect(0, 0, 512, 256);
    c.strokeStyle = 'rgba(130,30,20,0.4)';
    for (let i = 0; i < 46; i++) {
      const a = kit.rand(0, Math.PI * 2);
      const from = kit.rand(48, 62);
      c.lineWidth = kit.rand(0.4, 1.3);
      c.beginPath();
      c.moveTo(128 + Math.cos(a) * 100, 128 + Math.sin(a) * 100);
      c.quadraticCurveTo(128 + Math.cos(a + 0.2) * 80, 128 + Math.sin(a + 0.1) * 80, 128 + Math.cos(a) * from, 128 + Math.sin(a) * from);
      c.stroke();
    }
    const g = c.createRadialGradient(128, 128, 14, 128, 128, 36);
    g.addColorStop(0, '#e8a527');
    g.addColorStop(0.7, '#8a4a10');
    g.addColorStop(1, '#201006');
    c.fillStyle = g;
    c.beginPath();
    c.arc(128, 128, 36, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#050303';
    c.beginPath();
    c.arc(128, 128, 16, 0, Math.PI * 2);
    c.fill();
  });
  const eyeMat = kit.material(
    { map: irisMap, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.03, emissive: 0x6b3a0a, emissiveMap: irisMap, emissiveIntensity: 0.5 },
    'clean',
  );
  for (const side of [-1, 1]) {
    const socket = kit.add(head, new THREE.TorusGeometry(0.15, 0.03, 12, 32), darkSteel, side * 0.2, 0.19, 0.375);
    socket.castShadow = false;
    // A sphere's texture centre at u = 0.25 faces +z
    const eye = kit.add(head, new THREE.SphereGeometry(0.15, 32, 24), eyeMat, side * 0.2, 0.19, 0.35);
    eye.rotation.set(0.1, side * -0.12, 0);
    const lidMesh = kit.add(
      head,
      new THREE.SphereGeometry(0.162, 28, 12, 0, Math.PI * 2, 0, Math.PI * 0.4),
      primaryMat,
      side * 0.2,
      0.19,
      0.35,
    );
    lidMesh.rotation.set(0.62, 0, side * 0.3);
  }

  const toothGeo = kit.own(new THREE.CapsuleGeometry(0.036, 0.06, 6, 12));
  const addTeeth = (parent: THREE.Object3D, y: number, zFront: number, dir: number) => {
    for (let i = -4; i <= 4; i++) {
      const tooth = kit.add(parent, toothGeo, ivory, i * 0.074, y + kit.rand(-0.012, 0.012), zFront - Math.abs(i) * 0.006);
      tooth.scale.set(kit.rand(0.8, 1.05), kit.rand(0.85, 1.3), 0.75);
      tooth.rotation.set(kit.rand(-0.12, 0.12), 0, kit.rand(-0.13, 0.13) + (dir > 0 ? 0 : Math.PI));
    }
  };
  addTeeth(head, -0.155, 0.335, -1);

  const jaw = new THREE.Group();
  jaw.position.set(0, -0.14, -0.1);
  kit.add(jaw, new RoundedBoxGeometry(0.8, 0.2, 0.74, 4, 0.07), primaryMat, 0, -0.13, 0.12);
  kit.add(jaw, new RoundedBoxGeometry(0.64, 0.05, 0.56, 2, 0.02), gum, 0, -0.03, 0.14);
  addTeeth(jaw, 0.0, 0.42, 1);
  for (const side of [-1, 1]) {
    const bolt = kit.add(jaw, new THREE.CylinderGeometry(0.06, 0.06, 0.05, 18), brass, side * 0.425, 0, 0);
    bolt.rotation.z = Math.PI / 2;
  }
  head.add(jaw);

  // --- Coiled limbs with gloved hands and tin shoes ---
  const makeLimb = (length: number, isArm: boolean, side: number): THREE.Group => {
    const limb = new THREE.Group();
    kit.add(limb, new THREE.SphereGeometry(0.13, 22, 16), brass);
    kit.add(limb, springGeometry(length, 0.115, 0.024, isArm ? 9 : 7), steel, 0, -0.06, 0);
    kit.add(limb, new THREE.CylinderGeometry(0.05, 0.05, length, 12), rubber, 0, -0.06 - length / 2, 0);
    const cuff = kit.add(limb, new THREE.CylinderGeometry(0.13, 0.15, 0.09, 24), brass, 0, -length - 0.03, 0);
    cuff.castShadow = true;
    if (isArm) {
      const hand = new THREE.Group();
      hand.position.y = -length - 0.17;
      kit.add(hand, new RoundedBoxGeometry(0.27, 0.24, 0.19, 5, 0.075), primaryMat);
      for (let i = -1; i <= 1; i++) {
        const finger = kit.add(hand, new THREE.CapsuleGeometry(0.046, 0.13, 8, 14), primaryMat, i * 0.092, -0.17, 0.03);
        finger.rotation.x = -0.35;
        const tip = kit.add(hand, new THREE.CapsuleGeometry(0.042, 0.08, 8, 14), primaryMat, i * 0.092, -0.27, 0.1);
        tip.rotation.x = -0.95;
      }
      const thumb = kit.add(hand, new THREE.CapsuleGeometry(0.046, 0.11, 8, 14), primaryMat, -side * 0.15, -0.06, 0.08);
      thumb.rotation.set(-0.5, 0, side * -0.7);
      limb.add(hand);
    } else {
      kit.add(limb, new RoundedBoxGeometry(0.31, 0.17, 0.46, 5, 0.075), primaryMat, 0, -length - 0.13, 0.09);
      const toe = kit.add(limb, new THREE.SphereGeometry(0.17, 24, 16), primaryMat, 0, -length - 0.13, 0.29);
      toe.scale.set(1, 0.62, 0.9);
      kit.add(limb, new RoundedBoxGeometry(0.34, 0.05, 0.6, 3, 0.02), rubber, 0, -length - 0.225, 0.14);
    }
    return limb;
  };
  const joint = (x: number, y: number, length: number, isArm: boolean): THREE.Group => {
    const g = new THREE.Group();
    g.position.set(x, y, 0);
    g.add(makeLimb(length, isArm, Math.sign(x)));
    body.add(g);
    return g;
  };

  return {
    root,
    body,
    leftArm: joint(-0.68, 1.62, 0.8, true),
    rightArm: joint(0.68, 1.62, 0.8, true),
    leftLeg: joint(-0.32, 0.86, 0.58, false),
    rightLeg: joint(0.32, 0.86, 0.58, false),
    jaw,
    primaryMat,
    baseEmissive: new THREE.Color(0x000000),
    dispose: () => kit.dispose(),
  };
}
