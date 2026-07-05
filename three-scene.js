/* ============================================================
   THREE.JS SCENE v2 — heavier materials, real shadows, denser
   detail, tighter pacing. Void → Construction → Corridor → Hub.
   ============================================================ */
(function(){
  const canvas = document.getElementById('three-canvas');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;

  const renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, isCoarsePointer?1.5:2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  if('toneMapping' in renderer){
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
  }
  if('outputColorSpace' in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, window.innerWidth/window.innerHeight, 0.1, 200);
  camera.position.set(0,0,6);
  scene.fog = new THREE.Fog(0x9c968d, 6, 50);

  /* ---------------- PROCEDURAL TEXTURES ---------------- */
  function makeCanvasTexture(draw, w=256, h=256){
    const c = document.createElement('canvas'); c.width=w; c.height=h;
    const ctx = c.getContext('2d');
    draw(ctx,w,h);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }
  const concreteTex = makeCanvasTexture((ctx,w,h)=>{
    ctx.fillStyle = '#b9b4ac'; ctx.fillRect(0,0,w,h);
    for(let i=0;i<2600;i++){
      const x=Math.random()*w, y=Math.random()*h, r=Math.random()*1.4;
      const v = Math.random();
      ctx.fillStyle = v>0.5 ? 'rgba(60,55,48,'+(Math.random()*0.12)+')' : 'rgba(255,252,244,'+(Math.random()*0.18)+')';
      ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill();
    }
    ctx.strokeStyle='rgba(40,36,30,0.08)'; ctx.lineWidth=1;
    for(let i=0;i<6;i++){ ctx.beginPath(); ctx.moveTo(Math.random()*w,0); ctx.lineTo(Math.random()*w,h); ctx.stroke(); }
  });
  concreteTex.repeat.set(3,18);

  const metalTex = makeCanvasTexture((ctx,w,h)=>{
    const grad = ctx.createLinearGradient(0,0,0,h);
    grad.addColorStop(0,'#cfccc6'); grad.addColorStop(.5,'#9a968f'); grad.addColorStop(1,'#c4c1ba');
    ctx.fillStyle=grad; ctx.fillRect(0,0,w,h);
    ctx.globalAlpha=.35;
    for(let i=0;i<220;i++){
      const y=Math.random()*h;
      ctx.strokeStyle = Math.random()>0.5 ? '#ffffff':'#4a4640';
      ctx.lineWidth=Math.random()*0.8;
      ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(w,y+ (Math.random()-0.5)*4); ctx.stroke();
    }
    ctx.globalAlpha=1;
  }, 128, 512);
  metalTex.repeat.set(1,12);

  const panelTex = makeCanvasTexture((ctx,w,h)=>{
    ctx.fillStyle='#1c2128'; ctx.fillRect(0,0,w,h);
    ctx.strokeStyle='rgba(107,159,212,0.25)'; ctx.lineWidth=2;
    for(let i=0;i<w;i+=32){ ctx.beginPath(); ctx.moveTo(i,0); ctx.lineTo(i,h); ctx.stroke(); }
    for(let i=0;i<h;i+=32){ ctx.beginPath(); ctx.moveTo(0,i); ctx.lineTo(w,i); ctx.stroke(); }
  }, 256, 256);
  panelTex.repeat.set(4,4);

  function makeGlowSprite(color, size=6){
    const tex = makeCanvasTexture((ctx,w,h)=>{
      const grad = ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
      grad.addColorStop(0,'rgba(255,255,255,0.9)');
      grad.addColorStop(0.4,color);
      grad.addColorStop(1,'rgba(0,0,0,0)');
      ctx.fillStyle=grad; ctx.fillRect(0,0,w,h);
    },128,128);
    const mat = new THREE.SpriteMaterial({map:tex, transparent:true, blending:THREE.AdditiveBlending, depthWrite:false});
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(size,size,1);
    return sprite;
  }

  /* ---------------- LIGHTS (three-point + practicals) ---------------- */
  const ambient = new THREE.AmbientLight(0xfff2e0, 0.32);
  scene.add(ambient);

  const keyLight = new THREE.DirectionalLight(0xfff2e0, 1.4);
  keyLight.position.set(4,7,5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024,1024);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 40;
  keyLight.shadow.camera.left = -12; keyLight.shadow.camera.right = 12;
  keyLight.shadow.camera.top = 12; keyLight.shadow.camera.bottom = -12;
  keyLight.shadow.bias = -0.002;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0x8fb4d9, 0.35);
  fillLight.position.set(-5,3,-2);
  scene.add(fillLight);

  const rimLight = new THREE.PointLight(0x6b9fd4, 1.1, 60, 2);
  rimLight.position.set(0,2.4,-40);
  scene.add(rimLight);

  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(1.4, 24, 24),
    new THREE.MeshStandardMaterial({color:0xf4f0e6, emissive:0xf4f0e6, emissiveIntensity:0.7})
  );
  moon.position.set(9, 12, -30);
  moon.visible = false;
  scene.add(moon);

  /* ---------------- GROUND CONTACT SHADOW (void) ---------------- */
  const contactShadow = new THREE.Mesh(
    new THREE.CircleGeometry(1.6, 32),
    new THREE.MeshBasicMaterial({
      map: makeCanvasTexture((ctx,w,h)=>{
        const g = ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
        g.addColorStop(0,'rgba(20,18,15,0.45)'); g.addColorStop(1,'rgba(20,18,15,0)');
        ctx.fillStyle=g; ctx.fillRect(0,0,w,h);
      },128,128),
      transparent:true
    })
  );
  contactShadow.rotation.x = -Math.PI/2;
  contactShadow.position.set(0,-0.95,0);
  scene.add(contactShadow);

  /* ---------------- VOID CUBE (6 detailed face meshes + edges) ---------------- */
  const cubeGroup = new THREE.Group();
  const faceDefs = [
    {pos:[0,0,0.75],  rot:[0,0,0],           normal:[0,0,1]},
    {pos:[0,0,-0.75], rot:[0,Math.PI,0],     normal:[0,0,-1]},
    {pos:[0.75,0,0],  rot:[0,Math.PI/2,0],   normal:[1,0,0]},
    {pos:[-0.75,0,0], rot:[0,-Math.PI/2,0],  normal:[-1,0,0]},
    {pos:[0,0.75,0],  rot:[-Math.PI/2,0,0],  normal:[0,1,0]},
    {pos:[0,-0.75,0], rot:[Math.PI/2,0,0],   normal:[0,-1,0]},
  ];
  const faceGeo = new THREE.PlaneGeometry(1.5,1.5,4,4);
  const edgeGeo = new THREE.EdgesGeometry(new THREE.PlaneGeometry(1.5,1.5));
  const cubeFaces = [];
  faceDefs.forEach(f=>{
    const mat = new THREE.MeshPhysicalMaterial({
      color:0xd8d5cf, transparent:true, opacity:1, roughness:.42, metalness:.25,
      clearcoat:.3, clearcoatRoughness:.4
    });
    const mesh = new THREE.Mesh(faceGeo, mat);
    mesh.position.set(...f.pos);
    mesh.rotation.set(...f.rot);
    mesh.castShadow = true; mesh.receiveShadow = true;
    mesh.userData.normal = f.normal;
    cubeGroup.add(mesh);
    cubeFaces.push(mesh);

    const edgeMat = new THREE.LineBasicMaterial({color:0x2a2722, transparent:true, opacity:.5});
    const edges = new THREE.LineSegments(edgeGeo, edgeMat);
    edges.position.copy(mesh.position);
    edges.rotation.copy(mesh.rotation);
    cubeGroup.add(edges);
    mesh.userData.edges = edges;
  });
  cubeGroup.position.y = 0.05;
  scene.add(cubeGroup);

  const cubeGlow = makeGlowSprite('rgba(212,167,106,0.55)', 5.5);
  cubeGlow.position.set(0,0.05,0);
  cubeGlow.material.opacity = 0;
  scene.add(cubeGlow);

  let exploded = false;
  function explodeCube(){
    if(exploded) return;
    exploded = true;
    gsap.to(cubeGlow.material, {opacity:0.9, duration:.5, ease:'power2.out'});
    gsap.to(cubeGlow.scale, {x:16,y:16,z:16, duration:1.4, ease:'power2.out'});
    gsap.to(contactShadow.material, {opacity:0, duration:.8});
    cubeFaces.forEach((mesh,i)=>{
      const n = mesh.userData.normal;
      const edges = mesh.userData.edges;
      gsap.to([mesh.position, edges.position], {
        x: mesh.position.x + n[0]*8,
        y: mesh.position.y + n[1]*8,
        z: mesh.position.z + n[2]*8,
        duration: 1.2, ease:'power3.out', delay:i*0.025
      });
      gsap.to([mesh.rotation, edges.rotation], {
        x: mesh.rotation.x + n[0]*2.4,
        y: mesh.rotation.y + n[1]*2.4,
        z: mesh.rotation.z + (n[2]||0.3)*2.4,
        duration: 1.2, ease:'power2.out'
      });
      gsap.to(mesh.material, {opacity:0, duration:1.0, delay:0.2+i*0.025, ease:'power1.in'});
      gsap.to(edges.material, {opacity:0, duration:1.0, delay:0.2+i*0.025});
    });
  }

  /* ---------------- FLOOR / WALLS / CEILING (construction → corridor) ---------------- */
  const buildGroup = new THREE.Group();
  scene.add(buildGroup);

  const floorMat = new THREE.MeshStandardMaterial({map:concreteTex, roughness:.85, metalness:.05});
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(7, 60), floorMat);
  floor.rotation.x = -Math.PI/2;
  floor.position.set(0,-1.6,-25);
  floor.receiveShadow = true;
  floor.scale.set(1,0.001,1);
  buildGroup.add(floor);

  const wallMat = new THREE.MeshStandardMaterial({map:metalTex, roughness:.55, metalness:.5, transparent:true, opacity:0});
  const wallGeo = new THREE.BoxGeometry(0.3, 4, 60);
  const wallL = new THREE.Mesh(wallGeo, wallMat.clone());
  wallL.position.set(-3.2, 0.4, -25);
  wallL.castShadow = true; wallL.receiveShadow = true;
  buildGroup.add(wallL);
  const wallR = new THREE.Mesh(wallGeo, wallMat.clone());
  wallR.position.set(3.2, 0.4, -25);
  wallR.castShadow = true; wallR.receiveShadow = true;
  buildGroup.add(wallR);

  const ceilMat = new THREE.MeshStandardMaterial({color:0xe4e0d8, roughness:.6, transparent:true, opacity:0});
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(7,60), ceilMat);
  ceiling.rotation.x = Math.PI/2;
  ceiling.position.set(0,2.4,-25);
  buildGroup.add(ceiling);

  /* ceiling light fixtures along the corridor for rhythm/detail */
  const fixtureGroup = new THREE.Group();
  for(let i=0;i<9;i++){
    const z = -3 - i*5.5;
    const fixture = new THREE.Mesh(
      new THREE.BoxGeometry(1.4,0.08,0.4),
      new THREE.MeshStandardMaterial({color:0xfff8ec, emissive:0xfff2d0, emissiveIntensity:1.4})
    );
    fixture.position.set(0, 2.35, z);
    fixtureGroup.add(fixture);
    const fl = new THREE.PointLight(0xfff2d0, 0.55, 8, 2);
    fl.position.set(0, 2.2, z);
    fixtureGroup.add(fl);
  }
  buildGroup.add(fixtureGroup);

  /* city blocks glimpsed through construction phase, with lit windows */
  const cityGroup = new THREE.Group();
  const cityHeights = [2,3.5,2.5,4.5,3,5,2.2,4];
  cityHeights.forEach((h,i)=>{
    const b = new THREE.Mesh(
      new THREE.BoxGeometry(0.6,h,0.6),
      new THREE.MeshStandardMaterial({color:0x232019, roughness:.7, emissive:0xffcf8a, emissiveIntensity:0.06})
    );
    b.position.set(-4.8 + i*1.4, h/2 - 1.6, -30);
    b.castShadow = true;
    b.scale.y = 0.001;
    cityGroup.add(b);
  });
  buildGroup.add(cityGroup);

  /* drifting dust particles for atmosphere */
  const dustCount = 260;
  const dustGeo = new THREE.BufferGeometry();
  const dustPos = new Float32Array(dustCount*3);
  for(let i=0;i<dustCount;i++){
    dustPos[i*3] = (Math.random()-0.5)*7;
    dustPos[i*3+1] = Math.random()*3 -1.4;
    dustPos[i*3+2] = -Math.random()*55;
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos,3));
  const dustMat = new THREE.PointsMaterial({color:0xfff2d8, size:0.02, transparent:true, opacity:.5});
  const dust = new THREE.Points(dustGeo, dustMat);
  buildGroup.add(dust);

  /* ---------------- DOOR CHAMBER (5 doorways) ---------------- */
  const doorChamber = new THREE.Group();
  doorChamber.position.set(0,0,-38);
  scene.add(doorChamber);
  const doorRoomIds = ['design','engineering','ailab','analytics','experimental'];
  const doorColors = [0xD4A76A, 0x6B9FD4, 0xEDEDED, 0xD4A76A, 0xE8A857];
  const doorFrames = [];
  for(let i=0;i<5;i++){
    const x = -10 + i*5;
    const frameMat = new THREE.MeshStandardMaterial({color:doorColors[i], emissive:doorColors[i], emissiveIntensity:.45, roughness:.35, metalness:.4});
    const frame = new THREE.Mesh(new THREE.TorusGeometry(1.1,0.07,10,28), frameMat);
    frame.position.set(x, 0.6, -6);
    frame.rotation.y = Math.PI/2;
    frame.castShadow = true;
    frame.scale.set(0.001,0.001,0.001);
    frame.userData.room = doorRoomIds[i];
    frame.userData.baseEmissive = 0.45;
    doorChamber.add(frame);
    doorFrames.push(frame);

    const glow = makeGlowSprite('rgba('+((doorColors[i]>>16)&255)+','+((doorColors[i]>>8)&255)+','+(doorColors[i]&255)+',0.5)', 2.6);
    glow.position.set(x,0.6,-6);
    doorChamber.add(glow);
  }
  const chamberFloor = new THREE.Mesh(new THREE.PlaneGeometry(26,10), new THREE.MeshStandardMaterial({map:concreteTex, roughness:.9}));
  chamberFloor.rotation.x = -Math.PI/2;
  chamberFloor.position.set(0,-1.6,-6);
  chamberFloor.receiveShadow = true;
  doorChamber.add(chamberFloor);

  /* ---------------- HUB ROOM ---------------- */
  const hub = new THREE.Group();
  hub.position.set(0,0,-55);
  hub.scale.set(0.001,0.001,0.001);
  scene.add(hub);
  const hubFloor = new THREE.Mesh(new THREE.PlaneGeometry(16,16), new THREE.MeshStandardMaterial({map:metalTex, color:0xC9A876, roughness:.7}));
  hubFloor.rotation.x = -Math.PI/2;
  hubFloor.position.y = -1.6;
  hubFloor.receiveShadow = true;
  hub.add(hubFloor);
  const windowMat = new THREE.MeshStandardMaterial({color:0x9fc0dd, emissive:0x9fc0dd, emissiveIntensity:.3});
  const windowWall = new THREE.Mesh(new THREE.PlaneGeometry(10,6), windowMat);
  windowWall.position.set(0,1.4,-8);
  hub.add(windowWall);
  const deskMat = new THREE.MeshStandardMaterial({color:0x8a6b42, roughness:.5, metalness:.1});
  const desk = new THREE.Mesh(new THREE.BoxGeometry(2.4,0.9,1.1), deskMat);
  desk.position.set(0,-1.1,-2);
  desk.castShadow = true; desk.receiveShadow = true;
  hub.add(desk);
  const deskLamp = new THREE.PointLight(0xfff0d0, 0.8, 6, 2);
  deskLamp.position.set(0.8,-0.3,-2);
  hub.add(deskLamp);
  const hubSkyline = new THREE.Group();
  [1.4,2.4,1.8,3,2.1,2.8,1.6].forEach((h,i)=>{
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.7,h,0.4), new THREE.MeshStandardMaterial({color:0x232935, emissive:0xffd9a0, emissiveIntensity:0.18}));
    b.position.set(-3.6+i*1.3, h/2-1.6+0.2, -7.6);
    hubSkyline.add(b);
  });
  hub.add(hubSkyline);

  /* ---------------- CAMERA PATH (compressed void/construction) ---------------- */
  const keyframes = [
    {p:0.00, pos:[0,0,6],    look:[0,0.05,0]},
    {p:0.10, pos:[0,0.25,4.6],look:[0,0.3,0]},
    {p:0.28, pos:[0,0.5,3],  look:[0,0.5,-2]},
    {p:0.66, pos:[0,0.5,-36],look:[0,0.5,-42]},
    {p:0.88, pos:[0,0.3,-46],look:[0,0.3,-55]},
    {p:1.00, pos:[0,0.1,-56],look:[0,0.1,-63]},
  ];
  function lerp(a,b,t){return a+(b-a)*t;}
  function smoothstep(t){ return t*t*(3-2*t); }
  function applyCamera(p){
    let k0=keyframes[0], k1=keyframes[keyframes.length-1];
    for(let i=0;i<keyframes.length-1;i++){
      if(p>=keyframes[i].p && p<=keyframes[i+1].p){ k0=keyframes[i]; k1=keyframes[i+1]; break; }
    }
    const span = (k1.p-k0.p) || 1;
    const tRaw = Math.min(1,Math.max(0,(p-k0.p)/span));
    const t = smoothstep(tRaw);
    const pos = k0.pos.map((v,i)=>lerp(v,k1.pos[i],t));
    const look = k0.look.map((v,i)=>lerp(v,k1.look[i],t));
    camera.position.set(pos[0],pos[1],pos[2]);
    camera.lookAt(look[0],look[1],look[2]);
  }
  applyCamera(0);

  /* ---------------- SCROLL-DRIVEN REVEALS ---------------- */
  const revealed = {build:false, chamber:false, hub:false};
  let currentProgress = 0;
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.create({
    trigger:'#void', start:'top top',
    endTrigger:'#lab', end:'bottom bottom',
    scrub:true,
    onUpdate: self=>{
      const p = self.progress;
      currentProgress = p;
      applyCamera(p);

      if(p>0.07 && !revealed.build){
        revealed.build = true;
        gsap.to(floor.scale, {y:1, duration:1, ease:'power2.out'});
        gsap.to(wallL.material, {opacity:1, duration:.9, delay:.25});
        gsap.to(wallR.material, {opacity:1, duration:.9, delay:.32});
        gsap.to(ceilMat, {opacity:1, duration:.9, delay:.5});
        cityGroup.children.forEach((c,i)=> gsap.to(c.scale, {y:1, duration:.7, delay:.65+i*0.06, ease:'power2.out'}));
      }
      if(p>0.58 && !revealed.chamber){
        revealed.chamber = true;
        doorFrames.forEach((c,i)=> gsap.to(c.scale, {x:1,y:1,z:1, duration:.6, delay:i*0.07, ease:'back.out(2)'}));
      }
      if(p>0.83 && !revealed.hub){
        revealed.hub = true;
        gsap.to(hub.scale, {x:1,y:1,z:1, duration:1, ease:'power2.out'});
      }
    }
  });

  /* ---------------- RENDER LOOP ---------------- */
  const clock = new THREE.Clock();
  function animate(){
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();
    if(!exploded && !reducedMotion){
      cubeGroup.rotation.y = Math.sin(t*0.5)*0.09;
      cubeGroup.rotation.x = Math.cos(t*0.4)*0.05;
    }
    if(!reducedMotion){
      doorFrames.forEach((c,i)=>{ c.rotation.z = t*0.3 + i; });
      fixtureGroup.children.forEach((f,i)=>{
        if(f.isPointLight) f.intensity = 0.5 + Math.sin(t*1.5+i)*0.08;
      });
      const dp = dust.geometry.attributes.position.array;
      for(let i=0;i<dustCount;i++){ dp[i*3+1] += 0.0009; if(dp[i*3+1] > 1.6) dp[i*3+1] = -1.4; }
      dust.geometry.attributes.position.needsUpdate = true;
    }
    renderer.render(scene, camera);
  }
  animate();

  window.addEventListener('resize', ()=>{
    camera.aspect = window.innerWidth/window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  /* ---------------- RAYCAST INTERACTION ON DOOR FRAMES ---------------- */
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const cursorEl = document.getElementById('cursor');
  const DOOR_PHASE_MIN = 0.52, DOOR_PHASE_MAX = 0.96;
  let hoveredFrame = null;

  function inDoorPhase(){ return currentProgress > DOOR_PHASE_MIN && currentProgress < DOOR_PHASE_MAX; }
  function updatePointer(e){
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  }
  function setHover(frame){
    if(hoveredFrame === frame) return;
    if(hoveredFrame){
      gsap.to(hoveredFrame.scale, {x:1,y:1,z:1, duration:.3, ease:'power2.out'});
      gsap.to(hoveredFrame.material, {emissiveIntensity: hoveredFrame.userData.baseEmissive, duration:.3});
    }
    hoveredFrame = frame;
    if(frame){
      gsap.to(frame.scale, {x:1.18,y:1.18,z:1.18, duration:.3, ease:'power2.out'});
      gsap.to(frame.material, {emissiveIntensity:1.1, duration:.3});
      cursorEl.classList.add('magnet');
    } else {
      cursorEl.classList.remove('magnet');
    }
  }
  window.addEventListener('mousemove', (e)=>{
    if(isCoarsePointer) return;
    if(!inDoorPhase()){ if(hoveredFrame) setHover(null); return; }
    if(e.target.closest && e.target.closest('.doorway')) { setHover(null); return; }
    updatePointer(e);
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(doorFrames);
    setHover(hits.length ? hits[0].object : null);
  });
  window.addEventListener('click', (e)=>{
    if(!inDoorPhase()) return;
    if(e.target.closest && e.target.closest('.doorway')) return;
    updatePointer(e);
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(doorFrames);
    if(hits.length){
      window.dispatchEvent(new CustomEvent('three-door-click', {detail:{room: hits[0].object.userData.room}}));
    }
  });

  /* ---------------- PUBLIC API ---------------- */
  window.ThreeScene = {
    explodeCube,
    toggleWireframe(on){
      scene.traverse(obj=>{
        if(obj.isMesh && obj.material){
          if(Array.isArray(obj.material)) obj.material.forEach(m=>m.wireframe=on);
          else if('wireframe' in obj.material) obj.material.wireframe = on;
        }
      });
    },
    setNight(on){
      moon.visible = on;
      gsap.to(scene.fog.color, {
        r: on?0x05/255:0x9c/255, g: on?0x07/255:0x96/255, b: on?0x12/255:0x8d/255,
        duration:2
      });
      gsap.to(ambient, {intensity: on?0.1:0.32, duration:2});
      gsap.to(keyLight, {intensity: on?0.2:1.4, duration:2});
      gsap.to(keyLight.color, {r: on?0.55:1, g: on?0.62:0.95, b: on?0.85:0.88, duration:2});
      gsap.to(rimLight, {intensity: on?1.6:1.1, duration:2});
    }
  };
})();
