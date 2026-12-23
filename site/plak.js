import * as T from './vendor/three.min.js';

// Gerçekçi pikap: ceviz gövde, fırçalı alüminyum tabla, oluklu vinil, S kol.
const AZ = matchMedia('(prefers-reduced-motion: reduce)').matches;
const doku = (n, m, ciz, renk = false) => {
  const c = document.createElement('canvas'); c.width = n; c.height = m; ciz(c.getContext('2d'), n, m);
  const t = new T.CanvasTexture(c); if (renk) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
};

function ceviz() {
  // Bükülmüş büyüme halkaları + ince lifler; renk ve pürüz aynı desenden
  const W = 1024, H = 512, yuk = new Float32Array(W * H);
  const s = (x, y) => Math.sin(x) * Math.cos(y);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / W, v = y / H;
    const bük = v * 15 + 1.7 * s(u * 3.1 + 1, v * 4) + .7 * s(u * 8.3, v * 9 + 2) + .15 * s(u * 31, v * 44);
    const halka = (Math.sin(bük * 6.283) * .5 + .5) ** 1.7;
    const lif = Math.sin(v * 900 + 5 * s(u * 5, v * 20)) * .5 + (Math.random() - .5) * .9;
    yuk[y * W + x] = halka * .72 + lif * .12 + .16 * (s(u * 2.2, v * 2.6 + .6) + 1) / 2;
  }
  const yap = f => (g) => { const d = g.createImageData(W, H); for (let i = 0; i < W * H; i++) { const c = f(Math.min(1, Math.max(0, yuk[i]))); d.data.set([c[0], c[1], c[2], 255], i * 4); } g.putImageData(d, 0, 0); };
  const renk = doku(W, H, yap(k => [118 - 66 * k, 70 - 43 * k, 40 - 27 * k]), true), puruz = doku(W, H, yap(k => { const v = 105 + 70 * k; return [v, v, v]; }));
  for (const t of [renk, puruz]) { t.wrapS = t.wrapT = 1002; /* aynalı tekrar: ek yeri görünmez */ t.repeat.set(.21, .28); }
  return { renk, puruz };
}

/** Teğet yönlü anizotropi: plakta ışığın yelpaze gibi açılması bundan */
function teget(n = 512) {
  const d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const a = Math.atan2(y - n / 2 + .5, x - n / 2 + .5) + Math.PI / 2, i = (y * n + x) * 4;
    d[i] = (Math.cos(a) * .5 + .5) * 255; d[i + 1] = (Math.sin(a) * .5 + .5) * 255; d[i + 2] = 255; d[i + 3] = 255;
  }
  const t = new T.DataTexture(d, n, n); t.magFilter = t.minFilter = 1006; t.needsUpdate = true; return t;
}

const kutu = (w, h, d, r) => {
  const s = new T.Shape(), x = w / 2, y = d / 2;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
  const p = Math.min(.035, h * .3), g = new T.ExtrudeGeometry(s, { depth: h - 2 * p, bevelSize: p, bevelThickness: p, bevelSegments: 5, curveSegments: 10 });
  return g.translate(0, 0, p).rotateX(-Math.PI / 2);
};

export function pikapKur(kap, tuval) {
  const r = new T.WebGLRenderer({ canvas: tuval, antialias: true, alpha: true });
  r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.12;
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
  const sahne = new T.Scene(), pm = new T.PMREMGenerator(r);
  sahne.environment = pm.fromScene(new T.RoomEnvironment(), .02).texture; sahne.environmentIntensity = .42;
  // Mavi ışıktan sarı ışığa
  const mavi = new T.DirectionalLight(0x5b96ff, 2.3); mavi.position.set(-6, 4, 1); sahne.add(mavi);
  const sari = new T.DirectionalLight(0xffc873, 4.2); sari.position.set(3.6, 6, -3.4); sari.castShadow = true;
  sari.shadow.mapSize.set(2048, 2048); Object.assign(sari.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 16 }); sari.shadow.bias = -.0005; sari.shadow.normalBias = .015; sari.shadow.radius = 5;
  sahne.add(sari);

  const M = new T.Group(); sahne.add(M);
  const ekle = (g, m, x = 0, y = 0, z = 0, u = M) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; u.add(o); return o; };
  const ag = ceviz(), tg = teget();
  const agac = new T.MeshPhysicalMaterial({ map: ag.renk, roughnessMap: ag.puruz, roughness: .85, clearcoat: .45, clearcoatRoughness: .28 });
  const celik = new T.MeshPhysicalMaterial({ color: 0xd4d6da, metalness: 1, roughness: .22 });
  const alu = new T.MeshPhysicalMaterial({ color: 0xb9bcc2, metalness: 1, roughness: .38, anisotropy: .8 });
  const siyah = new T.MeshPhysicalMaterial({ color: 0x131417, roughness: .5, clearcoat: .3 });

  ekle(kutu(4.7, .46, 3.7, .14), agac);
  ekle(kutu(4.5, .05, 3.5, .1), new T.MeshPhysicalMaterial({ color: 0x1a1b1e, metalness: .7, roughness: .45 }), 0, .455, 0);
  for (const x of [-2, 2]) for (const z of [-1.5, 1.5]) { ekle(new T.CylinderGeometry(.21, .24, .17, 40), alu, x, -.09, z); }
  const yer = new T.Mesh(new T.PlaneGeometry(30, 30), new T.ShadowMaterial({ opacity: .5, color: 0x02060f })); yer.rotation.x = -Math.PI / 2; yer.position.y = -.175; yer.receiveShadow = true; sahne.add(yer);

  const MX = -.52, UST = .505, don = new T.Group(); don.position.set(MX, UST, 0); M.add(don);
  ekle(new T.CylinderGeometry(1.62, 1.62, .13, 128), alu, 0, .065, 0, don);
  const nokta = new T.InstancedMesh(new T.CylinderGeometry(.016, .016, .02, 10).rotateX(Math.PI / 2), siyah, 180), o3 = new T.Object3D();
  for (let i = 0; i < 180; i++) { const a = i / 90 * Math.PI; o3.position.set(Math.sin(a) * 1.617, .065 + (i % 2 ? .025 : -.025), Math.cos(a) * 1.617); o3.rotation.y = a; o3.updateMatrix(); nokta.setMatrixAt(i, o3.matrix); }
  don.add(nokta);
  // plak
  const plak = new T.Group(); plak.position.y = .135; don.add(plak);
  const oluk = doku(1024, 1024, (g, n) => {
    g.fillStyle = '#808080'; g.fillRect(0, 0, n, n);
    for (let R = n * .175; R < n * .492; R += 1.6) { const p = R / n, ara = [.232, .291, .347, .414].some(q => Math.abs(p - q) < .0028); const v = ara ? 70 : 105 + Math.random() * 75; g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 1.7; g.beginPath(); g.arc(n / 2, n / 2, R, 0, 7); g.stroke(); }
  });
  const vinil = new T.MeshPhysicalMaterial({ color: 0x0c0c0e, roughness: .42, roughnessMap: oluk, bumpMap: oluk, bumpScale: .6, clearcoat: .25, clearcoatRoughness: .3, anisotropy: .92, anisotropyMap: tg });
  ekle(new T.CylinderGeometry(1.52, 1.52, .032, 128), new T.MeshPhysicalMaterial({ color: 0x0b0b0d, roughness: .3 }), 0, .016, 0, plak);
  const yuz = ekle(new T.CircleGeometry(1.51, 128).rotateX(-Math.PI / 2), vinil, 0, .0335, 0, plak); yuz.castShadow = false;
  const etiketT = doku(1024, 1024, () => {}, true);
  ekle(new T.CircleGeometry(.52, 96).rotateX(-Math.PI / 2), new T.MeshPhysicalMaterial({ map: etiketT, roughness: .72 }), 0, .036, 0, plak).castShadow = false;
  ekle(new T.CylinderGeometry(.026, .03, .17, 24), celik, 0, .22, 0, don);

  const yaz = (ad, sanatci, renk, hal) => {
    const g = etiketT.image.getContext('2d'), n = 1024, k = new T.Color(renk), h = {}; k.getHSL(h);
    k.setHSL(h.h, Math.min(1, h.s * 1.5), Math.min(.6, Math.max(.47, h.l + .06)));
    g.fillStyle = '#' + k.getHexString(); g.fillRect(0, 0, n, n);
    g.strokeStyle = 'rgba(16,12,6,.55)'; g.lineWidth = 5; for (const R of [492, 476]) { g.beginPath(); g.arc(512, 512, R, 0, 7); g.stroke(); }
    g.fillStyle = '#15110a'; g.textAlign = 'center';
    const sig = (t, y, boy, en, ag = 700) => { do { g.font = `${ag} ${boy}px Archivo,sans-serif`; boy -= 3; } while (g.measureText(t).width > en && boy > 26); g.fillText(t, 512, y); };
    sig('Mâverâ', 200, 76, 420, 760); sig(ad, 372, 98, 760, 760); sig(sanatci, 700, 62, 740, 500); sig(hal, 812, 70, 560, 700);
    g.fillStyle = '#0a0a0b'; g.beginPath(); g.arc(512, 512, 34, 0, 7); g.fill(); etiketT.needsUpdate = true;
  };
  yaz('Bir şarkı seç', 'plak hazır', '#d9a441', '');

  // kol: mil konumu, uzunluk; açı iğnenin plaktaki yarıçapından hesaplanır
  const PX = 1.72, PZ = -1.12, L = 2.32, dx = MX - PX, dz = -PZ, D = Math.hypot(dx, dz), ana = Math.atan2(dx, dz);
  const aci = R => ana - Math.acos((D * D + L * L - R * R) / (2 * D * L)) * -1;
  const kol = new T.Group(), kalk = new T.Group(); kol.position.set(PX, UST, PZ); M.add(kol);
  ekle(new T.CylinderGeometry(.33, .35, .07, 64), alu, PX, UST + .035, PZ); ekle(new T.CylinderGeometry(.15, .17, .27, 48), celik, 0, .2, 0, kol);
  kalk.position.y = .34; kol.add(kalk);
  const yol = new T.CatmullRomCurve3([[0, 0, -.42], [0, 0, 0], [0, 0, .6], [.075, -.01, 1.1], [.06, -.03, 1.6], [-.03, -.06, 2.0], [-.05, -.07, 2.12]].map(p => new T.Vector3(...p)));
  ekle(new T.TubeGeometry(yol, 90, .03, 20), celik, 0, 0, 0, kalk);
  ekle(new T.CylinderGeometry(.135, .135, .25, 48).rotateX(Math.PI / 2), alu, 0, 0, -.47, kalk); ekle(new T.CylinderGeometry(.139, .139, .07, 48).rotateX(Math.PI / 2), siyah, 0, 0, -.38, kalk);
  const bas = new T.Group(); bas.position.set(-.05, -.075, 2.12); bas.rotation.y = -.38; kalk.add(bas);
  ekle(kutu(.17, .035, .36, .04), siyah, 0, 0, .15, bas); ekle(kutu(.11, .075, .22, .02), new T.MeshPhysicalMaterial({ color: 0xb8863a, roughness: .3, clearcoat: 1 }), 0, -.07, .16, bas);
  ekle(new T.CylinderGeometry(.009, .003, .05, 10), celik, 0, -.085, .23, bas); const tut = ekle(new T.CylinderGeometry(.009, .009, .2, 10).rotateZ(Math.PI / 2), celik, .16, .02, .24, bas); tut.rotation.y = -.3;
  // düğmeler, sürgü
  ekle(new T.CylinderGeometry(.19, .2, .08, 64), celik, -1.93, UST + .04, 1.42); ekle(new T.CylinderGeometry(.09, .1, .06, 48), alu, -1.5, UST + .03, 1.53);
  ekle(kutu(.09, .012, 1.05, .04), siyah, 1.93, UST - .002, 1.02); ekle(kutu(.24, .07, .13, .025), celik, 1.93, UST, .95);
  const isik = ekle(new T.SphereGeometry(.028, 20, 14), new T.MeshStandardMaterial({ color: 0x331500, emissive: 0xffa63a, emissiveIntensity: 2.6 }), -1.93, UST + .01, 1.12);

  const kam = new T.PerspectiveCamera(28, 1, .1, 60), kon = new T.OrbitControls(kam, tuval);
  Object.assign(kon, { enableZoom: false, enablePan: false, enableDamping: true, minPolarAngle: .25, maxPolarAngle: 1.35, minAzimuthAngle: -.9, maxAzimuthAngle: .9, rotateSpeed: .55 });
  tuval.style.touchAction = 'pan-y';
  new ResizeObserver(() => {
    const G = tuval.clientWidth, B = tuval.clientHeight; if (!G || !B) return;
    const dar = G < 821; r.setSize(G, B, false); kam.aspect = G / B;
    // Geniş ekranda pikap, soldaki yazının yanındaki boşluğa ortalanır
    const solu = dar ? 0 : document.querySelector('.masa').getBoundingClientRect().right, bos = G - solu;
    const yatay = Math.tan(14 * Math.PI / 180) * bos / B, uzak = Math.max(2.95 / yatay, 2.35 / Math.tan(14 * Math.PI / 180) * .86) + 1.2;
    if (dar) kam.clearViewOffset(); else kam.setViewOffset(G, B, -solu / 2, 0, G, B);
    kon.target.set(0, .3, 0); kam.position.setFromSphericalCoords(uzak, .72, -.3).add(kon.target); kam.updateProjectionMatrix(); kon.update(); kirli = true;
  }).observe(tuval);

  // --- hareket: kol kalkar → plak yükselip döner, yeni etiketle iner → kol plağa konar
  let kirli = true, hiz = 0, hedefHiz = 0, sirada = null, t0 = null, degisti = false, R = 1.36, once = performance.now(), gor = true;
  const BOS = aci(2.02); kol.rotation.y = BOS; kalk.rotation.x = -.05;
  const yum = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  const YERDE = .038; // iğnenin plağa değdiği eğim
  let basla = [BOS, -.05];
  const cal = (...a) => { if (AZ) { yaz(...a); kol.rotation.y = aci(1.36); kalk.rotation.x = YERDE; kirli = true; return; } sirada = a; t0 = 0; degisti = false; basla = [kol.rotation.y, kalk.rotation.x]; };
  const kare = an => {
    if (!gor) return; requestAnimationFrame(kare);
    const dt = Math.min(.05, (an - once) / 1000); once = an;
    if (t0 !== null) {
      t0 += dt; const t = t0;
      kalk.rotation.x = t < 2.4 ? T.MathUtils.lerp(basla[1], -.07, yum(t / .4)) : T.MathUtils.lerp(-.07, YERDE, yum((t - 3.1) / .5));
      kol.rotation.y = t < 2.2 ? T.MathUtils.lerp(basla[0], BOS, yum((t - .3) / .6)) : T.MathUtils.lerp(BOS, aci(1.36), yum((t - 2.2) / .85));
      const u = yum((t - .8) / .7) - yum((t - 1.5) / .7); plak.position.y = .135 + u * .85; plak.rotation.x = yum((t - .85) / 1.25) * Math.PI * 2;
      if (t > 1.45 && !degisti) { degisti = true; yaz(...sirada); }
      hedefHiz = t > 2.1 ? 3.49 : .6; // 33⅓ devir/dk
      if (t > 3.7) { t0 = null; plak.rotation.x = 0; plak.position.y = .135; R = 1.36; }
      kirli = true;
    } else if (hedefHiz > 3) { R = Math.max(.62, R - dt * .004); kol.rotation.y = aci(R); kalk.rotation.x = YERDE + Math.sin(an * .0035) * .0012; }
    hiz += (hedefHiz - hiz) * Math.min(1, dt * 2.2);
    if (hiz > .001 && !AZ) { don.rotation.y -= hiz * dt; kirli = true; }
    if (kon.update()) kirli = true;
    if (kirli) { kirli = false; r.render(sahne, kam); }
  };
  new IntersectionObserver(k => { const g = k[0].isIntersecting; if (g && !gor) { gor = true; once = performance.now(); requestAnimationFrame(kare); } gor = g; }).observe(kap);
  if (!AZ) hedefHiz = .6;
  document.fonts?.load('700 60px Archivo').then(() => { if (!sirada) yaz('Bir şarkı seç', 'plak hazır', '#d9a441', ''); kirli = true; });
  requestAnimationFrame(kare);
  return { cal };
}
