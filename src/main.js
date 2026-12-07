import {
  createIcons,
  Smartphone,
  Volume2,
  Home,
  Camera,
  MoveHorizontal,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Heart,
} from "lucide";
import { World3D } from "./world3d.js";
import { playSfx, toggleSfx, startBgm, setBgmMood } from "./audio.js";

// Render only the Lucide SVG icons used in the app
createIcons({
  icons: {
    Smartphone,
    Volume2,
    Home,
    Camera,
    MoveHorizontal,
    ChevronLeft,
    ChevronRight,
    BookOpen,
    Heart,
  },
});

const viewportShell = document.getElementById("viewportShell");
const canvas = document.getElementById("webglCanvas");
const world = new World3D(canvas);

const hudModePill = document.getElementById("hudModePill");
const hudDynamicStats = document.getElementById("hudDynamicStats");
const albumCounter = document.getElementById("albumCounter");
const albumCountVal = document.getElementById("albumCountVal");
const soundBtn = document.getElementById("soundBtn");
const resetBtn = document.getElementById("resetBtn");
const dpadCluster = document.getElementById("dpadCluster");

const layers = {
  title: document.getElementById("layerTitle"),
  highway: document.getElementById("layerHighway"),
  showcase: document.getElementById("layerShowcase"),
  room: document.getElementById("layerRoom"),
  pmp: document.getElementById("layerPmp"),
  august: document.getElementById("layerAugust"),
  finale: document.getElementById("layerFinale"),
};

function setLayer(key, pillText, showDpad = false) {
  Object.values(layers).forEach((el) => el.classList.remove("active"));
  if (key && layers[key]) layers[key].classList.add("active");
  if (pillText) hudModePill.textContent = pillText;
  dpadCluster.classList.toggle("hidden", !showDpad);
}

function shakeScreen() {
  viewportShell.classList.remove("shake");
  void viewportShell.offsetWidth;
  viewportShell.classList.add("shake");
}

function updateAlbumCounter(animate = false) {
  const count =
    (world.cleared.room ? 1 : 0) +
    (world.cleared.pmp ? 1 : 0) +
    (world.cleared.august ? 1 : 0);
  albumCountVal.textContent = String(count);
  if (animate) {
    albumCounter.classList.remove("pop");
    void albumCounter.offsetWidth;
    albumCounter.classList.add("pop");
  }
}

/* =========================================
   SOUND & GLOBAL CONTROLS
========================================= */
soundBtn.addEventListener("click", () => {
  const on = toggleSfx();
  soundBtn.querySelector("span").textContent = on ? "音效開" : "靜音";
});

let driveLockUntil = 0;

function bindPad(btn, dir) {
  const down = (e) => {
    e.preventDefault();
    if (performance.now() < driveLockUntil) return;
    world.driveInput[dir] = true;
    btn.classList.add("pressed");
  };
  const up = () => {
    world.driveInput[dir] = false;
    btn.classList.remove("pressed");
  };
  btn.addEventListener("pointerdown", down);
  btn.addEventListener("pointerup", up);
  btn.addEventListener("pointerleave", up);
  btn.addEventListener("pointercancel", up);
}

bindPad(document.getElementById("padLeft"), "left");
bindPad(document.getElementById("padRight"), "right");

// Smooth drag-to-orbit inside 3D Nangang Room (works cleanly on mobile touch & DevTools emulation)
let orbiting = false;
let lastOrbitX = 0;
canvas.addEventListener("pointerdown", (e) => {
  if (world.mode !== "room") return;
  orbiting = true;
  lastOrbitX = e.clientX;
  try {
    canvas.setPointerCapture(e.pointerId);
  } catch {
    // ignore if synthetic event
  }
});
canvas.addEventListener("pointermove", (e) => {
  if (!orbiting || world.mode !== "room") return;
  const dx = e.clientX - lastOrbitX;
  lastOrbitX = e.clientX;
  world.roomOrbitOffset = Math.max(-0.45, Math.min(0.45, world.roomOrbitOffset - dx * 0.0032));
});
const endOrbit = () => {
  orbiting = false;
};
canvas.addEventListener("pointerup", endOrbit);
canvas.addEventListener("pointercancel", endOrbit);

/* =========================================
   HIGHWAY LIVE CAR SPEECH BUBBLE & BANTER
========================================= */
const carBubble = document.getElementById("carBubble");
const bubbleWho = document.getElementById("bubbleWho");
const bubbleMsg = document.getElementById("bubbleMsg");
const rpgEnterBtn = document.getElementById("rpgEnterBtn");

let currentLandmark = null;
let lastBanterId = "";
let seenBanterIds = new Set();

function pauseBrieflyForStory() {
  world.driveInput.left = false;
  world.driveInput.right = false;
  document.getElementById("padLeft").classList.remove("pressed");
  document.getElementById("padRight").classList.remove("pressed");
  driveLockUntil = performance.now() + 700;
}

// Discrete milestone banter zones with breathing room between them (no jarring mid-drive text swaps!)
const ROAD_BANTER = [
  { id: "start", min: -2, max: 2.8, who: "副駕駛座", speaker: "b", text: "欸，中和五樓的最後一箱都搬上車了嗎？我腿好軟喔⋯⋯" },
  { id: "near-home", min: 5.2, max: 8.4, who: "駕駛座", speaker: "a", text: "搬完啦！跟五樓樓梯說掰掰，前面就是我們的新家了！" },
  { id: "after-home", min: 15.8, max: 19.6, who: "駕駛座", speaker: "a", text: "新家好舒服喔，接下來每個週末都要在沙發躺平⋯⋯" },
  { id: "near-pmp", min: 22.8, max: 26.4, who: "副駕駛座", speaker: "b", text: "醒醒！你忘記二月底剛報名什麼了嗎？假日學生開學囉！" },
  { id: "sunset", min: 34.0, max: 38.5, who: "副駕駛座", speaker: "b", text: "對了，八月底提前幫我慶生那晚⋯⋯我們這輩子應該都忘不掉吧？" },
  { id: "near-august", min: 41.0, max: 44.6, who: "駕駛座", speaker: "a", text: "嗚嗚，本來想提前幫你過九月生日，結果變成了急診室兩日遊⋯⋯" },
  { id: "after-august", min: 52.0, max: 56.5, who: "副駕駛座", speaker: "b", text: "呼，能平安健康走過這一年，真的好幸福喔。" },
  { id: "near-2027", min: 58.8, max: 62.6, who: "駕駛座", speaker: "a", text: "天色暗下來了，前面亮亮的那裡是 2027 嗎？" },
];

function setBubbleContent(speaker, whoLabel, msgText, btnLabel = null) {
  carBubble.classList.remove("hidden");
  carBubble.classList.toggle("speaker-b", speaker === "b");
  bubbleWho.textContent = whoLabel;
  bubbleMsg.textContent = msgText;

  // Crisp spring pop-in animation (button pops simultaneously with dialogue!)
  carBubble.classList.remove("bubble-pop");
  void carBubble.offsetWidth;
  carBubble.classList.add("bubble-pop");
  playSfx("pop");

  if (btnLabel) {
    rpgEnterBtn.querySelector("span").textContent = btnLabel;
    rpgEnterBtn.classList.remove("hidden");
  } else {
    rpgEnterBtn.classList.add("hidden");
  }
}

function hideCarBubble() {
  carBubble.classList.add("hidden");
}

function enterHighwayMode() {
  hudDynamicStats.innerHTML = "";
  currentLandmark = null;
  lastBanterId = "";
  hideCarBubble();
  setBgmMood("roadtrip");
  setLayer("highway", "環海公路", false);
  world.flyToHighway(() => {
    dpadCluster.classList.remove("hidden");
  });
}

document.getElementById("btnStart").addEventListener("click", () => {
  startBgm("roadtrip");
  playSfx("start");
  hudDynamicStats.innerHTML = "";
  currentLandmark = null;
  lastBanterId = "";
  hideCarBubble();
  setLayer("highway", "環海公路", false);
  world.playOpeningCutscene(() => {
    dpadCluster.classList.remove("hidden");
  });
});

function pollHighway() {
  if (world.mode === "highway") {
    // 1. Track convertible car in 2D screen space
    const pos = world.getCarScreenPos();
    const clampedX = Math.max(155, Math.min(window.innerWidth - 155, pos.x));
    const clampedY = Math.max(145, Math.min(window.innerHeight - 95, pos.y - 16));
    carBubble.style.left = `${clampedX}px`;
    carBubble.style.top = `${clampedY}px`;

    // 2. Discrete distance-triggered spots with one-shot gentle pause so player never misses a line
    const lm = world.getActiveLandmark();
    if (lm) {
      const isCleared = Boolean(world.cleared[lm.id]);
      const stateKey = `lm-${lm.id}-${isCleared ? "done" : "new"}`;
      if (stateKey !== lastBanterId) {
        currentLandmark = lm;
        lastBanterId = stateKey;
        const spk = isCleared && lm.clearedSpeaker ? lm.clearedSpeaker : lm.speaker;
        const who = spk === "A" ? "駕駛座" : "副駕駛座";
        const prompt = isCleared && lm.clearedPrompt ? lm.clearedPrompt : lm.prompt;
        const btnText = isCleared ? lm.clearedBtnText : lm.btnText;
        setBubbleContent(spk === "A" ? "a" : "b", `${who} · ${lm.date}`, prompt, btnText);
        if (!isCleared && !seenBanterIds.has(stateKey)) {
          seenBanterIds.add(stateKey);
          pauseBrieflyForStory();
        }
      }
    } else {
      currentLandmark = null;
      const hit = ROAD_BANTER.find((b) => world.truckX >= b.min && world.truckX <= b.max);
      if (hit) {
        if (hit.id !== lastBanterId) {
          lastBanterId = hit.id;
          setBubbleContent(hit.speaker, hit.who, hit.text, null);
          if (!seenBanterIds.has(hit.id)) {
            seenBanterIds.add(hit.id);
            if (hit.id !== "start") pauseBrieflyForStory();
          }
        }
      } else if (lastBanterId !== "") {
        lastBanterId = "";
        hideCarBubble();
      }
    }
  }
  requestAnimationFrame(pollHighway);
}
requestAnimationFrame(pollHighway);

function triggerEnterLandmark() {
  if (!currentLandmark) return;
  playSfx("click");
  if (currentLandmark.id === "room") {
    enterNangangRoom();
  } else if (currentLandmark.id === "pmp") {
    enterPmpDesk();
  } else if (currentLandmark.id === "august") {
    enterAugustIsland();
  } else if (currentLandmark.id === "finale") {
    enterFinaleRitual();
  }
}

rpgEnterBtn.addEventListener("click", triggerEnterLandmark);

/* =========================================
   3D SHOWCASE + POLAROID KEEPSAKE RITUAL
========================================= */
const keepsakeDate = document.getElementById("keepsakeDate");
const keepsakeTitle = document.getElementById("keepsakeTitle");
const keepsakeBadge = document.getElementById("keepsakeBadge");
const keepsakeQuote = document.getElementById("keepsakeQuote");
const btnCollectMemory = document.getElementById("btnCollectMemory");

function openMemoryShowcase(targetId, dateStr, titleStr, quoteStr, badgeText = null) {
  hudDynamicStats.innerHTML = "";
  keepsakeDate.textContent = dateStr;
  keepsakeTitle.textContent = titleStr;
  keepsakeQuote.textContent = quoteStr;
  if (badgeText) {
    keepsakeBadge.textContent = badgeText;
    keepsakeBadge.classList.remove("hidden");
  } else {
    keepsakeBadge.classList.add("hidden");
  }
  setLayer("showcase", "回憶收藏", false);
  world.enterShowcase(targetId);
}

btnCollectMemory.addEventListener("click", () => {
  playSfx("good");
  updateAlbumCounter(true);
  enterHighwayMode();
});

/* =========================================
   STAGE 1: 3D NANGANG ROOM BUILDER
========================================= */
const roomRoundTag = document.getElementById("roomRoundTag");
const roomQuestion = document.getElementById("roomQuestion");
const roomOptA = document.getElementById("roomOptA");
const roomOptB = document.getElementById("roomOptB");
const roomTitleA = document.getElementById("roomTitleA");
const roomCostA = document.getElementById("roomCostA");
const roomTitleB = document.getElementById("roomTitleB");
const roomCostB = document.getElementById("roomCostB");
const roomFeedback = document.getElementById("roomFeedback");
const roomDoneBar = document.getElementById("roomDoneBar");
const btnRoomToKeepsake = document.getElementById("btnRoomToKeepsake");
const dockHeader = document.querySelector(".dock-header");
const dockOptions = document.querySelector(".dock-options");

const ROOM_ROUNDS = [
  {
    slot: "sofa",
    tag: "ROUND 1 / 3 // 客廳靈魂",
    q: "南港新家的沙發，要挑哪一款？",
    a: { title: "溫潤奶茶雙人沙發", cost: "荷包 -15% · 實用 +30%", w: 15, h: 30, msg: "奶茶色雙人沙發降落！溫柔又百搭！" },
    b: { title: "奶油雲朵 L 型大沙發", cost: "荷包 -35% · 爽度 +40%", w: 35, h: 40, msg: "純白澎軟雲朵 L 型沙發定位！荷包在哭但躺起來超爽！" },
  },
  {
    slot: "table",
    tag: "ROUND 2 / 3 // 家的核心",
    q: "吃飯跟一起用電腦的餐桌組怎麼挑？",
    a: { title: "北歐極簡白餐桌組（含餐椅）", cost: "荷包 -15% · 實用 +30%", w: 15, h: 30, msg: "白色餐桌配成對木椅降落，乾淨明亮！" },
    b: { title: "溫潤胡桃實木大餐桌組", cost: "荷包 -30% · 溫度 +35%", w: 30, h: 35, msg: "實木大餐桌＋餐椅定位！在家吃飯瞬間像咖啡廳！" },
  },
  {
    slot: "appliance",
    tag: "ROUND 3 / 3 // 夢幻家電升級",
    q: "最後一筆大預算，要投資哪組家電神器？",
    a: { title: "奶油霧面雙門大冰箱", cost: "荷包 -25% · 生活 +40%", w: 25, h: 40, msg: "雙門大冰箱進駐右後牆，連冰箱磁鐵便條紙都貼好了！" },
    b: { title: "大螢幕電視櫃 ＋ 掃拖機器人", cost: "荷包 -30% · 解放雙手 +45%", w: 30, h: 45, msg: "看地板！掃拖機器人真的開始自己滿屋子巡邏掃地了！" },
  },
];

let roomRoundIdx = 0;
let roomWallet = 100;
let roomHome = 0;
let roomLocked = false;

function updateRoomHud() {
  hudDynamicStats.innerHTML = `
    <span class="stat-chip pink">荷包 HP ${roomWallet}%</span>
    <span class="stat-chip cyan">家園度 ${roomHome}%</span>
  `;
}

function enterNangangRoom() {
  roomRoundIdx = 0;
  roomWallet = 100;
  roomHome = 0;
  roomLocked = false;
  world.nangangRoom.clearFurniture();
  dockHeader.classList.remove("hidden");
  dockOptions.classList.remove("hidden");
  roomFeedback.classList.remove("hidden");
  roomDoneBar.classList.add("hidden");
  updateRoomHud();
  renderRoomRound();
  setLayer("room", "2025.11 – 2026.01", false);
  world.flyToNangangRoom();
}

function renderRoomRound() {
  const r = ROOM_ROUNDS[roomRoundIdx];
  roomLocked = false;
  roomRoundTag.textContent = r.tag;
  roomQuestion.textContent = r.q;
  roomTitleA.textContent = r.a.title;
  roomCostA.textContent = r.a.cost;
  roomTitleB.textContent = r.b.title;
  roomCostB.textContent = r.b.cost;
  roomFeedback.textContent = "點選一邊，馬上把傢俱搬進客廳！";
}

function chooseRoomOption(variant) {
  if (roomLocked) return;
  roomLocked = true;

  const r = ROOM_ROUNDS[roomRoundIdx];
  const opt = variant === "A" ? r.a : r.b;

  world.nangangRoom.placeFurniture(r.slot, variant);
  playSfx("drop");
  if (variant === "B") shakeScreen();

  roomWallet = Math.max(5, roomWallet - opt.w);
  roomHome = Math.min(100, roomHome + opt.h);
  updateRoomHud();
  roomFeedback.textContent = opt.msg;

  setTimeout(() => {
    roomRoundIdx += 1;
    if (roomRoundIdx >= ROOM_ROUNDS.length) {
      playSfx("clear");
      world.cleared.room = true;
      // Pause cleanly so player can admire the robot vacuum & finished living room!
      dockHeader.classList.add("hidden");
      dockOptions.classList.add("hidden");
      roomFeedback.classList.add("hidden");
      roomDoneBar.classList.remove("hidden");
    } else {
      renderRoomRound();
    }
  }, 950);
}

btnRoomToKeepsake.addEventListener("click", () => {
  playSfx("click");
  openMemoryShowcase(
    "room",
    "2025.11 – 2026.01",
    "南港社宅新家",
    "從中和五樓小套房搬到南港社宅，好多次都是第一次——一起選屋、丈量、規劃擺設、挑沙發與家電。雖然花了很多錢，但也親手變成了我們一起建立起的模樣。"
  );
});

roomOptA.addEventListener("click", () => chooseRoomOption("A"));
roomOptB.addEventListener("click", () => chooseRoomOption("B"));

/* =========================================
   STAGE 2: 3D PMP 10-SECOND FOCUS CATCHER
========================================= */
const pmpBriefCard = document.getElementById("pmpBriefCard");
const pmpCountdown = document.getElementById("pmpCountdown");
const pmpResultCard = document.getElementById("pmpResultCard");
const pmpFinalScore = document.getElementById("pmpFinalScore");
const pmpFinalRank = document.getElementById("pmpFinalRank");
const btnPmpToKeepsake = document.getElementById("btnPmpToKeepsake");
const btnStartPmp = document.getElementById("btnStartPmp");

let lastCountdownSec = 4;
let lastPmpSummary = "";

function getPmpRank(score) {
  if (score >= 140) return "深夜刷題戰神";
  if (score >= 80) return "時間管理大師";
  return "咖啡續命生存者";
}

function updatePmpHud(timeLeft, score) {
  hudDynamicStats.innerHTML = `
    <span class="stat-chip yellow">TIME ${timeLeft.toFixed(1)}s</span>
    <span class="stat-chip cyan">FOCUS ${score}</span>
  `;

  // Final 3-2-1 visual & audio countdown
  if (timeLeft > 0 && timeLeft <= 3.0) {
    const sec = Math.ceil(timeLeft);
    if (sec !== lastCountdownSec) {
      lastCountdownSec = sec;
      pmpCountdown.textContent = String(sec);
      pmpCountdown.classList.remove("hidden", "count-pop");
      void pmpCountdown.offsetWidth;
      pmpCountdown.classList.add("count-pop");
      playSfx("pop");
    }
  } else {
    pmpCountdown.classList.add("hidden");
  }
}

function enterPmpDesk() {
  lastCountdownSec = 4;
  pmpBriefCard.classList.remove("hidden");
  pmpCountdown.classList.add("hidden");
  pmpResultCard.classList.add("hidden");
  updatePmpHud(15.0, 0);
  setLayer("pmp", "2026.02 – 04", true);
  world.flyToPmpDesk();
}

const fxPopLayer = document.getElementById("fxPopLayer");
const hitFlash = document.getElementById("hitFlash");
let hitFlashTimer = null;

function triggerHitFx(isGood, label, delta) {
  // Screen edge flash
  hitFlash.classList.remove("good", "bad");
  void hitFlash.offsetWidth;
  hitFlash.classList.add(isGood ? "good" : "bad");
  if (hitFlashTimer) clearTimeout(hitFlashTimer);
  hitFlashTimer = setTimeout(() => hitFlash.classList.remove("good", "bad"), 180);

  // Floating popup above the 3D paddle
  const pos = world.getPmpPaddleScreenPos();
  const el = document.createElement("div");
  el.className = `fx-pop ${isGood ? "good" : "bad"}`;
  el.style.left = `${pos.x}px`;
  el.style.top = `${pos.y}px`;
  const cleanName = label.replace(/^[+✕]\s*/, "");
  el.textContent = isGood ? `+${delta} ${cleanName}!` : `${delta} ${cleanName}!`;
  fxPopLayer.appendChild(el);
  setTimeout(() => el.remove(), 750);
}

btnStartPmp.addEventListener("click", () => {
  startBgm("pmp");
  playSfx("click");
  pmpBriefCard.classList.add("hidden");
  world.startPmpGame({
    onUpdate: (t, s) => updatePmpHud(t, s),
    onHit: (isGood, label, delta) => {
      triggerHitFx(isGood, label, delta);
      if (isGood) playSfx("good");
      else {
        playSfx("bad");
        shakeScreen();
      }
    },
    onFinish: (finalScore) => {
      playSfx("clear");
      pmpCountdown.classList.add("hidden");
      const rank = getPmpRank(finalScore);
      lastPmpSummary = `本次戰績：${finalScore} 分 ・ ${rank}`;
      pmpFinalScore.textContent = String(finalScore);
      pmpFinalRank.textContent = `獲得稱號：${rank}`;
      pmpResultCard.classList.remove("hidden");
      dpadCluster.classList.add("hidden");
      world.cleared.pmp = true;
    },
  });
});

btnPmpToKeepsake.addEventListener("click", () => {
  playSfx("click");
  pmpResultCard.classList.add("hidden");
  openMemoryShowcase(
    "pmp",
    "2026.02 – 2026.04",
    "PMP 假日學生與書桌",
    "2 月底報名、3 月初到 4 月底假日當學生，平日下班還得開讀書會與刷題。雖然最後一哩路還在進行中，但看著你不斷嘗試、學習與充實自己，這份努力本身就已經超值得驕傲！",
    lastPmpSummary
  );
});

/* =========================================
   STAGE 3: 2026.08 AUGUST GUARDIAN NIGHT (DIRECT-ON-ISLAND)
========================================= */
const augHotspot = document.getElementById("augHotspot");
const augHotspotFill = document.getElementById("augHotspotFill");
const augHotspotText = document.getElementById("augHotspotText");
const augSubtitleBar = document.getElementById("augSubtitleBar");
const augClock = document.getElementById("augClock");
const augCaption = document.getElementById("augCaption");
const btnAugToKeepsake = document.getElementById("btnAugToKeepsake");

const AUGUST_STEPS = [
  {
    target: "cake",
    mode: "cake",
    bgm: "roadtrip",
    clock: "22:30",
    label: "切蛋糕提前慶生！",
    caption: "八月中剛熬過鼻中膈手術，月底你貼心提前幫我過九月生日——先點蛋糕吧！",
    popText: "提前生日快樂！",
    sfx: "good",
  },
  {
    target: "bed",
    mode: "alert",
    bgm: "urgent",
    clock: "01:00 AM",
    label: "! 鼻血止不住，快換紗布",
    caption: "才剛提前慶生完，鼻子卻突然大量滲血止不住⋯⋯凌晨緊急衝急診！",
    popText: "換好紗布！",
    sfx: "pop",
  },
  {
    target: "iv",
    mode: "alert",
    bgm: "urgent",
    clock: "02:30 AM",
    label: "冰敷消腫・重新止血",
    caption: "隔天回家晚上又復發二度急診，鼻孔塞滿止血條又腫又昏沉⋯⋯",
    popText: "冰敷穩住了！",
    sfx: "good",
  },
  {
    target: "chair",
    mode: "calm",
    bgm: "night",
    clock: "04:00 AM",
    label: "坐旁邊握緊手陪你",
    caption: "無法用鼻子呼吸、連吃東西都好難受，我就坐在病床旁整夜陪著你。",
    popText: "整夜都在你身邊",
    sfx: "breathe",
  },
  {
    target: "bed",
    mode: "calm",
    bgm: "night",
    clock: "05:30 AM",
    label: "張嘴慢慢深呼吸",
    caption: "慢慢吸氣、慢慢吐氣，出血終於慢慢控制住了，再撐一下就天亮！",
    popText: "呼吸穩下來了",
    sfx: "breathe",
  },
  {
    target: "sofa",
    mode: "dawn",
    bgm: "night",
    isHold: true,
    clock: "06:00 AM",
    label: "長按・陪你撐到天亮回家",
    caption: "醫生評估穩定了！長按沙發，帶你撐到天亮回家坐著睡沙發休養～",
    popText: "早安，終於天亮了！",
    sfx: "clear",
  },
];

let augStepIdx = 0;
let augTrackAnimId = null;
let augHoldAnimId = null;
let augHoldStartTs = 0;
let augBusy = false;
let augDone = false;

function spawnAugustPop(text, isGood = true) {
  const step = AUGUST_STEPS[Math.min(augStepIdx, AUGUST_STEPS.length - 1)];
  const pos = world.getAugustObjectScreenPos(step.target);
  const el = document.createElement("div");
  el.className = `fx-pop ${isGood ? "good" : "bad"}`;
  el.style.left = `${pos.x}px`;
  el.style.top = `${Math.max(70, pos.y - 24)}px`;
  el.textContent = text;
  fxPopLayer.appendChild(el);
  setTimeout(() => el.remove(), 800);
}

function updateAugustHotspotPosition() {
  if (!layers.august.classList.contains("active") || augDone) return;
  const step = AUGUST_STEPS[augStepIdx];
  if (step && !augHotspot.classList.contains("hidden")) {
    const pos = world.getAugustObjectScreenPos(step.target);
    const clampedX = Math.max(96, Math.min(window.innerWidth - 96, pos.x));
    const clampedY = Math.max(92, Math.min(window.innerHeight - 78, pos.y));
    augHotspot.style.left = `${clampedX}px`;
    augHotspot.style.top = `${clampedY}px`;
  }
  augTrackAnimId = requestAnimationFrame(updateAugustHotspotPosition);
}

function renderAugustStep() {
  const step = AUGUST_STEPS[augStepIdx];
  augBusy = false;
  augHotspot.classList.remove("hidden", "mode-cake", "mode-alert", "mode-dawn", "holding");
  if (step.mode === "cake") augHotspot.classList.add("mode-cake");
  if (step.mode === "alert") augHotspot.classList.add("mode-alert");
  if (step.mode === "dawn") augHotspot.classList.add("mode-dawn");

  augHotspotText.textContent = step.label;
  augHotspotFill.style.width = "0%";
  augClock.textContent = step.clock;
  augCaption.textContent = step.caption;

  augSubtitleBar.classList.toggle("is-alert", step.mode === "alert");
  augSubtitleBar.classList.toggle("is-dawn", step.mode === "dawn");
  btnAugToKeepsake.classList.add("hidden");

  if (step.bgm) startBgm(step.bgm);
  hudDynamicStats.innerHTML = `<span class="stat-chip cyan">守護 ${augStepIdx + 1}/${AUGUST_STEPS.length}</span>`;
}

function enterAugustIsland() {
  startBgm("roadtrip");
  playSfx("click");
  cancelAnimationFrame(augTrackAnimId);
  cancelAnimationFrame(augHoldAnimId);

  augStepIdx = 0;
  augBusy = false;
  augDone = false;
  world.setAugustDawnProgress(0);

  setLayer("august", "2026.08", false);
  world.flyToAugustIsland();
  renderAugustStep();
  augTrackAnimId = requestAnimationFrame(updateAugustHotspotPosition);
}

function advanceAugustTapStep() {
  if (augBusy || augDone) return;
  const step = AUGUST_STEPS[augStepIdx];
  if (!step || step.isHold) return;

  augBusy = true;
  world.bounceAugustObject(step.target);
  playSfx(step.sfx);
  spawnAugustPop(step.popText, true);
  augHotspot.classList.add("hidden");

  if (augStepIdx === 0) {
    // Festive confetti burst right over the birthday cake!
    world.spawnAugustBurst({ x: -1.95, y: 1.5, z: -0.95 }, [0xff5a5f, 0xffd166, 0x38bdf8, 0x4ade80], 22);
  } else if (augStepIdx === 1) {
    // Fresh gauze flash over bed
    world.spawnAugustBurst({ x: 0.0, y: 1.15, z: -0.2 }, [0xffffff, 0xe0f2fe], 14);
  } else if (augStepIdx === 2) {
    // Ice pack & cool sparkles trigger immediately on click
    world.setAugustSceneStage(2);
  } else if (augStepIdx === 3) {
    // Girl sits down on companion chair & glowing heart rises!
    world.setAugustSceneStage(3);
  } else if (augStepIdx === 4) {
    // Calm breathing ring appears & ER strobe turns off!
    world.setAugustSceneStage(4);
  }

  // Dramatic emotional twist right after cutting the birthday cake!
  const delay = augStepIdx === 0 ? 850 : 520;
  setTimeout(() => {
    if (!layers.august.classList.contains("active")) return;
    if (augStepIdx === 0) {
      shakeScreen();
      playSfx("bad");
      hitFlash.classList.remove("good", "bad");
      void hitFlash.offsetWidth;
      hitFlash.classList.add("bad");
      setTimeout(() => hitFlash.classList.remove("bad"), 240);
      world.setAugustSceneStage(1);
    } else if (augStepIdx === 4) {
      // Move both onto the white home recovery sofa right before Step 5 hold!
      world.setAugustSceneStage(5);
    }
    augStepIdx += 1;
    renderAugustStep();
  }, delay);
}

function startAugustDawnHold(e) {
  const step = AUGUST_STEPS[augStepIdx];
  if (!step || !step.isHold || augDone) return;
  e.preventDefault();
  augHotspot.classList.add("holding");
  augHoldStartTs = performance.now();
  playSfx("pop");

  function tick(now) {
    const ratio = Math.min(1, (now - augHoldStartTs) / 1600);
    augHotspotFill.style.width = `${(ratio * 100).toFixed(1)}%`;
    world.setAugustDawnProgress(ratio);

    const totalMins = Math.round(6 * 60 + ratio * 60);
    const hh = String(Math.floor(totalMins / 60)).padStart(2, "0");
    const mm = String(totalMins % 60).padStart(2, "0");
    augClock.textContent = `${hh}:${mm} AM`;

    if (ratio >= 1) {
      augDone = true;
      augHotspot.classList.remove("holding");
      augHotspot.classList.add("hidden");
      world.bounceAugustObject("sofa");
      world.spawnAugustBurst({ x: 2.2, y: 1.4, z: 0.9 }, [0xffe66d, 0xffd166, 0xffb703, 0xffffff], 22);
      world.cleared.august = true;
      startBgm("finale");
      playSfx("clear");
      spawnAugustPop("早安，終於天亮了！", true);
      augClock.textContent = "07:00 AM";
      augCaption.textContent = "天亮了！終於可以回家坐著睡沙發休養，平安健康就是最好的禮物。";
      hudDynamicStats.innerHTML = `<span class="stat-chip yellow">天亮康復</span>`;
      btnAugToKeepsake.classList.remove("hidden");
      return;
    }
    augHoldAnimId = requestAnimationFrame(tick);
  }
  augHoldAnimId = requestAnimationFrame(tick);
}

function cancelAugustDawnHold() {
  const step = AUGUST_STEPS[augStepIdx];
  if (!step || !step.isHold || augDone) return;
  cancelAnimationFrame(augHoldAnimId);
  augHotspot.classList.remove("holding");
  augHotspotFill.style.width = "0%";
  world.setAugustDawnProgress(0);
  augClock.textContent = "06:00 AM";
}

augHotspot.addEventListener("click", () => {
  const step = AUGUST_STEPS[augStepIdx];
  if (step && !step.isHold) advanceAugustTapStep();
});
augHotspot.addEventListener("pointerdown", startAugustDawnHold);
augHotspot.addEventListener("pointerup", cancelAugustDawnHold);
augHotspot.addEventListener("pointerleave", cancelAugustDawnHold);
augHotspot.addEventListener("pointercancel", cancelAugustDawnHold);

btnAugToKeepsake.addEventListener("click", () => {
  playSfx("click");
  openMemoryShowcase(
    "august",
    "2026.08",
    "八月守護夜",
    "八月中動了鼻中膈手術，好不容易撐過住院，卻在八月底提前幫我過九月生日那天晚上突然鼻血止不住，連續兩晚凌晨衝急診。看著你鼻孔腫脹、只能用嘴巴呼吸，昏沉又難進食，回家還得坐著睡沙發，真的超級心疼。雖然那是最驚險的一次提前慶生夜，但能整夜陪在你身邊、一起撐到天亮康復——平安健康，就是我們 2026 最珍貴的禮物。"
  );
});

/* =========================================
   DEV STAGE JUMPER (FOR FAST TESTING)
========================================= */
const devToggleBtn = document.getElementById("devToggleBtn");
const devJumpBar = document.getElementById("devJumpBar");

devToggleBtn.addEventListener("click", () => {
  playSfx("click");
  devJumpBar.classList.toggle("hidden");
});

document.querySelectorAll(".dev-chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    playSfx("click");
    world.stopPmpGame();
    cancelAnimationFrame(augTrackAnimId);
    cancelAnimationFrame(augHoldAnimId);
    devJumpBar.classList.add("hidden");
    seenBanterIds.clear();
    const target = chip.dataset.jump;

    if (target === "room") {
      world.cleared = { room: false, pmp: false, august: false };
      world.truckX = 0;
      world.truck.position.x = 0;
    } else if (target === "pmp") {
      world.cleared = { room: true, pmp: false, august: false };
      world.truckX = 15.2;
      world.truck.position.x = 15.2;
    } else if (target === "august") {
      world.cleared = { room: true, pmp: true, august: false };
      world.truckX = 33.4;
      world.truck.position.x = 33.4;
    } else if (target === "finale") {
      world.cleared = { room: true, pmp: true, august: true };
      world.truckX = 51.4;
      world.truck.position.x = 51.4;
    }

    updateAlbumCounter(false);
    startBgm("roadtrip");
    enterHighwayMode();
  });
});

/* =========================================
   2027 CHOREOGRAPHED FINALE RITUAL
========================================= */
const sealedEnvelope = document.getElementById("sealedEnvelope");
const finaleStepEnvelope = document.getElementById("finaleStepEnvelope");
const finaleStepContract = document.getElementById("finaleStepContract");
const btnOpenEnvelope = document.getElementById("btnOpenEnvelope");
const holdStampWrap = document.getElementById("holdStampWrap");
const btnHoldStamp = document.getElementById("btnHoldStamp");
const holdRingProg = document.getElementById("holdRingProg");
const approvedStamp = document.getElementById("approvedStamp");
const realworldCallout = document.getElementById("realworldCallout");

let holdAnimId = null;
let holdStartTs = 0;
let missionStamped = false;
let envelopeOpening = false;
const HOLD_DURATION_MS = 1800;
const RING_CIRCUMFERENCE = 176;

function enterFinaleRitual() {
  startBgm("finale");
  playSfx("click");
  hudDynamicStats.innerHTML = "";
  missionStamped = false;
  envelopeOpening = false;
  cancelAnimationFrame(holdAnimId);

  sealedEnvelope.classList.remove("opening", "letter-out", "fading-out");
  finaleStepEnvelope.classList.remove("hidden");
  finaleStepContract.classList.add("hidden");
  finaleStepContract.classList.remove("revealed");
  holdStampWrap.classList.remove("hidden");
  approvedStamp.classList.add("hidden");
  realworldCallout.classList.add("hidden");
  holdRingProg.style.strokeDashoffset = String(RING_CIRCUMFERENCE);

  setLayer("finale", "2027 啟程", false);
  world.flyToPortal();
}

btnOpenEnvelope.addEventListener("click", () => {
  if (envelopeOpening) return;
  envelopeOpening = true;
  playSfx("drop");

  // Phase 1 (0ms): Pop wax seal & flip 3D triangular flap UP visibly
  sealedEnvelope.classList.add("opening");

  // Phase 2 (420ms): Slide the cream-gold letter sheet UP out of the open envelope!
  setTimeout(() => {
    sealedEnvelope.classList.add("letter-out");
    playSfx("pop");
  }, 420);

  // Phase 3 (1150ms): Fade envelope downward
  setTimeout(() => {
    sealedEnvelope.classList.add("fading-out");
  }, 1150);

  // Phase 4 (1500ms): Reveal full contract with staggered condition cards
  setTimeout(() => {
    finaleStepEnvelope.classList.add("hidden");
    finaleStepContract.classList.remove("hidden");
    void finaleStepContract.offsetWidth;
    finaleStepContract.classList.add("revealed");
    playSfx("good");
  }, 1500);
});

function startHoldStamp(e) {
  if (missionStamped) return;
  e.preventDefault();
  btnHoldStamp.classList.add("holding");
  holdStartTs = performance.now();
  playSfx("pop");

  function tick(now) {
    const elapsed = now - holdStartTs;
    const ratio = Math.min(1, elapsed / HOLD_DURATION_MS);
    holdRingProg.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - ratio));

    if (ratio >= 1) {
      missionStamped = true;
      btnHoldStamp.classList.remove("holding");
      // Hide contract so the 3D Golden Portal & multi-wave Fireworks fill the whole starry sky!
      finaleStepContract.classList.add("hidden");
      realworldCallout.classList.remove("hidden");
      shakeScreen();
      playSfx("clear");
      world.launchFireworks();
      setTimeout(() => world.launchFireworks(), 1100);
      return;
    }
    holdAnimId = requestAnimationFrame(tick);
  }
  holdAnimId = requestAnimationFrame(tick);
}

function cancelHoldStamp() {
  if (missionStamped) return;
  cancelAnimationFrame(holdAnimId);
  btnHoldStamp.classList.remove("holding");
  holdRingProg.style.strokeDashoffset = String(RING_CIRCUMFERENCE);
}

btnHoldStamp.addEventListener("pointerdown", startHoldStamp);
btnHoldStamp.addEventListener("pointerup", cancelHoldStamp);
btnHoldStamp.addEventListener("pointerleave", cancelHoldStamp);
btnHoldStamp.addEventListener("pointercancel", cancelHoldStamp);

document.getElementById("btnBackToHighway").addEventListener("click", () => {
  playSfx("click");
  enterHighwayMode();
});

resetBtn.addEventListener("click", () => {
  playSfx("click");
  cancelAnimationFrame(holdAnimId);
  cancelAnimationFrame(augTrackAnimId);
  cancelAnimationFrame(augHoldAnimId);
  missionStamped = false;
  currentLandmark = null;
  lastBanterId = "";
  seenBanterIds.clear();
  rpgEnterBtn.classList.add("hidden");
  hudDynamicStats.innerHTML = "";
  world.resetWorld();
  updateAlbumCounter(false);
  setLayer("title", "START", false);
});

window.addEventListener("keydown", (e) => {
  if (performance.now() < driveLockUntil && (e.key === "ArrowLeft" || e.key === "ArrowRight" || e.key === "a" || e.key === "A" || e.key === "d" || e.key === "D")) {
    return;
  }
  if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") world.driveInput.left = true;
  if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") world.driveInput.right = true;
  if (e.code === "Space" && world.mode === "highway" && currentLandmark) {
    e.preventDefault();
    triggerEnterLandmark();
  }
});

window.addEventListener("keyup", (e) => {
  if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") world.driveInput.left = false;
  if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") world.driveInput.right = false;
});
