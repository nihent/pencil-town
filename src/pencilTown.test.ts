import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

function loadPureLogic() {
  const htmlPath = path.resolve(process.cwd(), 'index.html');
  const html = fs.readFileSync(htmlPath, 'utf-8');
  const startMarker = '// === PURE_LOGIC_START ===';
  const endMarker = '// === PURE_LOGIC_END ===';
  const sIdx = html.indexOf(startMarker);
  const eIdx = html.indexOf(endMarker);
  assert.ok(sIdx !== -1 && eIdx !== -1 && eIdx > sIdx, 'PURE_LOGIC markers must exist in index.html');
  const code = html.slice(sIdx + startMarker.length, eIdx);
  const sandbox: Record<string, unknown> = { Math };
  vm.createContext(sandbox);
  vm.runInContext(
    `${code}
    this.__exports = {
      WORLD_BOUNDS,
      STEPS_RECT,
      WORLD_COLLIDERS,
      getBaseFloorHeight,
      getGroundHeight,
      resolveHorizontalCollisions,
      raycastCameraWalls,
      getZoneCaption,
      computeJoystickAxes,
      stepWalkerPhysics,
      stepPigeons,
    };`,
    sandbox,
  );
  return sandbox.__exports as {
    WORLD_BOUNDS: { minX: number; maxX: number; minZ: number; maxZ: number };
    STEPS_RECT: { minX: number; maxX: number; zStart: number; zEnd: number; count: number; height: number };
    WORLD_COLLIDERS: { boxes: unknown[]; cylinders: unknown[]; jumpPlatforms: unknown[] };
    getBaseFloorHeight: (x: number, z: number) => number;
    getGroundHeight: (x: number, z: number, curY: number) => number;
    resolveHorizontalCollisions: (x: number, y: number, z: number, radius: number) => { x: number; z: number };
    raycastCameraWalls: (tx: number, ty: number, tz: number, dx: number, dy: number, dz: number, minDist?: number) => number;
    getZoneCaption: (x: number, y: number, z: number) => string;
    computeJoystickAxes: (dx: number, dy: number, maxRadius: number, deadzone?: number) => { moveRight: number; moveForward: number; knobX: number; knobY: number; magnitude: number };
    stepWalkerPhysics: (walker: Record<string, unknown>, input: Record<string, unknown>, dt: number) => Record<string, unknown>;
    stepPigeons: (pigeons: Array<Record<string, unknown>>, walker: Record<string, unknown>, dt: number) => void;
  };
}

const logic = loadPureLogic();

test('10 steps rise smoothly from square (y=0) to upper walk (y=2.2)', () => {
  assert.equal(logic.getBaseFloorHeight(0, -14.8), 0);
  const midStep = logic.getBaseFloorHeight(0, -17.6);
  assert.ok(midStep > 0.8 && midStep < 1.4, `Expected mid-step height, got ${midStep}`);
  assert.equal(logic.getBaseFloorHeight(0, -21.0), 2.2);
});

test('walker collides horizontally with fountain and houses, but can jump onto bench and fountain rim', () => {
  // Walking at ground level into fountain cylinder (r=3.24) pushes walker out
  const res = logic.resolveHorizontalCollisions(0, 0, 2.0, 0.34);
  assert.ok(res.z >= 3.55, `Expected push outside fountain radius, got z=${res.z}`);

  // When airborne above fountain rim (y=0.85), walker can land on rim
  const rimY = logic.getGroundHeight(0, 2.85, 0.95);
  assert.equal(rimY, 0.85);

  // When airborne above bench (-7.5, -4.8), walker can land on seat y=0.52
  const benchY = logic.getGroundHeight(-7.5, -4.8, 0.65);
  assert.equal(benchY, 0.52);
});

test('walker walks forward, runs faster with shift, jumps and tucks, and climbs steps', () => {
  const walker = {
    x: 0, y: 0, z: -13.5, vx: 0, vz: 0, vy: 0,
    facing: Math.PI, grounded: true, coyoteTimer: 0.1, jumpBuffer: 0,
    stridePhase: 0, running: false, speed: 0, jumpTuck: 0,
  };
  // Walk north up the steps
  for (let i = 0; i < 90; i++) {
    logic.stepWalkerPhysics(walker, { forward: true, camYaw: 0 }, 0.03);
  }
  assert.ok(walker.z < -18.5, `Walker should have walked onto steps, z=${walker.z}`);
  assert.ok(walker.y >= 1.5, `Walker should have climbed steps, y=${walker.y}`);
  assert.ok(walker.stridePhase > 2.0, 'Stride phase should advance while walking');

  // Jump test
  logic.stepWalkerPhysics(walker, { jumpPressed: true, camYaw: 0 }, 0.02);
  assert.ok(walker.vy > 5.0, `Expected upward jump velocity, got ${walker.vy}`);
  assert.equal(walker.grounded, false);
});

test('camera raycast pulls in when a house wall stands between walker and camera', () => {
  // Walker inside west lane near south house wall, camera behind house
  const dist = logic.raycastCameraWalls(-20.5, 1.4, 5.9, -30.5, 2.5, 5.9, 1.45);
  assert.ok(dist < 3.5, `Expected camera pull-in before house wall, got dist=${dist}`);
});

test('pigeons scatter into flight when walker runs nearby', () => {
  const pigeons = [{
    x: 2.0, y: 0, z: 2.0, homeX: 2.0, homeZ: 2.0,
    facing: 0, state: 'ground', peckTimer: 0, hopOffset: 0,
    flapPhase: 0, flightTime: 0, flightDur: 1.6,
    startX: 2, startY: 0, startZ: 2, targetX: 2, targetY: 0, targetZ: 2, seed: 0.3,
  }];
  const walker = { x: 4.5, y: 0, z: 2.0, running: true };
  logic.stepPigeons(pigeons, walker, 0.016);
  assert.equal(pigeons[0].state, 'flying');
});

test('zone caption updates accurately across Monteviola landmarks', () => {
  assert.equal(logic.getZoneCaption(0, 0, -17.0), 'monteviola, the long steps');
  assert.equal(logic.getZoneCaption(0, 0, 4.0), 'monteviola, by the fountain');
  assert.equal(logic.getZoneCaption(8.5, 2.2, -26.0), 'monteviola, under the big tree');
  assert.equal(logic.getZoneCaption(-26.0, 0, 0.0), 'monteviola, the west lane');
  assert.equal(logic.getZoneCaption(26.0, 0, 0.0), 'monteviola, the east lane');
  assert.equal(logic.getZoneCaption(0, 0, 18.0), 'monteviola, the south wall');
  assert.equal(logic.getZoneCaption(-10.5, 0, 9.4), 'monteviola, the lemon cart');
});

test('phone joystick axes respect deadzone, clamping, and drive analog walker movement', () => {
  const dead = logic.computeJoystickAxes(2, -1, 30, 0.14);
  assert.equal(dead.moveForward, 0);
  assert.equal(dead.moveRight, 0);

  const upClamped = logic.computeJoystickAxes(0, -80, 30, 0.14);
  assert.equal(upClamped.knobY, -30);
  assert.equal(upClamped.moveForward, 1);
  assert.equal(upClamped.moveRight, 0);

  const walker = {
    x: 0, y: 0, z: 8.5, vx: 0, vz: 0, vy: 0,
    facing: Math.PI, grounded: true, coyoteTimer: 0.1, jumpBuffer: 0,
    stridePhase: 0, running: false, speed: 0, jumpTuck: 0,
  };
  for (let i = 0; i < 25; i++) {
    logic.stepWalkerPhysics(walker, { moveForward: upClamped.moveForward, moveRight: upClamped.moveRight, run: true, camYaw: 0 }, 0.03);
  }
  assert.ok(walker.z < 6.5, `Walker should move forward from phone joystick, z=${walker.z}`);
  assert.equal(walker.running, true);
});
