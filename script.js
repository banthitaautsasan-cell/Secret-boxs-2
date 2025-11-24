/* ========= CONFIG (pool ของ item ทั้งหมด) ======== */
const models = [
  { id:'001', file:'item01.mp4', name:'item01.mp4', rarity:'common' },
  { id:'002', file:'item02.mp4', name:'item02.mp4', rarity:'common' },
  { id:'003', file:'item03.mp4', name:'item03.mp4', rarity:'common' },
  { id:'004', file:'item04.mp4', name:'item04.mp4', rarity:'common' },
  { id:'005', file:'item05.mp4', name:'item05.mp4', rarity:'common' },
  { id:'006', file:'item06.mp4', name:'item06.mp4', rarity:'common' },
  { id:'007', file:'item07.mp4', name:'item07.mp4', rarity:'common' },
  { id:'008', file:'item08.mp4', name:'item08.mp4', rarity:'common' },
  { id:'009', file:'item09.mp4', name:'item09.mp4', rarity:'common' },
  { id:'010', file:'item10.mp4', name:'item10.mp4', rarity:'common' },
  { id:'011', file:'Secret.mp4', name:'SECRET', rarity:'secret' }
];

/* ======= Google Apps Script URL - แก้เป็นของอายถ้าต้องการ ======= */
const SHEET_API_URL = "https://script.google.com/macros/s/AKfycbwDeh1DisBAkJDj2_kxCBgpUM28RyrXp7fOhfKuaypzck5OTYu3Q5w5boQq6jRfVFyCEQ/exec";

/* ======= DOM ======= */
const nameInput = document.getElementById("playerName");
const startBtn = document.getElementById("startBtn");
const intro = document.getElementById("intro");
const mainArea = document.getElementById("mainArea");
const playerText = document.getElementById("playerText");
const remainingText = document.getElementById("remainingCount");
const shuffleBtn = document.getElementById("shuffleBtn");
const claimBtn = document.getElementById("claimBtn");
const resultText = document.getElementById("resultText");
const assetVideo = document.getElementById("assetVideo");
const modal = document.getElementById("modal");
const modalMsg = document.getElementById("modalMsg");
const modalClose = document.getElementById("modalClose");
const homeBtn = document.getElementById("homeBtn");
const landing = document.getElementById("landing");
const backToGame = document.getElementById("backToGame");

/* sfx */
const sfxShuffle = document.getElementById('sfxShuffle');
const sfxClaim = document.getElementById('sfxClaim');

/* per-browser pool + state */
let pool = [...models];
let currentPick = null;
let claimed = (localStorage.getItem('secretbox_claimed') === '1'); // if this browser already claimed
let started = false;

function updateRemaining(){
  remainingText.textContent = pool.length;
}

/* Start handler */
startBtn.addEventListener('click', () => {
  const name = nameInput.value && nameInput.value.trim();
  if(!name){
    showModal('Please enter your name');
    return;
  }
  if(claimed){
    showModal('This browser has already claimed an item.');
    return;
  }
  startGame(name);
});

function startGame(name){
  started = true;
  playerText.textContent = name;
  intro.classList.add('hidden');
  mainArea.classList.remove('hidden');
  updateRemaining();
  resultText.textContent = '';
  claimBtn.classList.add('disabled');
  claimBtn.disabled = true;
}

/* Shuffle handler: reveal random item, disable shuffle until claimed */
shuffleBtn.addEventListener('click', async ()=>{
  if(pool.length === 0){
    showModal('No items left.');
    return;
  }
  if(claimed){ showModal('You already claimed.'); return; }
  // quick animation / sound
  if(sfxShuffle) { try{ sfxShuffle.currentTime=0; sfxShuffle.play(); }catch(e){} }
  shuffleBtn.classList.add('disabled');
  shuffleBtn.disabled = true;
  resultText.textContent = 'Shuffling...';

  // pick random
  const idx = Math.floor(Math.random()*pool.length);
  currentPick = pool[idx];

  // show video
  assetVideo.src = currentPick.file;
  assetVideo.load();
  assetVideo.play().catch(()=>{}); // autoplay may be blocked but loop muted is allowed

  // show name text hidden until claimed — but show preview text lightly
  resultText.innerHTML = `You got: <span style="opacity:0.35">${currentPick.name}</span> — please claim immediately`;
  // enable claim
  claimBtn.classList.remove('disabled');
  claimBtn.disabled = false;
});

/* Claim handler: must call immediately — post to Sheet, then lock for browser */
claimBtn.addEventListener('click', async ()=>{
  if(!currentPick){ showModal('Nothing to claim.'); return; }
  if(claimed){ showModal('Already claimed.'); return; }
  claimBtn.classList.add('disabled');
  claimBtn.disabled = true;
  resultText.textContent = 'Claiming...';

  // prepare payload
  const payload = {
    name: playerText.textContent || '',
    item_id: currentPick.id,
    item_name: currentPick.name,
    rarity: currentPick.rarity,
    time: new Date().toISOString()
  };

  // POST to Apps Script
  try {
    const resp = await fetch(SHEET_API_URL, {
      method:'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const json = await resp.json().catch(()=>null);

    if(resp.ok && (json && (json.status === 'ok' || resp.status===200))){
      // success
      if(sfxClaim) { try{ sfxClaim.currentTime=0; sfxClaim.play(); }catch(e){} }
      showModal('Success! Your claim was recorded.');
      // lock browser
      localStorage.setItem('secretbox_claimed', '1');
      claimed = true;
      // remove item from pool so can't be redrawn by this browser session
      pool = pool.filter(i=> i.id !== currentPick.id);
      updateRemaining();
      // reveal result fully
      resultText.innerHTML = `You got: <strong>${currentPick.name}</strong>`;
    } else {
      console.error('claim failed', resp.status, json);
      showModal('Failed to record claim — please try again');
      claimBtn.classList.remove('disabled');
      claimBtn.disabled = false;
      resultText.textContent = 'Claim failed. Try again';
    }
  } catch(err){
    console.error(err);
    showModal('Failed to record claim — please try again or contact support.');
    claimBtn.classList.remove('disabled');
    claimBtn.disabled = false;
    resultText.textContent = 'Claim failed. Try again';
  }
});

/* Modal */
function showModal(text){
  modalMsg.textContent = text;
  modal.classList.remove('hidden');
}
modalClose.addEventListener('click', ()=> modal.classList.add('hidden'));

/* Home / landing */
homeBtn.addEventListener('click', ()=>{
  // show landing page
  intro.classList.add('hidden');
  mainArea.classList.add('hidden');
  landing.classList.remove('hidden');
});
backToGame.addEventListener('click', ()=>{
  landing.classList.add('hidden');
  if(!started) intro.classList.remove('hidden');
  else mainArea.classList.remove('hidden');
});

/* init */
updateRemaining();

/* extra: disable right-click on video for safety (optional) */
assetVideo.addEventListener('contextmenu', e=> e.preventDefault());