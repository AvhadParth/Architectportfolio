/* ============================================================
   THREE.JS SCENE — void cube, construction, corridor, hub
   Camera travels through real 3D geometry, driven by scroll.
   ============================================================ */
(function(){
  const canvas = document.getElementById('three-canvas');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, isCoarsePointer?1.5:2));
  renderer.setSize(window.innerWidth, window.innerHeight);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, window.innerWidth/window.innerHeight, 0.1, 200);
  camera.position.set(0,0,6);

  scene.fog = new THREE.Fog(0xcfc9c2, 8, 55);

  /* ---------------- LIGHTS ---------------- */
  const ambient = new THREE.AmbientLight(0xffffff, 0.55);
  scene.add(ambient);
  const keyLight = new THREE.DirectionalLight(0xfff2e0, 0.9);
  keyLight.position.set(3,6,4);
  scene.add(keyLight);
  const rimLight = new THREE.PointLight(0x6b9fd4, 0.6, 60);
  rimLight.position.set(0,2,-40);
  scene.add(rimLight);

  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(1.4, 20, 20),
    new THREE.MeshStandardMaterial({color:0xf4f0e6, emissive:0xf4f0e6, emissiveIntensity:0.6})
  );
  moon.position.set(9, 12, -30);
  moon.visible = false;
  scene.add(moon);

  /* ---------------- VOID CUBE (6 individual face meshes) ---------------- */
  const cubeGroup = new THREE.Group();
  const faceColor = 0xc8c5c0;
  const faceDefs = [
    {pos:[0,0,0.6],  rot:[0,0,0],           normal:[0,0,1]},
    {pos:[0,0,-0.6], rot:[0,Math.PI,0],     normal:[0,0,-1]},
    {pos:[0.6,0,0],  rot:[0,Math.PI/2,0],   normal:[1,0,0]},
    {pos:[-0.6,0,0], rot:[0,-Math.PI/2,0],  normal:[-1,0,0]},
    {pos:[0,0.6,0],  rot:[-Math.PI/2,0,0],  normal:[0,1,0]},
    {pos:[0,-0.6,0], rot:[Math.PI/2,0,0],   normal:[0,-1,0]},
  ];
  const faceGeo = new THREE.PlaneGeometry(1.2,1.2);
  const cubeFaces = faceDefs.map(f=>{
    const mat = new THREE.MeshStandardMaterial({color:faceColor, transparent:true, opacity:1, roughness:.6, metalness:.15});
    const mesh = new THREE.Mesh(faceGeo, mat);
    mesh.position.set(...f.pos);
    mesh.rotation.set(...f.rot);
    mesh.userData.normal = f.normal;
    mesh.userData.homePos = f.pos.slice();
    cubeGroup.add(mesh);
    return mesh;
  });
  scene.add(cubeGroup);

  let exploded = false;
  function explodeCube(){
    if(exploded) return;
    exploded = true;
    cubeFaces.forEach((mesh,i)=>{
      const n = mesh.userData.normal;
      gsap.to(mesh.position, {
        x: mesh.position.x + n[0]*7,
        y: mesh.position.y + n[1]*7,
        z: mesh.position.z + n[2]*7,
        duration: 1.1, ease:'power3.out', delay:i*0.02
      });
      gsap.to(mesh.rotation, {
        x: mesh.rotation.x + n[0]*2,
        y: mesh.rotation.y + n[1]*2,
        z: mesh.rotation.z + (n[2]||0.3)*2,
        duration: 1.1, ease:'power2.out'
      });
      gsap.to(mesh.material, {opacity:0, duration:1.0, delay:0.15+i*0.02, ease:'power1.in'});
    });
  }
  window.ThreeScene = {
    explodeCube,
    toggleWireframe(on){
      scene.traverse(obj=>{
        if(obj.isMesh && obj.material){
          if(Array.isArray(obj.material)) obj.material.forEach(m=>m.wireframe=on);
          else obj.material.wireframe = on;
        }
      });
    },
    setNight(on){
      moon.visible = on;
      gsap.to(scene.fog.color, {
        r: on?0x05/255:0xcf/255, g: on?0x07/255:0xc9/255, b: on?0x12/255:0xc2/255,
        duration:2
      });
      gsap.to(ambient, {intensity: on?0.18:0.55, duration:2});
      gsap.to(keyLight, {intensity: on?0.15:0.9, duration:2});
      gsap.to(keyLight.color, {r: on?0.55:1, g: on?0.62:0.95, b: on?0.85:0.88, duration:2});
      gsap.to(rimLight, {intensity: on?1.1:0.6, duration:2});
    }
  };

  /* ---------------- FLOOR / WALLS / CEILING (construction → corridor) ---------------- */
  const buildGroup = new THREE.Group();
  scene.add(buildGroup);

  const floorMat = new THREE.MeshStandardMaterial({color:0xc8c5c0, roughness:.9});
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(7, 60), floorMat);
  floor.rotation.x = -Math.PI/2;
  floor.position.set(0,-1.6,-25);
  floor.scale.set(1,0.001,1);
  buildGroup.add(floor);

  const wallMat = new THREE.MeshStandardMaterial({color:0xb8b4af, roughness:.8});
  const wallGeo = new THREE.BoxGeometry(0.3, 4, 60);
  const wallL = new THREE.Mesh(wallGeo, wallMat);
  wallL.position.set(-3.2, 0.4, -25);
  wallL.material = wallL.material.clone();
  wallL.material.transparent = true; wallL.material.opacity = 0;
  buildGroup.add(wallL);
  const wallR = wallL.clone();
  wallR.material = wallMat.clone();
  wallR.material.transparent = true; wallR.material.opacity = 0;
  wallR.position.set(3.2, 0.4, -25);
  buildGroup.add(wallR);

  const ceilMat = new THREE.MeshStandardMaterial({color:0xeceae6, roughness:.5, transparent:true, opacity:0});
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(7,60), ceilMat);
  ceiling.rotation.x = Math.PI/2;
  ceiling.position.set(0,2.4,-25);
  buildGroup.add(ceiling);

  /* city blocks glimpsed through construction phase */
  const cityGroup = new THREE.Group();
  const cityHeights = [2,3.5,2.5,4.5,3,5,2.2,4];
  cityHeights.forEach((h,i)=>{
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.6,h,0.6), new THREE.MeshStandardMaterial({color:0x2b2926}));
    b.position.set(-4.8 + i*1.4, h/2 - 1.6, -30);
    b.scale.y = 0.001;
    cityGroup.add(b);
  });
  buildGroup.add(cityGroup);

  /* ---------------- DOOR CHAMBER (5 doorways) ---------------- */
  const doorChamber = new THREE.Group();
  doorChamber.position.set(0,0,-38);
  scene.add(doorChamber);
  const doorRoomIds = ['design','engineering','ailab','analytics','experimental'];
  const doorColors = [0xD4A76A, 0x6B9FD4, 0xEDEDED, 0xD4A76A, 0xE8A857];
  const doorFrames = [];
  for(let i=0;i<5;i++){
    const x = -10 + i*5;
    const frameMat = new THREE.MeshStandardMaterial({color:doorColors[i], emissive:doorColors[i], emissiveIntensity:.3, roughness:.4});
    const frame = new THREE.Mesh(new THREE.TorusGeometry(1.1,0.06,8,24), frameMat);
    frame.position.set(x, 0.6, -6);
    frame.rotation.y = Math.PI/2;
    frame.scale.set(0.001,0.001,0.001);
    frame.userData.room = doorRoomIds[i];
    frame.userData.baseEmissive = 0.3;
    doorChamber.add(frame);
    doorFrames.push(frame);
  }

  /* ---------------- HUB ROOM ---------------- */
  const hub = new THREE.Group();
  hub.position.set(0,0,-55);
  hub.scale.set(0.001,0.001,0.001);
  scene.add(hub);
  const hubFloor = new THREE.Mesh(new THREE.PlaneGeometry(16,16), new THREE.MeshStandardMaterial({color:0xC9A876, roughness:.8}));
  hubFloor.rotation.x = -Math.PI/2;
  hubFloor.position.y = -1.6;
  hub.add(hubFloor);
  const windowMat = new THREE.MeshStandardMaterial({color:0x9fc0dd, emissive:0x9fc0dd, emissiveIntensity:.25});
  const windowWall = new THREE.Mesh(new THREE.PlaneGeometry(10,6), windowMat);
  windowWall.position.set(0,1.4,-8);
  hub.add(windowWall);
  const deskMat = new THREE.MeshStandardMaterial({color:0x8a6b42, roughness:.6});
  const desk = new THREE.Mesh(new THREE.BoxGeometry(2.4,0.9,1.1), deskMat);
  desk.position.set(0,-1.1,-2);
  hub.add(desk);
  const hubSkyline = new THREE.Group();
  [1.4,2.4,1.8,3,2.1].forEach((h,i)=>{
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.8,h,0.4), new THREE.MeshStandardMaterial({color:0x2b3540}));
    b.position.set(-3.2+i*1.6, h/2-1.6+0.2, -7.6);
    hubSkyline.add(b);
  });
  hub.add(hubSkyline);

  /* ---------------- CAMERA PATH ---------------- */
  const keyframes = [
    {p:0.00, pos:[0,0,6],   look:[0,0,0]},
    {p:0.20, pos:[0,0.3,5], look:[0,0.3,0]},
    {p:0.40, pos:[0,0.5,3], look:[0,0.5,-2]},
    {p:0.72, pos:[0,0.5,-36], look:[0,0.5,-42]},
    {p:0.90, pos:[0,0.3,-46],look:[0,0.3,-55]},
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

      if(p>0.16 && !revealed.build){
        revealed.build = true;
        gsap.to(floor.scale, {y:1, duration:1.2, ease:'power2.out'});
        gsap.to(wallL.material, {opacity:1, duration:1, delay:.3});
        gsap.to(wallR.material, {opacity:1, duration:1, delay:.4});
        gsap.to(ceilMat, {opacity:1, duration:1, delay:.6});
        cityGroup.children.forEach((c,i)=> gsap.to(c.scale, {y:1, duration:.8, delay:.8+i*0.08, ease:'power2.out'}));
      }
      if(p>0.62 && !revealed.chamber){
        revealed.chamber = true;
        doorChamber.children.forEach((c,i)=> gsap.to(c.scale, {x:1,y:1,z:1, duration:.7, delay:i*0.08, ease:'back.out(2)'}));
      }
      if(p>0.86 && !revealed.hub){
        revealed.hub = true;
        gsap.to(hub.scale, {x:1,y:1,z:1, duration:1.1, ease:'power2.out'});
      }
    }
  });

  /* idle cube rotation + render loop */
  const clock = new THREE.Clock();
  function animate(){
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();
    if(!exploded && !reducedMotion){
      cubeGroup.rotation.y = Math.sin(t*0.5)*0.07;
      cubeGroup.rotation.x = Math.cos(t*0.4)*0.04;
    }
    if(!reducedMotion){
      doorChamber.children.forEach((c,i)=>{ c.rotation.z = t*0.3 + i; });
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
  const DOOR_PHASE_MIN = 0.55, DOOR_PHASE_MAX = 0.96;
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
      gsap.to(frame.material, {emissiveIntensity:.9, duration:.3});
      cursorEl.classList.add('magnet');
    } else {
      cursorEl.classList.remove('magnet');
    }
  }

  window.addEventListener('mousemove', (e)=>{
    if(isCoarsePointer) return;
    if(!inDoorPhase()){ if(hoveredFrame) setHover(null); return; }
    // skip if the HTML doorway cards are the direct hit target — they already handle their own hover
    if(e.target.closest && e.target.closest('.doorway')) { setHover(null); return; }
    updatePointer(e);
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(doorFrames);
    setHover(hits.length ? hits[0].object : null);
  });

  window.addEventListener('click', (e)=>{
    if(!inDoorPhase()) return;
    if(e.target.closest && e.target.closest('.doorway')) return; // HTML card already navigates
    updatePointer(e);
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(doorFrames);
    if(hits.length){
      const room = hits[0].object.userData.room;
      window.dispatchEvent(new CustomEvent('three-door-click', {detail:{room}}));
    }
  });
})();
