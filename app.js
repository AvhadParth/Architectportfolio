gsap.registerPlugin(ScrollTrigger);
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------------- CURSOR ---------------- */
const cursor = document.getElementById('cursor');
window.addEventListener('mousemove', e=>{
  gsap.to(cursor,{x:e.clientX,y:e.clientY,duration:.15,ease:'power2.out'});
});
document.querySelectorAll('.doorway,.lab-object,.eng-card,#note-submit,#sound-toggle,a').forEach(el=>{
  el.addEventListener('mouseenter',()=>cursor.classList.add('magnet'));
  el.addEventListener('mouseleave',()=>cursor.classList.remove('magnet'));
});

/* ---------------- AUDIO (lightweight, generated) ---------------- */
let audioCtx=null, audioOn=false;
function unlockAudio(){
  if(!audioCtx){audioCtx=new (window.AudioContext||window.webkitAudioContext)();}
}
function ping(freq=440,dur=.18,type='sine',vol=.05){
  if(!audioOn||!audioCtx) return;
  const o=audioCtx.createOscillator(), g=audioCtx.createGain();
  o.type=type;o.frequency.value=freq;
  g.gain.setValueAtTime(vol,audioCtx.currentTime);
  g.gain.exponentialRampToValueAtTime(.0001,audioCtx.currentTime+dur);
  o.connect(g);g.connect(audioCtx.destination);
  o.start();o.stop(audioCtx.currentTime+dur);
}
document.getElementById('sound-toggle').addEventListener('click',(e)=>{
  unlockAudio();
  audioOn=!audioOn;
  e.target.textContent = audioOn ? '♪' : '◌';
  if(audioOn) ping(600,.2);
});

/* ---------------- VOID / CUBE SEQUENCE ---------------- */
const voidSection=document.getElementById('void');
const voidText=document.getElementById('voidText');
const voidHint=document.getElementById('voidHint');
let exploded=false;

gsap.to(voidText,{opacity:1,duration:1.2,delay:.6,ease:'power1.out'});
gsap.to(voidHint,{opacity:.55,duration:1,delay:2.2,ease:'power1.out'});

voidSection.addEventListener('mouseenter', unlockAudio);

voidSection.addEventListener('click',()=>{
  if(exploded) return;
  exploded=true;
  unlockAudio(); audioOn=true; document.getElementById('sound-toggle').textContent='♪';
  ping(700,.35,'sine',.06);
  gsap.to(voidText,{opacity:0,duration:.5});
  gsap.to(voidHint,{opacity:0,duration:.3});

  if(window.ThreeScene) window.ThreeScene.explodeCube();

  setTimeout(()=>{
    window.scrollTo({top:window.innerHeight, behavior:'smooth'});
  },900);
});

/* ---------------- CONSTRUCTION CAPTIONS ---------------- */
const buildCaption=document.getElementById('buildCaption');
const captions=["A floor. A foundation.","A frame. A structure.","Light. Perspective."];
let capIndex=0;

ScrollTrigger.create({
  trigger:'#construction',
  start:'top 70%',
  once:true,
  onEnter:()=>{
    gsap.to(buildCaption,{opacity:1,duration:.6,onComplete:cycleCaption});
  }
});
function cycleCaption(){
  if(capIndex>=captions.length) { gsap.to(buildCaption,{opacity:0,duration:.6}); return; }
  buildCaption.textContent=captions[capIndex];
  gsap.fromTo(buildCaption,{opacity:0},{opacity:1,duration:.5,onComplete:()=>{
    setTimeout(()=>{
      gsap.to(buildCaption,{opacity:0,duration:.5,onComplete:()=>{capIndex++;cycleCaption();}});
    },1100);
  }});
}

/* ---------------- CORRIDOR REVEAL ---------------- */
ScrollTrigger.create({
  trigger:'#corridor', start:'top 65%', once:true,
  onEnter:()=>{
    gsap.to('#corridorTitle',{opacity:1,y:0,duration:.8,ease:'power2.out'});
    gsap.to('.doorway',{opacity:1,y:0,duration:.7,stagger:.1,ease:'power3.out',delay:.2});
  }
});

document.querySelectorAll('.doorway').forEach(d=>{
  d.addEventListener('click',()=>{
    ping(500,.15,'triangle',.04);
    const room=document.getElementById(d.dataset.room);
    if(room) room.scrollIntoView({behavior:'smooth'});
  });
});

/* clicks/hover on the actual 3D door meshes, raycast in three-scene.js */
window.addEventListener('three-door-click', (e)=>{
  ping(500,.15,'triangle',.04);
  const room=document.getElementById(e.detail.room);
  if(room) room.scrollIntoView({behavior:'smooth'});
});

/* ---------------- HUB: LAB OBJECT NAVIGATION ---------------- */
document.querySelectorAll('.lab-object[data-scroll]').forEach(o=>{
  o.addEventListener('click',()=>{
    const target=document.getElementById(o.dataset.scroll);
    if(target) target.scrollIntoView({behavior:'smooth'});
  });
});

/* aviation easter egg */
let aviationClicks=0;
const aviationEl=document.getElementById('aviation-egg');
aviationEl.addEventListener('click',()=>{
  aviationClicks++;
  ping(880,.12,'sine',.03);
  if(aviationClicks>=3){
    document.body.style.setProperty('--bg','#0a0e14');
    document.body.style.setProperty('--fg','#dff0ff');
    gsap.to(document.body,{backgroundColor:'#0a0e14',color:'#dff0ff',duration:.8});
    document.querySelectorAll('.room-title,.lab-heading').forEach(t=>{
      t.style.fontFamily="'JetBrains Mono', monospace";
      t.style.letterSpacing='.15em';
    });
    aviationEl.querySelector('h4').textContent='FLIGHT DECK MODE — ENGAGED';
    aviationEl.querySelector('p').textContent='Cockpit ambience active. Nod to the Flight Deck portfolio.';
    aviationClicks=0;
  }
});

/* ---------------- ROOM REVEALS ---------------- */
document.querySelectorAll('.room').forEach(room=>{
  const items=room.querySelectorAll('.room-eyebrow,.room-title,.room-sub,.eng-card,.design-layout,.sticky,.metric-pair,.net-vis,.pipeline,.loss-wrap,.gh-panel,.half-built');
  gsap.set(items,{opacity:0,y:24});
  ScrollTrigger.create({
    trigger:room, start:'top 75%', once:true,
    onEnter:()=>{
      gsap.to(items,{opacity:1,y:0,duration:.8,stagger:.08,ease:'power2.out'});
    }
  });
});

/* fidelity track cycle (Design Studio) */
ScrollTrigger.create({
  trigger:'#design', start:'top 60%', once:true,
  onEnter:()=>{
    const steps=document.querySelectorAll('.fidelity-step');
    let i=0;
    const iv=setInterval(()=>{
      steps.forEach(s=>s.classList.remove('on'));
      steps[i].classList.add('on');
      i=(i+1)%steps.length;
    },1400);
  }
});

/* ---------------- LOSS CURVE DRAW-IN (AI Lab) ---------------- */
ScrollTrigger.create({
  trigger:'#ailab', start:'top 55%', once:true,
  onEnter:()=>{
    const path=document.getElementById('lossPath');
    if(path) gsap.to(path,{strokeDashoffset:0,duration:1.8,ease:'power2.inOut',delay:.3});
  }
});

/* ---------------- ANALYTICS: GITHUB ACTIVITY + REACTIVE BARS ---------------- */
(async function buildGithubPanel(){
  const grid=document.getElementById('ghGrid');
  if(!grid) return;
  const days=182; // ~26 weeks
  let levels=new Array(days).fill(0);
  try{
    const res=await fetch('https://api.github.com/users/AvhadParth/events/public');
    if(res.ok){
      const events=await res.json();
      const counts={};
      events.forEach(ev=>{
        const day=ev.created_at.slice(0,10);
        counts[day]=(counts[day]||0)+1;
      });
      const today=new Date();
      levels=levels.map((_,i)=>{
        const d=new Date(today); d.setDate(today.getDate()-(days-1-i));
        const key=d.toISOString().slice(0,10);
        const c=counts[key]||0;
        return c===0?0:c<2?1:c<4?2:3;
      });
    } else { throw new Error('rate-limited'); }
  }catch(err){
    // graceful fallback: generated activity pattern, not claiming to be real data
    for(let i=0;i<days;i++){
      const r=Math.random();
      levels[i]= r>0.82?3: r>0.62?2: r>0.4?1:0;
    }
  }
  grid.innerHTML='';
  levels.forEach(l=>{
    const cell=document.createElement('div');
    cell.className='gh-cell'+(l>0?' l'+l:'');
    grid.appendChild(cell);
  });
})();

const analyticsSection=document.getElementById('analytics');
const barBefore=document.getElementById('barBefore');
const barAfter=document.getElementById('barAfter');
if(analyticsSection){
  analyticsSection.addEventListener('mousemove',(e)=>{
    const rect=analyticsSection.getBoundingClientRect();
    const px=(e.clientX-rect.left)/rect.width; // 0..1
    const wobble=(px-0.5)*24;
    gsap.to(barBefore,{height:(200+wobble)+'px',duration:.4,ease:'power2.out'});
    gsap.to(barAfter,{height:(140-wobble*0.6)+'px',duration:.4,ease:'power2.out'});
  });
  analyticsSection.addEventListener('mouseleave',()=>{
    gsap.to(barBefore,{height:'200px',duration:.6,ease:'power2.out'});
    gsap.to(barAfter,{height:'140px',duration:.6,ease:'power2.out'});
  });
}


const netSvg=document.getElementById('netSvg');
(function buildNet(){
  const layers=[3,5,5,2];
  const layerX=[80,320,580,820];
  const nodes=[];
  layers.forEach((count,li)=>{
    const gap=180/(count+1);
    for(let i=0;i<count;i++){
      nodes.push({x:layerX[li], y: gap*(i+1)+20, layer:li});
    }
  });
  let svgMarkup='';
  for(let l=0;l<layers.length-1;l++){
    const a=nodes.filter(n=>n.layer===l);
    const b=nodes.filter(n=>n.layer===l+1);
    a.forEach(n1=>{
      b.forEach(n2=>{
        svgMarkup+=`<line x1="${n1.x}" y1="${n1.y}" x2="${n2.x}" y2="${n2.y}" stroke="#6B9FD4" stroke-width="0.6" opacity="0.18"/>`;
      });
    });
  }
  nodes.forEach((n,i)=>{
    svgMarkup+=`<circle cx="${n.x}" cy="${n.y}" r="6" fill="#6B9FD4" opacity="0.85"><animate attributeName="opacity" values="0.4;1;0.4" dur="${2+ (i%3)}s" repeatCount="indefinite"/></circle>`;
  });
  netSvg.innerHTML=svgMarkup;
})();

/* ---------------- EXPERIMENTAL: sticky note ---------------- */
document.getElementById('note-submit').addEventListener('click',()=>{
  const val=document.getElementById('note-input').value.trim();
  const echo=document.getElementById('note-echo');
  if(!val){return;}
  ping(660,.15,'square',.03);
  echo.textContent='Pinned to the wall. (Not stored anywhere — this is a moment, not a database.)';
  gsap.fromTo(echo,{opacity:0},{opacity:.8,duration:.5});
  document.getElementById('note-input').value='';
});

/* ---------------- PROGRESS RAIL ---------------- */
const railIds=['void','construction','corridor','lab','design','engineering','ailab','analytics','experimental','contact'];
const rail=document.getElementById('rail');
railIds.forEach(id=>{
  const dot=document.createElement('div');
  dot.className='rail-dot';
  dot.dataset.id=id;
  dot.tabIndex=0;
  dot.setAttribute('role','button');
  dot.setAttribute('aria-label','Jump to '+id+' section');
  dot.addEventListener('click',()=>document.getElementById(id).scrollIntoView({behavior:'smooth'}));
  rail.appendChild(dot);
});
ScrollTrigger.create({
  trigger:'#construction', start:'top 90%',
  onEnter:()=>rail.classList.add('show'), onLeaveBack:()=>rail.classList.remove('show')
});
railIds.forEach(id=>{
  ScrollTrigger.create({
    trigger:'#'+id, start:'top 50%', end:'bottom 50%',
    onToggle:self=>{
      if(self.isActive){
        document.querySelectorAll('.rail-dot').forEach(d=>d.classList.remove('active'));
        rail.querySelector(`[data-id="${id}"]`).classList.add('active');
      }
    }
  });
});

/* ---------------- KEYBOARD ACCESSIBILITY ---------------- */
// any element with tabindex="0" and role="button" activates on Enter/Space
document.addEventListener('keydown',(e)=>{
  if(e.key!=='Enter' && e.key!==' ') return;
  const el=document.activeElement;
  if(el && el.getAttribute && el.getAttribute('role')==='button'){
    e.preventDefault();
    el.click();
  }
});

/* ---------------- EASTER EGG: KONAMI CODE → WIREFRAME MODE ---------------- */
const konamiSeq=['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','b','a'];
let konamiPos=0;
let wireframeOn=false;
document.addEventListener('keydown',(e)=>{
  const key=e.key.length===1?e.key.toLowerCase():e.key;
  if(key===konamiSeq[konamiPos]){
    konamiPos++;
    if(konamiPos===konamiSeq.length){
      konamiPos=0;
      wireframeOn=!wireframeOn;
      document.body.classList.toggle('wireframe-mode', wireframeOn);
      if(window.ThreeScene) window.ThreeScene.toggleWireframe(wireframeOn);
      ping(wireframeOn?880:440,.3,'square',.05);
    }
  } else {
    konamiPos = (key===konamiSeq[0]) ? 1 : 0;
  }
});

/* ---------------- EASTER EGG: TYPE "lost" → 404 ROOM ---------------- */
const lostRoom=document.getElementById('lost-room');
let lostBuffer='';
document.addEventListener('keydown',(e)=>{
  if(e.key.length!==1) return;
  lostBuffer=(lostBuffer+e.key).slice(-4).toLowerCase();
  if(lostBuffer==='lost'){
    lostRoom.classList.add('show');
    ping(200,.6,'sine',.04);
  }
});
function closeLostRoom(){ lostRoom.classList.remove('show'); }
lostRoom.addEventListener('click', closeLostRoom);
document.addEventListener('keydown',(e)=>{
  if(e.key==='Escape') closeLostRoom();
});

/* ---------------- EASTER EGG: IDLE 3 MIN → CITY AT NIGHT ---------------- */
let idleTimer=null;
let nightOn=false;
function scheduleIdle(){
  clearTimeout(idleTimer);
  idleTimer=setTimeout(()=>{
    nightOn=true;
    if(window.ThreeScene) window.ThreeScene.setNight(true);
  }, 3*60*1000);
  if(nightOn){
    nightOn=false;
    if(window.ThreeScene) window.ThreeScene.setNight(false);
  }
}
['mousemove','scroll','keydown','click','touchstart'].forEach(evt=>{
  window.addEventListener(evt, scheduleIdle, {passive:true});
});
scheduleIdle();

