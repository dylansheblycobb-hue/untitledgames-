/* Untitled Family Game — 5 levels, family combo puzzles, win after level 5 */

(() => {
  'use strict';

  const canvas = document.getElementById('family-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const C = window.Cartoon;
  C.setup(ctx);
  const W = canvas.width;
  const H = canvas.height;
  const PIXEL = 1;
  const TOTAL_LEVELS = 5;
  let mapW = 1320;
  const GRAVITY = 0.42;
  const JUMP_FORCE = 9.5;
  const GROUND_Y = H - 64;
  const MOVE_SPEED = 3.2;

  const KEYBINDS = {
    left: ['KeyA', 'ArrowLeft'],
    right: ['KeyD', 'ArrowRight'],
    up: ['KeyW', 'ArrowUp'],
    down: ['KeyS', 'ArrowDown'],
    jump: ['Space', 'KeyW', 'ArrowUp'],
    interact: ['KeyE'],
    member: ['Digit1', 'Digit2', 'Digit3', 'Digit4'],
  };

  const FAMILY = [
    {
      name: 'Justin', skin: '#f5e8dc', body: '#4a78b0', hair: '#e87848', trim: '#aad4ff',
      beard: '#f0a868', shortHair: true, w: 28, h: 44,
    },
    {
      name: 'Randa', skin: '#9a6848', body: '#c86878', hair: '#1a1a1a', trim: '#ffc8d0',
      longHair: true, w: 26, h: 42,
    },
    {
      name: 'Dylan', skin: '#7a5840', body: '#68a868', hair: '#2a2018', trim: '#ffe680',
      w: 22, h: 34,
    },
    {
      name: 'Norah', skin: '#a07858', body: '#e898b8', hair: '#3a2818', trim: '#ffc8e8',
      small: true, w: 20, h: 30,
    },
  ];

  const MEMBER_INTERACTS = [
    {
      flower: { petal: '#ff6688', name: 'red rose' },
      picnic: { xOff: 4, yOff: 8 },
      sandbox: { msg: 'Justin stacks a lumpy sand tower.', shape: 'tower', color: '#c8a868', x: 8 },
      swing: { xOff: -2, msg: 'Justin swings high!' },
      pond: { msg: 'Justin does a big splash!', splash: '#a8d8ff' },
      tree: { msg: 'Justin shakes down an apple.', leaf: '#ff8866' },
      ball: { msg: 'Justin booted the ball!', power: 5.5 },
    },
    {
      flower: { petal: '#ffcc44', name: 'sunflower' },
      picnic: { xOff: 58, yOff: 8 },
      sandbox: { msg: 'Randa shapes a sand heart.', shape: 'heart', color: '#e8b8c8', x: 32 },
      swing: { xOff: -6, msg: 'Randa swings gracefully!' },
      pond: { msg: 'Randa splashes gently.', splash: '#c8e8ff' },
      tree: { msg: 'Randa shakes loose flower petals.', leaf: '#ff88aa' },
      ball: { msg: 'Randa taps the ball along.', power: 3.5 },
    },
    {
      flower: { petal: '#f8f8f0', name: 'white daisy' },
      picnic: { xOff: 26, yOff: 10 },
      sandbox: { msg: 'Dylan digs a sand moat.', shape: 'moat', color: '#b8a878', x: 56 },
      swing: { xOff: 2, msg: 'Dylan tries to flip on the swing!' },
      pond: { msg: 'Dylan skips a stone across the water.', splash: '#b0e0ff' },
      tree: { msg: 'Dylan shakes green leaves loose.', leaf: '#68a848' },
      ball: { msg: 'Dylan kicks it hard!', power: 6 },
    },
    {
      flower: { petal: '#aa88ff', name: 'purple violet' },
      picnic: { xOff: 42, yOff: 10 },
      sandbox: { msg: 'Norah makes a tiny sand cupcake.', shape: 'cupcake', color: '#f0c8b8', x: 80 },
      swing: { xOff: 4, msg: 'Norah giggles on the swing!' },
      pond: { msg: 'Norah splashes with both feet!', splash: '#d8f0ff' },
      tree: { msg: 'Norah catches a little leaf.', leaf: '#88cc66' },
      ball: { msg: 'Norah gives the ball a tiny kick.', power: 2.5 },
    },
  ];

  const LEVELS = [
    {
      name: 'The Big Bang Theory',
      mapW: 1400,
      puzzleType: 'bbt',
      puzzleKind: 'simul-combo',
      keyMember: 1,
      hint: 'Puzzle 1: Stand all four on numbered pads at once. Puzzle 2: Coffee table — Randa (2) finishes last.',
      comboMsg: 'Soft kitty, warm kitty — Randa had the answer! The door opens.',
      soloMsgs: [
        'Justin adds the physics equation.',
        'Randa knows the gang\'s answer.',
        'Dylan sets out takeout.',
        'Norah stacks the comics.',
      ],
      decoys: [],
    },
    {
      name: 'The Neverending Story',
      mapW: 1650,
      puzzleType: 'neverending',
      puzzleKind: 'sequence-combo',
      keyMember: 0,
      sequenceOrder: [1, 3, 0, 2],
      hint: 'Read the rune sign: 2→4→1→3. Hit each shrine in order, then build the nest — Justin (1) last.',
      comboMsg: 'Justin calls "Falkor!" — Fantasia opens!',
      soloMsgs: [
        'Justin shapes the dragon wing.',
        'Randa etches the Auryn.',
        'Dylan piles cloud-sand.',
        'Norah tucks in a story page.',
      ],
      decoys: ['bbt'],
    },
    {
      name: 'Cat Kingdom',
      mapW: 1850,
      puzzleType: 'cats',
      puzzleKind: 'switches-combo',
      keyMember: 3,
      hint: 'Ride the moving platform. Each person fills only their bowl (1–4), then Norah (4) calms the cats last.',
      comboMsg: 'Norah gets every cat purring — the gate opens!',
      soloMsgs: [
        'Justin uses the feather toy bowl.',
        'Randa fills the water bowl.',
        'Dylan opens the treat bowl.',
        'Norah wins over the shy cat.',
      ],
      decoys: ['neverending'],
    },
    {
      name: 'Backyard Soccer',
      mapW: 2050,
      puzzleType: 'soccer',
      puzzleKind: 'pass-chain',
      keyMember: 2,
      passOrder: [0, 1, 3, 2],
      hint: 'Pass in order: Justin → Randa → Norah → Dylan (1→2→4→3). Dylan scores last. Watch the wind!',
      comboMsg: 'Dylan beats Justin 1-on-1! Goal!',
      soloMsgs: [
        'Justin passes to Randa.',
        'Randa crosses to Norah.',
        'Norah lays it off…',
        'Dylan buries the winner!',
      ],
      decoys: ['cats'],
      wind: true,
    },
    {
      name: 'All Together',
      mapW: 2600,
      puzzleType: 'together',
      puzzleKind: 'master',
      keyMember: null,
      sequenceOrder: [1, 3, 0, 2],
      hint: 'Three puzzles: all pads at once, then shrines 2→4→1→3, then everyone at the playground.',
      comboMsg: 'The whole family playing together — you win! Run to the exit!',
      soloMsgs: [
        'Justin claims his corner.',
        'Randa lights her shrine.',
        'Dylan holds the fort.',
        'Norah tags in!',
      ],
      decoys: ['soccer'],
    },
  ];

  let puzzlePhase = 0;
  let sequenceStep = 0;
  let passStep = 0;
  let phaseJustCompleted = false;

  const INTERACT_HINTS = {
    swing: 'Ride the swing',
    sandbox: 'Build in the sandbox',
    flowers: 'Pick a flower',
    picnic: 'Sit for a picnic',
    pond: 'Splash in the pond',
    tree: 'Shake the tree',
    ball: 'Kick the ball',
  };

  let keys = {};
  let keysJust = {};
  let camera = { x: 0 };
  let platforms = [];
  let props = [];
  let particles = [];
  let members = [];
  let activeMember = 0;
  let message = '';
  let messageTimer = 0;
  let animFrame = 0;
  let gamePaused = false;
  let gameStarted = false;
  let showWelcome = true;
  let loopId = 0;
  let currentLevel = 1;
  let gameWon = false;
  let exitDoor = null;
  let levelPuzzleProp = null;
  let windDir = 1;

  function isBound(group, code) {
    return KEYBINDS[group]?.includes(code);
  }

  function actionHeld(name) {
    return KEYBINDS[name]?.some(k => keys[k]);
  }

  function actionPressed(name) {
    return KEYBINDS[name]?.some(k => keysJust[k]);
  }

  function clearJustKeys() {
    keysJust = {};
  }

  function aabb(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function getCameraMax() {
    return Math.max(0, mapW - W);
  }

  function getLevelConfig() {
    return LEVELS[currentLevel - 1];
  }

  function getLevelPuzzleType() {
    return getLevelConfig()?.puzzleType;
  }

  function updateLevelUi() {
    const tag = document.querySelector('#family-tagline .family-tag');
    const hintEl = document.getElementById('family-level-hint');
    const L = getLevelConfig();
    if (tag) {
      tag.textContent = gameWon
        ? 'You win!'
        : `Level ${currentLevel} / ${TOTAL_LEVELS} · ${L.name}`;
    }
    if (hintEl) hintEl.textContent = L.hint;
  }

  function hideWinScreen() {
    document.getElementById('family-win')?.classList.add('hidden');
  }

  function showWinScreen() {
    gameWon = true;
    gamePaused = true;
    document.getElementById('family-win')?.classList.remove('hidden');
    updateLevelUi();
    announce('All five levels cleared together — you win!', 9999);
  }

  function onPuzzleComplete() {
    if (exitDoor) exitDoor.open = true;
    platforms = platforms.filter(p => p.type !== 'gate-block');
    announce('Puzzle solved! Walk through the exit →', 220);
    updateLevelUi();
  }

  function checkExit() {
    if (!exitDoor?.open || gameWon) return;
    const m = getMember();
    if (!aabb(m, exitDoor)) return;
    if (currentLevel >= TOTAL_LEVELS) showWinScreen();
    else advanceLevel();
  }

  function advanceLevel() {
    currentLevel++;
    buildLevel(currentLevel);
    announce(`Level ${currentLevel}: ${getLevelConfig().name}`, 220);
  }

  function announce(msg, duration = 180) {
    message = msg;
    messageTimer = duration;
    const el = document.getElementById('family-live-region');
    if (el) el.textContent = msg;
  }

  const FAMILY_SIZE = 4;

  function comboFields() {
    return { familyProgress: [false, false, false, false], combined: null };
  }

  function familyRemaining(prop) {
    return (prop.familyProgress || []).filter(v => !v).length;
  }

  function spawnComboBurst(prop) {
    const cx = prop.x + (prop.w || prop.r * 2 || 60) / 2;
    const cy = prop.y + (prop.h || prop.r * 2 || 40) / 3;
    for (let i = 0; i < 24; i++) {
      particles.push({
        x: cx + (Math.random() - 0.5) * (prop.w || 40),
        y: cy + (Math.random() - 0.5) * 20,
        vx: (Math.random() - 0.5) * 5,
        vy: -Math.random() * 4 - 1,
        life: 35 + Math.random() * 25,
        color: ['#ffd700', '#ff8899', '#88ccff', '#ffcc44', '#fff'][i % 5],
        size: PIXEL + (Math.random() > 0.5 ? 1 : 0),
        gravity: 0.1,
      });
    }
  }

  function themedSoloMsg(memberIdx) {
    const msgs = getLevelConfig()?.soloMsgs;
    if (msgs?.[memberIdx]) return msgs[memberIdx];
    if (currentLevel === 5) {
      return `${FAMILY[memberIdx].name} plays at the playground!`;
    }
    return `${FAMILY[memberIdx].name} helps out.`;
  }

  function keyMemberName() {
    const idx = getLevelConfig()?.keyMember;
    return idx != null ? FAMILY[idx].name : null;
  }

  function recordFamilyAction(prop, memberIdx, comboType, soloMsg, comboMsg, onSolo) {
    if (prop.combined) {
      announce('The family already finished this together!');
      return 'done';
    }
    if (!prop.familyProgress) prop.familyProgress = [false, false, false, false];
    if (prop.familyProgress[memberIdx]) {
      const left = familyRemaining(prop);
      if (left > 0) announce(`${left} more family member${left > 1 ? 's' : ''} needed.`);
      return 'repeat';
    }

    const L = getLevelConfig();
    const doneCount = prop.familyProgress.filter(Boolean).length;
    const isFinalPiece = doneCount === 3;
    if (prop.isPuzzle && L.keyMember != null && isFinalPiece && memberIdx !== L.keyMember) {
      announce(`${keyMemberName()} must finish this one! Switch to ${L.keyMember + 1}.`);
      return 'wrong';
    }

    prop.familyProgress[memberIdx] = true;
    onSolo?.();
    if (prop.familyProgress.every(Boolean)) {
      prop.combined = comboType;
      spawnComboBurst(prop);
      const msg = prop.isPuzzle ? (L?.comboMsg || comboMsg) : comboMsg;
      announce(msg, 260);
      if (prop.isPuzzle) onPuzzleComplete();
      return 'combo';
    }
    announce(soloMsg || themedSoloMsg(memberIdx));
    const left = familyRemaining(prop);
    if (left === 1 && L.keyMember != null) {
      announce(`${keyMemberName()} (${L.keyMember + 1}) must finish it!`, 160);
    } else if (left === 1) {
      announce('One more family member!', 140);
    }
    return 'solo';
  }

  function addGround(x, w) {
    platforms.push({ x, y: GROUND_Y, w, h: 64, type: 'grass' });
  }

  function addPlat(x, y, w, h, type = 'path', extra = {}) {
    platforms.push({ x, y, w, h, type, ...extra });
  }

  function spawnDecoy(type, x, y, w, h, extra = {}) {
    const base = { type, x, y, w, h, decoy: true, ...comboFields() };
    if (type === 'bbt') Object.assign(base, { pickedBy: [false, false, false, false] });
    if (type === 'neverending') Object.assign(base, { builtBy: [0, 0, 0, 0] });
    if (type === 'cats') Object.assign(base, { seated: [false, false, false, false] });
    if (type === 'soccer') Object.assign(base, { ripples: [] });
    if (type === 'pond') Object.assign(base, { ripples: [] });
    props.push({ ...base, ...extra });
  }

  function spawnPuzzle(type, x, y, w, h, extra = {}) {
    const base = { type, x, y, w, h, isPuzzle: true, ...comboFields() };
    if (type === 'bbt') Object.assign(base, { pickedBy: [false, false, false, false] });
    if (type === 'neverending') Object.assign(base, { builtBy: [0, 0, 0, 0] });
    if (type === 'cats') Object.assign(base, { seated: [false, false, false, false] });
    if (type === 'soccer') Object.assign(base, { ripples: [] });
    if (type === 'together') Object.assign(base, { shake: 0 });
    levelPuzzleProp = { ...base, ...extra };
    props.push(levelPuzzleProp);
  }

  function spawnMemberStation(memberIdx, x, y) {
    props.push({
      type: 'member-station',
      requiredMember: memberIdx,
      x,
      y,
      w: 56,
      h: 48,
      done: false,
      label: FAMILY[memberIdx].name.slice(0, 5),
    });
  }

  function spawnDecor(decor, x, y, w, h) {
    props.push({ type: 'decor', decor, x, y, w, h });
  }

  function spawnPuzzleGate(x) {
    platforms.push({ type: 'puzzle-gate', x, y: GROUND_Y - 72, w: 28, h: 72 });
    props.push({ type: 'sign', x: x - 8, y: GROUND_Y - 100, text: 'Lock' });
  }

  function spawnSimulPad(memberIdx, x, y) {
    props.push({
      type: 'simul-pad',
      memberIdx,
      x,
      y: GROUND_Y - 14,
      w: 44,
      h: 14,
    });
  }

  function spawnSequenceShrine(stepIndex, memberIdx, x, y) {
    props.push({
      type: 'sequence-shrine',
      stepIndex,
      requiredMember: memberIdx,
      x,
      y: GROUND_Y - 52,
      w: 48,
      h: 48,
      done: false,
    });
  }

  function spawnMemberSwitch(memberIdx, x, y) {
    props.push({
      type: 'member-switch',
      requiredMember: memberIdx,
      x,
      y: GROUND_Y - 40,
      w: 52,
      h: 36,
      done: false,
    });
  }

  function memberOnPad(member, pad) {
    if (!member.onGround) return false;
    const feet = {
      x: member.x + 2,
      y: member.y + member.h - 6,
      w: member.w - 4,
      h: 10,
    };
    return aabb(feet, pad);
  }

  function advancePuzzlePhase(msg) {
    puzzlePhase++;
    platforms = platforms.filter(p => p.type !== 'puzzle-gate');
    announce(msg || 'Next part of the puzzle unlocked!', 240);
    updateLevelUi();
  }

  function resetSequencePuzzle() {
    sequenceStep = 0;
    props.forEach(p => {
      if (p.type === 'sequence-shrine') p.done = false;
    });
  }

  function resetPassChain() {
    passStep = 0;
    const ball = props.find(p => p.type === 'ball' && p.puzzleBall);
    if (ball) {
      ball.x = ball.spawnX ?? ball.x;
      ball.y = ball.spawnY ?? ball.y;
      ball.vx = 0;
      ball.vy = 0;
      ball.familyProgress = [false, false, false, false];
      ball.combined = null;
    }
  }

  function checkSimultaneousPads() {
    const pads = props.filter(p => p.type === 'simul-pad');
    if (pads.length < 4) return false;
    return pads.every(pad => members.some((m, i) => i === pad.memberIdx && memberOnPad(m, pad)));
  }

  function updatePuzzleLogic() {
    if (phaseJustCompleted) {
      phaseJustCompleted = false;
      return;
    }
    const L = getLevelConfig();
    const kind = L.puzzleKind;

    if (kind === 'simul-combo' && puzzlePhase === 0 && checkSimultaneousPads()) {
      phaseJustCompleted = true;
      advancePuzzlePhase('All pads held! The coffee table puzzle is unlocked.');
    }

    if (kind === 'master' && puzzlePhase === 0 && checkSimultaneousPads()) {
      phaseJustCompleted = true;
      advancePuzzlePhase('Pads solved! Find the four shrines — order 2→4→1→3.');
    }
  }

  function isMainPuzzleUnlocked() {
    const L = getLevelConfig();
    const kind = L.puzzleKind;
    if (kind === 'simul-combo') return puzzlePhase >= 1;
    if (kind === 'sequence-combo') return puzzlePhase >= 1;
    if (kind === 'switches-combo') return puzzlePhase >= 1;
    if (kind === 'pass-chain') return puzzlePhase >= 0;
    if (kind === 'master') return puzzlePhase >= 2;
    return true;
  }

  function switchesComplete() {
    return props.filter(p => p.type === 'member-switch').every(s => s.done);
  }

  function spawnExit(x) {
    exitDoor = { type: 'exit', x, y: GROUND_Y - 96, w: 64, h: 96, open: false };
    props.push(exitDoor);
    platforms.push({ type: 'gate-block', x: x - 4, y: GROUND_Y - 96, w: 72, h: 96 });
    props.push({ type: 'sign', x: x - 10, y: GROUND_Y - 120, text: 'Exit' });
  }

  function resetMembersSpawn() {
    members = FAMILY.map((f, i) => ({
      ...f,
      x: 120 + i * 36,
      y: GROUND_Y - f.h,
      vx: 0,
      vy: 0,
      facing: 1,
      onGround: true,
      jumps: 0,
      maxJumps: 2,
      anim: 'idle',
      animTimer: 0,
      state: 'free',
      stateTimer: 0,
      heldFlower: null,
    }));
    activeMember = 0;
    camera.x = 0;
    windDir = 1;
  }

  function buildLevel(levelNum) {
    const L = LEVELS[levelNum - 1];
    currentLevel = levelNum;
    mapW = L.mapW;
    platforms = [];
    props = [];
    particles = [];
    exitDoor = null;
    levelPuzzleProp = null;
    puzzlePhase = 0;
    sequenceStep = 0;
    passStep = 0;
    phaseJustCompleted = false;
    message = '';
    messageTimer = 0;

    switch (levelNum) {
      case 1:
        addGround(0, mapW);
        spawnDecor('bbt-couch', 200, GROUND_Y - 44, 120, 36);
        spawnDecor('bbt-board', 380, GROUND_Y - 100, 80, 56);
        props.push({ type: 'sign', x: 320, y: GROUND_Y - 120, text: 'Pads!' });
        spawnSimulPad(0, 480, 0);
        spawnSimulPad(1, 540, 0);
        spawnSimulPad(2, 600, 0);
        spawnSimulPad(3, 660, 0);
        spawnPuzzleGate(740);
        spawnDecor('bbt-couch', 820, GROUND_Y - 44, 100, 36);
        props.push({ type: 'sign', x: 880, y: GROUND_Y - 72, text: '4A' });
        spawnPuzzle('bbt', 920, GROUND_Y - 52, 100, 48);
        spawnExit(mapW - 88);
        break;

      case 2:
        addGround(0, 180);
        addGround(400, mapW - 400);
        addPlat(240, GROUND_Y - 44, 80, 18, 'path');
        addPlat(480, GROUND_Y - 56, 70, 18, 'path');
        spawnDecoy('bbt', 120, GROUND_Y - 48, 80, 48);
        props.push({ type: 'sign', x: 520, y: GROUND_Y - 100, text: '2-4-1-3' });
        spawnSequenceShrine(0, 1, 560, 0);
        spawnSequenceShrine(1, 3, 680, 0);
        spawnSequenceShrine(2, 0, 800, 0);
        spawnSequenceShrine(3, 2, 920, 0);
        spawnPuzzleGate(1000);
        spawnDecor('falkor-cloud', 1080, GROUND_Y - 110, 110, 44);
        spawnPuzzle('neverending', 1120, GROUND_Y - 52, 130, 40);
        spawnExit(mapW - 88);
        break;

      case 3:
        addGround(0, 140);
        addGround(340, 200);
        addGround(680, mapW - 680);
        addPlat(200, GROUND_Y - 40, 65, 18, 'path');
        addPlat(560, GROUND_Y - 48, 85, 20, 'path', {
          moving: true, vx: 1.5, moveMin: 520, moveMax: 720,
        });
        spawnDecoy('neverending', 380, GROUND_Y - 52, 100, 36);
        spawnMemberSwitch(0, 780, 0);
        spawnMemberSwitch(1, 920, 0);
        spawnMemberSwitch(2, 1060, 0);
        spawnMemberSwitch(3, 1200, 0);
        spawnPuzzleGate(1280);
        spawnDecor('cat-tree', 1340, GROUND_Y - 130, 80, 130);
        spawnPuzzle('cats', 1380, GROUND_Y - 56, 110, 36);
        spawnExit(mapW - 88);
        break;

      case 4:
        addGround(0, 120);
        addGround(260, 160);
        addGround(500, 180);
        addGround(780, mapW - 780);
        addPlat(150, GROUND_Y - 44, 55, 18, 'path');
        addPlat(380, GROUND_Y - 52, 60, 18, 'path');
        addPlat(620, GROUND_Y - 60, 70, 20, 'path');
        addPlat(860, GROUND_Y - 48, 60, 18, 'path');
        spawnDecoy('cats', 460, GROUND_Y - 56, 90, 36);
        props.push({ type: 'sign', x: 1000, y: GROUND_Y - 96, text: '1-2-4-3' });
        spawnDecor('soccer-goal', 1280, GROUND_Y - 88, 80, 88);
        spawnPuzzle('soccer', 1300, GROUND_Y - 56, 140, 56);
        props.push({
          type: 'ball', x: 1080, y: GROUND_Y - 28, r: 14, vx: 0, vy: 0,
          spawnX: 1080, spawnY: GROUND_Y - 28,
          puzzleBall: true, isPuzzle: true, ...comboFields(),
        });
        spawnExit(mapW - 88);
        break;

      case 5:
        addGround(0, 80);
        addGround(180, 120);
        addGround(380, 100);
        addGround(560, 140);
        addGround(780, 160);
        addGround(1000, 180);
        addGround(1240, mapW - 1240);
        addPlat(110, GROUND_Y - 44, 45, 18, 'path');
        addPlat(300, GROUND_Y - 52, 50, 18, 'path');
        addPlat(500, GROUND_Y - 64, 55, 20, 'path');
        addPlat(720, GROUND_Y - 56, 50, 18, 'path');
        addPlat(940, GROUND_Y - 68, 65, 20, 'path');
        addPlat(1180, GROUND_Y - 52, 75, 18, 'path');
        spawnDecoy('soccer', 640, GROUND_Y - 56, 100, 50);
        props.push({ type: 'sign', x: 200, y: GROUND_Y - 100, text: 'Pads' });
        spawnSimulPad(0, 220, 0);
        spawnSimulPad(1, 620, 0);
        spawnSimulPad(2, 1020, 0);
        spawnSimulPad(3, 1420, 0);
        spawnPuzzleGate(1520);
        props.push({ type: 'sign', x: 1580, y: GROUND_Y - 100, text: '2-4-1-3' });
        spawnSequenceShrine(0, 1, 1620, 0);
        spawnSequenceShrine(1, 3, 1780, 0);
        spawnSequenceShrine(2, 0, 1940, 0);
        spawnSequenceShrine(3, 2, 2100, 0);
        spawnPuzzleGate(2180);
        spawnDecor('playground', 2280, GROUND_Y - 100, 160, 100);
        spawnPuzzle('together', 2300, GROUND_Y - 72, 120, 56);
        spawnExit(mapW - 88);
        break;

      default:
        break;
    }

    props.push({
      type: 'sign',
      x: 80,
      y: GROUND_Y - 88,
      text: `Lv${levelNum}`,
    });

    resetMembersSpawn();
    updateLevelUi();
  }

  function nearestWrongProp(range = 85) {
    const puzzleType = getLevelPuzzleType();
    const decoys = getLevelConfig()?.decoys || [];
    let best = null;
    let bestDist = range;
    const m = getMember();
    const cx = m.x + m.w / 2;
    const cy = m.y + m.h / 2;

    decoys.forEach(type => {
      if (type === puzzleType) return;
      const p = nearestProp(type, range);
      if (!p || !p.decoy) return;
      const pw = p.w || 48;
      const ph = p.h || 48;
      const dist = Math.hypot(p.x + pw / 2 - cx, p.y + ph / 2 - cy);
      if (dist < bestDist) {
        bestDist = dist;
        best = p;
      }
    });
    return best;
  }

  function puzzleProgressLabel() {
    const L = getLevelConfig();
    const kind = L.puzzleKind;

    if (kind === 'simul-combo' && puzzlePhase === 0) {
      const pads = props.filter(p => p.type === 'simul-pad');
      const held = pads.filter(pad => members.some((m, i) => i === pad.memberIdx && memberOnPad(m, pad))).length;
      return `Pads ${held}/4 · `;
    }
    if (kind === 'sequence-combo' && puzzlePhase === 0) {
      return `Runes ${sequenceStep}/4 · `;
    }
    if (kind === 'switches-combo' && puzzlePhase === 0) {
      const done = props.filter(p => p.type === 'member-switch' && p.done).length;
      return `Bowls ${done}/4 · `;
    }
    if (kind === 'pass-chain') {
      return `Pass ${passStep}/4 · `;
    }
    if (kind === 'master') {
      if (puzzlePhase === 0) {
        const pads = props.filter(p => p.type === 'simul-pad');
        const held = pads.filter(pad => members.some((m, i) => i === pad.memberIdx && memberOnPad(m, pad))).length;
        return `Pads ${held}/4 · `;
      }
      if (puzzlePhase === 1) return `Runes ${sequenceStep}/4 · `;
    }

    if (!levelPuzzleProp || levelPuzzleProp.combined) return '';
    const done = levelPuzzleProp.familyProgress.filter(Boolean).length;
    const keyHint = L.keyMember != null && done === 3 ? ` · ${keyMemberName()} finishes` : '';
    return `${done}/4 family${keyHint} · `;
  }

  function nearestSequenceShrine(range = 80) {
    const m = getMember();
    const cx = m.x + m.w / 2;
    const cy = m.y + m.h / 2;
    let best = null;
    let bestDist = range;
    props.forEach(p => {
      if (p.type !== 'sequence-shrine' || p.done) return;
      const dist = Math.hypot(p.x + p.w / 2 - cx, p.y + p.h / 2 - cy);
      if (dist < bestDist) {
        bestDist = dist;
        best = p;
      }
    });
    return best;
  }

  function nearestMemberSwitch(range = 75) {
    const m = getMember();
    const cx = m.x + m.w / 2;
    const cy = m.y + m.h / 2;
    let best = null;
    let bestDist = range;
    props.forEach(p => {
      if (p.type !== 'member-switch' || p.done) return;
      const dist = Math.hypot(p.x + p.w / 2 - cx, p.y + p.h / 2 - cy);
      if (dist < bestDist) {
        bestDist = dist;
        best = p;
      }
    });
    return best;
  }

  function nearestPuzzleProp(range = 90) {
    const puzzleType = getLevelPuzzleType();
    const m = getMember();
    const cx = m.x + m.w / 2;
    const cy = m.y + m.h / 2;
    let best = null;
    let bestDist = range;
    props.forEach(p => {
      if (!p.isPuzzle || p.type !== puzzleType) return;
      if (!isMainPuzzleUnlocked()) return;
      if (p.type === 'together' && getLevelConfig().puzzleKind === 'master' && puzzlePhase < 2) return;
      const pw = p.w || 48;
      const ph = p.h || 48;
      const dist = Math.hypot(p.x + pw / 2 - cx, p.y + ph / 2 - cy);
      if (dist < bestDist) {
        bestDist = dist;
        best = p;
      }
    });
    return best;
  }

  function getMember(i = activeMember) {
    return members[i];
  }

  function nearestProp(type, range = 90) {
    const m = getMember();
    const cx = m.x + m.w / 2;
    const cy = m.y + m.h / 2;
    let best = null;
    let bestDist = range;
    props.forEach(p => {
      if (!p.type || p.type === 'sign' || p.type === 'fence' || p.type === 'house' || p.type === 'decor') return;
      if (type && p.type !== type) return;
      const pw = p.w || (p.r ? p.r * 2 : 48);
      const ph = p.h || (p.r ? p.r * 2 : 48);
      const px = p.x + pw / 2;
      const py = p.y + ph / 2;
      const dist = Math.hypot(px - cx, py - cy);
      if (dist < bestDist) {
        bestDist = dist;
        best = p;
      }
    });
    return best;
  }

  function getInteractHint() {
    const m = getMember();
    if (m.state !== 'free') return '<kbd>E</kbd> Stand up';
    const prefix = puzzleProgressLabel();
    const L = getLevelConfig();
    const puzzleType = getLevelPuzzleType();

    if (nearestWrongProp(85)) {
      return `${prefix}<kbd>E</kbd> Wrong puzzle for this level`;
    }

    if (exitDoor?.open && aabb(m, exitDoor)) {
      return `${prefix}<kbd>E</kbd> Enter exit`;
    }

    if (L.puzzleKind === 'simul-combo' && puzzlePhase === 0) {
      return `${prefix}Stand each member on their pad — switch with <kbd>1</kbd>–<kbd>4</kbd>`;
    }
    if (L.puzzleKind === 'master' && puzzlePhase === 0) {
      return `${prefix}All four pads at once — spread across the map!`;
    }

    if ((L.puzzleKind === 'sequence-combo' && puzzlePhase === 0)
      || (L.puzzleKind === 'master' && puzzlePhase === 1)) {
      const shrine = nearestSequenceShrine(85);
      if (shrine) {
        return `${prefix}<kbd>E</kbd> Shrine step ${sequenceStep + 1} · need ${FAMILY[shrine.requiredMember].name}`;
      }
    }

    if (L.puzzleKind === 'switches-combo' && puzzlePhase === 0) {
      const sw = nearestMemberSwitch(78);
      if (sw) {
        return `${prefix}<kbd>E</kbd> ${FAMILY[sw.requiredMember].name}'s bowl only`;
      }
    }

    if (L.puzzleKind === 'pass-chain') {
      const ball = props.find(p => p.type === 'ball' && p.puzzleBall);
      const order = L.passOrder;
      const who = FAMILY[order[passStep]]?.name;
      if (ball && Math.abs(ball.x - (m.x + m.w / 2)) < 80) {
        return `${prefix}<kbd>E</kbd> Pass ${passStep + 1}/4 · ${who}'s turn`;
      }
      return `${prefix}Find the ball · pass ${passStep + 1}/4 (${who})`;
    }

    const puzzle = nearestPuzzleProp(100);
    if (!puzzle) return '';

    if (puzzleType === 'bbt' && !puzzle.pickedBy[activeMember]) {
      return `${prefix}<kbd>E</kbd> Add to apartment night`;
    }
    if (puzzleType === 'neverending') {
      return `${prefix}<kbd>E</kbd> Build Falkor's nest`;
    }
    if (puzzleType === 'cats' && !puzzle.seated[activeMember]) {
      return `${prefix}<kbd>E</kbd> Calm the cats`;
    }
    if (puzzleType === 'together') {
      return `${prefix}<kbd>E</kbd> Play together at the playground`;
    }
    return '';
  }

  function updateInteractHintUi() {
    const el = document.getElementById('family-interact-hint');
    if (!el || showWelcome) return;
    const hint = getInteractHint();
    el.innerHTML = hint;
    el.classList.toggle('hidden', !hint);
  }

  function interactSequenceShrine(shrine) {
    if (shrine.done) return;
    if (shrine.stepIndex !== sequenceStep) {
      resetSequencePuzzle();
      announce('Wrong order! The runes reset — read the sign: 2→4→1→3.');
      return;
    }
    if (activeMember !== shrine.requiredMember) {
      announce(`Step ${sequenceStep + 1} needs ${FAMILY[shrine.requiredMember].name} (${shrine.requiredMember + 1})!`);
      return;
    }
    shrine.done = true;
    sequenceStep++;
    spawnComboBurst(shrine);
    announce(`${FAMILY[activeMember].name} activates shrine ${sequenceStep}/4`, 180);
    if (sequenceStep >= 4) {
      sequenceStep = 0;
      const L = getLevelConfig();
      if (L.puzzleKind === 'master') {
        advancePuzzlePhase('Shrines aligned! Everyone to the playground!');
      } else {
        advancePuzzlePhase('Runes aligned! Build the nest — Justin (1) finishes last.');
      }
    }
  }

  function interactMemberSwitch(sw) {
    if (sw.done) {
      announce('This bowl is already filled.');
      return;
    }
    if (activeMember !== sw.requiredMember) {
      announce(`Only ${FAMILY[sw.requiredMember].name} (${sw.requiredMember + 1}) can fill this bowl!`);
      return;
    }
    sw.done = true;
    spawnComboBurst(sw);
    announce(themedSoloMsg(activeMember), 180);
    if (switchesComplete()) {
      advancePuzzlePhase('All bowls ready! Calm the cats — Norah (4) finishes last.');
    }
  }

  function interactPassChain(ball) {
    const m = getMember();
    const mi = MEMBER_INTERACTS[activeMember];
    const order = getLevelConfig().passOrder;
    if (activeMember !== order[passStep]) {
      resetPassChain();
      announce('Wrong pass! Order is Justin→Randa→Norah→Dylan (1→2→4→3). Reset!');
      return;
    }
    passStep++;
    ball.vx = m.facing * (mi.ball.power + Math.random() * 2);
    ball.vy = -3;
    announce(themedSoloMsg(activeMember), 180);
    if (passStep >= 4) {
      ball.combined = 'soccer';
      ball.r = 18;
      ball.golden = true;
      spawnComboBurst(ball);
      announce(getLevelConfig().comboMsg, 260);
      onPuzzleComplete();
    }
  }

  function interact() {
    const m = getMember();
    const mi = MEMBER_INTERACTS[activeMember];
    const puzzleType = getLevelPuzzleType();

    if (m.state !== 'free') {
      m.state = 'free';
      m.stateTimer = 0;
      props.forEach(p => {
        if (p.type === 'cats' && p.seated) p.seated[activeMember] = false;
      });
      announce('Off you go!');
      return;
    }

    if (exitDoor?.open && aabb(m, exitDoor)) {
      if (currentLevel >= TOTAL_LEVELS) showWinScreen();
      else advanceLevel();
      return;
    }

    if (nearestWrongProp(85)) {
      announce('That is not this level\'s puzzle. Find the themed challenge!');
      return;
    }

    const L = getLevelConfig();

    if ((L.puzzleKind === 'sequence-combo' && puzzlePhase === 0)
      || (L.puzzleKind === 'master' && puzzlePhase === 1)) {
      const shrine = nearestSequenceShrine(85);
      if (shrine) {
        interactSequenceShrine(shrine);
        return;
      }
    }

    if (L.puzzleKind === 'switches-combo' && puzzlePhase === 0) {
      const sw = nearestMemberSwitch(78);
      if (sw) {
        interactMemberSwitch(sw);
        return;
      }
    }

    if (L.puzzleKind === 'pass-chain') {
      const ball = props.find(p => p.type === 'ball' && p.puzzleBall);
      const cx = m.x + m.w / 2;
      if (!ball || Math.abs(ball.x - cx) >= 75) {
        announce('Get near the soccer ball for the next pass!');
        return;
      }
      interactPassChain(ball);
      return;
    }

    if (L.puzzleKind === 'simul-combo' && puzzlePhase === 0) {
      announce('Stand each family member on their numbered pad at the same time!');
      return;
    }
    if (L.puzzleKind === 'master' && puzzlePhase === 0) {
      announce('Hold all four pads at once — they are far apart. Leave each person on their pad!');
      return;
    }

    const puzzle = nearestPuzzleProp(95);
    if (!puzzle) {
      announce('Find the puzzle for this level. Switch family members with 1–4.');
      return;
    }

    if (puzzleType === 'bbt' && !puzzle.pickedBy[activeMember]) {
      recordFamilyAction(
        puzzle, activeMember, 'bbt',
        themedSoloMsg(activeMember),
        getLevelConfig().comboMsg,
        () => {
          puzzle.pickedBy[activeMember] = true;
          particles.push({
            x: puzzle.x + 12 + activeMember * 18, y: puzzle.y + 8,
            vx: 0, vy: -1, life: 40,
            color: ['#aad4ff', '#ffc8d0', '#ffe680', '#ffc8e8'][activeMember],
            size: PIXEL + 1, gravity: 0.05,
          });
        }
      );
      return;
    }

    if (puzzleType === 'neverending') {
      recordFamilyAction(
        puzzle, activeMember, 'neverending',
        themedSoloMsg(activeMember),
        getLevelConfig().comboMsg,
        () => {
          puzzle.builtBy[activeMember] = Math.max(1, puzzle.builtBy[activeMember]);
          const sb = mi.sandbox;
          for (let i = 0; i < 8; i++) {
            particles.push({
              x: puzzle.x + sb.x + (Math.random() - 0.5) * 24,
              y: puzzle.y + 8,
              vx: (Math.random() - 0.5) * 2,
              vy: -Math.random() * 2,
              life: 30 + Math.random() * 20,
              color: ['#e8f0ff', '#fff8c0', '#d8e8ff', '#f0e8ff'][activeMember],
              size: PIXEL,
              gravity: 0.08,
            });
          }
        }
      );
      return;
    }

    if (puzzleType === 'cats' && !puzzle.seated[activeMember]) {
      const spot = mi.picnic;
      if (puzzle.combined) {
        m.state = 'sit';
        puzzle.seated[activeMember] = true;
        m.x = puzzle.x + spot.xOff;
        m.y = puzzle.y - m.h + spot.yOff;
        announce(`${m.name} pets the cats again.`);
        return;
      }
      if (puzzle.familyProgress?.[activeMember]) {
        m.state = 'sit';
        puzzle.seated[activeMember] = true;
        m.x = puzzle.x + spot.xOff;
        m.y = puzzle.y - m.h + spot.yOff;
        announce(`${m.name} sits with the cats. E to stand.`);
        return;
      }
      recordFamilyAction(
        puzzle, activeMember, 'cats',
        themedSoloMsg(activeMember),
        getLevelConfig().comboMsg,
        () => {
          m.state = 'sit';
          puzzle.seated[activeMember] = true;
          m.x = puzzle.x + spot.xOff;
          m.y = puzzle.y - m.h + spot.yOff;
          m.vx = 0;
          m.vy = 0;
        }
      );
      return;
    }

    if (puzzleType === 'soccer') {
      return;
    }

    if (puzzleType === 'together') {
      recordFamilyAction(
        puzzle, activeMember, 'together',
        themedSoloMsg(activeMember) || `${m.name} joins the game!`,
        getLevelConfig().comboMsg,
        () => {
          puzzle.shake = 20;
          for (let i = 0; i < 8; i++) {
            particles.push({
              x: puzzle.x + 20 + Math.random() * 80,
              y: puzzle.y + 10 + Math.random() * 20,
              vx: (Math.random() - 0.5) * 3,
              vy: -Math.random() * 3 - 1,
              life: 35,
              color: ['#ffd700', '#ff8899', '#88ccff', '#ffcc44'][i % 4],
              size: PIXEL,
              gravity: 0.1,
            });
          }
        }
      );
      return;
    }

    announce('Switch with 1–4 — someone else still needs to help.');
  }

  function resolveMemberPhysics(m) {
    if (m.state === 'swing' || m.state === 'sit') return;

    m.vy += GRAVITY;
    m.x += m.vx;
    m.y += m.vy;

    m.onGround = false;
    platforms.forEach(p => {
      if (!aabb(m, p)) return;
      if (p.type === 'gate-block' || p.type === 'puzzle-gate') {
        if (m.vx > 0 && m.x + m.w - m.vx <= p.x + 6) {
          m.x = p.x - m.w;
          m.vx = 0;
        } else if (m.vx < 0 && m.x - m.vx >= p.x + p.w - 6) {
          m.x = p.x + p.w;
          m.vx = 0;
        }
        return;
      }
      if (m.vy >= 0 && m.y + m.h - m.vy <= p.y + 4) {
        m.y = p.y - m.h;
        m.vy = 0;
        m.onGround = true;
        m.jumps = 0;
      }
    });

    if (m.y + m.h > GROUND_Y + 20) {
      m.y = GROUND_Y - m.h;
      m.vy = 0;
      m.onGround = true;
      m.jumps = 0;
    }

    m.x = Math.max(8, Math.min(m.x, mapW - m.w - 8));
    m.vx *= 0.82;
  }

  function updateBall(ball) {
    ball.vy += GRAVITY * 0.9;
    ball.x += ball.vx;
    ball.y += ball.vy;

    if (ball.y + ball.r >= GROUND_Y - 4) {
      ball.y = GROUND_Y - 4 - ball.r;
      ball.vy *= -0.55;
      ball.vx *= 0.92;
      if (Math.abs(ball.vy) < 0.5) ball.vy = 0;
    }

    ball.x = Math.max(ball.r, Math.min(ball.x, mapW - ball.r));
    ball.vx *= 0.985;

    members.forEach(m => {
      const dx = ball.x - (m.x + m.w / 2);
      const dy = ball.y - (m.y + m.h / 2);
      const dist = Math.hypot(dx, dy);
      if (dist < ball.r + 16 && dist > 0) {
        ball.vx += (dx / dist) * 2;
        ball.vy -= 1.5;
      }
    });
  }

  function updateMember(m, i) {
    m.animTimer++;
    if (m.state === 'swing') {
      m.anim = 'swing';
      return;
    }
    if (m.state === 'sit') {
      m.anim = 'sit';
      return;
    }

    if (i !== activeMember) {
      if (m.state === 'sit') {
        m.anim = 'sit';
        return;
      }
      m.anim = 'idle';
      m.vx = 0;
      m.vy = 0;
      return;
    }

    if (getLevelConfig()?.wind && m.state === 'free') {
      m.vx += 0.1 * windDir;
      if (animFrame % 200 === 0) windDir *= -1;
    }

    let moving = false;
    if (actionHeld('left')) { m.vx = -MOVE_SPEED; m.facing = -1; moving = true; }
    if (actionHeld('right')) { m.vx = MOVE_SPEED; m.facing = 1; moving = true; }

    if (actionPressed('jump') && m.jumps < m.maxJumps) {
      m.vy = -JUMP_FORCE;
      m.jumps++;
      m.onGround = false;
    }

    m.anim = moving ? 'walk' : 'idle';
    resolveMemberPhysics(m);
  }

  function updatePlatforms() {
    platforms.forEach(p => {
      if (!p.moving) return;
      const prevX = p.x;
      p.x += p.vx;
      if (p.x <= p.moveMin || p.x + p.w >= p.moveMax) p.vx *= -1;
      const dx = p.x - prevX;
      members.forEach(m => {
        if (m.state !== 'free' || !m.onGround) return;
        if (m.x + m.w > prevX && m.x < prevX + p.w && Math.abs(m.y + m.h - p.y) < 8) {
          m.x += dx;
        }
      });
    });
  }

  function updateProps() {
    props.forEach(p => {
      if (p.type === 'swing' && p.swinging) {
        p.swingAngle += 0.06;
        const swinger = members[p.swinger];
        if (swinger) {
          const sx = MEMBER_INTERACTS[p.swinger]?.swing?.xOff || 0;
          swinger.x = p.x + p.w / 2 - swinger.w / 2 + sx + Math.sin(p.swingAngle) * 24;
          swinger.y = p.y + p.h - swinger.h - 8 + Math.abs(Math.sin(p.swingAngle)) * 4;
        }
      }
      if (p.type === 'pond') {
        p.ripples.forEach(r => { r.life--; r.r += 0.15; });
        p.ripples = p.ripples.filter(r => r.life > 0);
      }
      if (p.type === 'tree' && p.shake > 0) p.shake--;
      if (p.type === 'together' && p.shake > 0) p.shake--;
      if (p.type === 'ball') updateBall(p);
    });
  }

  function updateParticles() {
    particles.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity || 0;
      p.life--;
    });
    particles = particles.filter(p => p.life > 0);
  }

  function updateCamera() {
    const m = getMember();
    const target = m.x - W / 2 + m.w / 2;
    camera.x += (Math.max(0, Math.min(target, getCameraMax())) - camera.x) * 0.1;
  }

  function updateMemberBar() {
    const bar = document.getElementById('family-member-bar');
    if (!bar) return;
    bar.querySelectorAll('.family-member-chip').forEach((chip, i) => {
      chip.classList.toggle('active', i === activeMember);
      if (members[i]) {
        chip.textContent = `${i + 1} ${members[i].name}`;
        chip.setAttribute('aria-label', `Play as ${members[i].name}`);
      }
    });
  }

  function updateMessageUi() {
    const el = document.getElementById('family-message');
    if (!el) return;
    el.textContent = messageTimer > 0 ? message : '';
    el.classList.toggle('visible', messageTimer > 0);
  }

  function switchMember(i) {
    if (!members[i]) return;
    activeMember = i;
    updateMemberBar();
    announce(`Playing as ${members[i].name}.`);
  }

  function dismissWelcome() {
    if (!showWelcome) return;
    showWelcome = false;
    gamePaused = false;
    document.getElementById('family-welcome')?.classList.add('hidden');
    const L = getLevelConfig();
    announce(`Level ${currentLevel}: ${L.name}. ${L.hint}`, 260);
    updateLevelUi();
  }

  function update() {
    if (gamePaused) return;
    animFrame++;

    KEYBINDS.member.forEach((code, i) => {
      if (keysJust[code] && members[i]) switchMember(i);
    });

    if (actionPressed('interact')) interact();

    members.forEach(updateMember);
    updatePlatforms();
    updatePuzzleLogic();
    updateProps();
    updateParticles();
    updateCamera();
    checkExit();
    if (messageTimer > 0) messageTimer--;
    updateMessageUi();
    updateInteractHintUi();

    clearJustKeys();
  }

  function drawPx(x, y, w, h, color) {
    C.fill(ctx, x, y, w, h, color);
  }

  function drawBackground() {
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#6ec4f0');
    grad.addColorStop(0.5, '#a8daf8');
    grad.addColorStop(1, '#d8eef8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    const sunX = 780 - camera.x * 0.08;
    C.ellipse(ctx, sunX + 18, 46, 20, 20, '#ffe680');
    C.ellipse(ctx, sunX + 18, 46, 12, 12, '#fff4a8');

    for (let i = 0; i < 14; i++) {
      const cx = ((i * 420 + animFrame * 0.12) % (mapW + 400)) - camera.x * 0.15 - 80;
      if (cx < -80 || cx > W + 80) continue;
      C.drawCloud(ctx, cx, 24 + (i % 3) * 14, 0.55 + (i % 3) * 0.08);
    }
  }

  function drawPlatforms() {
    platforms.forEach(p => {
      if (p.x + p.w < camera.x - 40 || p.x > camera.x + W + 40) return;
      if (p.type === 'grass') {
        drawPx(p.x, p.y, p.w, p.h, '#5a9858');
        for (let tx = p.x; tx < p.x + p.w; tx += 32) {
          drawPx(tx + 4, p.y + 4, 12, 6, '#6ab868');
          drawPx(tx + 18, p.y + 8, 10, 5, '#4a8848');
        }
      } else if (p.type === 'path') {
        drawPx(p.x, p.y, p.w, p.h, '#c8b898');
        drawPx(p.x, p.y + p.h - 6, p.w, 6, '#a89878');
      } else if (p.type === 'sand') {
        drawPx(p.x, p.y, p.w, p.h, '#e8d098');
        drawPx(p.x + 8, p.y + 4, p.w - 16, p.h - 8, '#d4bc78');
      } else if (p.type === 'blanket') {
        drawPx(p.x, p.y, p.w, p.h, '#e87888');
        drawPx(p.x + 8, p.y + 4, p.w / 2 - 12, p.h - 8, '#fff8f0');
        drawPx(p.x + p.w / 2 + 4, p.y + 4, p.w / 2 - 12, p.h - 8, '#88c8e8');
      } else if (p.type === 'dock') {
        drawPx(p.x, p.y, p.w, p.h, '#8a6848');
        for (let tx = p.x; tx < p.x + p.w; tx += 14) drawPx(tx, p.y, 4, p.h, '#6a5038');
      } else if (p.type === 'swing-plat') {
        drawPx(p.x, p.y, p.w, p.h, '#8a6848');
      } else if (p.type === 'gate-block' || p.type === 'puzzle-gate') {
        drawPx(p.x, p.y, p.w, p.h, p.type === 'puzzle-gate' ? '#7a6858' : '#6a5848');
        for (let ty = p.y; ty < p.y + p.h; ty += 12) {
          drawPx(p.x + 4, ty, p.w - 8, 4, '#8a7868');
        }
      }
    });
  }

  function drawHouse(p) {
    drawPx(p.x, p.y + 80, p.w, 120, '#e8dcc8');
    drawPx(p.x + 20, p.y + 100, 50, 70, '#6a4830');
    drawPx(p.x + 130, p.y + 110, 40, 40, '#aad4ff');
    drawPx(p.x + 142, p.y + 118, 4, 4, '#fff8c0');
    drawPx(p.x + 10, p.y + 40, p.w - 20, 50, '#d85858');
    drawPx(p.x + p.w / 2 - 20, p.y + 20, 40, 30, '#b84040');
    drawPx(p.x + 30, p.y + 130, 16, 12, '#ffdd88');
    drawPx(p.x + 170, p.y + 130, 16, 12, '#ffdd88');
    drawPx(p.x + 8, p.y + 118, 12, 20, '#ff8866');
  }

  function drawFence(p) {
    for (let fx = p.x; fx < p.x + p.w; fx += 24) {
      drawPx(fx, p.y, 6, p.h, '#c8b898');
      drawPx(fx + 2, p.y + 8, 2, p.h - 16, '#a89878');
    }
    drawPx(p.x, p.y + 10, p.w, 4, '#8a6848');
    drawPx(p.x, p.y + 28, p.w, 4, '#8a6848');
  }

  function drawSign(p) {
    drawPx(p.x, p.y + 16, 4, 20, '#6a5038');
    drawPx(p.x - 18, p.y, 40, 18, '#fff8eb');
    drawPx(p.x - 16, p.y + 2, 36, 14, '#ffe8c8');
    ctx.fillStyle = '#5a4030';
    ctx.font = '6px "Fredoka", sans-serif';
    ctx.fillText(p.text.slice(0, 7), p.x - 14, p.y + 12);
  }

  function drawDecor(p) {
    if (p.decor === 'bbt-couch') {
      drawPx(p.x, p.y, p.w, p.h, '#6a8898');
      drawPx(p.x + 8, p.y - 8, p.w - 16, 10, '#7a98a8');
      drawPx(p.x + 12, p.y + 4, 24, 8, '#ff8866');
    } else if (p.decor === 'bbt-board') {
      drawPx(p.x, p.y, p.w, p.h, '#f0f0e8');
      drawPx(p.x + 6, p.y + 8, p.w - 12, 4, '#333');
      drawPx(p.x + 8, p.y + 18, p.w - 20, 3, '#444');
      drawPx(p.x + 10, p.y + 26, 20, 3, '#2255aa');
    } else if (p.decor === 'falkor-cloud') {
      drawPx(p.x + 20, p.y + 20, 80, 24, '#f0f8ff');
      drawPx(p.x + 10, p.y + 28, 40, 16, '#e8f0ff');
      drawPx(p.x + 70, p.y + 26, 36, 18, '#e8f0ff');
      drawPx(p.x + 40, p.y + 8, 24, 16, '#fff8c0');
    } else if (p.decor === 'cat-tree') {
      drawPx(p.x + 32, p.y + 60, 16, 70, '#8a6848');
      drawPx(p.x + 8, p.y + 20, 64, 12, '#a87848');
      drawPx(p.x + 20, p.y + 8, 40, 16, '#987848');
      drawPx(p.x + 4, p.y + 32, 20, 8, '#987848');
      drawPx(p.x + 52, p.y + 28, 18, 8, '#987848');
    } else if (p.decor === 'soccer-goal') {
      drawPx(p.x, p.y + 20, 6, p.h - 20, '#fff');
      drawPx(p.x + p.w - 6, p.y + 20, 6, p.h - 20, '#fff');
      drawPx(p.x, p.y + 20, p.w, 4, '#fff');
    } else if (p.decor === 'playground') {
      drawPx(p.x + 20, p.y + 40, 8, 60, '#6a5038');
      drawPx(p.x + 120, p.y + 40, 8, 60, '#6a5038');
      drawPx(p.x + 10, p.y + 36, 128, 6, '#8a6848');
      drawPx(p.x + 60, p.y + 10, 32, 32, '#ffd700');
    }
  }

  function drawMemberStation(p) {
    const colors = ['#aad4ff', '#ffc8d0', '#ffe680', '#ffc8e8'];
    const c = colors[p.requiredMember] || '#ccc';
    drawPx(p.x, p.y + 16, p.w, p.h - 16, p.done ? '#88cc88' : '#c8b898');
    drawPx(p.x + 8, p.y, p.w - 16, 20, p.done ? '#ffd700' : c);
    ctx.fillStyle = '#5a4030';
    ctx.font = '5px "Fredoka", sans-serif';
    ctx.fillText(String(p.requiredMember + 1), p.x + p.w / 2 - 4, p.y + 14);
    if (p.done) drawPx(p.x + p.w / 2 - 4, p.y + 24, 8, 8, '#ffd700');
  }

  function drawBbt(p) {
    drawPx(p.x, p.y + 12, p.w, p.h - 12, '#8a6848');
    if (p.combined === 'bbt') {
      drawPx(p.x + 8, p.y, p.w - 16, p.h - 8, '#aad4ff');
      drawPx(p.x + p.w / 2 - 8, p.y - 8, 16, 12, '#ffd700');
      ctx.fillStyle = '#5a4030';
      ctx.font = '5px "Fredoka", sans-serif';
      ctx.fillText('BBT', p.x + p.w / 2 - 12, p.y + 20);
      return;
    }
    [0, 1, 2, 3].forEach(i => {
      if (!p.pickedBy[i]) return;
      drawPx(p.x + 10 + i * 20, p.y + 4, 14, 10, ['#aad4ff', '#ffc8d0', '#ffe680', '#ffc8e8'][i]);
    });
  }

  function drawNeverending(p) {
    drawPx(p.x, p.y, p.w, p.h, '#d4bc78');
    drawPx(p.x + 4, p.y + 4, p.w - 8, p.h - 8, '#e8f0ff');
    if (p.combined === 'neverending') {
      drawMegaSandCastle(p);
      drawPx(p.x + p.w / 2 - 10, p.y - 24, 20, 16, '#fff8c0');
      drawPx(p.x + p.w / 2 - 6, p.y - 20, 12, 8, '#ffd700');
      return;
    }
    MEMBER_INTERACTS.forEach((mi, i) => {
      if (!p.familyProgress?.[i]) return;
      drawPx(p.x + 12 + i * 24, p.y - 8, 12, 10, ['#e8f0ff', '#fff8c0', '#d8e8ff', '#f0e8ff'][i]);
    });
  }

  function drawCats(p) {
    drawPx(p.x, p.y, p.w, p.h, '#e8d8c8');
    if (p.combined === 'cats') {
      drawCombinedFeast(p);
      ['#888', '#666', '#aaa', '#555'].forEach((c, i) => {
        drawPx(p.x + 12 + i * 22, p.y - 18, 10, 8, c);
        drawPx(p.x + 14 + i * 22, p.y - 22, 3, 3, c);
        drawPx(p.x + 18 + i * 22, p.y - 22, 3, 3, c);
      });
      return;
    }
    MEMBER_INTERACTS.forEach((mi, i) => {
      if (!p.seated[i]) return;
      drawPx(p.x + mi.picnic.xOff + 2, p.y - 8, 12, 8, ['#f0d878', '#ffd8d8', '#d8ffd8', '#f0d8ff'][i]);
    });
  }

  function drawSoccer(p) {
    drawPx(p.x, p.y + 16, p.w, p.h - 16, '#4a8848');
    drawPx(p.x + 8, p.y + 24, p.w - 16, p.h - 28, '#58a858');
    for (let i = 0; i < 4; i++) {
      drawPx(p.x + 12 + i * 28, p.y + 8, 2, p.h - 12, 'rgba(255,255,255,0.15)');
    }
    if (p.combined === 'soccer') {
      drawPx(p.x + p.w / 2 - 12, p.y - 8, 24, 16, '#ffd700');
    }
  }

  function drawTogether(p) {
    const glow = p.combined === 'together';
    drawPx(p.x, p.y, p.w, p.h, glow ? '#ffe880' : '#88c878');
    drawPx(p.x + 8, p.y + 8, p.w - 16, p.h - 16, glow ? '#fff8c0' : '#a8d8a8');
    if (glow) {
      const pulse = Math.sin(animFrame * 0.12) * 3;
      ['#aad4ff', '#ffc8d0', '#ffe680', '#ffc8e8'].forEach((c, i) => {
        drawPx(p.x + 16 + i * 22 + pulse, p.y + 12, 10, 10, c);
      });
    }
  }

  function drawSimulPad(p) {
    const colors = ['#aad4ff', '#ffc8d0', '#ffe680', '#ffc8e8'];
    const held = members.some((m, i) => i === p.memberIdx && memberOnPad(m, p));
    drawPx(p.x, p.y, p.w, p.h, held ? '#ffd700' : '#888888');
    drawPx(p.x + 4, p.y + 2, p.w - 8, p.h - 4, held ? colors[p.memberIdx] : '#666666');
    ctx.fillStyle = '#fff';
    ctx.font = '6px "Fredoka", sans-serif';
    ctx.fillText(String(p.memberIdx + 1), p.x + p.w / 2 - 4, p.y + 10);
  }

  function drawSequenceShrine(p) {
    const colors = ['#aad4ff', '#ffc8d0', '#ffe680', '#ffc8e8'];
    const c = colors[p.requiredMember] || '#ccc';
    drawPx(p.x + 8, p.y + 20, p.w - 16, p.h - 20, p.done ? '#ffd700' : '#8a7868');
    drawPx(p.x + 12, p.y + 4, p.w - 24, 20, p.done ? '#fff8c0' : c);
    ctx.fillStyle = '#5a4030';
    ctx.font = '5px "Fredoka", sans-serif';
    ctx.fillText(String(p.stepIndex + 1), p.x + p.w / 2 - 3, p.y + 16);
    if (!p.done && p.stepIndex === sequenceStep) {
      drawPx(p.x - 2, p.y - 2, p.w + 4, p.h + 4, 'rgba(255,215,0,0.35)');
    }
  }

  function drawMemberSwitch(p) {
    const colors = ['#aad4ff', '#ffc8d0', '#ffe680', '#ffc8e8'];
    drawPx(p.x, p.y + 12, p.w, p.h - 12, p.done ? '#88cc88' : '#c8b898');
    drawPx(p.x + 8, p.y, p.w - 16, 18, p.done ? '#ffd700' : colors[p.requiredMember]);
    ctx.fillStyle = '#5a4030';
    ctx.font = '5px "Fredoka", sans-serif';
    ctx.fillText(String(p.requiredMember + 1), p.x + p.w / 2 - 3, p.y + 14);
  }

  function drawSwing(p) {
    const gold = p.combined === 'swing';
    drawPx(p.x + p.w / 2 - 2, p.y, 4, p.h, gold ? '#c8a040' : '#6a5038');
    drawPx(p.x, p.y, p.w, 6, gold ? '#ffd700' : '#8a6848');
    if (gold) {
      drawPx(p.x - 4, p.y + 8, p.w + 8, 4, 'rgba(255,215,0,0.35)');
      drawPx(p.x + 4, p.y + p.h - 8, p.w - 8, 4, 'rgba(255,215,0,0.25)');
    }
    const angle = p.swinging ? Math.sin(p.swingAngle) * 0.35 : 0;
    const sx = p.x + p.w / 2 + Math.sin(angle) * 20;
    const sy = p.y + 30;
    ctx.strokeStyle = gold ? '#a87820' : '#4a3828';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x + p.w / 2, p.y + 6);
    ctx.lineTo(sx, sy + 40);
    ctx.stroke();
    drawPx(p.x + p.w / 2 - 14, sy + 38, 28, 6, gold ? '#ffd700' : '#8a6848');
  }

  function drawMegaSandCastle(p) {
    const cx = p.x + p.w / 2;
    const base = p.y - 4;
    drawPx(cx - 44, base - 12, 88, 14, '#c8a868');
    drawPx(cx - 36, base - 32, 72, 22, '#d4bc78');
    drawPx(cx - 28, base - 50, 56, 20, '#e8d098');
    drawPx(cx - 16, base - 64, 32, 16, '#f0e0a8');
    drawPx(cx - 42, base - 40, 14, 28, MEMBER_INTERACTS[0].sandbox.color);
    drawPx(cx + 28, base - 40, 14, 28, MEMBER_INTERACTS[1].sandbox.color);
    drawPx(cx - 20, base - 54, 12, 20, MEMBER_INTERACTS[2].sandbox.color);
    drawPx(cx + 8, base - 54, 12, 20, MEMBER_INTERACTS[3].sandbox.color);
    drawPx(cx - 4, base - 70, 8, 10, '#ff8899');
    drawPx(cx - 2, base - 76, 4, 6, '#ffd700');
    const pulse = Math.sin(animFrame * 0.1) * 2;
    drawPx(cx - 48 + pulse, base - 22, 5, 5, '#ffd700');
    drawPx(cx + 43 - pulse, base - 26, 5, 5, '#ffd700');
  }

  function drawCombinedBouquet(p) {
    const cx = p.x + p.w / 2;
    drawPx(cx - 4, p.y + 8, 8, 28, '#3a7838');
    MEMBER_INTERACTS.forEach((mi, i) => {
      const ang = (i / 4) * Math.PI * 2 - Math.PI / 2;
      const fx = cx + Math.cos(ang) * 14 - 4;
      const fy = p.y + 6 + Math.sin(ang) * 10;
      drawPx(fx, fy, 8, 8, mi.flower.petal);
    });
    drawPx(cx - 6, p.y + 2, 12, 8, '#ff6688');
  }

  function drawCombinedFeast(p) {
    drawPx(p.x + 8, p.y - 14, p.w - 16, 12, '#f0d878');
    drawPx(p.x + 14, p.y - 12, p.w - 28, 8, '#ffd8a8');
    ['#ff6688', '#ffcc44', '#88cc66', '#aa88ff'].forEach((c, i) => {
      drawPx(p.x + 18 + i * 16, p.y - 10, 8, 6, c);
    });
    drawPx(p.x + p.w / 2 - 6, p.y - 20, 12, 8, '#ffd700');
  }

  function drawSandbox(p) {
    drawPx(p.x, p.y, p.w, p.h, '#d4bc78');
    drawPx(p.x + 4, p.y + 4, p.w - 8, p.h - 8, '#e8d098');
    if (p.combined === 'sandbox') {
      drawMegaSandCastle(p);
      return;
    }
    MEMBER_INTERACTS.forEach((mi, i) => {
      if (!p.familyProgress?.[i]) return;
      const bx = p.x + mi.sandbox.x;
      if (mi.sandbox.shape === 'tower') {
        drawPx(bx, p.y - 12, 14, 12, mi.sandbox.color);
      } else if (mi.sandbox.shape === 'heart') {
        drawPx(bx, p.y - 10, 12, 8, mi.sandbox.color);
        drawPx(bx + 2, p.y - 14, 8, 4, mi.sandbox.color);
      } else if (mi.sandbox.shape === 'moat') {
        drawPx(bx - 4, p.y - 2, 22, 4, '#88b8d8');
        drawPx(bx + 2, p.y - 10, 10, 6, mi.sandbox.color);
      } else if (mi.sandbox.shape === 'cupcake') {
        drawPx(bx + 2, p.y - 8, 10, 6, mi.sandbox.color);
        drawPx(bx + 3, p.y - 12, 8, 4, '#ff8899');
      }
    });
  }

  function drawFlowers(p) {
    if (p.combined === 'flowers') {
      drawCombinedBouquet(p);
      return;
    }
    MEMBER_INTERACTS.forEach((mi, i) => {
      if (p.pickedBy[i]) return;
      const fx = p.x + 8 + i * 18;
      drawPx(fx, p.y + 20, 3, 12, '#3a7838');
      drawPx(fx - 2, p.y + 10, 7, 7, mi.flower.petal);
    });
  }

  function drawPicnic(p) {
    if (p.combined === 'picnic') {
      drawCombinedFeast(p);
      return;
    }
    const plates = ['#f0d878', '#ffd8d8', '#d8ffd8', '#f0d8ff'];
    MEMBER_INTERACTS.forEach((mi, i) => {
      if (!p.seated[i]) return;
      drawPx(p.x + mi.picnic.xOff + 2, p.y - 8, 12, 8, plates[i]);
    });
  }

  function drawPond(p) {
    const fountain = p.combined === 'pond';
    drawPx(p.x, p.y + 16, p.w, p.h - 16, fountain ? '#58a8d8' : '#68b8d8');
    drawPx(p.x + 8, p.y + 24, p.w - 16, p.h - 28, fountain ? '#78c8e8' : '#88d0e8');
    if (fountain) {
      const cx = p.x + p.w / 2;
      const jet = Math.sin(animFrame * 0.15) * 4;
      drawPx(cx - 2, p.y + 4 - jet, 4, 12 + jet, 'rgba(200,240,255,0.7)');
      ['#ff6688', '#ffcc44', '#88ccff', '#aa88ff'].forEach((c, i) => {
        drawPx(cx - 16 + i * 10, p.y + 8 + Math.sin(animFrame * 0.12 + i) * 3, 4, 4, c);
      });
    }
    p.ripples.forEach(r => {
      ctx.strokeStyle = `rgba(255,255,255,${r.life / 90 * 0.5})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(p.x + r.x, p.y + r.y, r.r * 3, r.r, 0, 0, Math.PI * 2);
      ctx.stroke();
    });
  }

  function drawTree(p) {
    const bloom = p.combined === 'tree';
    const shake = p.shake > 0 ? Math.sin(animFrame * 0.8) * (p.shake / 10) : 0;
    C.fill(ctx, p.x + 40 + shake, p.y + 80, 20, 80, '#6a5038', { radius: 6 });
    C.ellipse(ctx, p.x + 50 + shake, p.y + 55, 42, 38, bloom ? '#58b848' : '#48a838');
    C.ellipse(ctx, p.x + 50 + shake, p.y + 38, 30, 26, bloom ? '#68c858' : '#58b848');
    if (bloom) {
      const colors = ['#ff6688', '#ffcc44', '#ff8866', '#aa88ff', '#88cc66', '#ffd700'];
      for (let i = 0; i < 10; i++) {
        C.ellipse(
          ctx,
          p.x + 18 + (i * 7) % 60 + shake,
          p.y + 16 + (i * 5) % 40,
          4, 4,
          colors[i % colors.length]
        );
      }
    } else {
      C.ellipse(ctx, p.x + 38 + shake, p.y + 38, 8, 8, '#ff8866');
    }
  }

  function drawBall(p) {
    const golden = p.combined === 'ball' || p.golden;
    const r = golden ? 20 : p.r;
    C.ellipse(ctx, p.x, p.y, r, r, golden ? '#ffd700' : '#e53935');
    if (golden) {
      C.ellipse(ctx, p.x - 4, p.y - 6, 5, 4, 'rgba(255,255,255,0.45)');
      C.fill(ctx, p.x - 5, p.y - 2, 10, 6, '#fff8c0', { radius: 3 });
    } else {
      C.ellipse(ctx, p.x - 2, p.y - 3, 3, 2, 'rgba(255,255,255,0.7)');
    }
  }

  function drawExit(p) {
    drawPx(p.x, p.y, p.w, p.h, p.open ? '#ffe880' : '#888888');
    drawPx(p.x + 8, p.y + 8, p.w - 16, p.h - 16, p.open ? '#fff8d0' : '#555555');
    ctx.fillStyle = p.open ? '#5a4030' : '#333333';
    ctx.font = '6px "Fredoka", sans-serif';
    ctx.fillText(p.open ? 'EXIT' : 'LOCK', p.x + (p.open ? 10 : 8), p.y + 52);
  }

  function drawProps() {
    props.forEach(p => {
      const pw = p.w || (p.r ? p.r * 2 : 60);
      if (p.x + pw < camera.x - 60 || p.x > camera.x + W + 60) return;
      if (p.type === 'house') drawHouse(p);
      else if (p.type === 'fence') drawFence(p);
      else if (p.type === 'sign') drawSign(p);
      else if (p.type === 'exit') drawExit(p);
      else if (p.type === 'decor') drawDecor(p);
      else if (p.type === 'simul-pad') drawSimulPad(p);
      else if (p.type === 'sequence-shrine') drawSequenceShrine(p);
      else if (p.type === 'member-switch') drawMemberSwitch(p);
      else if (p.type === 'member-station') drawMemberStation(p);
      else if (p.type === 'bbt') drawBbt(p);
      else if (p.type === 'neverending') drawNeverending(p);
      else if (p.type === 'cats') drawCats(p);
      else if (p.type === 'soccer') drawSoccer(p);
      else if (p.type === 'together') drawTogether(p);
      else if (p.type === 'swing') drawSwing(p);
      else if (p.type === 'sandbox') drawSandbox(p);
      else if (p.type === 'flowers') drawFlowers(p);
      else if (p.type === 'picnic') drawPicnic(p);
      else if (p.type === 'pond') drawPond(p);
      else if (p.type === 'tree') drawTree(p);
      else if (p.type === 'ball') drawBall(p);
    });
  }

  function drawMember(m) {
    if (m.x + m.w < camera.x - 20 || m.x > camera.x + W + 20) return;
    C.drawFamilyMember(ctx, m);
    if (m.anim === 'swing') {
      C.fill(ctx, m.x + m.w / 2 - 3, m.y + m.h - 6, 6, 10, '#6a5038', { radius: 3 });
    }
  }

  function drawParticles() {
    particles.forEach(p => C.drawParticle(ctx, p));
  }

  function drawUi() {
    /* drawn in HTML overlay; canvas only gets subtle vignette */
    ctx.fillStyle = 'rgba(255,248,240,0.03)';
    ctx.fillRect(0, 0, W, 12);
  }

  function render() {
    C.setup(ctx);
    ctx.clearRect(0, 0, W, H);
    drawBackground();
    ctx.save();
    ctx.translate(-Math.floor(camera.x), 0);
    drawPlatforms();
    drawProps();
    members.forEach((m, i) => {
      if (i !== activeMember) drawMember(m);
    });
    drawMember(getMember());
    drawParticles();
    ctx.restore();
    drawUi();
  }

  function loop() {
    if (!gameStarted) return;
    if (!gamePaused) update();
    else animFrame++;
    render();
    loopId = requestAnimationFrame(loop);
  }

  function resetGameToStart() {
    currentLevel = 1;
    gameWon = false;
    gamePaused = true;
    showWelcome = true;
    keys = {};
    keysJust = {};
    hideWinScreen();
    buildLevel(1);
    updateMemberBar();
    document.getElementById('family-welcome')?.classList.remove('hidden');
    document.getElementById('family-interact-hint')?.classList.add('hidden');
  }

  document.getElementById('family-welcome-btn')?.addEventListener('click', dismissWelcome);
  document.getElementById('family-win-btn')?.addEventListener('click', () => {
    document.getElementById('leave-game-btn')?.click();
  });

  window.addEventListener('keydown', e => {
    if (showWelcome && gameStarted) {
      dismissWelcome();
      return;
    }
    if (gamePaused || !gameStarted) return;
    if (document.getElementById('untitled-family-game')?.classList.contains('hidden')) return;
    keys[e.code] = true;
    keysJust[e.code] = true;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }
  });
  window.addEventListener('keyup', e => {
    if (gamePaused || !gameStarted) return;
    if (document.getElementById('untitled-family-game')?.classList.contains('hidden')) return;
    keys[e.code] = false;
  });

  window.joinUntitledFamilyGame = function () {
    if (!gameStarted) {
      gameStarted = true;
      loopId = requestAnimationFrame(loop);
    }
    resetGameToStart();
  };

  window.resetUntitledFamilyGame = resetGameToStart;

  window.pauseUntitledFamilyGame = function () {
    gamePaused = true;
    keys = {};
    keysJust = {};
  };

  window.resumeUntitledFamilyGame = function () {
    if (gameStarted && !showWelcome && !gameWon) gamePaused = false;
  };

  window.switchFamilyMember = switchMember;
})();
