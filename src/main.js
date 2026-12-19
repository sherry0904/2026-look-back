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
import { playSfx, toggleSfx, startBgm, setBgmMood, stopBgm } from "./audio.js";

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
// Disable iOS Safari double-tap & pinch zoom across the game viewport
document.addEventListener("gesturestart", (e) => e.preventDefault(), { passive: false });
let lastTouchEndTime = 0;
document.addEventListener(
  "touchend",
  (e) => {
    const now = Date.now();
    if (now - lastTouchEndTime <= 300) {
      e.preventDefault();
      // Still trigger click on buttons when rapidly tapping arrows/options!
      const btn = e.target && e.target.closest ? e.target.closest("button") : null;
      if (btn && !btn.disabled) btn.click();
    }
    lastTouchEndTime = now;
  },
  { passive: false }
);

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
  lego: document.getElementById("layerLego"),
  pmp: document.getElementById("layerPmp"),
  august: document.getElementById("layerAugust"),
  jeju: document.getElementById("layerJeju"),
  cozy: document.getElementById("layerCozy"),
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
    (world.cleared.lego ? 1 : 0) +
    (world.cleared.pmp ? 1 : 0) +
    (world.cleared.august ? 1 : 0) +
    (world.cleared.jeju ? 1 : 0) +
    (world.cleared.cozy ? 1 : 0);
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

// Horizontal Left-Thumb Joystick Slider (slide left/right OR tap left/right side seamlessly!)
const thumbJoystick = document.getElementById("thumbJoystick");
const joyKnob = document.getElementById("joyKnob");
const joyHint = document.getElementById("joyHint");
let joyActive = false;
let joyPointerId = null;
let hasLearnedJoystick = false;

function showJoyHintIfNeeded() {
  if (hasLearnedJoystick || !joyHint || !thumbJoystick) return;
  joyHint.classList.remove("hidden", "dismissing");
  thumbJoystick.classList.add("is-onboarding");
}

function dismissJoyHint() {
  if (hasLearnedJoystick) return;
  hasLearnedJoystick = true;
  if (thumbJoystick) thumbJoystick.classList.remove("is-onboarding");
  if (!joyHint || joyHint.classList.contains("hidden")) return;
  joyHint.classList.add("dismissing");
  setTimeout(() => joyHint.classList.add("hidden"), 250);
}

function setJoystickVisual(dxPx) {
  if (!joyKnob || !thumbJoystick) return;
  const maxTravel = Math.max(28, (thumbJoystick.clientWidth - joyKnob.offsetWidth) / 2 - 5);
  const clamped = Math.max(-maxTravel, Math.min(maxTravel, dxPx));
  joyKnob.style.transform = `translate3d(${clamped}px, 0, 0)`;
  thumbJoystick.classList.toggle("dir-left", clamped < -10);
  thumbJoystick.classList.toggle("dir-right", clamped > 10);
}

function resetJoystick() {
  joyActive = false;
  joyPointerId = null;
  world.driveInput.left = false;
  world.driveInput.right = false;
  if (thumbJoystick) {
    thumbJoystick.classList.remove("active", "dir-left", "dir-right");
  }
  if (joyKnob) {
    joyKnob.style.transform = "translate3d(0px, 0, 0)";
  }
}

function updateJoystickFromClientX(clientX) {
  if (!thumbJoystick) return;
  if (performance.now() < driveLockUntil) {
    world.driveInput.left = false;
    world.driveInput.right = false;
    setJoystickVisual(0);
    return;
  }
  const rect = thumbJoystick.getBoundingClientRect();
  const centerX = rect.left + rect.width / 2;
  const dx = clientX - centerX;
  setJoystickVisual(dx);
  world.driveInput.left = dx < -10;
  world.driveInput.right = dx > 10;
}

if (thumbJoystick) {
  thumbJoystick.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    dismissJoyHint();
    joyActive = true;
    joyPointerId = e.pointerId;
    thumbJoystick.classList.add("active");
    try {
      thumbJoystick.setPointerCapture(e.pointerId);
    } catch {
      // ignore synthetic events
    }
    updateJoystickFromClientX(e.clientX);
  });

  thumbJoystick.addEventListener("pointermove", (e) => {
    if (!joyActive || (joyPointerId !== null && e.pointerId !== joyPointerId)) return;
    e.preventDefault();
    updateJoystickFromClientX(e.clientX);
  });

  const endJoy = (e) => {
    if (!joyActive) return;
    if (joyPointerId !== null && e.pointerId !== undefined && e.pointerId !== joyPointerId) return;
    resetJoystick();
  };
  thumbJoystick.addEventListener("pointerup", endJoy);
  thumbJoystick.addEventListener("pointercancel", endJoy);
}

// Smooth drag-to-orbit inside 3D Nangang Room & 360° Turntable Spin inside LEGO Wardrobe!
let orbiting = false;
let lastOrbitX = 0;
canvas.addEventListener("pointerdown", (e) => {
  if (world.mode !== "room" && world.mode !== "lego") return;
  orbiting = true;
  lastOrbitX = e.clientX;
  try {
    canvas.setPointerCapture(e.pointerId);
  } catch {
    // ignore if synthetic event
  }
});
canvas.addEventListener("pointermove", (e) => {
  if (!orbiting) return;
  const dx = e.clientX - lastOrbitX;
  lastOrbitX = e.clientX;
  if (world.mode === "room") {
    world.roomOrbitOffset = Math.max(-0.85, Math.min(0.85, world.roomOrbitOffset + dx * 0.0085));
  } else if (world.mode === "lego" && world.legoTurntable) {
    world.legoTurntable.rotation.y += dx * 0.012;
  }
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
  resetJoystick();
  driveLockUntil = performance.now() + 700;
}

// Discrete milestone banter zones with breathing room between them (no jarring mid-drive text swaps!)
const ROAD_BANTER = [
  { id: "start", min: -2, max: 2.8, speaker: "b", text: "在中和爬了2年的5樓，小腿肌都炸出來了⋯⋯" },
  { id: "near-home", min: 5.2, max: 8.4, speaker: "a", text: "解脫啦！以後有電梯可以搭，跟五樓樓梯正式說掰掰！" },
  { id: "after-home", min: 15.8, max: 19.6, speaker: "a", text: "搬進來沒多久就 2/13 四週年，那頓法餐一道一道上，超有儀式感欸！" },
  { id: "near-lego", min: 22.8, max: 26.4, speaker: "b", text: "對呀！欸你看前面——客廳那組樂高，怎麼長得怪怪的？！" },
  { id: "after-lego", min: 34.0, max: 37.8, speaker: "a", text: "搬完家又過完週年，接下來週末我只想在沙發當一顆馬鈴薯⋯⋯" },
  { id: "near-pmp", min: 40.8, max: 44.4, speaker: "b", text: "醒醒！你忘記二月底報名什麼了嗎？假日學生開學囉！" },
  { id: "sunset", min: 52.0, max: 56.5, speaker: "b", text: "對了，八月底提前幫我慶生那晚⋯⋯這輩子應該都忘不掉吧？" },
  { id: "near-august", min: 59.0, max: 62.6, speaker: "a", text: "嗚嗚，本來想提前幫你過九月生日，結果變急診室兩日遊⋯⋯" },
  { id: "after-august", min: 70.0, max: 74.2, speaker: "b", text: "鼻子好不容易重獲新生，九月直接飛濟州島！這趟你可是專屬司機喔～" },
  { id: "near-jeju", min: 77.0, max: 80.6, speaker: "a", text: "欸我第一次在國外開車，後面還坐妳兩個妹妹，手心已經在冒汗了⋯⋯" },
  { id: "after-jeju", min: 88.0, max: 92.2, speaker: "b", text: "在濟州島看海兜風好放鬆喔，完全不想回台北面對星期一⋯⋯" },
  { id: "near-cozy", min: 94.8, max: 98.5, speaker: "a", text: "結果一回來我就一路加班到年底⋯⋯欸，前面亮暖燈的是我們家嗎？" },
  { id: "after-cozy", min: 106.2, max: 110.2, speaker: "b", text: "不知不覺，我們已經開到 2026 的最後一天了欸⋯⋯" },
  { id: "near-2027", min: 112.8, max: 116.6, speaker: "a", text: "咦，天空突然變星空了！前面發光的那裡，該不會就是 2027 吧？" },
];

function setBubbleContent(speaker, dateLabel, msgText, btnLabel = null) {
  carBubble.classList.remove("hidden");
  carBubble.classList.toggle("speaker-b", speaker === "b");
  if (dateLabel) {
    bubbleWho.textContent = dateLabel;
    bubbleWho.classList.remove("hidden");
  } else {
    bubbleWho.textContent = "";
    bubbleWho.classList.add("hidden");
  }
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
    showJoyHintIfNeeded();
  });
});

function pollHighway() {
  if (world.mode === "highway") {
    // 1. Track convertible car in 2D screen space (never overlap top HUD even with iOS browser bar!)
    const pos = world.getCarScreenPos();
    const viewW = world.canvas.clientWidth || window.innerWidth;
    const viewH = world.canvas.clientHeight || window.innerHeight;
    const bubbleW = carBubble.offsetWidth || 240;
    const bubbleH = carBubble.offsetHeight || 100;
    const hudH = document.querySelector(".top-hud")?.offsetHeight || 40;
    const halfW = Math.max(120, bubbleW / 2 + 10);
    const clampedX = Math.max(halfW, Math.min(viewW - halfW, pos.x));
    const minY = hudH + 6 + bubbleH;
    const maxY = Math.max(minY, viewH - 18);
    const clampedY = Math.max(minY, Math.min(maxY, pos.y - 12));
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
        const prompt = isCleared && lm.clearedPrompt ? lm.clearedPrompt : lm.prompt;
        const btnText = isCleared ? lm.clearedBtnText : lm.btnText;
        setBubbleContent(spk === "A" ? "a" : "b", lm.date, prompt, btnText);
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
          setBubbleContent(hit.speaker, null, hit.text, null);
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
  } else if (currentLandmark.id === "lego") {
    enterLegoIsland();
  } else if (currentLandmark.id === "pmp") {
    enterPmpDesk();
  } else if (currentLandmark.id === "august") {
    enterAugustIsland();
  } else if (currentLandmark.id === "jeju") {
    enterJejuRace();
  } else if (currentLandmark.id === "cozy") {
    enterCozyIsland();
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
const keepsakePhotoImg = document.getElementById("keepsakePhotoImg");
const keepsakePhotoPlaceholder = document.getElementById("keepsakePhotoPlaceholder");
const portalPhotoImg = document.getElementById("portalPhotoImg");
const portalPhotoPlaceholder = document.getElementById("portalPhotoPlaceholder");
const btnCollectMemory = document.getElementById("btnCollectMemory");

// =========================================
// PHOTO CONFIG（把照片放進 public/photos/ 即可自動顯示！）
// 若某張照片人臉偏上或偏下，可微調 position（例如 "center 20%" 往上對齊）
// =========================================
const PHOTO_CONFIG = {
  room: { src: "./photos/room.jpg", position: "center 35%" },
  lego: { src: "./photos/lego.jpg", position: "center 35%" },
  pmp: { src: "./photos/pmp.jpg", position: "center 35%" },
  august: { src: "./photos/august.jpg", position: "center 35%" },
  jeju: { src: "./photos/jeju.jpg", position: "center 61%" },
  cozy: { src: "./photos/cozy.jpg", position: "center 35%" },
  finale: { src: "./photos/finale.jpg", position: "center 35%" },
};

const preloadedPhotos = new Map();

function preloadAllPhotos() {
  Object.entries(PHOTO_CONFIG).forEach(([key, cfg]) => {
    const img = new Image();
    img.decoding = "async";
    img.src = cfg.src;
    preloadedPhotos.set(key, img);
  });
}

// Quietly warm browser cache after initial 3D scene settles so Polaroids open instantly
setTimeout(preloadAllPhotos, 600);

function applyPhotoSlot(imgEl, placeholderEl, key) {
  const cfg = PHOTO_CONFIG[key];
  if (!cfg || !imgEl || !placeholderEl) return;

  const showLoaded = () => {
    imgEl.classList.remove("hidden");
    requestAnimationFrame(() => imgEl.classList.add("loaded"));
    placeholderEl.classList.add("hidden");
  };

  imgEl.style.objectPosition = cfg.position || "center 35%";
  imgEl.onload = showLoaded;
  imgEl.onerror = () => {
    imgEl.classList.remove("loaded");
    imgEl.classList.add("hidden");
    placeholderEl.classList.remove("hidden");
  };

  if (imgEl.getAttribute("src") !== cfg.src) {
    imgEl.classList.remove("loaded");
    imgEl.classList.add("hidden");
    placeholderEl.classList.remove("hidden");
    imgEl.src = cfg.src;
  }

  if (imgEl.complete && imgEl.naturalWidth > 0) {
    showLoaded();
  }
}

// Preload 2027 finale circular couple portrait if present
applyPhotoSlot(portalPhotoImg, portalPhotoPlaceholder, "finale");

function openMemoryShowcase(targetId, dateStr, titleStr, quoteStr, badgeText = null) {
  hudDynamicStats.innerHTML = "";
  keepsakeDate.textContent = dateStr;
  keepsakeTitle.textContent = titleStr;
  keepsakeQuote.textContent = quoteStr;
  applyPhotoSlot(keepsakePhotoImg, keepsakePhotoPlaceholder, targetId);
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
const roomTitleB = document.getElementById("roomTitleB");
const roomFeedback = document.getElementById("roomFeedback");
const roomDoneBar = document.getElementById("roomDoneBar");
const btnRoomToKeepsake = document.getElementById("btnRoomToKeepsake");
const dockHeader = document.querySelector(".dock-header");
const dockOptions = document.querySelector(".dock-options");

const ROOM_ROUNDS = [
  {
    slot: "sofa",
    tag: "1 / 3",
    q: "南港新家的沙發，要挑哪一款？",
    a: { title: "溫潤奶茶雙人沙發", msg: "奶茶色雙人沙發降落！溫柔又百搭！" },
    b: { title: "奶油雲朵 L 型大沙發", msg: "純白澎軟雲朵 L 型沙發定位！躺起來超舒服！" },
  },
  {
    slot: "table",
    tag: "2 / 3",
    q: "吃飯跟一起用電腦的餐桌組怎麼挑？",
    a: { title: "北歐極簡白餐桌組", msg: "白色餐桌配成對木椅降落，乾淨明亮！" },
    b: { title: "溫潤胡桃實木大餐桌組", msg: "實木大餐桌＋餐椅定位！在家吃飯瞬間像咖啡廳！" },
  },
  {
    slot: "appliance",
    tag: "3 / 3",
    q: "最後一件家電，想先搬哪一組進來？",
    a: { title: "奶油霧面雙門大冰箱", msg: "雙門大冰箱進駐右後牆，連冰箱磁鐵便條紙都貼好了！" },
    b: { title: "大螢幕電視櫃 ＋ 掃拖機器人", msg: "看地板！掃拖機器人真的開始自己滿屋子巡邏掃地了！" },
  },
];

let roomRoundIdx = 0;
let roomLocked = false;

function updateRoomHud() {
  hudDynamicStats.innerHTML = `<span class="stat-chip cyan">佈置 ${Math.min(roomRoundIdx, ROOM_ROUNDS.length)}/${ROOM_ROUNDS.length}</span>`;
}

function enterNangangRoom() {
  roomRoundIdx = 0;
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
  roomTitleB.textContent = r.b.title;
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

  roomFeedback.textContent = opt.msg;

  setTimeout(() => {
    roomRoundIdx += 1;
    updateRoomHud();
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
   STAGE 2: 2026.02.13 4TH ANNIVERSARY LEGO WARDROBE (自由換裝裝備間)
========================================= */
const legoDock = document.getElementById("legoDock");
const legoQuipBubble = document.getElementById("legoQuipBubble");
const legoStepPill = document.getElementById("legoStepPill");
const legoStoryText = document.getElementById("legoStoryText");
const legoQuizRow = document.getElementById("legoQuizRow");
const legoDoneRow = document.getElementById("legoDoneRow");
const btnLegoVerify = document.getElementById("btnLegoVerify");
const btnLegoToKeepsake = document.getElementById("btnLegoToKeepsake");
const wValBody = document.getElementById("wValBody");
const legoQuipText = document.getElementById("legoQuipText");
const wValHead = document.getElementById("wValHead");
const wValProp = document.getElementById("wValProp");
const wArrows = document.querySelectorAll(".w-arrow");

const LEGO_WARDROBE = {
  body: [
    { key: "xmas", label: "聖誕毛衣", speaker: "boy", quip: "紅配綠聖誕毛衣？！二月過聖誕會不會太早～" },
    { key: "suit", label: "特務西裝", speaker: "girl", quip: "全黑西裝配紅領帶，我們要去拍黑衣人喔哈哈！" },
    { key: "real", label: "藍粉外套", speaker: "boy", quip: "深藍配粉紅條紋，這套穿起來好像蠻順眼的？" },
  ],
  head: [
    { key: "shades", label: "黑大墨鏡", speaker: "girl", quip: "戴這麼大副黑墨鏡吃法餐，看得到牛排嗎？" },
    { key: "blonde", label: "外國金髮", speaker: "boy", quip: "突然變外國金髮情侶？這哪兩位陌生人啦！" },
    { key: "real", label: "招牌圓鏡", speaker: "girl", quip: "圓框眼鏡戴上去，感覺整個人溫和很多欸～" },
  ],
  prop: [
    { key: "dino", label: "綠色恐龍", speaker: "boy", quip: "旁邊站隻綠色小暴龍，怎麼有點帥又有點可愛？" },
    { key: "cake", label: "草莓蛋糕", speaker: "girl", quip: "雙層草莓蛋糕看起來超好吃，好想偷吃一口～" },
    { key: "real", label: "禮物愛心", speaker: "boy", quip: "禮物盒跟紅愛心擺旁邊，氣氛突然變好浪漫喔！" },
  ],
};

let legoIdx = { body: 0, head: 0, prop: 0 };
let legoQuipTimer = null;

function spawnLegoPop(text, isGood = true) {
  const pos = world.getLegoScreenPos();
  const el = document.createElement("div");
  el.className = `fx-pop ${isGood ? "good" : "bad"}`;
  el.style.left = `${Math.max(100, Math.min(window.innerWidth - 100, pos.x))}px`;
  el.style.top = `${Math.max(72, Math.min(window.innerHeight - 135, pos.y))}px`;
  el.textContent = text;
  fxPopLayer.appendChild(el);
  setTimeout(() => el.remove(), 1450);
}

function showLegoQuip(text, { tone = "normal", duration = 4500 } = {}) {
  if (legoQuipTimer) {
    clearTimeout(legoQuipTimer);
    legoQuipTimer = null;
  }
  legoQuipText.textContent = text;

  legoQuipBubble.classList.remove("is-hidden", "is-alert", "is-win", "quip-pop", "quip-shake");
  if (tone === "alert") {
    legoQuipBubble.classList.add("is-alert");
  } else if (tone === "win") {
    legoQuipBubble.classList.add("is-win");
  }

  void legoQuipBubble.offsetWidth;
  legoQuipBubble.classList.add(tone === "alert" ? "quip-shake" : "quip-pop");

  legoQuipTimer = setTimeout(() => {
    legoQuipBubble.classList.remove("quip-pop", "quip-shake");
    legoQuipBubble.classList.add("is-hidden");
    legoQuipTimer = null;
  }, duration);
}

function syncLegoWardrobeLabels() {
  wValBody.textContent = LEGO_WARDROBE.body[legoIdx.body].label;
  wValHead.textContent = LEGO_WARDROBE.head[legoIdx.head].label;
  wValProp.textContent = LEGO_WARDROBE.prop[legoIdx.prop].label;
}

function enterLegoIsland() {
  startBgm("roadtrip");
  playSfx("click");
  // Start with a hilarious mismatched combo so he bursts out laughing immediately!
  legoIdx = { body: 0, head: 0, prop: 0 };
  legoDock.classList.remove("is-dawn");
  legoStepPill.textContent = "四週年樂高裝備間";
  legoStoryText.textContent = "左右滑動樂高可以轉一圈看細節！";
  legoQuipBubble.classList.add("is-hidden");
  legoQuizRow.classList.remove("hidden");
  legoDoneRow.classList.add("hidden");
  syncLegoWardrobeLabels();
  hudDynamicStats.innerHTML = `<span class="stat-chip cyan">自由換裝中</span>`;
  setLayer("lego", "2026.02.13", false);
  world.flyToLegoIsland();
  // Starter goofy combo is already standing on the baseplate — bounce & pop opening banter!
  setTimeout(() => {
    world.shakeLegoCouple();
    showLegoQuip("欸我們怎麼變這樣？！快幫我們換回原本的樣子啦！", {
      tone: "normal",
      duration: 5000,
    });
  }, 420);
}

wArrows.forEach((btn) => {
  btn.addEventListener("click", () => {
    const slot = btn.dataset.slot;
    const dir = Number(btn.dataset.dir);
    const list = LEGO_WARDROBE[slot];
    legoIdx[slot] = (legoIdx[slot] + dir + list.length) % list.length;
    const item = list[legoIdx[slot]];
    syncLegoWardrobeLabels();
    playSfx("drop");
    world.setLegoSlotVariant(slot, item.key, false);
    showLegoQuip(item.quip, {
      tone: "normal",
      duration: 4500,
    });
  });
});

btnLegoVerify.addEventListener("click", () => {
  const b = LEGO_WARDROBE.body[legoIdx.body];
  const h = LEGO_WARDROBE.head[legoIdx.head];
  const p = LEGO_WARDROBE.prop[legoIdx.prop];

  const wrongSlots = [];
  if (b.key !== "real") wrongSlots.push("穿搭");
  if (h.key !== "real") wrongSlots.push("造型");
  if (p.key !== "real") wrongSlots.push("小物");

  if (wrongSlots.length > 0) {
    playSfx("bad");
    shakeScreen();
    world.shakeLegoCouple();
    if (wrongSlots.length === 3) {
      showLegoQuip("哈哈哈全錯！這是哪來的搞笑特務團啦，三個都再調一下！", {
        tone: "alert",
        duration: 5000,
      });
    } else if (wrongSlots.length === 1 && wrongSlots[0] === "小物") {
      showLegoQuip(`我們本人超像了！但旁邊的「${p.label}」不是我們那組的配件啦～`, {
        tone: "alert",
        duration: 5000,
      });
    } else {
      showLegoQuip(`差一點點！「${wrongSlots.join("、")}」好像跟真實的我們不太一樣喔！`, {
        tone: "alert",
        duration: 5000,
      });
    }
    return;
  }

  // 100% REAL COUPLE LEGO MATCH!
  world.setLegoSlotVariant("prop", "real", true);
  world.finishLegoShowcase();
  world.cleared.lego = true;
  playSfx("clear");
  showLegoQuip("叮咚！就是這組——四週年快樂！", {
    tone: "win",
    duration: 6000,
  });
  legoDock.classList.add("is-dawn");
  legoStepPill.textContent = "2026.02.13 · 驗收通過";
  legoStoryText.textContent = "可以繼續左右滑動樂高，轉一圈欣賞完成後的模樣喔！";
  legoQuizRow.classList.add("hidden");
  legoDoneRow.classList.remove("hidden");
  hudDynamicStats.innerHTML = `<span class="stat-chip yellow">還原成功</span>`;
});

btnLegoToKeepsake.addEventListener("click", () => {
  playSfx("click");
  openMemoryShowcase(
    "lego",
    "2026.02.13",
    "四週年紀念日・雙人樂高",
    "四週年快樂！謝謝你帶我去吃法餐，也一起把這組屬於我們的樂高一塊一塊拼起來。這四年就像拼樂高一樣，沒有說明書，我們一邊摸索、一邊把遇見的每個片段慢慢堆疊，不知不覺，就拼成了現在這麼可愛、也這麼剛好的我們。"
  );
});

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
  hudDynamicStats.innerHTML = "";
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
  updatePmpHud(15.0, 0);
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
      setBgmMood("roadtrip");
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
    "2 月底報名、3 月初到 4 月底假日當學生，平日下班還得開讀書會與刷題。雖然最後一哩路還在進行中，但看著你不斷嘗試、學習與充實自己，這份努力本身就已經超值得驕傲！"
  );
});

/* =========================================
   STAGE 3: 2026.08 AUGUST GUARDIAN NIGHT (TWO-ZONE HOME/ER CHOICE STORY)
========================================= */
const augChoiceDock = document.getElementById("augChoiceDock");
const augZonePill = document.getElementById("augZonePill");
const augCaption = document.getElementById("augCaption");
const augChoicesRow = document.getElementById("augChoicesRow");
const augChoiceA = document.getElementById("augChoiceA");
const augChoiceB = document.getElementById("augChoiceB");
const augDawnRow = document.getElementById("augDawnRow");
const augHoldDawnBtn = document.getElementById("augHoldDawnBtn");
const augDawnFill = document.getElementById("augDawnFill");
const augDawnLabel = document.getElementById("augDawnLabel");
const augDoneRow = document.getElementById("augDoneRow");
const btnAugToKeepsake = document.getElementById("btnAugToKeepsake");

const AUGUST_BEATS = [
  {
    id: "cake",
    zonePill: "22:30 · 溫暖的家",
    tone: "home",
    bgm: "roadtrip",
    scene: "home-cake",
    popAnchor: "cake",
    caption: "八月中剛熬過鼻中膈手術，月底你貼心提前幫我過九月生日！",
    optA: { label: "點蠟燭一起切蛋糕！", style: "primary", pop: "提前生日快樂！" },
    optB: { label: "先偷吃一口草莓奶油～", style: "", pop: "超甜超好吃！" },
  },
  {
    id: "home-bleed",
    zonePill: "01:00 AM · 家裡突發",
    tone: "alert",
    bgm: "sad",
    scene: "home-bleed",
    popAnchor: "sofa",
    caption: "才剛提前慶生完，鼻子卻突然大量滲血止不住！不能躺平只能坐著⋯⋯",
    optA: { label: "先在家再撐一下，換紗布觀察", style: "", pop: "還是止不住血！", stayAndFail: true },
    optB: { label: "不行，凌晨立刻衝急診！", style: "urgent", pop: "馬上出發去醫院！" },
  },
  {
    id: "er-second",
    zonePill: "隔晚 23:30 · 醫院急診",
    tone: "alert",
    bgm: "sad",
    scene: "er-upright",
    popAnchor: "bed",
    caption: "結果隔天回家晚上又復發二度急診！床頭升到最高坐躺，重塞止血條又腫又昏沉⋯⋯",
    optA: { label: "拿冰敷袋幫你冰敷消腫", style: "primary", pop: "冰敷舒服多了⋯⋯", nextScene: "er-ice" },
    optB: { label: "換新紗布、輕拍安撫你", style: "", pop: "有你在安心多了⋯⋯", nextScene: "er-gauze-comfort" },
  },
  {
    id: "er-vigil",
    zonePill: "04:00 AM · 醫院急診",
    tone: "er",
    bgm: "sad",
    scene: null,
    popAnchor: "chair",
    caption: "無法用鼻子呼吸、連吃東西都好難受⋯⋯凌晨四點的急診室好安靜。",
    optA: { label: "坐到旁邊握緊你的手陪你", style: "primary", pop: "整夜都在你身邊", nextScene: "er-companion" },
    optB: { label: "陪你一起張嘴慢慢深呼吸", style: "", pop: "呼吸慢慢穩下來了", nextScene: "er-breathe" },
  },
  {
    id: "home-dawn",
    zonePill: "06:00 AM · 回到家裡",
    tone: "dawn",
    bgm: "sad",
    scene: "home-sofa-dawn",
    popAnchor: "sofa",
    isHold: true,
    caption: "早上醫生評估控制住了！回家只能坐著睡沙發休養——長按陪你一起撐到天亮吧！",
  },
];

let augBeatIdx = 0;
let augWaitTries = 0;
let augTrackAnimId = null;
let augHoldAnimId = null;
let augHoldStartTs = 0;
let augBusy = false;
let augDone = false;

function spawnAugustPop(anchorKey, text, isGood = true) {
  const pos = world.getAugustObjectScreenPos(anchorKey);
  const el = document.createElement("div");
  el.className = `fx-pop ${isGood ? "good" : "bad"}`;
  el.style.left = `${Math.max(90, Math.min(window.innerWidth - 90, pos.x))}px`;
  el.style.top = `${Math.max(72, Math.min(window.innerHeight - 130, pos.y - 12))}px`;
  el.textContent = text;
  fxPopLayer.appendChild(el);
  setTimeout(() => el.remove(), 850);
}

function renderAugustBeat() {
  const beat = AUGUST_BEATS[augBeatIdx];
  augBusy = false;
  augZonePill.textContent = beat.zonePill;
  augCaption.textContent = beat.caption;

  augChoiceDock.classList.remove("is-alert", "is-er", "is-dawn");
  if (beat.tone === "alert") augChoiceDock.classList.add("is-alert");
  if (beat.tone === "er") augChoiceDock.classList.add("is-er");
  if (beat.tone === "dawn") augChoiceDock.classList.add("is-dawn");

  if (beat.bgm) startBgm(beat.bgm);
  if (beat.scene) world.setAugustSceneStage(beat.scene);

  if (beat.isHold) {
    augChoicesRow.classList.add("hidden");
    augDawnRow.classList.remove("hidden");
    augDoneRow.classList.add("hidden");
    augDawnFill.style.width = "0%";
    augDawnLabel.textContent = "長按・陪你坐著撐到天亮";
  } else {
    augChoicesRow.classList.remove("hidden");
    augDawnRow.classList.add("hidden");
    augDoneRow.classList.add("hidden");

    augChoiceA.disabled = false;
    augChoiceB.disabled = false;
    augChoiceA.textContent = beat.optA.label;
    augChoiceB.textContent = beat.optB.label;
    augChoiceA.className = `aug-choice-btn ${beat.optA.style || ""}`.trim();
    augChoiceB.className = `aug-choice-btn ${beat.optB.style || ""}`.trim();
  }

  hudDynamicStats.innerHTML = `<span class="stat-chip cyan">守護 ${augBeatIdx + 1}/${AUGUST_BEATS.length}</span>`;
}

function enterAugustIsland() {
  startBgm("roadtrip");
  playSfx("click");
  cancelAnimationFrame(augTrackAnimId);
  cancelAnimationFrame(augHoldAnimId);

  augBeatIdx = 0;
  augWaitTries = 0;
  augBusy = false;
  augDone = false;
  world.setAugustDawnProgress(0);

  setLayer("august", "2026.08", false);
  world.flyToAugustIsland();
  renderAugustBeat();
}

function handleAugustChoice(which) {
  if (augBusy || augDone) return;
  const beat = AUGUST_BEATS[augBeatIdx];
  if (!beat || beat.isHold) return;
  const opt = which === "A" ? beat.optA : beat.optB;

  // Special relatable 3-stage escalating anxiety loop: trying to wait it out at home!
  if (opt.stayAndFail) {
    augBusy = true;
    augWaitTries += 1;
    const tryNum = augWaitTries;
    playSfx("pop");
    world.setAugustSceneStage("home-wait-fail");
    // Brief fresh white flash when changing gauze, then it soaks redder each time!
    world.setAugustGauzeRedness(Math.max(0, tryNum - 1));

    const stages = [
      {
        waitMsg: "換了新紗布坐著等了十幾分鐘⋯⋯",
        pop: "怎麼還在滲血？！",
        failMsg: "換好沒多久又滲出一點紅了⋯⋯怎麼辦，真的會停嗎？",
        nextBtn: "再換一塊，再觀察五分鐘⋯⋯",
      },
      {
        waitMsg: "趕快再換一塊壓緊一點⋯⋯",
        pop: "整塊又濕透了！",
        failMsg: "不行了！整塊紗布又全變紅、手都沾到血，真的越來越慌⋯⋯！",
        nextBtn: "真的不行嗎⋯再塞緊一點試試看！",
      },
      {
        waitMsg: "最後再試一次把紗布塞緊⋯⋯",
        pop: "完全止不住血！！",
        failMsg: "真的撐不住了！紗布整片都紅透了，凌晨快點衝急診才行！！",
        nextBtn: "完全止不住了，快去急診！",
      },
    ];
    const st = stages[Math.min(tryNum - 1, 2)];

    spawnAugustPop("sofa", st.waitMsg, true);
    augCaption.textContent = st.waitMsg;

    setTimeout(() => {
      if (!layers.august.classList.contains("active")) return;
      shakeScreen();
      playSfx("bad");
      world.setAugustGauzeRedness(tryNum);
      world.spawnAugustBurst({ x: -2.12, y: 1.28, z: 1.05 }, [0xef4444, 0xdc2626, 0xfca5a5], 12 + tryNum * 6);
      hitFlash.classList.remove("good", "bad");
      void hitFlash.offsetWidth;
      hitFlash.classList.add("bad");
      setTimeout(() => hitFlash.classList.remove("bad"), 260);
      spawnAugustPop("sofa", st.pop, false);
      augCaption.textContent = st.failMsg;
      augChoiceA.textContent = st.nextBtn;
      if (tryNum >= 3) {
        augChoiceA.disabled = true;
      }
      augBusy = false;
    }, 650);
    return;
  }

  augBusy = true;
  augChoiceA.disabled = true;
  augChoiceB.disabled = true;

  if (beat.id === "cake") {
    world.bounceAugustObject("cake");
    world.playAugustCakeAnim(which);
    playSfx("good");
    spawnAugustPop("cake", opt.pop, true);

    setTimeout(() => {
      if (!layers.august.classList.contains("active")) return;
      shakeScreen();
      playSfx("bad");
      hitFlash.classList.remove("good", "bad");
      void hitFlash.offsetWidth;
      hitFlash.classList.add("bad");
      setTimeout(() => hitFlash.classList.remove("bad"), 240);
      augBeatIdx += 1;
      renderAugustBeat();
    }, 850);
    return;
  }

  if (beat.id === "home-bleed") {
    playSfx("pop");
    spawnAugustPop("sofa", opt.pop, true);
    setTimeout(() => {
      if (!layers.august.classList.contains("active")) return;
      augBeatIdx += 1;
      renderAugustBeat();
    }, 450);
    return;
  }

  if (opt.nextScene) {
    world.setAugustSceneStage(opt.nextScene);
  }
  playSfx(beat.id === "er-vigil" ? "breathe" : "good");
  spawnAugustPop(beat.popAnchor, opt.pop, true);

  setTimeout(() => {
    if (!layers.august.classList.contains("active")) return;
    augBeatIdx += 1;
    renderAugustBeat();
  }, 950);
}

augChoiceA.addEventListener("click", () => handleAugustChoice("A"));
augChoiceB.addEventListener("click", () => handleAugustChoice("B"));

function startAugustDawnHold(e) {
  const beat = AUGUST_BEATS[augBeatIdx];
  if (!beat || !beat.isHold || augDone) return;
  e.preventDefault();
  augHoldDawnBtn.classList.add("holding");
  augHoldStartTs = performance.now();
  playSfx("pop");

  function tick(now) {
    const ratio = Math.min(1, (now - augHoldStartTs) / 1600);
    augDawnFill.style.width = `${(ratio * 100).toFixed(1)}%`;
    world.setAugustDawnProgress(ratio);

    const totalMins = Math.round(6 * 60 + ratio * 60);
    const hh = String(Math.floor(totalMins / 60)).padStart(2, "0");
    const mm = String(totalMins % 60).padStart(2, "0");
    augZonePill.textContent = `${hh}:${mm} AM · 回到家裡`;

    if (ratio >= 1) {
      augDone = true;
      augHoldDawnBtn.classList.remove("holding");
      augDawnRow.classList.add("hidden");
      augDoneRow.classList.remove("hidden");
      world.bounceAugustObject("sofa");
      world.spawnAugustBurst({ x: -1.82, y: 1.4, z: 0.9 }, [0xffe66d, 0xffd166, 0xffb703, 0xffffff], 24);
      world.cleared.august = true;
      playSfx("clear");
      spawnAugustPop("sofa", "早安，終於天亮了！", true);
      augZonePill.textContent = "07:00 AM · 清晨日出";
      augCaption.textContent = "終於撐到天亮了！回家坐著睡沙發休養好幾天，一路平安康復～";
      hudDynamicStats.innerHTML = `<span class="stat-chip yellow">天亮康復</span>`;
      return;
    }
    augHoldAnimId = requestAnimationFrame(tick);
  }
  augHoldAnimId = requestAnimationFrame(tick);
}

function cancelAugustDawnHold() {
  const beat = AUGUST_BEATS[augBeatIdx];
  if (!beat || !beat.isHold || augDone) return;
  cancelAnimationFrame(augHoldAnimId);
  augHoldDawnBtn.classList.remove("holding");
  augDawnFill.style.width = "0%";
  world.setAugustDawnProgress(0);
  augZonePill.textContent = "06:00 AM · 回到家裡";
}

augHoldDawnBtn.addEventListener("pointerdown", startAugustDawnHold);
augHoldDawnBtn.addEventListener("pointerup", cancelAugustDawnHold);
augHoldDawnBtn.addEventListener("pointerleave", cancelAugustDawnHold);
augHoldDawnBtn.addEventListener("pointercancel", cancelAugustDawnHold);

btnAugToKeepsake.addEventListener("click", () => {
  playSfx("click");
  openMemoryShowcase(
    "august",
    "2026.08",
    "八月守護夜",
    "八月中動了鼻中膈手術，好不容易撐過住院，卻在八月底提前幫我過九月生日那天晚上突然鼻血止不住，連續兩晚凌晨衝急診。看著你鼻孔腫脹、只能坐著不能躺平、用嘴巴呼吸，昏沉又難進食，回家還得坐著睡沙發，真的超級心疼。雖然那是最驚險的一次提前慶生夜，但能整夜陪在你身邊、一起撐到天亮康復——平安健康，就是我們 2026 最珍貴的禮物。"
  );
});

/* =========================================
   STAGE 4: 2026.09.12-09.17 JEJU ISLAND 9.81 MARIO-KART RACING
========================================= */
const jejuBriefCard = document.getElementById("jejuBriefCard");
const jejuCountdown = document.getElementById("jejuCountdown");
const jejuResultCard = document.getElementById("jejuResultCard");
const jejuFinalScore = document.getElementById("jejuFinalScore");
const jejuFinalUnit = document.getElementById("jejuFinalUnit");
const jejuFinalRank = document.getElementById("jejuFinalRank");
const btnStartJeju = document.getElementById("btnStartJeju");
const btnJejuToKeepsake = document.getElementById("btnJejuToKeepsake");

let lastJejuCountdown = 4;
let lastJejuSummary = "";

function formatPlace(rank) {
  if (rank === 1) return "1st";
  if (rank === 2) return "2nd";
  if (rank === 3) return "3rd";
  return "4th";
}

function getJejuTitle(rank) {
  if (rank === 1) return "9.81 濟州冠軍車神";
  if (rank === 2) return "海風飆速王牌司機";
  return "佛系看海兜風王";
}

function updateJejuHud(timeLeft, coins, rank) {
  hudDynamicStats.innerHTML = `<span class="stat-chip yellow">${formatPlace(rank)} · ${timeLeft.toFixed(1)}s</span>`;

  if (timeLeft > 0 && timeLeft <= 3.0) {
    const sec = Math.ceil(timeLeft);
    if (sec !== lastJejuCountdown) {
      lastJejuCountdown = sec;
      jejuCountdown.textContent = String(sec);
      jejuCountdown.classList.remove("hidden", "count-pop");
      void jejuCountdown.offsetWidth;
      jejuCountdown.classList.add("count-pop");
      playSfx("pop");
    }
  } else {
    jejuCountdown.classList.add("hidden");
  }
}

function triggerJejuHitFx(kind, label) {
  const isGood = kind !== "bad";
  hitFlash.classList.remove("good", "bad");
  void hitFlash.offsetWidth;
  hitFlash.classList.add(isGood ? "good" : "bad");
  if (hitFlashTimer) clearTimeout(hitFlashTimer);
  hitFlashTimer = setTimeout(() => hitFlash.classList.remove("good", "bad"), 160);

  const pos = world.getJejuVanScreenPos();
  const el = document.createElement("div");
  el.className = `fx-pop ${isGood ? "good" : "bad"}`;
  el.style.left = `${Math.max(80, Math.min(window.innerWidth - 80, pos.x))}px`;
  el.style.top = `${Math.max(70, Math.min(window.innerHeight - 90, pos.y))}px`;
  el.textContent = label;
  fxPopLayer.appendChild(el);
  setTimeout(() => el.remove(), 680);
}

let jejuStartTimers = [];

function clearJejuStartTimers() {
  jejuStartTimers.forEach((id) => clearTimeout(id));
  jejuStartTimers = [];
}

function enterJejuRace() {
  clearJejuStartTimers();
  lastJejuCountdown = 4;
  jejuBriefCard.classList.remove("hidden");
  jejuCountdown.classList.add("hidden");
  jejuResultCard.classList.add("hidden");
  hudDynamicStats.innerHTML = "";
  setLayer("jeju", "2026.09", true);
  world.flyToJejuRace();
}

btnStartJeju.addEventListener("click", () => {
  clearJejuStartTimers();
  playSfx("click");
  jejuBriefCard.classList.add("hidden");
  updateJejuHud(18.0, 0, 4);
  world.prepJejuStartingGrid();

  // Real Mario-Kart 3 -> 2 -> 1 -> GO! countdown sequence!
  const steps = [
    { text: "3", sfx: "pop", delay: 0 },
    { text: "2", sfx: "pop", delay: 720 },
    { text: "1", sfx: "pop", delay: 1440 },
    { text: "GO!", sfx: "start", delay: 2160, launch: true },
  ];

  steps.forEach((st) => {
    const id = setTimeout(() => {
      if (!layers.jeju.classList.contains("active")) return;
      jejuCountdown.textContent = st.text;
      jejuCountdown.classList.remove("hidden", "count-pop");
      void jejuCountdown.offsetWidth;
      jejuCountdown.classList.add("count-pop");
      playSfx(st.sfx);

      if (st.launch) {
        startBgm("jeju");
        world.startJejuRace({
          onUpdate: (t, c, r) => updateJejuHud(t, c, r),
          onHit: (kind, label) => {
            triggerJejuHitFx(kind, label);
            if (kind === "boost" || kind === "overtake") playSfx("clear");
            else if (kind === "coin") playSfx("good");
            else {
              playSfx("bad");
              shakeScreen();
            }
          },
          onFinish: (finalRank, finalCoins) => {
            playSfx("clear");
            setBgmMood("roadtrip");
            jejuCountdown.classList.add("hidden");
            const title = getJejuTitle(finalRank);
            const place = formatPlace(finalRank);
            lastJejuSummary = `9.81 賽道：${place} ・ 金幣 ${finalCoins} ・ ${title}`;
            jejuFinalScore.textContent = place;
            jejuFinalUnit.textContent = `名 ・ 金幣 ${finalCoins}`;
            jejuFinalRank.textContent = `獲得稱號：${title}`;
            jejuResultCard.classList.remove("hidden");
            dpadCluster.classList.add("hidden");
            world.cleared.jeju = true;
          },
        });
        const hideId = setTimeout(() => {
          if (world.jejuTimeLeft > 3.5) jejuCountdown.classList.add("hidden");
        }, 650);
        jejuStartTimers.push(hideId);
      }
    }, st.delay);
    jejuStartTimers.push(id);
  });
});

btnJejuToKeepsake.addEventListener("click", () => {
  playSfx("click");
  jejuResultCard.classList.add("hidden");
  openMemoryShowcase(
    "jeju",
    "2026.09.12 – 09.17",
    "濟州島海風自駕",
    "我們第二次一起出國，也是你第一次在國外自駕。六天都是最幸運的好天氣，藍天、海風，還有怎麼玩都很自在的節奏。謝謝你載著我跟妹妹們玩得這麼盡興，我也偷偷期待，下一次只有我們兩個人出國旅行的那天。"
  );
});

/* =========================================
   STAGE 5: 2026.10-12 COZY LIVING ROOM (一個人的客廳，兩個人的燈)
========================================= */
const cozyDock = document.getElementById("cozyDock");
const cozyZonePill = document.getElementById("cozyZonePill");
const cozyStoryText = document.getElementById("cozyStoryText");
const cozyBeat1Row = document.getElementById("cozyBeat1Row");
const btnCozyOvertime = document.getElementById("btnCozyOvertime");
const btnCozyComeHome = document.getElementById("btnCozyComeHome");
const cozyBeat2Row = document.getElementById("cozyBeat2Row");
const cozyBeat3Row = document.getElementById("cozyBeat3Row");
const btnCozyToKeepsake = document.getElementById("btnCozyToKeepsake");
const cozyMomentBtns = document.querySelectorAll(".cozy-moment-btn");

const COZY_MOMENT_DATA = {
  cook: {
    pop: "新料理上桌！",
    caption: "一起在廚房手忙腳亂挑戰沒做過的菜，端上桌的瞬間超有成就感！",
  },
  drama: {
    pop: "窩沙發追劇中～",
    caption: "吃飽一起窩在客廳沙發追劇，就算什麼都不做也覺得好舒服。",
  },
  goodnight: {
    pop: "我愛你，晚安",
    caption: "每天睡前一定要說的那句「我愛你」跟「晚安」，是我最安心的時刻。",
  },
};

let cozyLitSet = new Set();
let cozyOvertimeTries = 0;

function spawnCozyPop(text, { zone = "living", isBad = false } = {}) {
  const pos = world.getCozyScreenPos(zone);
  const el = document.createElement("div");
  el.className = `fx-pop ${isBad ? "bad" : "good"}`;
  el.style.left = `${Math.max(84, Math.min(window.innerWidth - 84, pos.x))}px`;
  el.style.top = `${Math.max(66, Math.min(window.innerHeight - 110, pos.y))}px`;
  el.textContent = text;
  fxPopLayer.appendChild(el);
  setTimeout(() => el.remove(), 1400);
}

function enterCozyIsland() {
  startBgm("night");
  playSfx("click");
  cozyLitSet.clear();
  cozyOvertimeTries = 0;
  cozyDock.classList.remove("is-dawn");
  cozyZonePill.textContent = "2026.10 – 12 · 加班夜";
  cozyStoryText.textContent =
    "今年你工作真的好忙，平日加班、週末有時也在忙。偶爾自己待在客廳，會覺得家裡有點太安靜、有點想你。";
  btnCozyOvertime.disabled = false;
  btnCozyOvertime.textContent = "再加班一下，把這個改完⋯⋯";
  cozyBeat1Row.classList.remove("hidden");
  cozyBeat2Row.classList.add("hidden");
  cozyBeat3Row.classList.add("hidden");
  cozyMomentBtns.forEach((b) => {
    b.classList.remove("lit");
    b.disabled = false;
  });
  hudDynamicStats.innerHTML = `<span class="stat-chip cyan">微光 0/3</span>`;
  setLayer("cozy", "2026.10–12", false);
  world.flyToCozyIsland();
}

btnCozyOvertime.addEventListener("click", () => {
  if (cozyOvertimeTries >= 3) return;
  cozyOvertimeTries += 1;
  playSfx("pop");
  world.playCozyOvertimeAnim(cozyOvertimeTries);

  const steps = [
    {
      pill: "週五 22:30 · 還在改",
      pop: "再十分鐘就好⋯",
      story: "「再十分鐘就改完！」結果一抬頭已經快半夜了，客廳還是靜悄悄的⋯⋯",
      nextBtn: "星期六再趕一下進度⋯⋯",
    },
    {
      pill: "週六 16:00 · 加班中",
      pop: "電力剩 10%！",
      story: "連星期六也還在忙，電力只剩 10% 了啦，要不要先關電腦回家充電？",
      nextBtn: "星期日再撐一下？",
    },
    {
      pill: "週日 · 電力歸零！",
      pop: "沒電了啦！！",
      story: "沒電了啦！強制下班——快點關掉加班燈，回客廳充電比較重要！",
      nextBtn: "電力歸零，強制下班！",
    },
  ];
  const st = steps[cozyOvertimeTries - 1];
  cozyZonePill.textContent = st.pill;
  cozyStoryText.textContent = st.story;
  btnCozyOvertime.textContent = st.nextBtn;
  spawnCozyPop(st.pop, { zone: "office", isBad: true });
  if (cozyOvertimeTries >= 3) {
    btnCozyOvertime.disabled = true;
    playSfx("bad");
    shakeScreen();
  }
});

btnCozyComeHome.addEventListener("click", () => {
  playSfx("good");
  world.setCozySceneStage("come-home");
  spawnCozyPop("我回來啦！");
  cozyZonePill.textContent = "回到客廳 · 兩個人的燈";
  cozyStoryText.textContent = "但只要你一回到家，客廳就會瞬間變得很熱鬧、很可愛。";
  cozyBeat1Row.classList.add("hidden");
  cozyBeat2Row.classList.remove("hidden");
});

cozyMomentBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    const key = btn.dataset.moment;
    const info = COZY_MOMENT_DATA[key];
    if (!info) return;

    cozyLitSet.add(key);
    btn.classList.add("lit");
    world.setCozySceneStage(key);
    world.setCozyWarmthLevel(1 + cozyLitSet.size);
    playSfx(key === "goodnight" ? "breathe" : "good");
    spawnCozyPop(info.pop);
    cozyStoryText.textContent = info.caption;
    hudDynamicStats.innerHTML = `<span class="stat-chip yellow">微光 ${cozyLitSet.size}/3</span>`;

    if (cozyLitSet.size >= 3) {
      world.cleared.cozy = true;
      setTimeout(() => {
        if (!layers.cozy.classList.contains("active")) return;
        cozyDock.classList.add("is-dawn");
        cozyZonePill.textContent = "2027 小約定";
        cozyStoryText.textContent = "但只要你一回到家，客廳就會瞬間變得很熱鬧、很可愛。";
        cozyBeat2Row.classList.add("hidden");
        cozyBeat3Row.classList.remove("hidden");
        playSfx("clear");
      }, 950);
    }
  });
});

btnCozyToKeepsake.addEventListener("click", () => {
  playSfx("click");
  openMemoryShowcase(
    "cozy",
    "2026.10 – 2026.12",
    "一個人的客廳，兩個人的燈",
    "忙碌的這一年，偶爾一個人在客廳會覺得有點安靜；還好只要你回來，家裡就會馬上變得很暖、很可愛。2027 的行事曆，要先偷偷幫我留幾個空位喔！"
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
    world.stopJejuRace();
    clearJejuStartTimers();
    cancelAnimationFrame(augTrackAnimId);
    cancelAnimationFrame(augHoldAnimId);
    devJumpBar.classList.add("hidden");
    seenBanterIds.clear();
    const target = chip.dataset.jump;

    if (target === "room") {
      world.cleared = { room: false, lego: false, pmp: false, august: false, jeju: false, cozy: false };
      world.truckX = 0;
      world.truck.position.x = 0;
    } else if (target === "lego") {
      world.cleared = { room: true, lego: false, pmp: false, august: false, jeju: false, cozy: false };
      world.truckX = 15.2;
      world.truck.position.x = 15.2;
    } else if (target === "pmp") {
      world.cleared = { room: true, lego: true, pmp: false, august: false, jeju: false, cozy: false };
      world.truckX = 33.4;
      world.truck.position.x = 33.4;
    } else if (target === "august") {
      world.cleared = { room: true, lego: true, pmp: true, august: false, jeju: false, cozy: false };
      world.truckX = 51.4;
      world.truck.position.x = 51.4;
    } else if (target === "jeju") {
      world.cleared = { room: true, lego: true, pmp: true, august: true, jeju: false, cozy: false };
      world.truckX = 69.4;
      world.truck.position.x = 69.4;
    } else if (target === "cozy") {
      world.cleared = { room: true, lego: true, pmp: true, august: true, jeju: true, cozy: false };
      world.truckX = 87.4;
      world.truck.position.x = 87.4;
    } else if (target === "finale") {
      world.cleared = { room: true, lego: true, pmp: true, august: true, jeju: true, cozy: true };
      world.truckX = 105.4;
      world.truck.position.x = 105.4;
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
  stopBgm();
  clearJejuStartTimers();
  cancelAnimationFrame(holdAnimId);
  cancelAnimationFrame(augTrackAnimId);
  cancelAnimationFrame(augHoldAnimId);
  missionStamped = false;
  hasLearnedJoystick = false;
  if (joyHint) joyHint.classList.add("hidden");
  if (thumbJoystick) thumbJoystick.classList.remove("is-onboarding");
  currentLandmark = null;
  lastBanterId = "";
  seenBanterIds.clear();
  rpgEnterBtn.classList.add("hidden");
  hudDynamicStats.innerHTML = "";
  world.resetWorld();
  updateAlbumCounter(false);
  setLayer("title", "出發", false);
});

window.addEventListener("keydown", (e) => {
  if (performance.now() < driveLockUntil && (e.key === "ArrowLeft" || e.key === "ArrowRight" || e.key === "a" || e.key === "A" || e.key === "d" || e.key === "D")) {
    return;
  }
  if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
    dismissJoyHint();
    world.driveInput.left = true;
    setJoystickVisual(-40);
  }
  if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
    dismissJoyHint();
    world.driveInput.right = true;
    setJoystickVisual(40);
  }
  if (e.code === "Space" && world.mode === "highway" && currentLandmark) {
    e.preventDefault();
    triggerEnterLandmark();
  }
});

window.addEventListener("keyup", (e) => {
  if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
    world.driveInput.left = false;
    setJoystickVisual(world.driveInput.right ? 40 : 0);
  }
  if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
    world.driveInput.right = false;
    setJoystickVisual(world.driveInput.left ? -40 : 0);
  }
});
