// 荒島共居：物理引擎（自己寫的，手機跑得動）
// 每個會動的東西是一個「箱子形狀的剛體」：有重量、會被重力拉、會轉、撞到地面會反彈、會滑、最後停下來。
// 用在：房子垮下來的零件、丟出去的東西。停下來（睡著）之後就不再算，省電。
import * as THREE from 'three';
const V3 = THREE.Vector3;

export function makePhys(env) {
  // env: { groundAt(x,z,yTop) 地面高、normalAt(x,z) 地面法線、solid(x,y,z) 這點是不是在東西裡面（牆、地板） }
  const bodies = [];
  const G = -9.8;
  const _r = new V3(), _v = new V3(), _n = new V3(), _t = new V3(), _tmp = new V3(), _tmp2 = new V3(), _m3 = new THREE.Matrix3(), _q = new THREE.Quaternion();

  // half：箱子的一半尺寸；mass：公斤
  function add(obj, center, half, mass, opt = {}) {
    const b = {
      obj, pos: center.clone(), quat: (opt.quat || new THREE.Quaternion()).clone(), vel: (opt.vel || new V3()).clone(), ang: (opt.ang || new V3()).clone(),
      half: half.clone(), mass, invM: 1 / mass, sleepT: 0, asleep: false, onSleep: opt.onSleep || null, offset: (opt.offset || new V3()).clone(), life: 0,
      e: opt.bounce ?? 0.15, mu: opt.friction ?? 0.7,
    };
    const x = half.x * 2, y = half.y * 2, z = half.z * 2;
    b.Iinv = new V3(12 / (mass * (y * y + z * z)), 12 / (mass * (x * x + z * z)), 12 / (mass * (x * x + y * y)));
    bodies.push(b); sync(b); return b;
  }
  function sync(b) { // 物理位置 → 畫面
    b.obj.quaternion.copy(b.quat);
    _tmp.copy(b.offset).applyQuaternion(b.quat);
    b.obj.position.copy(b.pos).sub(_tmp);
  }
  // 世界座標的反慣量：R * diag(Iinv) * R^T 作用在向量上
  function applyIinv(b, v, out) {
    _q.copy(b.quat).invert(); out.copy(v).applyQuaternion(_q);
    out.set(out.x * b.Iinv.x, out.y * b.Iinv.y, out.z * b.Iinv.z);
    return out.applyQuaternion(b.quat);
  }
  const CORNERS = [];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) CORNERS.push(new V3(sx, sy, sz));
  // 另外在每個面中間也放接觸點，平躺時比較穩
  for (const [x, y, z] of [[0, -1, 0], [0, 1, 0], [-1, 0, 0], [1, 0, 0], [0, 0, -1], [0, 0, 1]]) CORNERS.push(new V3(x, y, z));

  function contact(b, p, n, depth) {
    _r.copy(p).sub(b.pos);
    // 接觸點的速度
    _v.copy(b.ang).cross(_r).add(b.vel);
    const vn = _v.dot(n);
    // 推出來
    b.pos.addScaledVector(n, depth * 0.6);
    if (vn >= 0) return;
    // 法線方向的衝量
    _tmp.copy(_r).cross(n); applyIinv(b, _tmp, _tmp2); _tmp2.cross(_r);
    const kn = b.invM + n.dot(_tmp2);
    const e = Math.abs(vn) < 1.5 ? 0 : b.e;
    const jn = -(1 + e) * vn / kn;
    b.vel.addScaledVector(n, jn * b.invM);
    _tmp.copy(_r).cross(n).multiplyScalar(jn); applyIinv(b, _tmp, _tmp2); b.ang.add(_tmp2);
    // 摩擦
    _v.copy(b.ang).cross(_r).add(b.vel);
    _t.copy(_v).addScaledVector(n, -_v.dot(n));
    const vt = _t.length(); if (vt < 1e-5) return;
    _t.divideScalar(vt);
    _tmp.copy(_r).cross(_t); applyIinv(b, _tmp, _tmp2); _tmp2.cross(_r);
    const kt = b.invM + _t.dot(_tmp2);
    const jt = Math.max(-b.mu * jn, -vt / kt);
    b.vel.addScaledVector(_t, jt * b.invM);
    _tmp.copy(_r).cross(_t).multiplyScalar(jt); applyIinv(b, _tmp, _tmp2); b.ang.add(_tmp2);
  }

  function step(dt) {
    const sub = 3, h = dt / sub;
    for (let s = 0; s < sub; s++) for (const b of bodies) {
      if (b.asleep) continue;
      b.vel.y += G * h;
      b.pos.addScaledVector(b.vel, h);
      const al = b.ang.length();
      if (al > 1e-6) { _q.setFromAxisAngle(_tmp.copy(b.ang).divideScalar(al), al * h); b.quat.premultiply(_q).normalize(); }
      // 每個角跟地面、牆比
      for (let pass = 0; pass < 2; pass++) for (const c of CORNERS) {
        const p = _tmp.set(c.x * b.half.x, c.y * b.half.y, c.z * b.half.z).applyQuaternion(b.quat).add(b.pos).clone();
        const gy = env.groundAt(p.x, p.z, p.y + 0.6);
        if (p.y < gy) { env.normalAt(p.x, p.z, _n, gy); contact(b, p, _n, gy - p.y); }
      }
      // 空氣阻力
      b.vel.multiplyScalar(1 - 0.05 * h); b.ang.multiplyScalar(1 - 0.6 * h);
    }
    for (let i = bodies.length - 1; i >= 0; i--) {
      const b = bodies[i]; if (b.asleep) continue;
      b.life += dt;
      if (b.vel.length() < 0.25 && b.ang.length() < 0.4) b.sleepT += dt; else b.sleepT = 0;
      if (b.pos.y < -120) b.sleepT = 9;
      sync(b);
      if (b.sleepT > 0.6 || b.life > 20) { b.asleep = true; bodies.splice(i, 1); b.onSleep && b.onSleep(b); }
    }
  }
  return { add, step, bodies };
}
