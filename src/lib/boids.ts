/**
 * Boids simulation engine for murmuration.
 *
 * Uses a spatial hash grid for O(n) neighbor lookups and implements
 * separation, alignment, cohesion, plus a global flock-center attraction
 * to keep the flock as one cohesive body with organic shape-shifting.
 */

import * as THREE from "three";

// ── tunables ────────────────────────────────────────────────────────
export interface BoidsParams {
  count: number;
  separationDist: number;
  alignmentDist: number;
  cohesionDist: number;
  separationForce: number;
  alignmentForce: number;
  cohesionForce: number;
  /** Gentle pull toward flock center-of-mass — prevents fragmentation */
  globalCohesionForce: number;
  maxSpeed: number;
  minSpeed: number;
  boundSize: number;
  boundForce: number;
  windForce: number;
}

export const DEFAULT_PARAMS: BoidsParams = {
  count: 4000,
  separationDist: 1.6,
  alignmentDist: 4.5,
  cohesionDist: 5.5,
  separationForce: 2.2,
  alignmentForce: 1.6,
  cohesionForce: 1.0,
  globalCohesionForce: 0.45,
  maxSpeed: 18,
  minSpeed: 8,
  boundSize: 60,
  boundForce: 0.5,
  windForce: 0.2,
};

// ── spatial hash ────────────────────────────────────────────────────
class SpatialHash {
  private cellSize: number;
  private cells: Map<string, number[]> = new Map();

  constructor(cellSize: number) {
    this.cellSize = cellSize;
  }

  clear() {
    this.cells.clear();
  }

  private key(x: number, y: number, z: number): string {
    const cx = Math.floor(x / this.cellSize);
    const cy = Math.floor(y / this.cellSize);
    const cz = Math.floor(z / this.cellSize);
    return `${cx},${cy},${cz}`;
  }

  insert(index: number, x: number, y: number, z: number) {
    const k = this.key(x, y, z);
    let list = this.cells.get(k);
    if (!list) {
      list = [];
      this.cells.set(k, list);
    }
    list.push(index);
  }

  query(x: number, y: number, z: number, radius: number): number[] {
    const result: number[] = [];
    const minCx = Math.floor((x - radius) / this.cellSize);
    const maxCx = Math.floor((x + radius) / this.cellSize);
    const minCy = Math.floor((y - radius) / this.cellSize);
    const maxCy = Math.floor((y + radius) / this.cellSize);
    const minCz = Math.floor((z - radius) / this.cellSize);
    const maxCz = Math.floor((z + radius) / this.cellSize);

    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cy = minCy; cy <= maxCy; cy++) {
        for (let cz = minCz; cz <= maxCz; cz++) {
          const list = this.cells.get(`${cx},${cy},${cz}`);
          if (list) {
            for (let i = 0; i < list.length; i++) {
              result.push(list[i]);
            }
          }
        }
      }
    }
    return result;
  }
}

// ── simulation state ────────────────────────────────────────────────
export class BoidsFlock {
  positions: Float32Array;
  velocities: Float32Array;
  count: number;
  params: BoidsParams;
  private hash: SpatialHash;
  private windAngle: number = 0;
  /** Smoothed flock center — updated each frame */
  private flockCOM: THREE.Vector3 = new THREE.Vector3(0, 15, 0);

  constructor(params: BoidsParams = DEFAULT_PARAMS) {
    this.params = params;
    this.count = params.count;
    this.positions = new Float32Array(this.count * 3);
    this.velocities = new Float32Array(this.count * 3);
    this.hash = new SpatialHash(params.cohesionDist);

    // Initialize positions in a loose sphere
    for (let i = 0; i < this.count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = 5 + Math.random() * 15;
      const idx = i * 3;
      this.positions[idx] = r * Math.sin(phi) * Math.cos(theta);
      this.positions[idx + 1] = r * Math.sin(phi) * Math.sin(theta) + 15;
      this.positions[idx + 2] = r * Math.cos(phi);

      // Initial velocity — coherent base direction with noise
      const speed = params.minSpeed + Math.random() * (params.maxSpeed - params.minSpeed) * 0.3;
      this.velocities[idx] = 4 + (Math.random() - 0.5) * speed * 0.4;
      this.velocities[idx + 1] = (Math.random() - 0.5) * speed * 0.2;
      this.velocities[idx + 2] = 3 + (Math.random() - 0.5) * speed * 0.4;
    }
  }

  update(dt: number) {
    const p = this.params;
    const sepDistSq = p.separationDist * p.separationDist;
    const aliDistSq = p.alignmentDist * p.alignmentDist;
    const cohDistSq = p.cohesionDist * p.cohesionDist;
    const maxRadius = Math.max(p.separationDist, p.alignmentDist, p.cohesionDist);

    // Rebuild spatial hash
    this.hash.clear();
    for (let i = 0; i < this.count; i++) {
      const idx = i * 3;
      this.hash.insert(i, this.positions[idx], this.positions[idx + 1], this.positions[idx + 2]);
    }

    // Compute flock center-of-mass (full, not sampled — accuracy matters here)
    let comX = 0, comY = 0, comZ = 0;
    for (let i = 0; i < this.count; i++) {
      const idx = i * 3;
      comX += this.positions[idx];
      comY += this.positions[idx + 1];
      comZ += this.positions[idx + 2];
    }
    comX /= this.count;
    comY /= this.count;
    comZ /= this.count;
    // Smooth the COM to avoid jitter
    this.flockCOM.lerp(new THREE.Vector3(comX, comY, comZ), 0.3);
    const fCx = this.flockCOM.x;
    const fCy = this.flockCOM.y;
    const fCz = this.flockCOM.z;

    // Slowly vary wind direction for organic feel
    this.windAngle += dt * 0.08;
    const windX = Math.cos(this.windAngle) * p.windForce;
    const windZ = Math.sin(this.windAngle * 0.7) * p.windForce;

    // For each boid: compute forces
    for (let i = 0; i < this.count; i++) {
      const idx = i * 3;
      const bx = this.positions[idx];
      const by = this.positions[idx + 1];
      const bz = this.positions[idx + 2];

      let sepX = 0, sepY = 0, sepZ = 0;
      let aliVx = 0, aliVy = 0, aliVz = 0, aliCount = 0;
      let cohX = 0, cohY = 0, cohZ = 0, cohCount = 0;

      const neighbors = this.hash.query(bx, by, bz, maxRadius);
      const nLen = Math.min(neighbors.length, 30);
      for (let n = 0; n < nLen; n++) {
        const j = neighbors[n];
        if (j === i) continue;
        const jIdx = j * 3;
        const dx = bx - this.positions[jIdx];
        const dy = by - this.positions[jIdx + 1];
        const dz = bz - this.positions[jIdx + 2];
        const distSq = dx * dx + dy * dy + dz * dz;

        if (distSq < sepDistSq && distSq > 0.001) {
          const inv = 1.0 / distSq;
          sepX += dx * inv;
          sepY += dy * inv;
          sepZ += dz * inv;
        }
        if (distSq < aliDistSq) {
          aliVx += this.velocities[jIdx];
          aliVy += this.velocities[jIdx + 1];
          aliVz += this.velocities[jIdx + 2];
          aliCount++;
        }
        if (distSq < cohDistSq) {
          cohX += this.positions[jIdx];
          cohY += this.positions[jIdx + 1];
          cohZ += this.positions[jIdx + 2];
          cohCount++;
        }
      }

      let ax = 0, ay = 0, az = 0;

      // Separation
      ax += sepX * p.separationForce;
      ay += sepY * p.separationForce;
      az += sepZ * p.separationForce;

      // Alignment
      if (aliCount > 0) {
        aliVx /= aliCount;
        aliVy /= aliCount;
        aliVz /= aliCount;
        ax += (aliVx - this.velocities[idx]) * p.alignmentForce;
        ay += (aliVy - this.velocities[idx + 1]) * p.alignmentForce;
        az += (aliVz - this.velocities[idx + 2]) * p.alignmentForce;
      }

      // Local cohesion — toward local neighbor center
      if (cohCount > 0) {
        cohX = cohX / cohCount - bx;
        cohY = cohY / cohCount - by;
        cohZ = cohZ / cohCount - bz;
        ax += cohX * p.cohesionForce;
        ay += cohY * p.cohesionForce;
        az += cohZ * p.cohesionForce;
      }

      // Global cohesion — gentle pull toward flock center-of-mass.
      // This is what keeps the flock as one body (or at most 2-3 clusters
      // during a dramatic turn) rather than fragmenting into many groups.
      const gcx = fCx - bx;
      const gcy = fCy - by;
      const gcz = fCz - bz;
      const gcDist = Math.sqrt(gcx * gcx + gcy * gcy + gcz * gcz);
      if (gcDist > 1) {
        // Strength increases with distance from center — stragglers feel
        // a stronger pull, birds already near center barely notice it.
        const gcStr = p.globalCohesionForce * Math.min(gcDist / 20, 1.5);
        ax += (gcx / gcDist) * gcStr;
        ay += (gcy / gcDist) * gcStr;
        az += (gcz / gcDist) * gcStr;
      }

      // Soft bounds — steer back toward center
      const boundHalf = p.boundSize * 0.5;
      if (bx > boundHalf) ax -= (bx - boundHalf) * p.boundForce;
      if (bx < -boundHalf) ax -= (bx + boundHalf) * p.boundForce;
      if (by > boundHalf + 15) ay -= (by - boundHalf - 15) * p.boundForce;
      if (by < 2) ay += (2 - by) * p.boundForce * 2;
      if (bz > boundHalf) az -= (bz - boundHalf) * p.boundForce;
      if (bz < -boundHalf) az -= (bz + boundHalf) * p.boundForce;

      // Wind
      ax += windX;
      az += windZ;

      // Integrate
      this.velocities[idx] += ax * dt;
      this.velocities[idx + 1] += ay * dt;
      this.velocities[idx + 2] += az * dt;

      // Clamp speed
      const vx = this.velocities[idx];
      const vy = this.velocities[idx + 1];
      const vz = this.velocities[idx + 2];
      const speed = Math.sqrt(vx * vx + vy * vy + vz * vz);
      if (speed > p.maxSpeed) {
        const s = p.maxSpeed / speed;
        this.velocities[idx] *= s;
        this.velocities[idx + 1] *= s;
        this.velocities[idx + 2] *= s;
      } else if (speed < p.minSpeed && speed > 0.01) {
        const s = p.minSpeed / speed;
        this.velocities[idx] *= s;
        this.velocities[idx + 1] *= s;
        this.velocities[idx + 2] *= s;
      }

      this.positions[idx] += this.velocities[idx] * dt;
      this.positions[idx + 1] += this.velocities[idx + 1] * dt;
      this.positions[idx + 2] += this.velocities[idx + 2] * dt;
    }
  }

  /** Get approximate flock center for camera tracking */
  getFlockCenter(): THREE.Vector3 {
    return this.flockCOM.clone();
  }
}
