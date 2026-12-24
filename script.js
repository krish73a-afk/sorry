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

// QUEST 3 — repeatedly mine one lucky block; cracks deepen with every tap.
let mineTaps=0;const mineGoal=8;const mineLoot=['💎','🌸','🍰','🎀'];
function resetMining(){mineTaps=0;$('mineProgressFill').style.width='0%';$('mineCount').textContent=`0 / ${mineGoal} taps`;$('miningBlock').className='mining-block';$('miningBlockFace').textContent='🎁';$('digMessage').textContent='Keep tapping the block to crack it open! ⛏️';}
$('miningBlock').addEventListener('click',()=>{
  if(mineTaps>=mineGoal)return;mineTaps++;sfx('mine');
  const block=$('miningBlock');block.classList.remove('hit');void block.offsetWidth;block.classList.add('hit');
  block.dataset.damage=String(mineTaps);block.style.setProperty('--damage',mineTaps);
  $('mineProgressFill').style.width=(mineTaps/mineGoal*100)+'%';$('mineCount').textContent=`${mineTaps} / ${mineGoal} taps`;
  $('digMessage').textContent=['A tiny crack! Keep going!','You found a weak spot!','The block is starting to crumble!','Almost there… ⛏️'][Math.min(3,Math.floor((mineTaps-1)/2))];
  if(mineTaps===mineGoal){block.classList.add('shattered');$('miningBlockFace').textContent='✨';$('digMessage').textContent='CRACK! You found the hidden gift!';setTimeout(()=>showGift('Lucky miner! 💎','You kept going and uncovered a little treasure. This one is yours, Tania!','🎁💎🌸🍰'),650);}
});
$('resetDig').addEventListener('click',()=>{resetMining();sfx('tap');});resetMining();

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
