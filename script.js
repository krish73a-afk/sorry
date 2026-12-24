const $ = (id) => document.getElementById(id);

// Each home button opens its own full-screen page.
document.querySelectorAll("[data-open]").forEach(button => {
  button.addEventListener("click", () => {
    const screen = $(button.dataset.open);
    if (screen) {
      screen.classList.add("open");
      screen.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
    }
  });
});
function closeScreens(){
  document.querySelectorAll(".modal-screen.open").forEach(screen => {
    screen.classList.remove("open");
    screen.setAttribute("aria-hidden", "true");
  });
  document.body.style.overflow = "";
}
document.querySelectorAll("[data-close]").forEach(button => button.addEventListener("click", closeScreens));
document.querySelectorAll(".modal-screen").forEach(screen => {
  screen.addEventListener("click", event => { if(event.target === screen) closeScreens(); });
});
document.addEventListener("keydown", event => { if(event.key === "Escape") closeScreens(); });

function toast(message){
  const el = $("toast"); el.textContent = message; el.classList.add("show");
  clearTimeout(el._timer); el._timer = setTimeout(()=>el.classList.remove("show"),2200);
}

// Game navigation: each mini-game opens in its own large screen.
document.querySelectorAll("[data-back-games]").forEach(button => button.addEventListener("click", () => {
  closeScreens();
  const menu = $("gamesScreen");
  menu.classList.add("open");
  menu.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}));

// QUEST 1 — catch red hearts to heal the broken heart gradually.
let heartScore = 0, heartTimer = null, heartRunning = false, heartSpawnTimeouts = [];
const heartStages = [
  [0, "💔"], [20, "💔"], [40, "❤️‍🩹"], [60, "❤️‍🩹"], [80, "💖"], [100, "❤️"]
];
function updateHealing(){
  const percent = heartScore * 10;
  $("heartScore").textContent = heartScore;
  $("healingFill").style.width = percent + "%";
  $("healingPercent").textContent = percent;
  const stage = [...heartStages].reverse().find(item => percent >= item[0]);
  const heart = $("healingHeart");
  heart.textContent = stage[1];
  heart.classList.remove("healing");
  void heart.offsetWidth;
  heart.classList.add("healing");
}
function stopHeartGame(){
  heartRunning = false;
  clearInterval(heartTimer);
  heartSpawnTimeouts.forEach(clearTimeout);
  heartSpawnTimeouts = [];
}
$("startHearts").addEventListener("click", () => {
  if (heartRunning) return;
  stopHeartGame();
  heartScore = 0;
  updateHealing();
  heartRunning = true;
  $("heartField").innerHTML = "";
  $("heartMessage").textContent = "Catch the ❤️! Every one helps mend the heart.";
  $("startHearts").textContent = "Catching hearts…";
  spawnRedHeart();
  heartTimer = setInterval(spawnRedHeart, 780);
});
function spawnRedHeart(){
  if (!heartRunning) return;
  const field = $("heartField");
  const heart = document.createElement("button");
  heart.type = "button";
  heart.className = "catch-heart";
  heart.textContent = "❤️";
  heart.setAttribute("aria-label", "Catch red heart");
  heart.style.left = (5 + Math.random() * 86) + "%";
  heart.style.bottom = "-40px";
  heart.addEventListener("click", () => {
    if (!heartRunning || heart.dataset.caught) return;
    heart.dataset.caught = "true";
    heart.remove();
    heartScore = Math.min(10, heartScore + 1);
    updateHealing();
    if (heartScore >= 10) {
      stopHeartGame();
      field.innerHTML = '<div class="field-hint">The heart is whole again. ❤️✨</div>';
      $("heartMessage").textContent = "You did it, Tania! A little kindness can heal a lot. 🌸";
      $("startHearts").textContent = "Play again";
      toast("Heart fully healed! 💖");
    } else {
      $("heartMessage").textContent = ["A little better already. 💗","Look! The cracks are fading. ❤️‍🩹","Keep going, you're doing lovely. 🌷"][Math.floor(Math.random()*3)];
    }
  });
  field.appendChild(heart);
  const timeout = setTimeout(() => heart.remove(), 3300);
  heartSpawnTimeouts.push(timeout);
}

// Tiny sound effects made with Web Audio (no external sound files needed).
let audioCtx;
function sfx(kind='tap'){
  try{
    audioCtx ||= new (window.AudioContext || window.webkitAudioContext)();
    if(audioCtx.state==='suspended') audioCtx.resume();
    const now=audioCtx.currentTime;
    const notes = kind==='flip'?[520,690]:kind==='match'?[660,880,1040]:kind==='mine'?[150,110]:kind==='break'?[420,620,880]:kind==='place'?[480,720]:[360,520];
    notes.forEach((freq,i)=>{
      const osc=audioCtx.createOscillator(), gain=audioCtx.createGain();
      osc.type=kind==='mine'?'square':'sine'; osc.frequency.setValueAtTime(freq,now+i*.065);
      gain.gain.setValueAtTime(.0001,now+i*.065); gain.gain.exponentialRampToValueAtTime(kind==='mine'?.055:.07,now+i*.065+.012); gain.gain.exponentialRampToValueAtTime(.0001,now+i*.065+.16);
      osc.connect(gain);gain.connect(audioCtx.destination);osc.start(now+i*.065);osc.stop(now+i*.065+.18);
    });
  }catch(e){}
}
function showGift(title,text,reveal){
  $('giftTitle').textContent=title;$('giftText').textContent=text;$('giftReveal').textContent=reveal;
  const giftTag=$('giftScreen').querySelector('.mini-label');if(giftTag)giftTag.textContent='A LITTLE GIFT FOR YOU';
  const giftBurst=$('giftScreen').querySelector('.gift-burst');if(giftBurst)giftBurst.textContent='✨🌸✨';
  const giftArt=$('giftScreen').querySelector('.gift-box-art');if(giftArt)giftArt.textContent='🎀🎁🎀';
  const screen=$('giftScreen');screen.classList.add('open');screen.setAttribute('aria-hidden','false');document.body.style.overflow='hidden';
  sfx('break');
}
window.showGift = showGift;

// QUEST 2 — three increasingly tricky memory levels.
let firstTile=null,lockBoard=false,matches=0,memoryLevel=1,memoryMoves=0;
const memoryLevels=[
  {pairs:3,cols:3,items:['🌸','🍓','🌙']},
  {pairs:4,cols:4,items:['🌸','🍓','🌙','🦋']},
  {pairs:6,cols:4,items:['🌸','🍓','🌙','🦋','🍒','💗']}
];
function setupMemory(level=1){
  memoryLevel=level;firstTile=null;lockBoard=false;matches=0;memoryMoves=0;
  const config=memoryLevels[level-1],symbols=[...config.items,...config.items].sort(()=>Math.random()-.5);
  const grid=$('memoryGrid');grid.innerHTML='';grid.style.gridTemplateColumns=`repeat(${config.cols},minmax(0,1fr))`;
  $('memoryLevelLabel').textContent=`Level ${level} · Find ${config.pairs} pairs`;
  $('memoryProgress').textContent=`Level ${level} of 3 · 0 / ${config.pairs} pairs`;
  $('memoryMessage').textContent='Turn over two tiles and find their match. 🌷';
  symbols.forEach(symbol=>{
    const tile=document.createElement('button');tile.className='memory-tile';tile.dataset.symbol=symbol;tile.innerHTML='<span class="tile-face">?</span>';tile.setAttribute('aria-label','Hidden tile');
    tile.addEventListener('click',()=>flipTile(tile));grid.appendChild(tile);
  });
}
function flipTile(tile){
  if(lockBoard||tile.classList.contains('revealed')||tile.classList.contains('matched'))return;
  tile.classList.add('revealed','flipping');tile.querySelector('.tile-face').textContent=tile.dataset.symbol;tile.setAttribute('aria-label',tile.dataset.symbol);sfx('flip');
  setTimeout(()=>tile.classList.remove('flipping'),420);
  if(!firstTile){firstTile=tile;return;}
  memoryMoves++;
  if(firstTile.dataset.symbol===tile.dataset.symbol){
    firstTile.classList.add('matched');tile.classList.add('matched');firstTile=null;matches++;sfx('match');
    const total=memoryLevels[memoryLevel-1].pairs;$('memoryProgress').textContent=`Level ${memoryLevel} of 3 · ${matches} / ${total} pairs`;
    if(matches===total){
      if(memoryLevel<3){$('memoryMessage').textContent=`Level ${memoryLevel} complete! Lovely matching. ✨`;
        const completedLevel=memoryLevel;setTimeout(()=>{setupMemory(completedLevel+1);toast(`Level ${completedLevel} complete! Next garden unlocked 🌸`);sfx('match');},1100);
      }else{$('memoryMessage').textContent='All three gardens restored! You found every pair! 🌸';
        setTimeout(()=>showGift('Garden Guardian! 🌷','You completed all three memory gardens. Your gift: a little cherry blossom keepsake and a whole lot of sparkle.','🌸🦋💎🎀'),900);}
    }else{$('memoryMessage').textContent='A perfect match! Keep going. 💗';}
  }else{
    lockBoard=true;const previous=firstTile;firstTile=null;
    setTimeout(()=>{previous.classList.remove('revealed');tile.classList.remove('revealed');previous.querySelector('.tile-face').textContent='?';tile.querySelector('.tile-face').textContent='?';lockBoard=false;sfx('tap');},850);
  }
}
$('resetMemory').addEventListener('click',()=>{setupMemory(1);sfx('tap');});setupMemory(1);

// QUEST 3 — a proper lucky-block mining round with progressive pixel-crack overlays.
// Original artwork is bundled locally, so the game does not depend on external image hosts.
let mineTaps=0;
const mineGoal=8;
const luckyLoot=[
  {title:'DIAMOND DROP! 💎',text:'A little stash of diamonds! The rarest kind of sparkle for a very lovely friend.',reveal:'💎  💎  💎',tag:'RARE TREASURE'},
  {title:'CHERRY BLOSSOM KIT 🌸',text:'A tiny cherry-blossom garden kit. Your world just got a little prettier.',reveal:'🌸  🌷  🌸',tag:'BLOSSOM TREASURE'},
  {title:'CAKE PARTY! 🍰',text:'A whole cake party appeared inside the block. Obviously, this is excellent loot.',reveal:'🍰  🧁  🍓',tag:'SWEET TREASURE'},
  {title:'THE CUTE COLLECTION 🎀',text:'A collection of little pink keepsakes, just because you deserve nice things.',reveal:'🎀  💗  🦋',tag:'SPECIAL TREASURE'},
  {title:'EMERALD POUCH! 💚',text:'A handful of emeralds! A lucky find for the best builder in this world.',reveal:'💚  💚  💚',tag:'RARE TREASURE'},
  {title:'ENCHANTED GARDEN ✨',text:'A magical little garden bundle with flowers, stars and a bit of wonder.',reveal:'🪻  ✨  🌼',tag:'MAGIC TREASURE'},
  {title:'GOLDEN APPLE! 🍎',text:'A golden apple and a reminder to take care of yourself, too. You matter.',reveal:'🍎  ⭐  🍯',tag:'GOLDEN TREASURE'},
  {title:'FRIENDSHIP CHEST 💗',text:'The rarest drop: a chest full of good memories, silly moments and co-op adventures.',reveal:'💗  🧸  🌷',tag:'LEGENDARY TREASURE'}
];
let luckyLootBag=[],lastLootIndex=-1;
function nextLuckyLoot(){
  if(!luckyLootBag.length){luckyLootBag=luckyLoot.map((_,i)=>i);for(let i=luckyLootBag.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[luckyLootBag[i],luckyLootBag[j]]=[luckyLootBag[j],luckyLootBag[i]];}if(luckyLootBag.length>1&&luckyLootBag[luckyLootBag.length-1]===lastLootIndex)[luckyLootBag[0],luckyLootBag[luckyLootBag.length-1]]=[luckyLootBag[luckyLootBag.length-1],luckyLootBag[0]];}
  const index=luckyLootBag.pop();lastLootIndex=index;return luckyLoot[index];
}
function mineParticles(){
  const layer=$('mineSparkLayer');if(!layer)return;layer.innerHTML='';
  const bits=['✦','✧','▪','◆','✿'];
  for(let i=0;i<18;i++){const bit=document.createElement('span');bit.className='mine-particle';bit.textContent=bits[i%bits.length];bit.style.setProperty('--dx',(Math.random()*240-120)+'px');bit.style.setProperty('--dy',(Math.random()*190-95)+'px');bit.style.left='50%';bit.style.top='50%';bit.style.animationDelay=(Math.random()*.12)+'s';layer.appendChild(bit);}
}
function resetMining(){
  mineTaps=0;
  const block=$('miningBlock');
  block.className='mining-block';block.disabled=false;block.style.removeProperty('--damage');block.dataset.damage='0';
  $('miningBlockFace').style.opacity='1';$('destroyOverlay').style.opacity='0';$('destroyOverlay').src='assets/games/destroy-stage-1.png';
  $('mineProgressFill').style.width='0%';$('mineCount').textContent=`0 / ${mineGoal} hits`;$('mineCombo').textContent='⛏️ Ready, lucky miner?';
  $('digMessage').textContent='Tap the golden block again and again. Watch the cracks spread!';$('mineSparkLayer').innerHTML='';
}
$('miningBlock').addEventListener('click',()=>{
  if(mineTaps>=mineGoal)return;
  mineTaps++;
  sfx('mine');
  const block=$('miningBlock');
  block.classList.remove('hit');void block.offsetWidth;block.classList.add('hit');
  block.dataset.damage=String(mineTaps);block.style.setProperty('--damage',mineTaps);
  $('destroyOverlay').src=`assets/games/destroy-stage-${mineTaps}.png`;
  $('destroyOverlay').style.opacity='1';
  $('mineProgressFill').style.width=(mineTaps/mineGoal*100)+'%';
  $('mineCount').textContent=`${mineTaps} / ${mineGoal} hits`;
  $('mineCombo').textContent=['Nice hit!','Keep that pickaxe going!','Cracks are spreading!','You are mining like a pro!','Almost through!','One more good run!','THE BLOCK IS ABOUT TO POP!'][Math.min(6,mineTaps-1)];
  $('digMessage').textContent=['A little chip!','There is a crack!','The golden shell is splitting!','More cracks! Keep tapping!','The treasure is almost yours!','So close now!','One last push!'][Math.min(6,mineTaps-1)];
  if(mineTaps===mineGoal){
    block.disabled=true;block.classList.add('shattered');mineParticles();sfx('break');
    $('mineCombo').textContent='BLOCK BROKEN! ✨';$('digMessage').textContent='KABOOM! Your lucky drop is here!';
    const loot=nextLuckyLoot();
    setTimeout(()=>{
      $('giftTitle').textContent=loot.title;
      $('giftText').textContent=loot.text;
      $('giftReveal').textContent=loot.reveal;
      const tag=$('giftScreen').querySelector('.mini-label');if(tag)tag.textContent=loot.tag+' · A LITTLE GIFT FOR TANIA';
      const burst=$('giftScreen').querySelector('.gift-burst');if(burst)burst.textContent='✨💛✨';
      const gift=$('giftScreen');gift.classList.add('open');gift.setAttribute('aria-hidden','false');gift.style.zIndex='80';document.body.style.overflow='hidden';
      sfx('break');
    },850);
  }
});
$('resetDig').addEventListener('click',()=>{resetMining();sfx('tap');toast('A fresh Lucky Block! Good luck! 🍀');});
resetMining();

// The 3D voxel builder is implemented in builder3d.js.

// Soft drifting blossom particles over the home-screen landscape.
(function makePetals(){
  const layer=$("petalLayer");
  if(!layer) return;
  const symbols=["✿","❀","✧","🌸"];
  for(let i=0;i<24;i++){
    const petal=document.createElement("span");
    petal.className="falling-petal";
    petal.textContent=symbols[i%symbols.length];
    petal.style.left=(Math.random()*100)+"%";
    petal.style.setProperty("--sway",`${Math.round(Math.random()*150-75)}px`);
    petal.style.animationDuration=(9+Math.random()*13)+"s";
    petal.style.animationDelay=(-Math.random()*20)+"s";
    petal.style.fontSize=(11+Math.random()*13)+"px";
    layer.appendChild(petal);
  }
})();

document.querySelectorAll("#heartGameScreen [data-close]").forEach(button => {
  button.addEventListener("click", stopHeartGame);
});
