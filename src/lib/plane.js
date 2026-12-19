import * as THREE from 'three';
import { $, $$ } from './dom.js';

/**
 * The paper plane that follows a smooth winding path through "Selected work".
 *
 * - Normally it is a 3D model (three.js / WebGL) with a real shadow.
 * - If the browser can't do WebGL (hardware acceleration off, blocked GPU, etc.), it automatically
 *   switches to a flat 2D paper plane with the same two white/grey facets. The dotted path
 *   and the movement are identical, so the section always works.
 */

/** Builds the 3D plane inside `container`. Throws if WebGL isn't available. */
function setup3D(container) {
  const R = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  R.setPixelRatio(Math.min(devicePixelRatio, 2));
  R.setSize(150, 150);
  R.shadowMap.enabled = true;
  R.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(R.domElement);
  const SC = new THREE.Scene();
  const CAM = new THREE.OrthographicCamera(-2, 2, 2, -2, 0.1, 30);
  CAM.position.set(0, 10, 1.5);
  CAM.lookAt(0, 0, 0);
  SC.add(new THREE.AmbientLight(0xffffff, 0.55));
  const light = new THREE.DirectionalLight(0xfff4e6, 0.75);
  light.position.set(-3, 6, -2);
  light.castShadow = true;
  Object.assign(light.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3 });
  light.shadow.mapSize.set(512, 512);
  light.shadow.radius = 4;
  SC.add(light);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 10).rotateX(-Math.PI / 2),
    new THREE.ShadowMaterial({ opacity: 0.3 }),
  );
  ground.receiveShadow = true;
  SC.add(ground);
  // Plane geometry: change these points/shades to reshape it.
  const N = [1.5, 0, 0],
    T = [-0.9, 0, 0],
    K = [-0.9, -0.22, 0],
    WL = [-1, 0.08, -0.58],
    WR = [-1, 0.08, 0.58];
  const shade = [1, 0.7, 0.84, 0.55, 0.63];
  const g = new THREE.BufferGeometry()
    .setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        [...N, ...T, ...WL, ...N, ...WR, ...T, ...N, ...K, ...T, ...N, ...WL, ...K, ...N, ...K, ...WR],
        3,
      ),
    )
    .setAttribute(
      'color',
      new THREE.Float32BufferAttribute(
        shade.flatMap((v) => [v, v, v, v, v, v, v, v, v]),
        3,
      ),
    );
  g.computeVertexNormals();
  const M = new THREE.Mesh(
    g,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.95,
      flatShading: true,
      side: THREE.DoubleSide,
    }),
  );
  M.castShadow = true;
  M.rotation.order = 'YXZ';
  M.position.y = 1.1;
  SC.add(M);

  return {
    /** heading in radians, bank = lean into the turn, y = scroll position (for a tiny bob) */
    update(h, bank, y) {
      M.rotation.set(bank, -h, -0.12);
      M.position.y = 1.1 + Math.sin(y / 140) * 0.08;
      R.render(SC, CAM);
    },
    canvas: R.domElement,
  };
}

/** The flat fallback: a top-down paper plane (white + grey facets) that just rotates to the path direction. */
function setupFlat(container) {
  const wrap = document.createElement('div');
  // the shadow filter is on the wrapper, so the shadow keeps pointing down while the plane turns
  wrap.style.cssText =
    'position:absolute;left:50%;top:50%;width:68px;height:40px;margin:-20px 0 0 -34px;' +
    'filter:drop-shadow(0 1px 1px rgba(0,0,0,.22)) drop-shadow(0 5px 6px rgba(0,0,0,.16));';
  wrap.innerHTML =
    '<svg viewBox="0 0 100 60" width="68" height="40" style="display:block">' +
    '<polygon points="96,30 8,4 34,30" fill="#ffffff"/>' +
    '<polygon points="96,30 34,30 8,56" fill="#c4c4cb"/></svg>';
  container.appendChild(wrap);
  const svg = wrap.firstChild;
  return {
    update(h) {
      svg.style.transform = `rotate(${h}rad)`;
    },
  };
}

export function createPlane(state) {
  const work = $('#work'),
    tp = $('#tp'),
    trail = $('#trail'),
    plane = $('#plane');
  let L = 1,
    Y0 = 0,
    Y1 = 1;
  let active = false; // false while there are no projects in Selected work

  // Try the 3D plane; fall back to the flat one if WebGL is missing or the GPU context is lost.
  let model;
  try {
    model = setup3D(plane);
    model.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      model.canvas.remove();
      model = setupFlat(plane);
    });
  } catch (err) {
    console.warn('WebGL is not available, using the flat paper plane instead.', err);
    model = setupFlat(plane);
  }

  const heading = (l) => {
    const start = Math.min(l, L - 3);
    const a = tp.getPointAtLength(start),
      b = tp.getPointAtLength(start + 3);
    return Math.atan2(b.y - a.y, b.x - a.x);
  };

  function build() {
    if (!state.isHome && !state.isAbout) return;
    const w = work.clientWidth,
      h = work.clientHeight,
      cx = w / 2;
    const h2 = $('#wh'),
      ps = $$('.proj', $(state.isAbout ? '#about-entries' : '#selected')),
      en = $('#end');
    // no featured projects: nothing to fly through, so hide the plane and its path
    active = ps.length > 0;
    plane.style.display = active ? '' : 'none';
    if (!active) return tp.setAttribute('d', '');
    const lp = ps[ps.length - 1];
    // start: halfway between SELECTED WORK and the first project
    Y0 = state.isAbout ? ps[0].offsetTop / 2 : (h2.offsetTop + h2.offsetHeight + ps[0].offsetTop) / 2;
    // Leave room for the plane above the footer when there is no closing About Me section.
    Y1 = state.isAbout
      ? h - plane.offsetHeight / 2
      : (lp.offsetTop + lp.offsetHeight + en.offsetTop - work.offsetTop + $('#end h2').offsetTop) / 2;
    trail.setAttribute('viewBox', `0 0 ${w} ${h}`);
    const NS = Math.max(2, Math.round((Y1 - Y0) / 460));
    const wf = (k) => [1, 0.8, 1.2, 0.9, 1.1][k % 5];
    let tot = 0;
    for (let k = 0; k < NS; k++) tot += wf(k);
    let d = `M${cx} ${Y0}`,
      y = Y0,
      s = 1,
      xa = cx;
    for (let k = 0; k < NS; k++) {
      const sg = ((Y1 - Y0) * wf(k)) / tot;
      const y1 = k == NS - 1 ? Y1 : y + sg;
      const c = sg * [0.5, 0.4, 0.55, 0.45][k % 4];
      const xb =
        k == NS - 1 ? cx : cx + s * Math.min(w * [0.05, 0.12, 0.03, 0.14, 0.075, 0.1][k % 6], sg * 0.3);
      d += ` C${xa} ${y + c} ${xb} ${y1 - c} ${xb} ${y1}`;
      xa = xb;
      y = y1;
      s = -s;
    }
    tp.setAttribute('d', d);
    L = tp.getTotalLength();
  }

  function update() {
    if (!active) return;
    const y = scrollY,
      vh = innerHeight;
    const workTop = work.getBoundingClientRect().top + y;
    // The viewport center cannot reach the end of a trail just above the footer.
    // Finish the flight with a little scroll left, so the plane rests on the last dot.
    const start = workTop + Y0 - vh / 2;
    const maxScroll = document.documentElement.scrollHeight - vh;
    const finish = Math.min(workTop + Y1 - vh / 2, maxScroll - Math.min(48, vh * 0.05));
    const q = Math.min(1, Math.max(0, (y - start) / Math.max(1, finish - start)));
    const l = q * L,
      pt = tp.getPointAtLength(l);
    plane.style.transform = `translate(${pt.x}px,${pt.y}px)`;
    const h = heading(l);
    const bank = Math.max(-0.6, Math.min(0.6, (heading(l + 40) - h) * 5));
    // Ease into the horizontal resting pose instead of snapping at the final point.
    const flying = Math.min(1, (L - l) / 60);
    model.update(h * flying, bank * flying, Math.min(y, finish));
  }
  return { build, update };
}
