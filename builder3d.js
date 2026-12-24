import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const $ = id => document.getElementById(id);
const canvas = $('voxelCanvas'), stage = $('voxelStage');
if (!canvas || !stage) throw new Error('Builder canvas/stage missing');

const blockDefs = {
  grass:['Grass Block','grass-top.png'], dirt:['Dirt','dirt.png'], stone:['Stone','stone.png'],
  oak:['Oak Planks','oak-planks.png'], cherry:['Cherry Planks','cherry-planks.png'],
  leaves:['Cherry Leaves','cherry-leaves.png'], glass:['Glass','glass.png'], brick:['Dark Bricks','dark-bricks.png'],
  lantern:['Lantern','lantern.png'], sand:['Sand','sand.png'], cobble:['Cobblestone','cobblestone.png'],
  quartz:['Quartz','quartz.png'], moss:['Mossy Stone','mossy-stone.png'], log:['Oak Log','oak-log.png'], water:['Water','water.png'],
  door:['Cherry Door','cherry-planks.png'], fence:['Cherry Fence','cherry-planks.png'], stairs:['Cherry Stairs','cherry-planks.png'],
  slab:['Oak Slab','oak-planks.png'], trapdoor:['Cherry Trapdoor','cherry-planks.png'], glow:['Glowstone','lantern.png']
};
const loader = new THREE.TextureLoader(), textures = {};
for (const [key, [,file]] of Object.entries(blockDefs)) {
  if (textures[file]) { textures[key] = textures[file]; continue; }
  const tex = loader.load(`assets/blocks/${file}`);
  tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false;
  textures[file] = tex; textures[key] = tex;
}
const sideGrass = loader.load('assets/blocks/grass-side.png');
sideGrass.magFilter = THREE.NearestFilter; sideGrass.minFilter = THREE.NearestFilter; sideGrass.colorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#b9e6f5'); scene.fog = new THREE.Fog('#d9eaf4', 58, 142);
const camera = new THREE.PerspectiveCamera(48, 1, .1, 240); camera.position.set(29,25,32);
const renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:false});
const smallScreen = window.matchMedia('(max-width: 720px)').matches;
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, smallScreen ? 1.25 : 1.7)); renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
const controls = new OrbitControls(camera, renderer.domElement); controls.target.set(0,0,0); controls.enableDamping = true;
controls.dampingFactor = .065; controls.maxPolarAngle = Math.PI*.48; controls.minDistance = 9; controls.maxDistance = 88;
controls.enablePan = false; controls.mouseButtons.RIGHT = null;
scene.add(new THREE.HemisphereLight(0xe8f7ff,0x7a9a70,2));
const sun = new THREE.DirectionalLight(0xfff0d8,2.6); sun.position.set(-12,22,10); sun.castShadow = true;
sun.shadow.mapSize.set(2048,2048); sun.shadow.camera.left=-58; sun.shadow.camera.right=58; sun.shadow.camera.top=58; sun.shadow.camera.bottom=-58; scene.add(sun);

const groundTex = textures.grass.clone(); groundTex.wrapS=THREE.RepeatWrapping; groundTex.wrapT=THREE.RepeatWrapping; groundTex.repeat.set(58,58);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(72,72),new THREE.MeshStandardMaterial({map:groundTex,roughness:1}));
ground.rotation.x=-Math.PI/2; ground.receiveShadow=true; scene.add(ground);
const grid = new THREE.GridHelper(64,64,0x719b6c,0x9ab98b); grid.position.y=.008; grid.material.transparent=true; grid.material.opacity=.18; scene.add(grid);

function mat(type){
  const tex=textures[type] || textures.grass;
  if(type==='grass') return [new THREE.MeshStandardMaterial({map:sideGrass}),new THREE.MeshStandardMaterial({map:sideGrass}),new THREE.MeshStandardMaterial({map:tex}),new THREE.MeshStandardMaterial({map:tex}),new THREE.MeshStandardMaterial({map:sideGrass}),new THREE.MeshStandardMaterial({map:sideGrass})];
  if(type==='glass') return new THREE.MeshPhysicalMaterial({map:tex,color:0xcaf5ff,transparent:true,opacity:.48,roughness:.12,transmission:.2});
  if(type==='lantern'||type==='glow') return new THREE.MeshStandardMaterial({map:tex,emissive:0xffa83c,emissiveMap:tex,emissiveIntensity:.65});
  return new THREE.MeshStandardMaterial({map:tex,roughness:1});
}
function addSceneryBlock(type,x,y,z,size=1,parent=scene){const mesh=new THREE.Mesh(new THREE.BoxGeometry(size,size,size),mat(type));mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;}
function makeTree(x,z,h=3){const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);for(let y=0;y<h;y++)addSceneryBlock('log',0,y+.5,0,1,g);for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++)for(let dy=0;dy<3;dy++)if(Math.abs(dx)+Math.abs(dz)+(dy===1?0:1)<=4&&!(Math.abs(dx)===2&&Math.abs(dz)===2))addSceneryBlock('leaves',dx,h+dy-.1,dz,.95,g);}
// Expanded cherry-grove world: larger build area and no empty-world void.
makeTree(-24,-22,4); makeTree(24,-23,4); makeTree(-25,22,3); makeTree(25,23,4);
makeTree(-18,-27,3); makeTree(17,-28,4); makeTree(-28,5,3); makeTree(28,-4,3);
const water=new THREE.Mesh(new THREE.PlaneGeometry(15,7),new THREE.MeshStandardMaterial({map:textures.water,roughness:.22}));water.rotation.x=-Math.PI/2;water.position.set(0,.015,-25);scene.add(water);
for(let x=-7;x<=7;x++)addSceneryBlock('cherry',x,.16,-25);
// Mountain ridges built from the included textured Minecraft-style blocks.
function mountainRange(axis,sign,offset=0){
  for(let i=-30;i<=30;i+=2){
    const peak=5+Math.floor((Math.sin((i+offset)*.19)+1)*3.2+Math.abs(Math.sin(i*.07))*2);
    for(let j=0;j<peak;j++){
      const x=axis==='x'?i:sign*(31+Math.floor(j*.22));
      const z=axis==='x'?sign*(31+Math.floor(j*.22)):i;
      const type=j>peak-2?'grass':(j%3===0?'stone':'cobble');
      addSceneryBlock(type,x,j+.5,z,1,scene);
    }
  }
}
mountainRange('x',-1,0);mountainRange('x',1,5);mountainRange('z',-1,8);mountainRange('z',1,13);
// Use the actual cherry-blossom Minecraft screenshot supplied in this conversation as the distant horizon.
const horizonTexture=loader.load('assets/minecraft-cherry-horizon.jpg');horizonTexture.colorSpace=THREE.SRGBColorSpace;
const horizonMaterial=new THREE.MeshBasicMaterial({map:horizonTexture,side:THREE.DoubleSide,depthWrite:false});
for(const [x,z,rotation] of [[0,-39,0],[0,39,Math.PI],[39,0,Math.PI/2],[-39,0,-Math.PI/2]]){
  const plane=new THREE.Mesh(new THREE.PlaneGeometry(100,32),horizonMaterial);plane.position.set(x,17,z);plane.rotation.y=rotation;scene.add(plane);
}
for(let i=0;i<100;i++){const x=(Math.random()-.5)*58,z=(Math.random()-.5)*58;if(Math.abs(x)<8&&Math.abs(z)<8)continue;const f=new THREE.Mesh(new THREE.BoxGeometry(.18,.05,.18),new THREE.MeshStandardMaterial({color:i%2?0xff9dc9:0xffd7ed}));f.position.set(x,.03,z);scene.add(f);}

const raycaster=new THREE.Raycaster(), pointer=new THREE.Vector2();
const placed=[], occupied=new Map(), pickTargets=[ground]; let selected='grass', audio, touchBuildMode='place';
function sound(freq=260){try{audio ||= new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume();const t=audio.currentTime,o=audio.createOscillator(),g=audio.createGain();o.type='triangle';o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(freq*1.45,t+.06);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.055,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+.14);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.15);}catch{}}
function key(x,y,z){return `${Math.round(x)},${Math.round(y)},${Math.round(z)}`;}
function status(){ $('voxelPlacedCount').textContent=`${placed.length} block${placed.length===1?'':'s'} placed`; }
function select(type){selected=type;document.querySelectorAll('.hotbar-slot').forEach(b=>b.classList.toggle('selected',b.dataset.block===type));$('selectedBlockName').textContent=`${blockDefs[type][0]} selected`;}
document.querySelectorAll('.hotbar-slot').forEach(b=>b.addEventListener('click',()=>select(b.dataset.block)));
function pointerRay(e){const r=canvas.getBoundingClientRect();pointer.x=((e.clientX-r.left)/r.width)*2-1;pointer.y=-((e.clientY-r.top)/r.height)*2+1;raycaster.setFromCamera(pointer,camera);}
function makePlacedBlock(type,x,y,z){
  const group=new THREE.Group();group.position.set(x,y,z);group.userData={type};
  const standard=new THREE.MeshStandardMaterial({map:textures[type]||textures.cherry,roughness:1});
  const add=(w,h,d,px,py,pz,material=standard)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(px,py,pz);m.castShadow=true;m.receiveShadow=true;group.add(m);pickTargets.push(m);m.userData.owner=group;};
  if(type==='door'){
    const wood=mat('cherry');add(.82,1.92,.12,0,.46,0,wood);add(.09,.12,.05,.27,.48,.09,new THREE.MeshStandardMaterial({color:0xf6d27a}));
    // Door panels are outlined with slim contrasting rails.
    const trim=new THREE.MeshStandardMaterial({color:0x9d557d});add(.07,1.9,.14,-.39,.46,0,trim);add(.07,1.9,.14,.39,.46,0,trim);add(.82,.07,.14,0,1.38,0,trim);
  } else if(type==='fence'){
    const wood=mat('cherry');add(.14,.9,.14,0,.45,0,wood);add(.9,.12,.12,0,.7,0,wood);add(.9,.12,.12,0,.28,0,wood);
  } else if(type==='stairs'){
    add(1,.5,1,0,-.25,0);add(1,.5,.5,0,.25,-.25);
  } else if(type==='slab') add(1,.5,1,0,-.25,0);
  else if(type==='trapdoor') {add(.94,.12,.94,0,-.44,0);for(let i=-2;i<=2;i++)add(.05,.13,.94,i*.18,-.44,0,new THREE.MeshStandardMaterial({color:0x9b5c7c}));}
  else if(type==='glow') add(1,1,1,0,0,0,new THREE.MeshStandardMaterial({map:textures.glow,emissive:0xffb84d,emissiveMap:textures.glow,emissiveIntensity:.8}));
  else add(1,1,1,0,0,0,mat(type));
  scene.add(group);return group;
}
function place(e){pointerRay(e);const hits=raycaster.intersectObjects(pickTargets,false);if(!hits.length)return;const hit=hits[0];let x,y,z;
  if(hit.object===ground){x=Math.round(hit.point.x);z=Math.round(hit.point.z);y=.5;}
  else {const normal=hit.face.normal.clone().transformDirection(hit.object.matrixWorld);const point=hit.point.clone().addScaledVector(normal,.51);x=Math.round(point.x);z=Math.round(point.z);y=Math.max(.5,Math.round(point.y-.5)+.5);}
  if(Math.abs(x)>30||Math.abs(z)>30||y<.5||y>24)return;
  const k=key(x,y,z), tall=selected==='door';if(occupied.has(k)||(tall&&occupied.has(key(x,y+1,z)))){tip('That space is occupied — try another spot!');return;}
  const group=makePlacedBlock(selected,x,y,z);group.userData.key=k;group.scale.setScalar(.05);placed.push(group);occupied.set(k,group);if(tall)occupied.set(key(x,y+1,z),group);
  const start=performance.now();function pop(now){const t=Math.min(1,(now-start)/150);group.scale.setScalar(.05+.95*(1-Math.pow(1-t,3)));if(t<1)requestAnimationFrame(pop);}requestAnimationFrame(pop);status();sound(210);
}
function remove(e){pointerRay(e);const hits=raycaster.intersectObjects(pickTargets.filter(o=>o!==ground),false);if(!hits.length)return;const group=hits[0].object.userData.owner;if(!group)return;erase(group);}
function erase(group){const idx=placed.indexOf(group);if(idx<0)return;group.traverse(o=>{if(o.isMesh){const i=pickTargets.indexOf(o);if(i>=0)pickTargets.splice(i,1);}});scene.remove(group);occupied.delete(group.userData.key);if(group.userData.type==='door'){const [x,y,z]=group.userData.key.split(',').map(Number);occupied.delete(key(x,y+1,z));}placed.splice(idx,1);status();sound(160);}
// Pointer input supports mouse, pen and touch. A short tap builds; a drag orbits the camera.
let down=null;canvas.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY,button:e.button,pointerType:e.pointerType};});canvas.addEventListener('pointerup',e=>{if(!down)return;const moved=Math.hypot(e.clientX-down.x,e.clientY-down.y);if(moved<9){if(down.pointerType==='touch'||down.pointerType==='pen'){if(touchBuildMode==='place')place(e);else remove(e);}else if(down.button===0)place(e);else if(down.button===2){e.preventDefault();remove(e);}}down=null;});canvas.addEventListener('pointercancel',()=>{down=null;});canvas.addEventListener('contextmenu',e=>e.preventDefault());
function setTouchMode(mode){touchBuildMode=mode;const placing=mode==='place';$('voxelPlaceMode')?.classList.toggle('active',placing);$('voxelRemoveMode')?.classList.toggle('active',!placing);$('voxelPlaceMode')?.setAttribute('aria-pressed',String(placing));$('voxelRemoveMode')?.setAttribute('aria-pressed',String(!placing));$('voxelTip').textContent=placing?'Place mode: choose a block, then tap the world to place it.':'Remove mode: tap a block in the world to remove it.';}
$('voxelPlaceMode')?.addEventListener('click',()=>setTouchMode('place'));$('voxelRemoveMode')?.addEventListener('click',()=>setTouchMode('remove'));
window.addEventListener('keydown',e=>{if(!$('buildScreen').classList.contains('open'))return;if(e.key>='1'&&e.key<='9'){const b=document.querySelector(`.hotbar-slot[data-index="${e.key}"]`);if(b)select(b.dataset.block);}});
$('voxelUndo').addEventListener('click',()=>{const g=placed[placed.length-1];if(g)erase(g);else tip('Nothing to undo yet.');});
$('voxelClear').addEventListener('click',()=>{[...placed].reverse().forEach(erase);tip('Your build area is clear. Start fresh!');});
$('voxelFinish').addEventListener('click',()=>{if(placed.length<5){tip('Place at least five blocks to finish your build!');return;}if(typeof window.showGift==='function')window.showGift('World builder! 🏡','You made your own little cherry-blossom world, block by block. I hope you have fun building more adventures together.','🌸💎🏡🎀');});
function tip(message){const el=$('voxelTip');el.textContent=message;el.classList.add('tip-flash');setTimeout(()=>el.classList.remove('tip-flash'),1100);}
function resize(){const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;renderer.setPixelRatio(Math.min(devicePixelRatio||1, w<720?1.25:1.7));renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w<720?53:48;camera.updateProjectionMatrix();}
const observer=new ResizeObserver(resize);observer.observe(stage);window.addEventListener('resize',resize);
function animate(){requestAnimationFrame(animate);controls.update();renderer.render(scene,camera);}animate();
function openBuilder(){[80,180,350].forEach(ms=>setTimeout(()=>{resize();controls.target.set(0,0,0);const mobile=stage.clientWidth<720;camera.position.set(mobile?25:29,mobile?23:25,mobile?29:32);controls.update();},ms));setTouchMode('place');}
document.querySelector('[data-open="buildScreen"]')?.addEventListener('click',openBuilder);
$('voxelLoading').classList.add('hidden');resize();
