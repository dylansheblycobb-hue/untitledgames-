/* Untitled Wave Game — pixel arena with waves, races, bosses */

(() => {
  'use strict';

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const C = window.Cartoon;
  C.setup(ctx);
  const W = canvas.width;
  const H = canvas.height;
  const PIXEL = 1;
  const TILE = 32;
  const ROOM_W = 960;
  const TUTORIAL_ROOM_COUNT = 7;
  const TUTORIAL_BOSS_ROOM = TUTORIAL_ROOM_COUNT - 1;
  const TUTORIAL_ROOM = { MOVE: 0, JUMP: 1, ATTACK: 2, BLOCK: 3, HEAVY: 4, DASH: 5, BOSS: 6 };
  const TRAINING_DUMMY_W = 52;
  const TRAINING_DUMMY_H = 84;
  const TUTORIAL_PLAT_LIFT = 32;
  const TUTORIAL_GATE_W = 56;
  const GRAVITY = 0.45;
  const JUMP_FORCE = 10.5;
  const BASE_DASH_POWER = 6;
  const DASH_TIMER_FRAMES = 10;
  const DASH_SPEED_MULT = 2;
  const GROUND_Y = H - 64;
  const PLAYER_W = 32;
  const PLAYER_H = 108;
  const PLAYER_CROUCH_H = 70;
  const BOSS_MAX_H = Math.floor(H * 0.62);

  function playerStandY() { return GROUND_Y - PLAYER_H; }

  function canStandUp() {
    const extend = PLAYER_H - player.h;
    if (extend <= 0) return true;
    const zone = { x: player.x + 6, y: player.y - extend, w: player.w - 12, h: extend };
    for (const p of platforms) {
      if (aabb(zone, p)) return false;
    }
    for (const d of doors) {
      if ((d.fade || 0) >= 0.88) continue;
      if (aabb(zone, { x: d.x, y: d.y, w: d.w, h: d.h })) return false;
    }
    return true;
  }

  function setPlayerCrouching(want) {
    if (want && !player.crouching && player.onGround && !player.dashing) {
      player.crouching = true;
      player.y += PLAYER_H - PLAYER_CROUCH_H;
      player.h = PLAYER_CROUCH_H;
    } else if (!want && player.crouching && canStandUp()) {
      player.y -= PLAYER_H - player.h;
      player.h = PLAYER_H;
      player.crouching = false;
    }
  }

  function expandPlayerFromCrouch() {
    if (!player.crouching) return;
    player.y -= PLAYER_H - player.h;
    player.h = PLAYER_H;
    player.crouching = false;
  }

  const HEAVY_MIN_CHARGE = 30;
  const HEAVY_MAX_CHARGE = 60;
  const HEAVY_COOLDOWN = 150;
  const LIGHT_ATTACK_CD = 18;

  const KEYBINDS = {
    left: ['KeyA', 'ArrowLeft'],
    right: ['KeyD', 'ArrowRight'],
    up: ['KeyW', 'ArrowUp'],
    down: ['KeyS', 'ArrowDown'],
    jump: ['Space', 'KeyW', 'ArrowUp'],
    attack: ['KeyE'],
    heavy: ['KeyR'],
    block: ['KeyF'],
    dash: ['ShiftLeft', 'ShiftRight'],
    crouch: ['ControlLeft', 'ControlRight'],
    useItem: ['KeyQ'],
    menu: ['KeyM'],
    hotbar: ['Digit1', 'Digit2', 'Digit3'],
  };

  const CARD_CATEGORIES = ['Potion', 'Spell', 'Sword Upgrade', 'Armor', 'Health', 'Speed', 'Race Upgrade'];

  const CARD_POOL = {
    Potion: [
      { name: 'Healing Draught', desc: '+30 HP instantly', rarity: 'common', effect: p => { p.hp = Math.min(p.maxHp, p.hp + 30); } },
      { name: 'Mana Tonic', desc: '+20 magic power', rarity: 'uncommon', effect: p => { p.magic += 20; } },
      { name: 'Swift Elixir', desc: 'Speed boost 10s', rarity: 'rare', effect: p => { p.speedBoost = 600; } },
    ],
    Spell: [
      { name: 'Fire Bolt', desc: 'Burns enemies over time', rarity: 'uncommon', item: { type: 'spell', name: 'Fire Bolt', dmg: 12, magicType: 'fire' } },
      { name: 'Ice Shard', desc: 'Slows enemy movement', rarity: 'common', item: { type: 'spell', name: 'Ice Shard', dmg: 10, magicType: 'ice' } },
      { name: 'Arc Pulse', desc: 'Piercing arc energy', rarity: 'epic', item: { type: 'spell', name: 'Arc Pulse', dmg: 15, magicType: 'arc' } },
      { name: 'Shadow Bolt', desc: 'Dark magic — steals life', rarity: 'rare', item: { type: 'spell', name: 'Shadow Bolt', dmg: 14, magicType: 'dark' } },
      { name: 'Radiant Beam', desc: 'Holy light — heals you', rarity: 'rare', item: { type: 'spell', name: 'Radiant Beam', dmg: 11, magicType: 'holy' } },
      { name: 'Thorn Lash', desc: 'Nature poison damage', rarity: 'uncommon', item: { type: 'spell', name: 'Thorn Lash', dmg: 9, magicType: 'nature' } },
    ],
    'Sword Upgrade': [
      { name: 'Sharpening Stone', desc: '+3 sword attack', rarity: 'common', swordUpgrade: { atk: 3 } },
      { name: 'Iron Blade', desc: 'Iron sword — +5 ATK', rarity: 'uncommon', swordUpgrade: { atk: 5, name: 'Iron Blade', tier: 1 } },
      { name: 'Steel Edge', desc: 'Steel sword — +8 ATK', rarity: 'rare', swordUpgrade: { atk: 8, name: 'Steel Edge', tier: 2 } },
      { name: 'Obsidian Cleaver', desc: 'Obsidian axe — +11 ATK', rarity: 'epic', swordUpgrade: { atk: 11, name: 'Obsidian Cleaver', tier: 3 } },
      { name: 'Arcane Edge', desc: '+5 ATK & +4 magic', rarity: 'epic', swordUpgrade: { atk: 5, magic: 4, name: 'Arcane Edge', tier: 2 } },
      { name: 'Blessed Steel', desc: '+4 sword attack', rarity: 'uncommon', swordUpgrade: { atk: 4, name: 'Blessed Blade' } },
    ],
    Armor: [
      { name: 'Leather Helm', desc: '+3 defense', rarity: 'common', slot: 'head', def: 3, name2: 'Leather Helm' },
      { name: 'Chain Vest', desc: '+5 defense', rarity: 'uncommon', slot: 'body', def: 5, name2: 'Chain Vest' },
      { name: 'Iron Greaves', desc: '+4 defense', rarity: 'rare', slot: 'legs', def: 4, name2: 'Iron Greaves' },
    ],
    Health: [
      { name: 'Vitality Crystal', desc: '+15 max HP', rarity: 'common', effect: p => { p.maxHp += 15; p.hp += 15; } },
      { name: 'Life Essence', desc: '+25 max HP', rarity: 'rare', effect: p => { p.maxHp += 25; p.hp += 25; } },
      { name: 'Heart Shard', desc: '+10 max HP', rarity: 'common', effect: p => { p.maxHp += 10; p.hp += 10; } },
    ],
    Speed: [
      { name: 'Wind Boots', desc: '+0.5 move speed', rarity: 'uncommon', effect: p => { p.moveSpeed += 0.5; } },
      { name: 'Swift Ring', desc: '+1 dash distance', rarity: 'rare', effect: p => { p.dashPower += 1; } },
      { name: 'Agility Charm', desc: '+0.3 move speed', rarity: 'common', effect: p => { p.moveSpeed += 0.3; } },
    ],
    'Race Upgrade': [
      { name: 'Angelic Blessing', desc: 'Angel only: +HP regen', rarity: 'legendary', race: 'angel', effect: p => { if (p.race === 'angel') { p.regenRate += 0.5; } } },
      { name: 'Shadow Mastery', desc: 'Ghoul only: +dark magic', rarity: 'legendary', race: 'ghoul', effect: p => { if (p.race === 'ghoul') { p.magic += 12; p.magicMult += 0.25; } } },
      { name: 'Plated Shell', desc: 'Cyborg only: +4 defense', rarity: 'legendary', race: 'cyborg', effect: p => { if (p.race === 'cyborg') { p.defense += 4; } } },
      { name: 'Warrior Training', desc: 'Human only: +4 sword ATK', rarity: 'legendary', race: 'human', effect: p => { if (p.race === 'human') { applySwordUpgrade({ swordUpgrade: { atk: 4, name: 'Veteran Blade' } }); } } },
      { name: 'Lucky Foot', desc: 'Bunny only: +speed & dash', rarity: 'legendary', race: 'bunny', effect: p => { if (p.race === 'bunny') { p.moveSpeed += 0.4; p.dashPower += 1; } } },
    ],
  };

  const RACES = {
    angel: { regenRate: 1.5, doubleJump: true, color: '#fff8dc', body: '#f5f0e0', hair: '#ffe680', trim: '#fffacd' },
    ghoul: { darkMagicMult: 1.45, darkMagicBonus: 10, color: '#b388ff', body: '#4a3858', hair: '#2a1838', trim: '#8844cc' },
    cyborg: { defenseBonus: 5, color: '#00bcd4', body: '#607080', hair: '#304050', trim: '#00e5ff' },
    bunny: { moveSpeedBonus: 0.65, dashPowerBonus: 1.5, dashCooldown: 28, color: '#f5d0c8', body: '#e8c8b8', hair: '#fff5f0', trim: '#ffb8c8' },
    human: { weaponMult: 1.28, weaponFlat: 3, color: '#deb887', body: '#7898b8', hair: '#4a5870', trim: '#c8d8e8' },
  };

  const MAGIC_TYPES = {
    fire: { label: 'Fire', color: '#ff6600', core: '#ffaa44', effect: 'burn', dot: 3, ticks: 4, cooldown: 48 },
    ice: { label: 'Ice', color: '#66ccff', core: '#cceeff', effect: 'slow', slowFrames: 90, cooldown: 42 },
    arc: { label: 'Arc', color: '#cc88ff', core: '#eeddff', effect: 'pierce', cooldown: 36 },
    dark: { label: 'Dark', color: '#8844cc', core: '#bb66ff', effect: 'lifesteal', steal: 0.18, cooldown: 55 },
    holy: { label: 'Holy', color: '#ffe680', core: '#fffacd', effect: 'heal', heal: 6, cooldown: 58 },
    nature: { label: 'Nature', color: '#44cc66', core: '#88ff99', effect: 'poison', dot: 3, ticks: 5, cooldown: 44 },
  };

  const STATE = {
    TUTORIAL: 'tutorial',
    CHARACTER_CREATE: 'character_create',
    RACE_SELECT: 'race_select',
    MAIN: 'main',
    CARD_PICK: 'card_pick',
    SHOP: 'shop',
    GAME_OVER: 'game_over',
    PAUSED: 'paused',
  };

  const RARITIES = {
    common: { label: 'Common', color: '#b8b8b8', glow: '0 0 14px rgba(180,180,180,0.45)', bg: '#8a8070' },
    uncommon: { label: 'Uncommon', color: '#5cdb5c', glow: '0 0 20px rgba(92,219,92,0.55)', bg: '#4a7a48' },
    rare: { label: 'Rare', color: '#5cb8ff', glow: '0 0 26px rgba(92,184,255,0.65)', bg: '#3a5888' },
    epic: { label: 'Epic', color: '#c878ff', glow: '0 0 32px rgba(200,120,255,0.75)', bg: '#5a3888' },
    legendary: { label: 'Legendary', color: '#ffb840', glow: '0 0 36px rgba(255,184,64,0.85), 0 0 56px rgba(255,215,0,0.45)', bg: '#8a5820' },
  };

  const CARD_ICONS = {
    Potion: '🧪', Spell: '✦', 'Sword Upgrade': '⚔', Armor: '🛡',
    Health: '♥', Speed: '»', 'Race Upgrade': '★',
  };

  const SPECIAL_ENEMY_TYPES = [
    { id: 'blocker', unlockBossTier: 1, label: 'Blocker' },
    { id: 'bow', unlockBossTier: 2, label: 'Bowman' },
    { id: 'bomber', unlockBossTier: 3, label: 'Bomber' },
    { id: 'duelist', unlockBossTier: 4, label: 'Duelist' },
  ];

  const MAP_BIOMES = [
    { name: 'Verdant Ruins', sky: ['#061208', '#122818', '#1e3820'], ground: '#3a6840', groundDark: '#2a5230', accent: '#5a9858', plat: '#5a4638' },
    { name: 'Scorched Wastes', sky: ['#1a0a04', '#3a2010', '#5a3820'], ground: '#8a6840', groundDark: '#6a5030', accent: '#caa860', plat: '#7a5840' },
    { name: 'Frozen Depths', sky: ['#0a1428', '#1a2848', '#2a3868'], ground: '#4a6888', groundDark: '#3a5878', accent: '#88ccff', plat: '#5a7088' },
    { name: 'Void Rift', sky: ['#0a0018', '#1a0830', '#2a1048'], ground: '#4a2868', groundDark: '#381850', accent: '#cc88ff', plat: '#5a3878' },
  ];

  const FINAL_BOSS_WAVE = 100;
  const WHISPER_WAVES = [25, 50, 75, 90, 99];

  const BOSS_REGISTRY = {
    training_golem: {
      name: 'Living Training Dummy',
      gimmick: 'training',
      gimmickLabel: 'CORRUPTED · AWAKENED',
      size: { w: 118, h: 138 },
      cutsceneStyle: 'corruption',
      lineDuration: 85,
      cutsceneLines: [
        { text: 'The straw figure shudders…', glitch: true },
        { text: 'LIVING TRAINING DUMMY', title: true, color: '#cc88ff' },
        { text: 'Corruption stitched life into the lesson.', sub: true },
      ],
    },
    stone_titan: {
      name: 'Corrupted Stone Titan',
      gimmick: 'strength',
      gimmickLabel: 'CORRUPTED · STRENGTH',
      size: { w: 128, h: 148 },
      cutsceneStyle: 'seismic',
      lineDuration: 90,
      cutsceneLines: [
        { text: 'CRACK — corruption splits the stone.', shake: true },
        { text: 'CORRUPTED STONE TITAN', title: true, color: '#ff6633' },
        { text: 'Every hit could shatter the ruins.', sub: true },
      ],
    },
    shadow_wyrm: {
      name: 'Corrupted Shadow Wyrm',
      gimmick: 'speed',
      gimmickLabel: 'CORRUPTED · SPEED',
      size: { w: 168, h: 78 },
      cutsceneStyle: 'whisper',
      lineDuration: 95,
      cutsceneLines: [
        { text: '…it strikes before you blink.', whisper: true },
        { text: 'CORRUPTED SHADOW WYRM', title: true, color: '#66aaff' },
        { text: 'Speed twisted into hunger.', whisper: true },
      ],
    },
    frost_colossus: {
      name: 'Corrupted Frost Colossus',
      gimmick: 'armor',
      gimmickLabel: 'CORRUPTED · ARMOR',
      size: { w: 122, h: 152 },
      cutsceneStyle: 'frost',
      lineDuration: 88,
      cutsceneLines: [
        { text: 'Ice armors the corruption.', side: 'left' },
        { text: 'Nothing gets through.', side: 'right' },
        { text: 'CORRUPTED FROST COLOSSUS', title: true, color: '#88ddff' },
      ],
    },
    void_hermit: {
      name: 'Corrupted Void Hermit',
      gimmick: 'void',
      gimmickLabel: 'CORRUPTED · VOID',
      size: { w: 112, h: 142 },
      cutsceneStyle: 'void',
      lineDuration: 92,
      cutsceneLines: [
        { text: 'The void leaks through cracks…', orbit: true },
        { text: 'in its shell.', orbit: true },
        { text: 'CORRUPTED VOID HERMIT', title: true, color: '#cc88ff' },
        { text: 'Gravity itself bows.', sub: true },
      ],
    },
    the_unnameable: {
      name: 'The Unnameable',
      gimmick: 'corruption',
      gimmickLabel: 'CORRUPTED · WAVE 100',
      size: { w: 148, h: 168 },
      cutsceneStyle: 'glitch',
      lineDuration: 100,
      cutsceneLines: [
        { text: 'WAVE 100', title: true, color: '#ff0066' },
        { text: 'Pure corruption given shape.', glitch: true },
        { text: 'THE UNNAMEABLE', title: true, color: '#aa00ff' },
        { text: 'Kill it once. It will not stay dead.', glitch: true },
        { text: 'Three phases. Three nightmares.', sub: true },
      ],
    },
  };

  const BOSS_CYCLE = ['stone_titan', 'shadow_wyrm', 'frost_colossus', 'void_hermit'];

  const SHOP_POOL = [
    { name: 'Health Potion', desc: 'Restore 40 HP', cost: 25, effect: p => { p.hp = Math.min(p.maxHp, p.hp + 40); } },
    { name: 'Sharpening Stone', desc: '+3 Attack', cost: 40, effect: p => { p.atk += 3; } },
    { name: 'Iron Patch', desc: '+2 Defense', cost: 35, effect: p => { p.defense += 2; } },
    { name: 'Vitality Tonic', desc: '+20 Max HP', cost: 50, effect: p => { p.maxHp += 20; p.hp += 20; } },
    { name: 'Swift Boots', desc: '+0.4 Speed', cost: 45, effect: p => { p.moveSpeed += 0.4; } },
    { name: 'Mana Crystal', desc: '+8 Magic', cost: 42, effect: p => { p.magic += 8; } },
  ];

  let gameState = STATE.TUTORIAL;
  let keys = {};
  let keysJust = {};
  let mouse = { x: 0, y: 0, down: false };
  let camera = { x: 0, y: 0 };
  let particles = [];
  let projectiles = [];
  let enemyProjectiles = [];
  let enemies = [];
  let doors = [];
  let platforms = [];
  let tutorialRoom = 0;
  let tutorialBossSpawned = false;
  let tutorialBossActive = false;
  let tutorialFlags = { moved: false, jumped: false, attacked: false, blocked: false, heavy: false, dashed: false };
  let tutorialKeys = {};
  let currentWave = 0;
  let waveEnemiesLeft = 0;
  let waveActive = false;
  let menuOpen = false;
  let chargeTime = 0;
  let animFrame = 0;
  let lastTime = 0;
  let mapBiome = 0;
  let pendingBossWave = 0;
  let shopItems = [];
  let runStats = { enemiesKilled: 0, bossesKilled: 0, wavesCleared: 0, goldEarned: 0 };
  let corruptionHazards = [];
  let screenShake = 0;
  let whisperedWaves = new Set();
  let cutscene = null;
  let pendingWaveComplete = false;
  let mapSpikes = [];
  let playerStillFrames = 0;
  let lastPlayerXForMap = 0;
  const WAVE100_BASE_HP = 1200;
  const WAVE100_BASE_ATK = 34;

  const WAVE100_PHASE_CUTSCENES = {
    2: {
      style: 'zombie',
      lineDuration: 95,
      lines: [
        { text: 'Its body collapses…', sub: true },
        { text: '…then twitches.', glitch: true },
        { text: 'IT RISES AGAIN', title: true, color: '#55ff88' },
        { text: 'Corrupted. Rotten. Still hungry.', whisper: true },
      ],
    },
    3: {
      style: 'map',
      lineDuration: 100,
      lines: [
        { text: 'You strike it down a second time.', sub: true },
        { text: 'It sinks into the earth…', shake: true },
        { text: 'THE MAP AWAKENS', title: true, color: '#ff0066' },
        { text: 'Stand still — spikes will find you.', glitch: true },
        { text: 'The arena itself is the boss now.', sub: true },
      ],
    },
  };

  const APPEARANCE_OPTIONS = {
    skin: [
      { color: '#ffe8d6', label: 'Pale' },
      { color: '#f0c8a0', label: 'Fair' },
      { color: '#deb887', label: 'Tan' },
      { color: '#c68642', label: 'Bronze' },
      { color: '#8d5524', label: 'Brown' },
      { color: '#5c3a21', label: 'Deep' },
      { color: '#b388ff', label: 'Ghoul' },
      { color: '#00bcd4', label: 'Cyborg' },
    ],
    hair: [
      { color: '#1a1a2e', label: 'Black' },
      { color: '#3a2818', label: 'Brown' },
      { color: '#6a3820', label: 'Auburn' },
      { color: '#d4a030', label: 'Blond' },
      { color: '#f5f0e0', label: 'White' },
      { color: '#ff6688', label: 'Pink' },
      { color: '#8844cc', label: 'Violet' },
      { color: '#00e5ff', label: 'Cyan' },
    ],
    body: [
      { color: '#7898b8', label: 'Blue' },
      { color: '#6890b0', label: 'Steel' },
      { color: '#4a78b0', label: 'Navy' },
      { color: '#c86878', label: 'Rose' },
      { color: '#68a868', label: 'Green' },
      { color: '#886048', label: 'Leather' },
      { color: '#2a2a38', label: 'Shadow' },
      { color: '#8a6840', label: 'Sand' },
    ],
    trim: [
      { color: '#aad4ff', label: 'Sky' },
      { color: '#ffc8d0', label: 'Blush' },
      { color: '#ffe680', label: 'Gold' },
      { color: '#88cc66', label: 'Leaf' },
      { color: '#ff8866', label: 'Ember' },
      { color: '#cc88ff', label: 'Void' },
      { color: '#eee', label: 'White' },
      { color: '#ff0066', label: 'Corrupt' },
    ],
    eyes: [
      { color: '#1a1a2e', label: 'Dark' },
      { color: '#2244aa', label: 'Blue' },
      { color: '#228822', label: 'Green' },
      { color: '#aa4422', label: 'Amber' },
      { color: '#8844cc', label: 'Violet' },
      { color: '#cc0000', label: 'Red' },
    ],
    hairStyle: [
      { id: 'short', label: 'Short' },
      { id: 'long', label: 'Long' },
      { id: 'spiky', label: 'Spiky' },
      { id: 'buzz', label: 'Buzz' },
      { id: 'ponytail', label: 'Ponytail' },
    ],
  };

  const DEFAULT_APPEARANCE = {
    skin: '#deb887',
    hair: '#3a4860',
    body: '#6890b0',
    trim: '#aad4ff',
    eyes: '#1a1a2e',
    hairStyle: 'short',
  };

  const player = {
    x: 80, y: playerStandY(), vx: 0, vy: 0,
    w: PLAYER_W, h: PLAYER_H,
    hp: 100, maxHp: 100,
    onGround: false, facing: 1,
    jumps: 0, maxJumps: 1,
    moveSpeed: 2.2, blockSlow: 0.35,
    atk: 8, magic: 10, defense: 2,
    magicMult: 1, regenRate: 0,
    race: null, doubleJump: false,
    blocking: false, crouching: false, dashing: false, dashTimer: 0, dashCooldown: 0, dashPower: BASE_DASH_POWER,
    attacking: false, attackTimer: 0, attackMax: 14, heavyCharging: false, heavyCooldown: 0,
    anim: 'idle', animTimer: 0, chargeProgress: 0, hurtTimer: 0,
    invuln: 0, speedBoost: 0,
    hotbar: [null, null, null],
    weapon: null,
    armor: { head: null, body: null, legs: null },
    inventory: [],
    activeHotbar: 0,
    gold: 0,
    spellCooldowns: {},
    appearance: { ...DEFAULT_APPEARANCE },
  };

  /* ─── Input ─── */
  function isBound(action, code) {
    return KEYBINDS[action]?.includes(code);
  }

  function actionPressed(action) {
    return KEYBINDS[action]?.some(k => keysJust[k]);
  }

  function actionHeld(action) {
    return KEYBINDS[action]?.some(k => keys[k]);
  }

  window.addEventListener('keydown', e => {
    if (gamePaused) return;
    if (!keys[e.code]) keysJust[e.code] = true;
    keys[e.code] = true;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (isBound('menu', e.code)) toggleMenu();
    if (!menuOpen) KEYBINDS.hotbar.forEach((k, i) => { if (e.code === k) player.activeHotbar = i; });
  });
  window.addEventListener('keyup', e => {
    if (gamePaused) return;
    keys[e.code] = false;
  });
  canvas.addEventListener('mousedown', () => { mouse.down = true; });
  canvas.addEventListener('mouseup', () => { mouse.down = false; });

  function clearJustKeys() { keysJust = {}; }

  function getMapWidth() {
    if (gameState === STATE.TUTORIAL) return ROOM_W * TUTORIAL_ROOM_COUNT;
    return 1920;
  }

  function getCameraMax() {
    return Math.max(0, getMapWidth() - W);
  }

  /* ─── Maps ─── */
  function buildTutorialMap() {
    platforms = [];
    doors = [];
    const floorY = GROUND_Y;
    for (let room = 0; room < TUTORIAL_ROOM_COUNT; room++) {
      const rx = room * ROOM_W;
      platforms.push({ x: rx, y: floorY, w: ROOM_W, h: 64, type: 'ground' });
      if (room === TUTORIAL_ROOM.BOSS) {
        platforms.push({ x: rx + 180, y: 228, w: ROOM_W - 360, h: 12, type: 'ceiling' });
      } else {
        platforms.push({ x: rx, y: 0, w: ROOM_W, h: 32, type: 'ceiling' });
      }
      if (room < TUTORIAL_BOSS_ROOM) {
        doors.push({
          x: rx + ROOM_W - TUTORIAL_GATE_W,
          y: 32,
          w: TUTORIAL_GATE_W,
          h: floorY - 32,
          room, open: false, closed: true, tutorial: true, gate: true,
          fade: 0, hasKey: false,
        });
      }
      if (room === TUTORIAL_ROOM.JUMP) {
        platforms.push({ x: rx + 200, y: floorY - 72 - TUTORIAL_PLAT_LIFT, w: 120, h: 20, type: 'plat' });
        platforms.push({ x: rx + 420, y: floorY - 120 - TUTORIAL_PLAT_LIFT, w: 140, h: 20, type: 'plat' });
        platforms.push({ x: rx + 640, y: floorY - 72 - TUTORIAL_PLAT_LIFT, w: 120, h: 20, type: 'plat' });
      }
      if (room === TUTORIAL_ROOM.BOSS) {
        platforms.push({ x: rx + 64, y: floorY - 56 - TUTORIAL_PLAT_LIFT, w: 120, h: 24, type: 'plat' });
        platforms.push({ x: rx + ROOM_W - 184, y: floorY - 56 - TUTORIAL_PLAT_LIFT, w: 120, h: 24, type: 'plat' });
        platforms.push({ x: rx + 120, y: floorY - 160 - TUTORIAL_PLAT_LIFT, w: 48, h: 160 + TUTORIAL_PLAT_LIFT, type: 'pillar' });
        platforms.push({ x: rx + ROOM_W - 168, y: floorY - 160 - TUTORIAL_PLAT_LIFT, w: 48, h: 160 + TUTORIAL_PLAT_LIFT, type: 'pillar' });
      }
    }
    player.x = 120;
    player.y = floorY - PLAYER_H;
    camera.x = Math.max(0, Math.min(player.x - W / 2 + player.w / 2, getCameraMax()));
    tutorialRoom = 0;
    tutorialBossSpawned = false;
    tutorialBossActive = false;
    tutorialFlags = { moved: false, jumped: false, attacked: false, blocked: false, heavy: false, dashed: false };
    tutorialKeys = {};
    enemies = [];
    spawnTutorialDummy(TUTORIAL_ROOM.ATTACK * ROOM_W + ROOM_W / 2 - TRAINING_DUMMY_W / 2);
    spawnTutorialDummy(TUTORIAL_ROOM.BLOCK * ROOM_W + ROOM_W / 2 - TRAINING_DUMMY_W / 2);
    spawnTutorialDummy(TUTORIAL_ROOM.HEAVY * ROOM_W + ROOM_W / 2 - TRAINING_DUMMY_W / 2);
    document.getElementById('tutorial-objective')?.classList.remove('hidden');
  }

  function getBiome(wave) {
    return Math.floor((Math.max(1, wave) - 1) / 10) % MAP_BIOMES.length;
  }

  function getCorruption(wave) {
    if (!wave || wave < 1) return 0;
    return Math.min(1, wave / FINAL_BOSS_WAVE);
  }

  function isFinalBossWave(wave) {
    return wave === FINAL_BOSS_WAVE;
  }

  function corruptionBiomeMessage(wave, biomeName) {
    const c = getCorruption(wave);
    if (c >= 1) return `${biomeName} — fully consumed. Only wave ${FINAL_BOSS_WAVE} remains.`;
    if (c >= 0.75) return `${biomeName} — reality fractures. It watches from wave ${FINAL_BOSS_WAVE}.`;
    if (c >= 0.5) return `${biomeName} — corruption spreads. Wave ${FINAL_BOSS_WAVE} draws closer.`;
    if (c >= 0.25) return `${biomeName} — the land grows wrong. Something waits at wave ${FINAL_BOSS_WAVE}.`;
    return `${biomeName} — new lands ahead.`;
  }

  function maybeWhisperForeshadow(wave) {
    if (!WHISPER_WAVES.includes(wave) || whisperedWaves.has(wave)) return;
    whisperedWaves.add(wave);
    const msgs = {
      25: 'A whisper in the static… wave 100 is coming.',
      50: 'Halfway there. Wave 100 already knows your name.',
      75: 'The corruption quickens. Wave 100 hungers.',
      90: 'Ten waves left. It is almost here.',
      99: 'One wave stands between you and it. Run or fight — it does not care.',
    };
    setTimeout(() => announce(msgs[wave] || 'Wave 100 approaches.'), 900);
  }

  function spawnCorruptionHazard(x, y, w, h, dmg = 7, life = 140, kind = 'void') {
    corruptionHazards.push({ x, y, w, h, dmg, life, kind, pulse: Math.random() * Math.PI * 2 });
  }

  function getBossIdForWave(wave) {
    if (wave === FINAL_BOSS_WAVE) return 'the_unnameable';
    return BOSS_CYCLE[(Math.floor(wave / 5) - 1) % BOSS_CYCLE.length];
  }

  function startBossCutscene(boss, opts = {}) {
    const def = BOSS_REGISTRY[boss.bossId] || BOSS_REGISTRY.stone_titan;
    const phaseData = opts.phaseTransition ? WAVE100_PHASE_CUTSCENES[opts.targetPhase] : null;
    cutscene = {
      boss,
      style: phaseData?.style || def.cutsceneStyle,
      lines: phaseData?.lines || def.cutsceneLines,
      lineIndex: 0,
      timer: 0,
      lineTimer: 0,
      lineDuration: phaseData?.lineDuration || def.lineDuration || 90,
      onComplete: opts.onComplete || null,
      phaseTransition: !!opts.phaseTransition,
      targetPhase: opts.targetPhase || boss.phase,
    };
    boss.state = 'cutscene';
    player.vx = 0;
    player.vy = 0;
  }

  function endBossCutscene() {
    if (!cutscene) return;
    const boss = cutscene.boss;
    const onComplete = cutscene.onComplete;
    cutscene = null;
    if (!boss) return;
    if (onComplete) {
      onComplete(boss);
      return;
    }
    boss.state = 'idle';
    boss.attackCd = boss.wave100 ? 45 : 75;
    boss.stateTimer = 0;
    boss.vy = 0;
    boss.vx = 0;
    boss.onGround = true;
    boss.airborne = false;
    boss.justJumped = false;
    boss.y = GROUND_Y - boss.h - (boss.hoverH || 0);
    if (boss.wave100) {
      screenShake = 16;
      announce(`PHASE ${['I', 'II', 'III'][boss.phase - 1]} — THE UNNAMEABLE FIGHTS!`);
    } else if (boss.tutorial) {
      announce('Corrupted Training Golem — block, dash, and strike heavy!');
    } else {
      announce(`${boss.name} — FIGHT!`);
    }
  }

  function updateBossCutscene() {
    if (!cutscene || !Array.isArray(cutscene.lines) || !cutscene.lines.length) return;
    cutscene.timer++;
    cutscene.lineTimer++;
    const style = cutscene.style;
    if (style === 'seismic' || style === 'glitch' || style === 'zombie' || style === 'map') {
      screenShake = Math.max(screenShake, style === 'glitch' || style === 'map' ? 4 : style === 'zombie' ? 6 : 2 + Math.sin(cutscene.timer * 0.2) * 2);
    }

    const skip = actionPressed('attack') || actionPressed('jump');
    const lastLine = cutscene.lineIndex >= cutscene.lines.length - 1;
    const lineDone = cutscene.lineTimer >= cutscene.lineDuration;

    if (skip) {
      if (!lastLine) {
        cutscene.lineIndex++;
        cutscene.lineTimer = 0;
      } else {
        endBossCutscene();
      }
      return;
    }
    if (lineDone) {
      if (!lastLine) {
        cutscene.lineIndex++;
        cutscene.lineTimer = 0;
      } else if (cutscene.lineTimer >= cutscene.lineDuration + 35) {
        endBossCutscene();
      }
    }
  }

  function drawBossCutscene() {
    if (!cutscene) return;
    const c = cutscene;
    const boss = c.boss;
    const def = BOSS_REGISTRY[boss.bossId] || BOSS_REGISTRY.stone_titan;
    const line = c.lines[c.lineIndex] || {};
    const t = c.timer;
    const barIn = Math.min(52, t * 1.2);
    const alpha = Math.min(1, t / 30);

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);

    if (c.style === 'frost') {
      const frost = ctx.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, W * 0.7);
      frost.addColorStop(0, 'rgba(180,230,255,0)');
      frost.addColorStop(1, `rgba(120,200,255,${0.35 * alpha})`);
      ctx.fillStyle = frost;
      ctx.fillRect(0, 0, W, H);
    } else if (c.style === 'void') {
      ctx.fillStyle = `rgba(8,0,24,${0.55 * alpha})`;
      ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 8; i++) {
        const ang = t * 0.02 + (i / 8) * Math.PI * 2;
        const ox = W / 2 + Math.cos(ang) * 120;
        const oy = H / 2 + Math.sin(ang) * 60;
        drawPx(ox, oy, 4, 4, '#cc88ff');
      }
    } else if (c.style === 'glitch' || c.style === 'zombie' || c.style === 'map') {
      ctx.fillStyle = `rgba(20,0,30,${0.65 * alpha})`;
      ctx.fillRect(0, 0, W, H);
      if (c.style === 'zombie') {
        ctx.fillStyle = `rgba(40,80,40,${0.25 * alpha})`;
        ctx.fillRect(0, H / 2, W, H / 2);
      }
      if (c.style === 'map') {
        for (let i = 0; i < 12; i++) {
          const sx = (i * 137 + t * 3) % W;
          drawPx(sx, GROUND_Y - 40 - camera.y + (i % 4) * 8, 6, 36, 'rgba(255,0,80,0.35)');
        }
      }
      if (t % 7 < 2 && c.style === 'glitch') {
        ctx.fillStyle = 'rgba(255,0,100,0.08)';
        ctx.fillRect((t * 17) % W, 0, 80, H);
      }
    } else if (c.style === 'whisper') {
      ctx.fillStyle = `rgba(0,0,0,${0.72 * alpha})`;
      ctx.fillRect(0, 0, W, H);
    } else {
      ctx.fillStyle = `rgba(0,0,0,${0.5 * alpha})`;
      ctx.fillRect(0, 0, W, H);
    }

    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, barIn);
    ctx.fillRect(0, H - barIn, W, barIn);

    const bx = boss.x - camera.x + boss.w / 2;
    const by = boss.y - camera.y + boss.h / 2;
    if (bx > -100 && bx < W + 100) {
      ctx.globalAlpha = 0.35 + Math.sin(t * 0.08) * 0.1;
      ctx.fillStyle = c.style === 'frost' ? '#88ccff' : c.style === 'void' ? '#6622aa' : '#553322';
      ctx.beginPath();
      ctx.ellipse(bx, by, boss.w * 0.45, boss.h * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    const titleColor = line.color || (c.style === 'frost' ? '#cceeff' : c.style === 'void' ? '#ddbbff' : c.style === 'glitch' ? '#ff66cc' : '#ffe082');
    ctx.textAlign = 'center';

    if (line.title) {
      ctx.fillStyle = titleColor;
      ctx.font = '14px "Fredoka", sans-serif';
      const scale = 1 + Math.sin(t * 0.12) * 0.04;
      ctx.save();
      ctx.translate(W / 2, H / 2 - 8);
      ctx.scale(scale, scale);
      ctx.fillText(line.text, 0, 0);
      ctx.restore();
      ctx.font = '8px "Nunito", sans-serif';
      ctx.fillStyle = '#888';
      ctx.fillText(def.name, W / 2, H / 2 + 22);
    } else if (line.whisper) {
      ctx.font = '9px "Nunito", sans-serif';
      ctx.fillStyle = `rgba(170,190,220,${0.5 + Math.sin(t * 0.1) * 0.3})`;
      ctx.fillText(line.text, W / 2, H / 2 + 10);
    } else if (line.side === 'left') {
      ctx.textAlign = 'left';
      ctx.font = '9px "Nunito", sans-serif';
      ctx.fillStyle = '#aaccee';
      ctx.fillText(line.text, 48, H / 2);
    } else if (line.side === 'right') {
      ctx.textAlign = 'right';
      ctx.font = '9px "Nunito", sans-serif';
      ctx.fillStyle = '#aaccee';
      ctx.fillText(line.text, W - 48, H / 2 + 20);
    } else if (line.orbit) {
      const ang = t * 0.03 + c.lineIndex;
      ctx.font = '8px "Nunito", sans-serif';
      ctx.fillStyle = '#bb99ff';
      ctx.fillText(line.text, W / 2 + Math.cos(ang) * 100, H / 2 + Math.sin(ang) * 40);
    } else if (line.glitch) {
      ctx.font = '8px "Nunito", sans-serif';
      ctx.fillStyle = animFrame % 4 < 2 ? '#ff4488' : '#cc66ff';
      ctx.fillText(line.text, W / 2 + (t % 5 === 0 ? 4 : 0), H / 2 + 28);
    } else {
      ctx.font = '8px "Nunito", sans-serif';
      ctx.fillStyle = line.shake ? '#ffaa66' : '#ccc';
      ctx.fillText(line.text, W / 2, H / 2 + 36);
    }

    if (t > 40) {
      ctx.font = '6px "Nunito", sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.textAlign = 'center';
      ctx.fillText('E or SPACE — skip', W / 2, H - barIn - 12);
    }

    ctx.fillStyle = `rgba(80, 0, 120, ${0.12 * alpha})`;
    ctx.fillRect(0, barIn, W, H - barIn * 2);
    for (let i = 0; i < 6; i++) {
      const lx = (t * 5 + i * 137) % W;
      drawPx(lx, barIn + 8 + (i % 3) * 40, 2, H - barIn * 2 - 16, 'rgba(170,0,255,0.25)');
    }
    ctx.restore();
  }

  function bossTryEnrage(e, threshold, msg) {
    if (e.hp <= e.maxHp * threshold && e.phase === 1) {
      e.phase = 2;
      e.speed = (e.speed || 1) * 1.25;
      e.atk = Math.floor(e.atk * 1.15);
      announce(msg || `${e.name} enraged!`);
      return true;
    }
    return false;
  }

  function bossClamp(e, minX, maxX) {
    e.x = Math.max(minX, Math.min(e.x, maxX - e.w));
  }

  function bossLandingSlam(e) {
    const px = player.x + player.w / 2;
    const ex = e.x + e.w / 2;
    const dir = Math.sign(px - ex) || 1;
    screenShake = Math.max(screenShake, 7);
    const box = { x: e.x - 34, y: e.y + e.h - 42, w: e.w + 68, h: 46 };
    if (aabb(player, box)) damagePlayer(Math.floor(e.atk * 1.2), dir);
  }

  function tryBossJump(e) {
    if (e.tutorial || e.form === 'map' || e.hoverH != null || e.state !== 'idle') return;
    if (!e.onGround || (e.jumpCd || 0) > 0) return;

    const px = player.x + player.w / 2;
    const ex = e.x + e.w / 2;
    const dist = Math.abs(px - ex);
    const dir = Math.sign(px - ex) || 1;
    const py = player.y + player.h / 2;
    const ey = e.y + e.h / 2;

    if (dist > 150 && dist < 440 && Math.random() < 0.085) {
      e.vy = -JUMP_FORCE * 1.18;
      e.vx = dir * Math.min(7, (e.speed || 1) * 3.8);
      e.onGround = false;
      e.airborne = true;
      e.justJumped = true;
      e.jumpCd = 48 + Math.floor(Math.random() * 22);
      e.state = 'bossLeap';
      e.attackCd = 28;
      return;
    }
    if (py < ey - 32 && dist < 320 && Math.random() < 0.1) {
      e.vy = -JUMP_FORCE * 1.08;
      e.onGround = false;
      e.airborne = true;
      e.justJumped = true;
      e.jumpCd = 52;
      e.state = 'bossJump';
      return;
    }
    if (dist < 240 && dist > 70 && Math.random() < 0.06) {
      e.vy = -JUMP_FORCE * 0.9;
      e.onGround = false;
      e.airborne = true;
      e.justJumped = true;
      e.jumpCd = 38;
    }
  }

  function bossUpdatePhysics(e, minX, maxX) {
    bossClamp(e, minX, maxX);
    if (e.form === 'map') {
      e.y = GROUND_Y - e.h;
      return;
    }

    if (e.hoverH != null && !e.airborne) {
      e.y = GROUND_Y - e.h - e.hoverH;
      e.vy = 0;
      e.onGround = true;
      return;
    }

    const floorY = GROUND_Y - e.h;
    const jumping = e.airborne || e.state === 'bossLeap' || e.state === 'bossJump' || (e.vy && e.vy < -0.5);

    if (!jumping) {
      e.y = floorY;
      e.vy = 0;
      e.vx = 0;
      e.onGround = true;
      e.airborne = false;
      e.justJumped = false;
      return;
    }

    e.vy = (e.vy || 0) + GRAVITY;
    e.y += e.vy;
    if (e.vx) {
      e.x += e.vx;
      e.vx *= 0.9;
      if (Math.abs(e.vx) < 0.15) e.vx = 0;
      bossClamp(e, minX, maxX);
    }

    if (e.y >= floorY) {
      const wasAir = e.airborne;
      e.y = floorY;
      e.vy = 0;
      e.onGround = true;
      e.airborne = false;
      if (wasAir && e.justJumped) {
        e.justJumped = false;
        bossLandingSlam(e);
      }
      if (e.state === 'bossLeap' || e.state === 'bossJump') e.state = 'idle';
    } else {
      e.onGround = false;
      e.airborne = true;
    }
  }

  function bossFireProjectile(x, y, vx, vy, dmg, color, extra = {}) {
    enemyProjectiles.push({
      x, y, vx, vy, w: extra.w || 10, h: extra.h || 10,
      dmg, life: extra.life || 120, color, ...extra,
    });
  }

  function getBossSize(bossId) {
    const reg = BOSS_REGISTRY[bossId] || BOSS_REGISTRY.stone_titan;
    const sz = reg.size || { w: 80, h: 96 };
    return { w: sz.w, h: Math.min(sz.h, BOSS_MAX_H) };
  }

  function applyBossGimmickStats(bossId, tier, wave) {
    const reg = BOSS_REGISTRY[bossId];
    const baseHp = 240 + tier * 110 + wave * 16;
    let hp = baseHp;
    let atk = 14 + tier * 6 + Math.floor(wave * 0.55);
    let speed = 1.18 + tier * 0.17 + wave * 0.018;
    let def = 5 + tier * 2;
    let chargeSpeed = 6.5 + tier * 0.55;

    switch (reg?.gimmick) {
      case 'strength':
        hp = Math.floor(baseHp * 1.2);
        atk = Math.floor(atk * 1.65);
        speed *= 0.68;
        def += 5;
        chargeSpeed = 4.5 + tier * 0.35;
        break;
      case 'speed':
        hp = Math.floor(baseHp * 1.05);
        atk = Math.floor(atk * 0.9);
        speed *= 2.25;
        def = Math.max(2, def - 2);
        chargeSpeed = 10 + tier * 0.7;
        break;
      case 'armor':
        hp = Math.floor(baseHp * 1.45);
        atk = Math.floor(atk * 0.72);
        speed *= 0.6;
        def += 12 + tier * 3;
        chargeSpeed = 4 + tier * 0.3;
        break;
      case 'void':
        hp = Math.floor(baseHp * 1.15);
        atk = Math.floor(atk * 1.15);
        speed *= 0.92;
        def += 4;
        break;
      case 'training':
        return { hp: 95, atk: 5, speed: 0.88, def: 2, chargeSpeed: 4 };
      case 'corruption':
        hp = 4200;
        atk = 38;
        speed = 1.45;
        def = 18;
        chargeSpeed = 9.5;
        break;
    }
    atk = Math.floor(atk * 1.22);
    speed *= 1.12;
    chargeSpeed *= 1.18;
    return { hp, atk, speed, def, chargeSpeed };
  }

  function getWave100DisplayName(phase) {
    if (phase === 2) return 'The Unnameable · Undead';
    if (phase === 3) return 'The Unnameable · Living Map';
    return 'The Unnameable';
  }

  function spawnMapSpike(x, y, w, h, dmg, telegraph = 38) {
    mapSpikes.push({ x, y, w, h, dmg, timer: telegraph, active: false, life: 55, pulse: 0 });
  }

  function updateMapSpikes() {
    mapSpikes.forEach(s => {
      s.timer--;
      s.pulse += 0.2;
      if (s.timer <= 0) s.active = true;
      s.life--;
      if (s.active && player.invuln <= 0 && aabb(player, s)) {
        damagePlayer(s.dmg, Math.sign(player.x + player.w / 2 - (s.x + s.w / 2)) || 1);
      }
    });
    mapSpikes = mapSpikes.filter(s => s.life > 0);
  }

  function drawMapSpikes() {
    mapSpikes.forEach(s => {
      const pulse = Math.sin(s.pulse) * 0.3 + 0.7;
      if (!s.active) {
        ctx.fillStyle = `rgba(255, 80, 120, ${0.2 * pulse})`;
        ctx.fillRect(s.x, s.y, s.w, s.h);
        drawPx(s.x + s.w / 2 - 2, s.y, 4, 8, `rgba(255,100,150,${0.5 * pulse})`);
      } else {
        drawPx(s.x + 4, s.y + 4, s.w - 8, s.h - 8, '#ff0066');
        drawPx(s.x + s.w / 2 - 3, s.y - 6, 6, s.h + 6, '#cc0044');
        drawPx(s.x + 2, s.y + 2, s.w - 4, 4, '#ff4488');
      }
    });
  }

  function trackPlayerStillnessForMapBoss() {
    const mapBoss = enemies.find(e => e.wave100 && e.phase === 3 && e.hp > 0);
    if (!mapBoss) {
      playerStillFrames = 0;
      return;
    }
    const moved = Math.abs(player.x - lastPlayerXForMap) > 1.2 || Math.abs(player.vx) > 0.5 || !player.onGround;
    if (!moved) {
      playerStillFrames++;
      if (playerStillFrames === 35) announce('MOVE — the map senses you standing still!');
      if (playerStillFrames >= 48) {
        spawnMapSpike(player.x - 6, GROUND_Y - 36, 40, 36, Math.floor(mapBoss.atk * 0.85), 22);
        playerStillFrames = 0;
      }
    } else {
      playerStillFrames = 0;
    }
    lastPlayerXForMap = player.x;
  }

  function createWave100Boss(x, phase = 1) {
    const sz = getBossSize('the_unnameable');
    const hp = WAVE100_BASE_HP * Math.pow(2, phase - 1);
    const atk = WAVE100_BASE_ATK + (phase - 1) * 10;
    const speed = 1.2 + (phase - 1) * 0.25;
    const def = 12 + (phase - 1) * 4;
    const chargeSpeed = 7.5 + phase * 1.2;
    const isMap = phase === 3;

    return {
      x: isMap ? x - 28 : x - sz.w / 2,
      y: isMap ? GROUND_Y - 140 : GROUND_Y - sz.h,
      w: isMap ? 56 : sz.w,
      h: isMap ? 56 : sz.h,
      hp,
      maxHp: hp,
      atk,
      speed,
      def,
      type: 'boss',
      anim: 0,
      boss: true,
      wave100: true,
      corrupted: true,
      bossId: 'the_unnameable',
      gimmick: 'corruption',
      form: phase === 1 ? 'normal' : phase === 2 ? 'zombie' : 'map',
      name: getWave100DisplayName(phase),
      state: 'cutscene',
      stateTimer: 0,
      attackCd: 0,
      phase,
      chargeDir: 1,
      chargeSpeed,
      hazardCd: 0,
      mapCd: 0,
      vy: 0, vx: 0, onGround: true, jumpCd: 0, airborne: false,
    };
  }

  function respawnWave100Phase(phase, spawnX) {
    mapSpikes = [];
    corruptionHazards = [];
    enemyProjectiles = [];
    playerStillFrames = 0;
    lastPlayerXForMap = player.x;
    const cx = spawnX ?? player.x + 160;
    const boss = createWave100Boss(cx, phase);
    boss.state = 'idle';
    boss.attackCd = 55;
    enemies = [boss];
    waveEnemiesLeft = 1;
    screenShake = phase === 3 ? 18 : 12;
    announce(`PHASE ${['I', 'II', 'III'][phase - 1]} — ${boss.name.toUpperCase()}!`);
  }

  function handleWave100BossDefeated(deadBoss) {
    pendingWaveComplete = false;
    for (let i = 0; i < 40; i++) {
      particles.push({
        x: deadBoss.x + Math.random() * deadBoss.w,
        y: deadBoss.y + Math.random() * deadBoss.h,
        vx: (Math.random() - 0.5) * 8,
        vy: -Math.random() * 6,
        life: 35 + Math.random() * 20,
        color: deadBoss.phase === 2 ? '#55aa66' : deadBoss.phase === 3 ? '#ff0066' : '#aa00ff',
        size: PIXEL + 2,
        gravity: 0.12,
      });
    }
    screenShake = 14;
    const spawnX = deadBoss.x + deadBoss.w / 2;
    const nextPhase = deadBoss.phase + 1;
    enemies = [];
    waveEnemiesLeft = 1;

    const placeholder = { ...deadBoss, x: spawnX, state: 'cutscene', hp: 1, maxHp: 1 };
    startBossCutscene(placeholder, {
      phaseTransition: true,
      targetPhase: nextPhase,
      onComplete: () => respawnWave100Phase(nextPhase, spawnX),
    });
  }

  function getBossPhaseLabel(boss) {
    if (boss.wave100) return `PHASE ${['I', 'II', 'III'][boss.phase - 1] || 'I'} · KILL TO ADVANCE`;
    if (boss.phase >= 2) return 'ENRAGED';
    return 'PHASE I';
  }

  function getBossBarColors(boss) {
    const reg = BOSS_REGISTRY[boss.bossId];
    const gimmick = reg?.gimmick;
    if (boss.wave100) {
      const phaseColors = ['#8800cc', '#cc0066', '#ff0066'];
      return { fill: phaseColors[boss.phase - 1] || '#aa00ff', accent: '#ff66cc' };
    }
    const map = {
      strength: { fill: '#c62828', accent: '#ff6633' },
      speed: { fill: '#0277bd', accent: '#66ccff' },
      armor: { fill: '#455a64', accent: '#90a4ae' },
      void: { fill: '#6a1b9a', accent: '#cc88ff' },
      training: { fill: '#5e35b1', accent: '#b388ff' },
    };
    return map[gimmick] || { fill: boss.phase >= 2 ? '#b71c1c' : '#7b1fa2', accent: '#cc88ff' };
  }

  function drawBossCorruptionFx(e) {
    if (!e.corrupted) return;
    const pulse = Math.sin((e.anim || 0) * 0.09) * 0.12 + 0.18;
    drawPx(e.x - 2, e.y - 2, e.w + 4, 2, `rgba(120, 0, 180, ${pulse})`);
    drawPx(e.x - 2, e.y + e.h, e.w + 4, 2, `rgba(120, 0, 180, ${pulse * 0.8})`);
    for (let i = 0; i < 3; i++) {
      const vx = e.x + 6 + ((e.anim * 3 + i * 17) % Math.max(8, e.w - 12));
      drawPx(vx, e.y + 10 + i * Math.floor(e.h / 4), 2, Math.max(3, Math.floor(e.h / 6)), '#cc00ff');
    }
    if (animFrame % 18 === 0) {
      particles.push({
        x: e.x + Math.random() * e.w,
        y: e.y + Math.random() * e.h * 0.6,
        vx: (Math.random() - 0.5) * 1.5,
        vy: -Math.random() * 2,
        life: 22,
        color: '#aa00ff',
        size: 2,
        gravity: -0.02,
      });
    }
  }

  function updateBossById(e, minX, maxX) {
    switch (e.bossId) {
      case 'training_golem': updateTrainingGolemAI(e, minX, maxX); break;
      case 'stone_titan': updateStoneTitanAI(e, minX, maxX); break;
      case 'shadow_wyrm': updateShadowWyrmAI(e, minX, maxX); break;
      case 'frost_colossus': updateFrostColossusAI(e, minX, maxX); break;
      case 'void_hermit': updateVoidHermitAI(e, minX, maxX); break;
      case 'the_unnameable': updateWave100BossAI(e, minX, maxX); break;
      default: updateStoneTitanAI(e, minX, maxX);
    }
  }

  function updateCorruptionHazards() {
    corruptionHazards.forEach(h => {
      h.life--;
      h.pulse += 0.14;
      if (h.life > 0 && player.invuln <= 0 && aabb(player, h)) {
        damagePlayer(h.dmg, Math.sign(player.x + player.w / 2 - (h.x + h.w / 2)) || 1);
      }
    });
    corruptionHazards = corruptionHazards.filter(h => h.life > 0);
  }

  function getBossTier(wave) {
    return Math.floor(wave / 5);
  }

  function getUnlockedSpecialTypes(wave) {
    const tier = getBossTier(wave);
    return SPECIAL_ENEMY_TYPES.filter(t => tier >= t.unlockBossTier).map(t => t.id);
  }

  function buildMainMap(biomeIndex) {
    mapBiome = biomeIndex ?? mapBiome;
    platforms = [];
    doors = [];
    enemyProjectiles = [];
    const mapW = 1920;
    const b = MAP_BIOMES[mapBiome];
    platforms.push({ x: 0, y: GROUND_Y, w: mapW, h: 64, type: 'ground', biome: mapBiome });
    platforms.push({ x: 0, y: 0, w: mapW, h: 32, type: 'ceiling', biome: mapBiome });

    if (mapBiome === 0) {
      platforms.push({ x: 360, y: GROUND_Y - 56, w: 128, h: 20, type: 'plat', biome: mapBiome });
      platforms.push({ x: 520, y: GROUND_Y - 88, w: 240, h: 24, type: 'plat', biome: mapBiome });
      platforms.push({ x: 960, y: GROUND_Y - 48, w: 112, h: 20, type: 'plat', biome: mapBiome });
      platforms.push({ x: 1080, y: GROUND_Y - 80, w: 200, h: 24, type: 'plat', biome: mapBiome });
      platforms.push({ x: 1400, y: GROUND_Y - 56, w: 160, h: 24, type: 'plat', biome: mapBiome });
    } else if (mapBiome === 1) {
      platforms.push({ x: 280, y: GROUND_Y - 40, w: 160, h: 20, type: 'plat', biome: mapBiome });
      platforms.push({ x: 600, y: GROUND_Y - 72, w: 180, h: 24, type: 'plat', biome: mapBiome });
      platforms.push({ x: 900, y: GROUND_Y - 44, w: 140, h: 20, type: 'plat', biome: mapBiome });
      platforms.push({ x: 1200, y: GROUND_Y - 96, w: 220, h: 24, type: 'plat', biome: mapBiome });
      platforms.push({ x: 1550, y: GROUND_Y - 52, w: 120, h: 20, type: 'plat', biome: mapBiome });
    } else if (mapBiome === 2) {
      platforms.push({ x: 200, y: GROUND_Y - 64, w: 100, h: 20, type: 'plat', biome: mapBiome });
      platforms.push({ x: 400, y: GROUND_Y - 96, w: 120, h: 24, type: 'plat', biome: mapBiome });
      platforms.push({ x: 700, y: GROUND_Y - 48, w: 200, h: 20, type: 'plat', biome: mapBiome });
      platforms.push({ x: 1000, y: GROUND_Y - 88, w: 160, h: 24, type: 'plat', biome: mapBiome });
      platforms.push({ x: 1300, y: GROUND_Y - 120, w: 140, h: 24, type: 'plat', biome: mapBiome });
      platforms.push({ x: 1600, y: GROUND_Y - 56, w: 180, h: 20, type: 'plat', biome: mapBiome });
    } else {
      platforms.push({ x: 320, y: GROUND_Y - 52, w: 140, h: 20, type: 'plat', biome: mapBiome });
      platforms.push({ x: 640, y: GROUND_Y - 80, w: 100, h: 24, type: 'plat', biome: mapBiome });
      platforms.push({ x: 880, y: GROUND_Y - 108, w: 120, h: 24, type: 'plat', biome: mapBiome });
      platforms.push({ x: 1100, y: GROUND_Y - 60, w: 200, h: 20, type: 'plat', biome: mapBiome });
      platforms.push({ x: 1450, y: GROUND_Y - 92, w: 160, h: 24, type: 'plat', biome: mapBiome });
    }

    player.x = 200;
    player.y = playerStandY();
    camera.x = Math.max(0, Math.min(player.x - W / 2 + player.w / 2, getCameraMax()));
    enemies = [];
  }

  function ensureMapForWave(wave) {
    const biome = getBiome(wave);
    if (biome !== mapBiome) {
      buildMainMap(biome);
      announce(corruptionBiomeMessage(wave, MAP_BIOMES[biome].name));
    }
  }

  const DUMMY_SKINS = ['#ffe8d6', '#f0c8a0', '#deb887', '#c68642', '#8d5524', '#5c3a21'];
  const PERSON_CLOTHES = ['#6a7088', '#887766', '#556677', '#7a6a5a', '#4a5566', '#8a7a88', '#5a6878', '#786858', '#667788'];
  const PERSON_TRIMS = ['#959cb0', '#aa9988', '#8899aa', '#b0a090', '#788898'];

  function randomDummyLook() {
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const hairStyles = ['short', 'short', 'long', 'spiky', 'buzz', 'ponytail'];
    return {
      skin: pick(DUMMY_SKINS),
      hair: pick(APPEARANCE_OPTIONS.hair.map(o => o.color)),
      eyes: pick(APPEARANCE_OPTIONS.eyes.map(o => o.color)),
      body: pick(PERSON_CLOTHES),
      trim: pick(PERSON_TRIMS),
      hairStyle: pick(hairStyles),
    };
  }

  function spawnTutorialDummy(x) {
    enemies.push({
      x, y: GROUND_Y - TRAINING_DUMMY_H, w: TRAINING_DUMMY_W, h: TRAINING_DUMMY_H,
      hp: 1, maxHp: 1, atk: 0, speed: 0,
      type: 'dummy', anim: 0, tutorial: true, broken: false, corrupted: true,
      dummyLook: randomDummyLook(),
    });
  }

  function breakTrainingDummy(e) {
    if (e.broken) return;
    e.broken = true;
    e.hp = 0;
    e.anim = 0;
    if (gameState === STATE.TUTORIAL && tutorialRoom === TUTORIAL_ROOM.ATTACK) tutorialFlags.attacked = true;
    spawnDummyBreak(e);
    spawnHitParticles(e.x + e.w / 2, e.y + e.h / 2);
  }

  function spawnDummyBreak(e) {
    const cx = e.x + e.w / 2;
    const cy = e.y + e.h / 2;
    const colors = ['#5a5a8a', '#8888aa', '#3a3a5a', '#aaaacc', '#444466'];
    for (let i = 0; i < 24; i++) {
      particles.push({
        x: cx + (Math.random() - 0.5) * e.w,
        y: cy + (Math.random() - 0.5) * e.h,
        vx: (Math.random() - 0.5) * 6,
        vy: -Math.random() * 5 - 1,
        life: 25 + Math.random() * 20,
        color: colors[Math.floor(Math.random() * colors.length)],
        size: PIXEL + Math.floor(Math.random() * PIXEL),
        gravity: 0.25,
      });
    }
  }

  function spawnTutorialBoss() {
    if (tutorialBossSpawned) return;
    tutorialBossSpawned = true;
    tutorialBossActive = true;
    const roomStart = TUTORIAL_BOSS_ROOM * ROOM_W;
    const sz = getBossSize('training_golem');
    const stats = applyBossGimmickStats('training_golem', 0, 0);
    const bossLook = randomDummyLook();
    const boss = {
      x: roomStart + ROOM_W / 2 - sz.w / 2,
      y: GROUND_Y - sz.h,
      w: sz.w, h: sz.h,
      hp: stats.hp, maxHp: stats.hp, atk: stats.atk, speed: stats.speed, def: stats.def,
      type: 'boss', anim: 0, boss: true, tutorial: true, corrupted: true, living: true,
      bossId: 'training_golem',
      name: BOSS_REGISTRY.training_golem.name,
      dummyLook: bossLook,
      state: 'cutscene', stateTimer: 0, attackCd: 0, phase: 1,
      chargeDir: 1, chargeSpeed: stats.chargeSpeed,
      vy: 0, vx: 0, onGround: true, jumpCd: 0, airborne: false,
    };
    enemies = [boss];
    startBossCutscene(boss);
  }

  function damagePlayer(rawDmg, knockbackDir) {
    let dmg = Math.max(1, rawDmg - player.defense);
    if (player.blocking) dmg = Math.max(0, dmg * 0.15);
    if (player.dashing) dmg = 0;
    if (dmg <= 0) return;
    player.hp -= dmg;
    player.invuln = 40;
    player.hurtTimer = 14;
    if (knockbackDir) player.vx = knockbackDir * 4;
    updateHpBar();
    spawnHitParticles(player.x + player.w / 2, player.y + player.h / 2);
    if (player.hp <= 0) handlePlayerDeath();
  }

  function respawnTutorialBoss() {
    player.hp = player.maxHp;
    player.x = TUTORIAL_BOSS_ROOM * ROOM_W + 80;
    player.y = playerStandY();
    player.vx = 0;
    player.vy = 0;
    updateHpBar();
    const boss = enemies.find(e => e.tutorial && e.boss);
    if (boss) {
      boss.state = 'idle';
      boss.stateTimer = 0;
      boss.attackCd = 90;
      boss.vy = 0;
      boss.vx = 0;
      boss.onGround = true;
      boss.airborne = false;
      boss.justJumped = false;
      boss.x = TUTORIAL_BOSS_ROOM * ROOM_W + ROOM_W / 2 - boss.w / 2;
      boss.y = GROUND_Y - boss.h;
    }
    announce('You were defeated! Try again.');
  }

  function updateTutorialBoss(e) {
    updateTrainingGolemAI(e, TUTORIAL_BOSS_ROOM * ROOM_W + 32, TUTORIAL_BOSS_ROOM * ROOM_W + ROOM_W - 32);
  }

  function updateTrainingGolemAI(e, minX, maxX) {
    bossClamp(e, minX, maxX);
    if (e.state === 'cutscene') return;
    bossTryEnrage(e, 0.45, 'The dummy shudders with corrupt energy!');
    e.attackCd = Math.max(0, (e.attackCd || 0) - 1);
    if (e.stateTimer > 0) e.stateTimer--;

    const px = player.x + player.w / 2;
    const ex = e.x + e.w / 2;
    const dist = Math.abs(px - ex);
    const dir = Math.sign(px - ex) || 1;

    if (e.state === 'lessonSlam' && e.stateTimer <= 0) {
      e.state = 'idle';
      e.attackCd = 80;
      const box = { x: e.x - 30, y: e.y + e.h - 40, w: e.w + 60, h: 48 };
      if (aabb(player, box)) damagePlayer(e.atk * 1.2, dir);
      return;
    }
    if (e.state === 'lessonChargeWindup' && e.stateTimer <= 0) {
      e.state = 'lessonCharge';
      e.stateTimer = 28;
      e.chargeDir = dir;
      return;
    }
    if (e.state === 'lessonCharge') {
      e.x += e.chargeDir * 4.5;
      bossClamp(e, minX, maxX);
      if (aabb(e, player)) damagePlayer(e.atk, -e.chargeDir);
      if (e.stateTimer <= 0) { e.state = 'idle'; e.attackCd = 70; }
      return;
    }
    if (e.state !== 'idle') return;

    if (e.attackCd <= 0 && dist < 320) {
      if (dist < 140) { e.state = 'lessonSlam'; e.stateTimer = 45; }
      else { e.state = 'lessonChargeWindup'; e.stateTimer = 32; }
    } else if (dist > 70) {
      e.x += dir * (e.speed || 1);
    }
  }

  function updateStoneTitanAI(e, minX, maxX) {
    bossClamp(e, minX, maxX);
    if (e.state === 'cutscene') return;
    bossTryEnrage(e, 0.45, 'Stone Titan cracks with fury!');
    e.attackCd = Math.max(0, (e.attackCd || 0) - 1);
    if (e.stateTimer > 0) e.stateTimer--;

    const px = player.x + player.w / 2;
    const ex = e.x + e.w / 2;
    const dist = Math.abs(px - ex);
    const dir = Math.sign(px - ex) || 1;

    if (e.state === 'seismicWindup' && e.stateTimer <= 0) {
      e.state = 'idle';
      e.attackCd = 75;
      screenShake = 10;
      const strMult = e.gimmick === 'strength' ? 1.35 : 1;
      bossFireProjectile(ex - 20, GROUND_Y - 28, dir * 7, 0, Math.floor(e.atk * 0.95 * strMult), '#cc5522', { w: 48, h: 16, life: 90, groundWave: true });
      bossFireProjectile(ex - 20, GROUND_Y - 28, -dir * 5, 0, Math.floor(e.atk * 0.7 * strMult), '#886644', { w: 36, h: 14, life: 70, groundWave: true });
      return;
    }
    if (e.state === 'boulderWindup' && e.stateTimer <= 0) {
      e.state = 'idle';
      e.attackCd = 70;
      const arcVx = (px - ex) * 0.08;
      bossFireProjectile(ex, e.y + 20, arcVx, -6, Math.floor(e.atk * 1.05), '#aa7744', { w: 18, h: 18, life: 100, gravity: 0.22 });
      return;
    }
    if (e.state === 'stomp') {
      if (e.stateTimer <= 0) {
        e.stompCount = (e.stompCount || 0) + 1;
        const box = { x: e.x - 24, y: e.y + e.h - 36, w: e.w + 48, h: 44 };
        screenShake = 5;
        if (aabb(player, box)) damagePlayer(e.atk * 1.15, dir);
        if (e.stompCount >= 3) {
          e.state = 'idle';
          e.stompCount = 0;
          e.attackCd = 85;
        } else {
          e.stateTimer = e.phase === 2 ? 18 : 26;
        }
      }
      return;
    }
    if (e.state === 'stompWindup' && e.stateTimer <= 0) {
      e.state = 'stomp';
      e.stompCount = 0;
      e.stateTimer = 12;
      return;
    }
    if (e.state !== 'idle') return;

    if (e.attackCd <= 0 && dist < 380) {
      const r = Math.random();
      if (r < 0.28) { e.state = 'stompWindup'; e.stateTimer = 35; }
      else if (r < 0.55) { e.state = 'seismicWindup'; e.stateTimer = 40; }
      else if (r < 0.78) { e.state = 'boulderWindup'; e.stateTimer = 32; }
      else { e.x += dir * (e.speed || 1); e.attackCd = 25; }
    } else if (dist > 90) {
      e.x += dir * (e.speed || 1);
    }
  }

  function updateShadowWyrmAI(e, minX, maxX) {
    e.hoverH = 36 + Math.sin(e.anim * 0.06) * 10;
    bossClamp(e, minX, maxX);
    if (e.state === 'cutscene') return;
    bossTryEnrage(e, 0.42, 'Shadow Wyrm uncoils — faster!');
    e.attackCd = Math.max(0, (e.attackCd || 0) - 1);
    if (e.stateTimer > 0) e.stateTimer--;

    const px = player.x + player.w / 2;
    const ex = e.x + e.w / 2;
    const dist = Math.abs(px - ex);
    const dir = Math.sign(px - ex) || 1;

    if (e.state === 'dive') {
      e.hoverH = Math.max(6, (e.hoverH || 36) - 2.2);
      if (e.stateTimer <= 0) {
        e.state = 'idle';
        e.attackCd = 38;
        screenShake = 5;
        if (dist < 110) damagePlayer(Math.floor(e.atk * 1.2), dir);
      }
      return;
    }
    if (e.state === 'volley') {
      if (e.stateTimer > 0 && e.stateTimer % 10 === 0) {
        const shot = 5 - Math.floor((36 - e.stateTimer) / 10);
        bossFireProjectile(ex, e.y + e.h / 2, dir * (5 + shot * 0.5), (Math.random() - 0.5) * 2.5, Math.floor(e.atk * 0.5), '#223355', { w: 8, h: 8, life: 100, shadow: true });
      }
      if (e.stateTimer <= 0) { e.state = 'idle'; e.attackCd = 45; }
      return;
    }
    if (e.state === 'blinkOut') {
      e.x = Math.max(minX, Math.min(px - e.w / 2 + dir * 60, maxX - e.w));
      e.state = 'blinkStrike';
      e.stateTimer = 14;
      return;
    }
    if (e.state === 'blinkStrike' && e.stateTimer <= 0) {
      e.state = 'idle';
      e.attackCd = 55;
      const swipe = { x: e.x - 20, y: e.y + 10, w: e.w + 40, h: e.h - 10 };
      if (aabb(player, swipe)) damagePlayer(e.atk * 1.05, dir);
      for (let i = 0; i < 8; i++) {
        particles.push({ x: ex, y: e.y + e.h / 2, vx: dir * 4, vy: (Math.random() - 0.5) * 3, life: 16, color: '#334466', size: 3 });
      }
      return;
    }
    if (e.state === 'poolCast' && e.stateTimer <= 0) {
      e.state = 'idle';
      e.attackCd = 80;
      spawnCorruptionHazard(player.x - 40, GROUND_Y - 16, 90, 18, Math.floor(e.atk * 0.5), 130, 'shadow');
      return;
    }
    if (e.state !== 'idle') return;

    if (e.attackCd <= 0 && dist < 420) {
      const r = Math.random();
      if (r < 0.3) { e.state = 'volley'; e.stateTimer = 42; }
      else if (r < 0.55) { e.state = 'blinkOut'; e.stateTimer = 8; }
      else if (r < 0.75) { e.state = 'poolCast'; e.stateTimer = 30; }
      else if (r < 0.88) { e.state = 'dive'; e.stateTimer = 24; e.hoverH = 36 + Math.sin(e.anim * 0.06) * 10; }
      else { e.x += dir * (e.speed || 1.2); e.attackCd = 16; }
    } else {
      e.x += dir * (e.speed || 0.8) * 0.6;
    }
  }

  function updateFrostColossusAI(e, minX, maxX) {
    bossClamp(e, minX, maxX);
    if (e.state === 'cutscene') return;
    bossTryEnrage(e, 0.48, 'Frost Colossus shatters its restraint!');
    e.attackCd = Math.max(0, (e.attackCd || 0) - 1);
    if (e.stateTimer > 0) e.stateTimer--;

    const px = player.x + player.w / 2;
    const py = player.y + player.h / 2;
    const ex = e.x + e.w / 2;
    const dist = Math.abs(px - ex);
    const dir = Math.sign(px - ex) || 1;

    if (e.state === 'shardBurst' && e.stateTimer <= 0) {
      e.state = 'idle';
      e.attackCd = 55;
      for (let i = -2; i <= 2; i++) {
        bossFireProjectile(ex, e.y + 30, dir * 5 + i * 1.2, -1 + i * 0.5, Math.floor(e.atk * 0.5), '#88ddff', { w: 10, h: 10, life: 90, ice: true });
      }
      return;
    }
    if (e.state === 'ringPulse' && e.stateTimer <= 0) {
      e.state = 'idle';
      e.attackCd = 70;
      const pd = Math.hypot(px - ex, py - (e.y + e.h / 2));
      if (pd > 70 && pd < 200) damagePlayer(e.atk * 1.1, dir);
      for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2;
        particles.push({ x: ex + Math.cos(ang) * 80, y: e.y + e.h / 2 + Math.sin(ang) * 40, vx: Math.cos(ang) * 2, vy: Math.sin(ang) * 2, life: 20, color: '#aaddff', size: 3 });
      }
      return;
    }
    if (e.state === 'pillarTelegraph') {
      e.pillarX = player.x - 20;
      if (e.stateTimer <= 0) {
        e.state = 'idle';
        e.attackCd = 85;
        spawnCorruptionHazard(e.pillarX, GROUND_Y - 24, 48, 28, Math.floor(e.atk * 0.75), 120, 'ice');
        screenShake = 5;
      }
      return;
    }
    if (e.state === 'fortify') {
      e.fortifying = true;
      if (e.stateTimer <= 0) {
        e.fortifying = false;
        e.state = 'idle';
        e.attackCd = 65;
        const pd = Math.hypot(px - ex, py - (e.y + e.h / 2));
        if (pd < 190) damagePlayer(Math.floor(e.atk * 0.85), dir);
        for (let i = 0; i < 12; i++) {
          const ang = (i / 12) * Math.PI * 2;
          bossFireProjectile(ex, e.y + e.h / 2, Math.cos(ang) * 3.5, Math.sin(ang) * 3.5, Math.floor(e.atk * 0.35), '#aaddff', { w: 8, h: 8, life: 80, ice: true });
        }
      }
      return;
    }
    if (e.state !== 'idle') return;

    if (e.attackCd <= 0 && dist < 400) {
      const r = Math.random();
      if (r < 0.22) { e.state = 'fortify'; e.fortifying = true; e.stateTimer = 55; announce('ARMOR UP — Frost Colossus hardens!'); }
      else if (r < 0.42) { e.state = 'shardBurst'; e.stateTimer = 28; }
      else if (r < 0.64) { e.state = 'ringPulse'; e.stateTimer = 45; }
      else if (r < 0.84) { e.state = 'pillarTelegraph'; e.stateTimer = 50; }
      else { e.x += dir * (e.speed || 0.9); e.attackCd = 30; }
    } else if (dist > 100) {
      e.x += dir * (e.speed || 0.9);
    }
  }

  function updateVoidHermitAI(e, minX, maxX) {
    e.hoverH = 12 + Math.sin(e.anim * 0.05) * 6;
    bossClamp(e, minX, maxX);
    if (e.state === 'cutscene') return;
    bossTryEnrage(e, 0.44, 'Void Hermit tears open a rift!');
    e.orbitAngle = (e.orbitAngle || 0) + 0.04;
    e.attackCd = Math.max(0, (e.attackCd || 0) - 1);
    if (e.stateTimer > 0) e.stateTimer--;

    const px = player.x + player.w / 2;
    const ex = e.x + e.w / 2;
    const dist = Math.abs(px - ex);
    const dir = Math.sign(px - ex) || 1;

    if (e.state === 'gravityWell') {
      if (player.invuln <= 0) {
        const pull = (ex - px) * 0.018;
        player.vx += pull;
      }
      if (e.stateTimer <= 0) { e.state = 'idle'; e.attackCd = 65; }
      return;
    }
    if (e.state === 'orbVolley') {
      if (e.stateTimer > 0 && e.stateTimer % 14 === 0) {
        const ang = e.orbitAngle + e.stateTimer * 0.1;
        bossFireProjectile(ex + Math.cos(ang) * 40, e.y + 40 + Math.sin(ang) * 20, Math.cos(ang) * 4.5, Math.sin(ang) * 4.5, Math.floor(e.atk * 0.45), '#bb66ff', { w: 12, h: 12, life: 100, voidOrb: true });
      }
      if (e.stateTimer <= 0) { e.state = 'idle'; e.attackCd = 60; }
      return;
    }
    if (e.state === 'riftSlash' && e.stateTimer <= 0) {
      e.state = 'idle';
      e.attackCd = 78;
      const riftX = px - 30;
      const rift = { x: riftX, y: GROUND_Y - 120, w: 24, h: 100 };
      if (aabb(player, rift)) damagePlayer(e.atk * 1.2, dir);
      for (let i = 0; i < 12; i++) {
        particles.push({ x: riftX + 12, y: GROUND_Y - 60 + (Math.random() - 0.5) * 80, vx: 0, vy: -2, life: 24, color: '#cc88ff', size: 4, gravity: -0.05 });
      }
      return;
    }
    if (e.state === 'riftWindup') {
      e.riftMark = player.x;
      if (e.stateTimer <= 0) { e.state = 'riftSlash'; e.stateTimer = 8; }
      return;
    }
    if (e.state !== 'idle') return;

    if (e.attackCd <= 0 && dist < 440) {
      const r = Math.random();
      if (r < 0.25) { e.state = 'gravityWell'; e.stateTimer = 55; announce('Gravity well — resist the pull!'); }
      else if (r < 0.5) { e.state = 'orbVolley'; e.stateTimer = 48; }
      else if (r < 0.72) { e.state = 'riftWindup'; e.stateTimer = 38; }
      else { e.x += dir * (e.speed || 1); e.attackCd = 25; }
    } else if (dist > 120) {
      e.x += dir * (e.speed || 1) * 0.5;
    }
  }

  function updateWave100BossAI(e, minX, maxX) {
    if (e.form === 'map') {
      updateWave100MapBossAI(e, minX, maxX);
      return;
    }
    if (e.form === 'zombie') {
      updateWave100ZombieBossAI(e, minX, maxX);
      return;
    }
    updateWave100NormalBossAI(e, minX, maxX);
  }

  function updateWave100NormalBossAI(e, minX, maxX) {
    e.x = Math.max(minX, Math.min(e.x, maxX - e.w));
    e.hazardCd = Math.max(0, (e.hazardCd || 0) - 1);
    if (e.state === 'cutscene') return;

    e.attackCd = Math.max(0, (e.attackCd || 0) - 1);
    if (e.stateTimer > 0) e.stateTimer--;

    const px = player.x + player.w / 2;
    const ex = e.x + e.w / 2;
    const dist = Math.abs(px - ex);
    const dir = Math.sign(px - ex) || 1;

    if (e.state === 'screamWindup' && e.stateTimer <= 0) {
      e.state = 'idle';
      e.attackCd = 60;
      screenShake = 14;
      if (dist < 260) damagePlayer(e.atk * 1.3, dir);
      return;
    }
    if (e.state === 'voidRain') {
      if (e.stateTimer > 0 && e.stateTimer % 12 === 0) {
        for (let i = 0; i < 3; i++) {
          const rx = 60 + Math.random() * (getMapWidth() - 120);
          enemyProjectiles.push({
            x: rx, y: 16, vx: (Math.random() - 0.5) * 2, vy: 5 + Math.random() * 2,
            w: 10, h: 16, dmg: Math.floor(e.atk * 0.55), life: 150,
            color: '#8800cc', voidBolt: true,
          });
        }
      }
      if (e.stateTimer <= 0) { e.state = 'idle'; e.attackCd = 55; }
      return;
    }
    if (e.state === 'burst' && e.stateTimer === 26) {
      for (let i = 0; i < 14; i++) {
        const ang = (i / 14) * Math.PI * 2;
        bossFireProjectile(ex, e.y + e.h / 2, Math.cos(ang) * 4.5, Math.sin(ang) * 4.5, Math.floor(e.atk * 0.45), '#ff0066', { w: 10, h: 10, life: 90, voidBolt: true });
      }
      screenShake = 8;
    }
    if (e.state === 'burst' && e.stateTimer <= 0) { e.state = 'idle'; e.attackCd = 58; return; }
    if (e.state === 'slamWindup' || e.state === 'chargeWindup' || e.state === 'screamWindup') {
      if (e.state === 'screamWindup') screenShake = Math.max(screenShake, 4);
      if (e.stateTimer > 0) return;
    }
    if (e.state === 'voidRain' || e.state === 'burst') return;
    if (e.state === 'slamWindup' && e.stateTimer <= 0) {
      e.state = 'idle';
      e.attackCd = 48;
      const slamBox = { x: e.x - 50, y: e.y + e.h - 48, w: e.w + 100, h: 52 };
      spawnCorruptionHazard(slamBox.x, GROUND_Y - 20, slamBox.w, 22, Math.floor(e.atk * 0.4), 140);
      if (aabb(player, slamBox)) damagePlayer(e.atk * 1.45, dir);
      screenShake = 10;
      return;
    }
    if (e.state === 'chargeWindup' && e.stateTimer <= 0) {
      e.state = 'charge';
      e.stateTimer = 28;
      e.chargeDir = dir;
      return;
    }
    if (e.state === 'charge') {
      e.x += e.chargeDir * e.chargeSpeed;
      e.x = Math.max(minX, Math.min(e.x, maxX - e.w));
      if (aabb(e, player)) damagePlayer(e.atk * 1.15, -e.chargeDir);
      if (e.stateTimer <= 0) { e.state = 'idle'; e.attackCd = 52; }
      return;
    }
    if (e.state !== 'idle' && e.state !== 'burst') return;

    if (e.attackCd <= 0 && dist < 420) {
      const r = Math.random();
      if (r < 0.2) { e.state = 'voidRain'; e.stateTimer = 45; announce('VOID RAIN!'); }
      else if (r < 0.38) { e.state = 'burst'; e.stateTimer = 30; }
      else if (dist < 200 && r < 0.55) { e.state = 'screamWindup'; e.stateTimer = 40; }
      else if (dist > 150 && r < 0.7) { e.state = 'chargeWindup'; e.stateTimer = 24; }
      else if (dist < 180 && r < 0.85) { e.state = 'slamWindup'; e.stateTimer = 30; }
      else { e.x += dir * e.speed; e.attackCd = 20; }
    } else if (dist > 80) {
      e.x += dir * e.speed;
    }
  }

  function updateWave100ZombieBossAI(e, minX, maxX) {
    e.x = Math.max(minX, Math.min(e.x, maxX - e.w));
    if (e.state === 'cutscene') return;
    e.attackCd = Math.max(0, (e.attackCd || 0) - 1);
    if (e.stateTimer > 0) e.stateTimer--;

    const px = player.x + player.w / 2;
    const ex = e.x + e.w / 2;
    const dist = Math.abs(px - ex);
    const dir = Math.sign(px - ex) || 1;

    if (e.state === 'rotLunge' && e.stateTimer <= 0) {
      e.state = 'idle';
      e.attackCd = 45;
      e.x += dir * 120;
      e.x = Math.max(minX, Math.min(e.x, maxX - e.w));
      if (aabb(e, player)) damagePlayer(e.atk * 1.35, dir);
      return;
    }
    if (e.state === 'decayCloud' && e.stateTimer <= 0) {
      e.state = 'idle';
      e.attackCd = 62;
      spawnCorruptionHazard(px - 50, GROUND_Y - 22, 100, 24, Math.floor(e.atk * 0.65), 160, 'shadow');
      if (dist < 120) damagePlayer(e.atk * 0.9, dir);
      return;
    }
    if (e.state === 'boneBurst' && e.stateTimer === 20) {
      for (let i = 0; i < 10; i++) {
        const ang = (i / 10) * Math.PI * 2;
        bossFireProjectile(ex, e.y + e.h / 2, Math.cos(ang) * 5, Math.sin(ang) * 5, Math.floor(e.atk * 0.5), '#55aa66', { w: 10, h: 10, life: 85, shadow: true });
      }
    }
    if (e.state === 'boneBurst' && e.stateTimer <= 0) { e.state = 'idle'; e.attackCd = 50; return; }
    if (['rotLunge', 'decayCloud', 'boneBurst', 'corpseChargeWindup'].includes(e.state) && e.stateTimer > 0) return;
    if (e.state === 'corpseCharge') {
      e.x += e.chargeDir * (e.chargeSpeed + 2);
      e.x = Math.max(minX, Math.min(e.x, maxX - e.w));
      if (aabb(e, player)) damagePlayer(e.atk * 1.25, -e.chargeDir);
      if (e.stateTimer <= 0) { e.state = 'idle'; e.attackCd = 48; }
      return;
    }
    if (e.state === 'corpseChargeWindup' && e.stateTimer <= 0) {
      e.state = 'corpseCharge';
      e.stateTimer = 32;
      e.chargeDir = dir;
      return;
    }
    if (e.state !== 'idle' && e.state !== 'boneBurst') return;

    if (e.attackCd <= 0 && dist < 460) {
      const r = Math.random();
      if (r < 0.28) { e.state = 'rotLunge'; e.stateTimer = 18; announce('UNDEAD LUNGE!'); }
      else if (r < 0.5) { e.state = 'decayCloud'; e.stateTimer = 35; }
      else if (r < 0.72) { e.state = 'boneBurst'; e.stateTimer = 24; }
      else if (r < 0.88) { e.state = 'corpseChargeWindup'; e.stateTimer = 16; }
      else { e.x += dir * (e.speed + 0.5); e.attackCd = 18; }
    } else {
      e.x += dir * e.speed;
    }
  }

  function updateWave100MapBossAI(e, minX, maxX) {
    e.hoverH = 16 + Math.sin(e.anim * 0.07) * 10;
    e.y = GROUND_Y - e.h - e.hoverH;
    e.x = Math.max(minX, Math.min(e.x, maxX - e.w));
    e.mapCd = Math.max(0, (e.mapCd || 0) - 1);
    e.hazardCd = Math.max(0, (e.hazardCd || 0) - 1);
    if (e.state === 'cutscene') return;

    e.attackCd = Math.max(0, (e.attackCd || 0) - 1);
    if (e.stateTimer > 0) e.stateTimer--;

    const px = player.x + player.w / 2;
    const ex = e.x + e.w / 2;
    const dist = Math.abs(px - ex);
    const dir = Math.sign(px - ex) || 1;

    if (e.mapCd <= 0 && animFrame % 45 === 0) {
      const sx = 80 + Math.random() * (getMapWidth() - 160);
      spawnMapSpike(sx, GROUND_Y - 34, 32, 34, Math.floor(e.atk * 0.7), 35);
      e.mapCd = 25;
    }
    if (e.hazardCd <= 0 && animFrame % 90 === 0) {
      spawnMapSpike(player.x - 10, GROUND_Y - 32, 36, 32, Math.floor(e.atk * 0.75), 28);
      e.hazardCd = 70;
    }

    if (e.state === 'mapRipple' && e.stateTimer > 0 && e.stateTimer % 8 === 0) {
      const rx = 60 + ((e.stateTimer * 40) % (getMapWidth() - 120));
      spawnMapSpike(rx, GROUND_Y - 30, 24, 28, Math.floor(e.atk * 0.6), 18);
    }
    if (e.state === 'mapRipple' && e.stateTimer <= 0) { e.state = 'idle'; e.attackCd = 55; return; }
    if (['mapRipple', 'ceilingSpikes', 'corePulse'].includes(e.state) && e.stateTimer > 0) return;

    if (e.state === 'ceilingSpikes' && e.stateTimer <= 0) {
      e.state = 'idle';
      e.attackCd = 60;
      platforms.filter(p => p.type === 'plat').forEach(p => {
        if (Math.abs(p.x + p.w / 2 - px) < 180) {
          spawnMapSpike(p.x + p.w / 2 - 12, p.y - 28, 24, 32, Math.floor(e.atk * 0.8), 20);
        }
      });
      return;
    }

    if (e.state === 'corePulse' && e.stateTimer <= 0) {
      e.state = 'idle';
      e.attackCd = 50;
      if (dist < 200) damagePlayer(e.atk * 1.4, dir);
      spawnMapSpike(ex - 20, e.y + e.h, 40, 30, Math.floor(e.atk * 0.5), 15);
      screenShake = 8;
      return;
    }

    if (e.state !== 'idle') return;

    if (e.attackCd <= 0) {
      const r = Math.random();
      if (r < 0.3) { e.state = 'mapRipple'; e.stateTimer = 55; announce('THE MAP RIPPLES — spikes incoming!'); }
      else if (r < 0.55) { e.state = 'ceilingSpikes'; e.stateTimer = 30; }
      else if (r < 0.78) { e.state = 'corePulse'; e.stateTimer = 35; }
      else {
        e.x += (px - ex) * 0.08;
        e.attackCd = 35;
      }
    }

    if (animFrame % 120 === 0) {
      for (let i = 0; i < 5; i++) {
        const rx = 60 + Math.random() * (getMapWidth() - 120);
        enemyProjectiles.push({
          x: rx, y: 12, vx: (Math.random() - 0.5) * 3, vy: 6,
          w: 10, h: 14, dmg: Math.floor(e.atk * 0.5), life: 140,
          color: '#ff0066', voidBolt: true,
        });
      }
    }
  }

  /* ─── Wave System ─── */
  function getWaveBlock(wave) {
    return Math.floor((wave - 1) / 5);
  }

  function getDisplayWaves(wave) {
    const block = getWaveBlock(wave || 1);
    const start = block * 5 + 1;
    return [start, start + 1, start + 2, start + 3, start + 4];
  }

  function isBossWave(wave) {
    return wave > 0 && wave % 5 === 0;
  }

  function getWaveEnemyCount(wave) {
    const base = 3;
    return base + Math.floor((wave - 1) / 5);
  }

  function pickEnemyType(wave) {
    const unlocked = getUnlockedSpecialTypes(wave);
    if (unlocked.length && Math.random() < 0.35 + unlocked.length * 0.05) {
      return unlocked[Math.floor(Math.random() * unlocked.length)];
    }
    if (wave > 15) return 'elite';
    if (wave > 8) return 'skirmisher';
    return 'grunt';
  }

  function startWave(wave) {
    ensureMapForWave(wave);
    currentWave = wave;
    waveActive = true;
    enemies = [];
    enemyProjectiles = [];
    corruptionHazards = [];
    const cx = player.x + 200;

    maybeWhisperForeshadow(wave);

    if (isFinalBossWave(wave)) {
      mapSpikes = [];
      const boss = createWave100Boss(cx, 1);
      enemies.push(boss);
      waveEnemiesLeft = 1;
      startBossCutscene(boss);
    } else if (isBossWave(wave)) {
      const boss = createBoss(cx, wave);
      enemies.push(boss);
      waveEnemiesLeft = 1;
      startBossCutscene(boss);
    } else {
      const count = getWaveEnemyCount(wave);
      for (let i = 0; i < count; i++) {
        const offset = (i - (count - 1) / 2) * 72;
        enemies.push(createEnemy(cx + offset, GROUND_Y - 66, wave));
      }
      waveEnemiesLeft = count;
      const specials = getUnlockedSpecialTypes(wave);
      if (specials.length) announce(`Wave ${wave} — watch for ${specials.map(id => SPECIAL_ENEMY_TYPES.find(t => t.id === id)?.label).join(', ')}!`);
      else announce(`Wave ${wave} started!`);
    }
    updateWaveProgress();
  }

  function createEnemy(x, y, wave) {
    const block = Math.floor((wave - 1) / 5);
    const biome = getBiome(wave);
    const hp = 18 + wave * 5 + block * 10 + biome * 4;
    const atk = 4 + Math.floor(wave * 0.65) + block * 2;
    const speed = 0.75 + wave * 0.055 + block * 0.1;
    const type = pickEnemyType(wave);

    const base = {
      x, y, w: 54, h: 66, hp, maxHp: hp, atk, anim: 0, biome, vy: 0, onGround: true, jumpCd: 0, aiTimer: 0,
      personLook: randomDummyLook(), corrupted: true,
    };

    if (type === 'blocker') {
      return { ...base, type: 'blocker', speed: 0.45 + block * 0.03, def: 8 + block * 2, blocking: true };
    }
    if (type === 'bow') {
      return { ...base, type: 'bow', speed: 0.85 + block * 0.04, def: 1, shootCd: 40 + Math.random() * 30, range: 300 };
    }
    if (type === 'bomber') {
      return { ...base, type: 'bomber', speed: 1.1 + wave * 0.02, def: 0, hp: Math.floor(hp * 0.7), maxHp: Math.floor(hp * 0.7), explodeRange: 60 };
    }
    if (type === 'duelist') {
      return { ...base, type: 'duelist', speed: 1.2 + block * 0.06, def: 2, atk: atk + 3 };
    }
    return { ...base, type, speed };
  }

  function createBoss(x, wave) {
    const tier = Math.floor(wave / 5);
    const bossId = getBossIdForWave(wave);
    const reg = BOSS_REGISTRY[bossId];
    const sz = getBossSize(bossId);
    const stats = applyBossGimmickStats(bossId, tier, wave);
    return {
      x, y: GROUND_Y - sz.h, w: sz.w, h: sz.h,
      hp: stats.hp, maxHp: stats.hp, atk: stats.atk, speed: stats.speed, def: stats.def,
      type: 'boss', anim: 0, boss: true, corrupted: true,
      bossId,
      gimmick: reg.gimmick,
      name: reg.name,
      state: 'cutscene', stateTimer: 0, attackCd: 0, phase: 1,
      chargeDir: 1, chargeSpeed: stats.chargeSpeed,
      orbitAngle: 0,
      vy: 0, vx: 0, onGround: true, jumpCd: 0, airborne: false,
    };
  }

  function onWaveComplete() {
    if (!waveActive) return;
    waveActive = false;
    pendingWaveComplete = false;
    try {
      const goldGain = 15 + currentWave * 3;
      player.gold += goldGain;
      runStats.wavesCleared = currentWave;
      runStats.goldEarned += goldGain;
      updateGoldDisplay();
      if (currentWave === FINAL_BOSS_WAVE) {
        announce(`Wave ${FINAL_BOSS_WAVE} complete! The Unnameable falls… for now. +${goldGain} gold`);
      } else {
        announce(`Wave ${currentWave} complete! +${goldGain} gold`);
      }
      showCardSelect();
    } catch (err) {
      console.error('onWaveComplete failed:', err);
      gameState = STATE.MAIN;
    }
  }

  function advanceAfterReward() {
    const nextWave = currentWave + 1;
    document.getElementById('card-select')?.classList.add('hidden');
    if (isBossWave(nextWave)) {
      showShop(nextWave);
    } else {
      gameState = STATE.MAIN;
      startWave(nextWave);
    }
  }

  function showShop(bossWave) {
    pendingBossWave = bossWave;
    gameState = STATE.SHOP;
    shopItems = shuffle([...SHOP_POOL]).slice(0, 3);
    const row = document.getElementById('shop-row');
    if (!row) return;
    row.innerHTML = '';
    document.getElementById('shop-gold')?.textContent = player.gold;
    document.getElementById('shop-boss-label')?.textContent = `Boss Wave ${bossWave}`;
    shopItems.forEach((item, i) => {
      const el = document.createElement('div');
      el.className = 'shop-item';
      el.innerHTML = `<div class="cat">Shop</div><div class="name">${item.name}</div><div class="desc">${item.desc}</div><div class="cost">${item.cost} gold</div>`;
      el.addEventListener('click', () => buyShopItem(i, el));
      row.appendChild(el);
    });
    document.getElementById('shop-select')?.classList.remove('hidden');
    announce(`Shop open before the boss! You have ${player.gold} gold.`);
  }

  function buyShopItem(index, el) {
    const item = shopItems[index];
    if (!item || el.classList.contains('sold')) return;
    if (player.gold < item.cost) {
      announce('Not enough gold!');
      return;
    }
    player.gold -= item.cost;
    item.effect(player);
    updateHpBar();
    updateGoldDisplay();
    document.getElementById('shop-gold').textContent = player.gold;
    el.classList.add('sold');
    el.querySelector('.cost').textContent = 'SOLD';
    announce(`Purchased ${item.name}`);
  }

  function leaveShop() {
    document.getElementById('shop-select').classList.add('hidden');
    gameState = STATE.MAIN;
    startWave(pendingBossWave);
  }

  function updateGoldDisplay() {
    const el = document.getElementById('gold-display');
    if (el) el.textContent = player.gold;
  }

  /* ─── Cards ─── */
  function getPoolForCategory(cat) {
    if (cat !== 'Race Upgrade') return CARD_POOL[cat] || [];
    if (!player.race) return [];
    return (CARD_POOL[cat] || []).filter(c => c.race === player.race);
  }

  function isCombatGameplay() {
    return gameState === STATE.MAIN || gameState === STATE.TUTORIAL;
  }

  function countLivingEnemies() {
    return enemies.filter(e => e.hp > 0 && !e._deathHandled && !(e.type === 'dummy' && e.broken)).length;
  }

  function purgeDeadEnemies() {
    enemies = enemies.filter(e => (e.hp > 0 && !e._deathHandled) || (e.type === 'dummy' && e.broken));
  }

  function getCardRarity(card) {
    return RARITIES[card.rarity || 'common'] || RARITIES.common;
  }

  function createGameCardElement(card, onClick) {
    const rarity = card.rarity || 'common';
    const r = getCardRarity(card);
    const icon = CARD_ICONS[card.category] || '★';
    const el = document.createElement('button');
    el.type = 'button';
    el.className = `game-card rarity-${rarity}`;
    el.style.setProperty('--rarity-color', r.color);
    el.style.setProperty('--rarity-glow', r.glow);
    el.innerHTML = `
      <div class="card-glow"></div>
      <div class="card-frame">
        <div class="card-corner card-corner-tl"></div>
        <div class="card-corner card-corner-tr"></div>
        <div class="card-corner card-corner-bl"></div>
        <div class="card-corner card-corner-br"></div>
        <div class="card-rarity-strip" style="background:${r.bg}">${r.label.toUpperCase()}</div>
        <div class="card-art" style="color:${r.color}">${icon}</div>
        <div class="card-title">${card.name}</div>
        <div class="card-type">${card.category}</div>
        <div class="card-desc">${card.desc}</div>
      </div>
    `;
    el.addEventListener('click', onClick);
    return el;
  }

  function pickRandomCards(n = 3) {
    const available = CARD_CATEGORIES.filter(cat => getPoolForCategory(cat).length > 0);
    const picked = [];
    const cats = shuffle([...available]);
    for (const cat of cats) {
      if (picked.length >= n) break;
      picked.push(cat);
    }
    while (picked.length < n) {
      const fallback = available.find(c => c !== 'Race Upgrade') || available[0];
      if (!fallback) break;
      picked.push(fallback);
    }
    return picked.slice(0, n).map(cat => {
      const pool = getPoolForCategory(cat);
      const card = pickCardFromPool(pool);
      return { category: cat, ...card };
    });
  }

  function pickCardFromPool(pool) {
    if (!pool || pool.length === 0) {
      return { name: 'Minor Potion', desc: 'Restore a little strength.', rarity: 'common', effect: p => { p.hp = Math.min(p.maxHp, p.hp + 8); } };
    }
    const weights = { common: 50, uncommon: 28, rare: 14, epic: 6, legendary: 2 };
    const total = pool.reduce((s, c) => s + (weights[c.rarity || 'common'] || 50), 0);
    let roll = Math.random() * total;
    for (const card of pool) {
      roll -= weights[card.rarity || 'common'] || 50;
      if (roll <= 0) return card;
    }
    return pool[pool.length - 1];
  }

  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function applyCard(card) {
    if (card.race && card.race !== player.race) {
      announce('That upgrade belongs to another race!');
      return;
    }
    if (card.swordUpgrade) {
      applySwordUpgrade(card);
    } else if (card.effect) {
      card.effect(player);
    } else if (card.item) {
      addToHotbarOrInventory(card.item);
    } else if (card.slot) {
      const piece = { name: card.name2, def: card.def, type: 'armor', slot: card.slot };
      const current = player.armor[card.slot];
      if (!current || card.def > current.def) {
        player.armor[card.slot] = { name: card.name2, def: card.def };
        if (current) player.inventory.push({ ...current, type: 'armor', slot: card.slot });
      } else {
        player.inventory.push(piece);
      }
      recalcDefense();
      autoEquipBestArmor();
    }
    announce(`Acquired: ${card.name}`);
    updateHudWeapon();
    advanceAfterReward();
  }

  function showCardSelect() {
    gameState = STATE.CARD_PICK;
    const row = document.getElementById('card-row');
    if (!row) return;
    row.innerHTML = '';
    try {
      const cards = pickRandomCards(3).filter(c => c && c.name);
      if (!cards.length) {
        applyCard(pickCardFromPool([]));
        return;
      }
      cards.forEach(card => {
        row.appendChild(createGameCardElement(card, () => applyCard(card)));
      });
      document.getElementById('card-select')?.classList.remove('hidden');
    } catch (err) {
      console.error('showCardSelect failed:', err);
      gameState = STATE.MAIN;
      startWave(currentWave + 1);
    }
  }

  /* ─── Race Selection ─── */
  function applyRaceBonuses(race) {
    const r = RACES[race];
    if (!r) return;
    player.race = race;
    if (r.doubleJump) { player.doubleJump = true; player.maxJumps = 2; }
    if (r.regenRate) player.regenRate = r.regenRate;
    if (r.darkMagicMult) player.magicMult = r.darkMagicMult;
    if (r.darkMagicBonus) player.magic += r.darkMagicBonus;
    if (r.moveSpeedBonus) player.moveSpeed += r.moveSpeedBonus;
    if (r.dashPowerBonus) player.dashPower += r.dashPowerBonus;
    recalcDefense();
  }

  function applyRace(race) {
    resetPlayerForRun(false);
    applyRaceBonuses(race);
    document.getElementById('race-select').classList.add('hidden');
    buildMainMap(0);
    player.gold = 50;
    player.weapon = { type: 'weapon', name: 'Rusty Blade', atk: 0, magic: 0, tier: 0 };
    resetRunStats();
    runStats.goldEarned = 50;
    updateGoldDisplay();
    updateHudWeapon();
    document.getElementById('gold-display-wrap')?.classList.remove('hidden');
    gameState = STATE.MAIN;
    document.getElementById('wave-progress').classList.remove('hidden');
    startWave(1);
  }

  document.querySelectorAll('.race-card').forEach(el => {
    el.addEventListener('click', () => applyRace(el.dataset.race));
  });

  document.getElementById('shop-continue')?.addEventListener('click', leaveShop);
  document.getElementById('death-retry')?.addEventListener('click', restartRun);
  document.getElementById('death-menu')?.addEventListener('click', returnToRaceSelect);

  function resetRunStats() {
    runStats = { enemiesKilled: 0, bossesKilled: 0, wavesCleared: 0, goldEarned: 0 };
    corruptionHazards = [];
    screenShake = 0;
    whisperedWaves = new Set();
  }

  function resetPlayerForRun(keepRace = false) {
    const race = keepRace ? player.race : null;
    player.hp = 100;
    player.maxHp = 100;
    player.atk = 8;
    player.magic = 10;
    player.defense = 2;
    player.moveSpeed = 2.2;
    player.dashPower = BASE_DASH_POWER;
    player.magicMult = 1;
    player.regenRate = 0;
    player.doubleJump = false;
    player.maxJumps = 1;
    player.race = race;
    player.hotbar = [null, null, null];
    player.inventory = [];
    player.armor = { head: null, body: null, legs: null };
    player.weapon = { type: 'weapon', name: 'Rusty Blade', atk: 0, magic: 0, tier: 0 };
    player.gold = 0;
    player.spellCooldowns = {};
    player.crouching = false;
    player.h = PLAYER_H;
    if (!player.appearance) player.appearance = { ...DEFAULT_APPEARANCE };
    if (race) applyRaceBonuses(race);
    else recalcDefense();
  }

  function handlePlayerDeath() {
    if (gameState === STATE.GAME_OVER) return;

    if (gameState === STATE.TUTORIAL) {
      player.hp = player.maxHp;
      player.vx = 0;
      player.vy = 0;
      if (tutorialRoom === TUTORIAL_BOSS_ROOM) {
        respawnTutorialBoss();
        return;
      }
      player.x = tutorialRoom * ROOM_W + 120;
      player.y = playerStandY();
      player.crouching = false;
      player.h = PLAYER_H;
      updateHpBar();
      announce('You fell! Try again.');
      return;
    }

    gameState = STATE.GAME_OVER;
    waveActive = false;
    menuOpen = false;
    document.getElementById('menu-panel')?.classList.add('hidden');
    document.getElementById('card-select')?.classList.add('hidden');
    document.getElementById('shop-select')?.classList.add('hidden');
    showDeathScreen();
  }

  function showDeathScreen() {
    ensureWeapon();
    const bonus = getWeaponBonus();
    const panel = document.getElementById('death-screen');
    if (!panel) return;
    const setText = (id, text) => {
      const el = document.getElementById(id);
      if (el) el.textContent = text;
    };
    setText('death-enemies', runStats.enemiesKilled);
    setText('death-bosses', runStats.bossesKilled);
    setText('death-wave', currentWave || 1);
    setText('death-gold', player.gold);
    setText('death-race', player.race ? player.race.charAt(0).toUpperCase() + player.race.slice(1) : 'None');
    setText('death-weapon', player.weapon?.name || 'None');
    setText('death-attack', getTotalAttack());
    setText('death-defense', player.defense);
    setText('death-magic', Math.floor((player.magic + bonus.magic) * player.magicMult));
    setText('death-biome', MAP_BIOMES[mapBiome]?.name || '—');
    panel.classList.remove('hidden');
    announce(`You died on wave ${currentWave || 1}. Enemies slain: ${runStats.enemiesKilled}.`);
  }

  function restartRun() {
    document.getElementById('death-screen')?.classList.add('hidden');
    resetPlayerForRun(true);
    player.gold = 50;
    player.vx = 0;
    player.vy = 0;
    resetRunStats();
    runStats.goldEarned = 50;
    buildMainMap(0);
    currentWave = 0;
    updateGoldDisplay();
    updateHudWeapon();
    updateHpBar();
    gameState = STATE.MAIN;
    startWave(1);
    announce('New run started!');
  }

  function returnToRaceSelect() {
    document.getElementById('death-screen')?.classList.add('hidden');
    document.getElementById('wave-progress')?.classList.add('hidden');
    document.getElementById('gold-display-wrap')?.classList.add('hidden');
    document.getElementById('hud-weapon')?.classList.add('hidden');
    resetPlayerForRun(false);
    resetRunStats();
    currentWave = 0;
    waveActive = false;
    enemies = [];
    gameState = STATE.TUTORIAL;
    buildTutorialMap();
    tutorialKeys = {};
    document.getElementById('race-select')?.classList.add('hidden');
    document.getElementById('character-create')?.classList.add('hidden');
    document.getElementById('tutorial-objective')?.classList.remove('hidden');
    updateHpBar();
    announce('Tutorial — sharpen your skills.');
  }

  /* ─── Physics & Collision ─── */
  function aabb(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function resolveSolidCollision(movable, solid) {
    if (!aabb(movable, solid)) return false;
    const overlapLeft = (movable.x + movable.w) - solid.x;
    const overlapRight = (solid.x + solid.w) - movable.x;
    const overlapTop = (movable.y + movable.h) - solid.y;
    const overlapBottom = (solid.y + solid.h) - movable.y;
    const minOverlap = Math.min(overlapLeft, overlapRight, overlapTop, overlapBottom);
    if (minOverlap === overlapLeft) movable.x = solid.x - movable.w;
    else if (minOverlap === overlapRight) movable.x = solid.x + solid.w;
    else if (minOverlap === overlapTop) {
      movable.y = solid.y - movable.h;
      if (movable === player) {
        movable.vy = 0;
        movable.onGround = true;
        movable.jumps = 0;
      }
    } else {
      movable.y = solid.y + solid.h;
      if (movable === player) movable.vy = 0;
    }
    return true;
  }

  function resolvePlayerPlatform() {
    player.onGround = false;
    player.vy += GRAVITY;
    player.x += player.vx;
    player.y += player.vy;

    for (const p of platforms) {
      if (!aabb(player, p)) continue;
      if (player.vy > 0 && player.y + player.h - player.vy <= p.y + 4) {
        player.y = p.y - player.h;
        player.vy = 0;
        player.onGround = true;
        player.jumps = 0;
      } else if (player.vy < 0 && player.y - player.vy >= p.y + p.h - 4) {
        player.y = p.y + p.h;
        player.vy = 0;
      } else if (player.vx > 0) {
        player.x = p.x - player.w;
      } else if (player.vx < 0) {
        player.x = p.x + p.w;
      }
    }

    for (const d of doors) {
      if ((d.fade || 0) >= 0.88) continue;
      const gateBox = { x: d.x, y: d.y, w: d.w, h: d.h };
      if (resolveSolidCollision(player, gateBox) && player.dashing) {
        player.dashing = false;
        player.dashTimer = 0;
      }
    }

    if (!player.onGround && player.crouching) expandPlayerFromCrouch();

    if (player.y > H + 100) { player.y = playerStandY(); player.vy = 0; }
  }

  function getWeaponScore(w) {
    if (!w) return 0;
    return (w.atk || 0) * 3 + (w.magic || 0) * 2 + (w.tier || 0) * 15;
  }

  function ensureWeapon() {
    if (!player.weapon) {
      player.weapon = { type: 'weapon', name: 'Rusty Blade', atk: 0, magic: 0, tier: 0 };
    }
  }

  function getWeaponBonus() {
    const w = player.weapon;
    let atk = w?.atk || 0;
    let magic = w?.magic || 0;
    if (player.race === 'human') {
      const h = RACES.human;
      atk = Math.floor(atk * h.weaponMult) + h.weaponFlat;
    }
    return { atk, magic };
  }

  function getTotalAttack() {
    const bonus = getWeaponBonus();
    return player.atk + bonus.atk;
  }

  function applySwordUpgrade(card) {
    ensureWeapon();
    const up = card.swordUpgrade;
    const w = player.weapon;

    if (up.tier !== undefined) {
      if ((w.tier || 0) >= up.tier && (w.atk || 0) >= (up.atk || 0)) {
        w.atk = (w.atk || 0) + Math.max(1, Math.floor((up.atk || 0) / 3));
        announce(`${w.name} reinforced (+${Math.max(1, Math.floor((up.atk || 0) / 3))} ATK)`);
        return;
      }
      const old = { ...w, type: 'weapon' };
      w.name = up.name || card.name;
      w.atk = up.atk ?? w.atk;
      w.magic = (w.magic || 0) + (up.magic || 0);
      w.tier = up.tier;
      if (getWeaponScore(old) > 0) player.inventory.push(old);
      autoEquipBestWeapon();
      announce(`Sword upgraded to ${w.name}!`);
      return;
    }

    if (up.name) w.name = up.name;
    w.atk = (w.atk || 0) + (up.atk || 0);
    w.magic = (w.magic || 0) + (up.magic || 0);
    autoEquipBestWeapon();
    announce(`Sword sharpened! ${w.name} — ${w.atk} ATK`);
  }

  function equipWeapon(weapon) {
    if (!weapon) return;
    ensureWeapon();
    const newW = {
      type: 'weapon',
      name: weapon.name,
      atk: weapon.atk || 0,
      magic: weapon.magic || 0,
      tier: weapon.tier || 0,
    };
    if (getWeaponScore(newW) > getWeaponScore(player.weapon)) {
      if (player.weapon && getWeaponScore(player.weapon) > 0) {
        player.inventory.push({ ...player.weapon, type: 'weapon' });
      }
      player.weapon = newW;
      announce(`Equipped ${newW.name}`);
    } else {
      player.inventory.push(newW);
    }
    autoEquipBestWeapon();
  }

  function autoEquipBestWeapon(silent = false) {
    ensureWeapon();
    let best = player.weapon;
    let bestIdx = -1;
    let bestScore = getWeaponScore(best);

    player.inventory.forEach((item, i) => {
      if (item.type !== 'weapon') return;
      const score = getWeaponScore(item);
      if (score > bestScore) {
        best = item;
        bestIdx = i;
        bestScore = score;
      }
    });

    if (bestIdx < 0) return;

    player.inventory.splice(bestIdx, 1);
    if (player.weapon && getWeaponScore(player.weapon) > 0) {
      player.inventory.push({ ...player.weapon, type: 'weapon' });
    }
    player.weapon = { ...best };
    if (!silent) announce(`Auto-equipped ${player.weapon.name}`);
  }

  function addToHotbarOrInventory(item) {
    if (item.type === 'weapon') {
      equipWeapon(item);
      return;
    }
    const slot = player.hotbar.findIndex(h => !h);
    if (slot >= 0) player.hotbar[slot] = item;
    else player.inventory.push(item);
  }

  function autoEquipBestArmor() {
    const slots = ['head', 'body', 'legs'];
    let changed = false;
    slots.forEach(slot => {
      let bestIdx = -1;
      let bestDef = player.armor[slot]?.def || 0;
      player.inventory.forEach((item, i) => {
        if (item.type !== 'armor' || item.slot !== slot) return;
        if ((item.def || 0) > bestDef) {
          bestDef = item.def;
          bestIdx = i;
        }
      });
      if (bestIdx >= 0) {
        const piece = player.inventory.splice(bestIdx, 1)[0];
        if (player.armor[slot]) player.inventory.push({ ...player.armor[slot], type: 'armor', slot });
        player.armor[slot] = { name: piece.name, def: piece.def };
        changed = true;
      }
    });
    if (changed) recalcDefense();
  }

  function formatItemLabel(item) {
    if (!item) return '';
    if (item.type === 'weapon') return `${item.name}<br><small>+${item.atk || 0} ATK</small>`;
    if (item.type === 'spell') {
      const mt = MAGIC_TYPES[item.magicType]?.label || 'Spell';
      const cd = MAGIC_TYPES[item.magicType]?.cooldown;
      const cdText = cd ? ` · ${(cd / 60).toFixed(1)}s CD` : '';
      return `${item.name}<br><small>${mt} · ${item.dmg} dmg${cdText}</small>`;
    }
    if (item.type === 'armor') return `${item.name}<br><small>+${item.def} DEF</small>`;
    return `${item.name}<br><small>${item.type || 'item'}</small>`;
  }

  function getSpellDamage(spell) {
    let dmg = Math.floor((player.magic + getWeaponBonus().magic) * player.magicMult + (spell.dmg || 10));
    const mt = spell.magicType || 'arc';
    if (player.race === 'ghoul' && (mt === 'dark' || mt === 'arc')) dmg = Math.floor(dmg * 1.15);
    return dmg;
  }

  function applyMagicEffect(enemy, magicType, spellDmg) {
    const m = MAGIC_TYPES[magicType];
    if (!m || !enemy) return;
    if (m.effect === 'burn') { enemy.burn = m.dot; enemy.burnTicks = m.ticks; }
    if (m.effect === 'slow') { enemy.slow = m.slowFrames; }
    if (m.effect === 'poison') { enemy.poison = (enemy.poison || 0) + m.dot; enemy.poisonTicks = (enemy.poisonTicks || 0) + m.ticks; }
    if (m.effect === 'lifesteal') player.hp = Math.min(player.maxHp, player.hp + Math.floor(spellDmg * m.steal));
    if (m.effect === 'heal') player.hp = Math.min(player.maxHp, player.hp + m.heal);
    if (m.effect === 'heal' || m.effect === 'lifesteal') updateHpBar();
  }

  function recalcDefense() {
    let d = 2;
    Object.values(player.armor).forEach(a => { if (a) d += a.def; });
    if (player.race === 'cyborg') d += RACES.cyborg.defenseBonus;
    player.defense = d;
  }

  /* ─── Player Update ─── */
  function updatePlayer(dt) {
    if (gameState === STATE.CARD_PICK || gameState === STATE.CHARACTER_CREATE || gameState === STATE.RACE_SELECT || gameState === STATE.SHOP || gameState === STATE.GAME_OVER || menuOpen) return;

    let speed = player.moveSpeed;
    if (player.speedBoost > 0) { speed *= 1.4; player.speedBoost--; }
    if (player.blocking) speed *= player.blockSlow;
    if (player.crouching) speed *= 0.48;
    if (player.dashing) speed = player.dashPower * DASH_SPEED_MULT;

    setPlayerCrouching(actionHeld('crouch') && player.onGround && !player.dashing && !player.heavyCharging);

    player.vx = 0;
    if (!player.dashing) {
      if (actionHeld('left')) { player.vx = -speed; player.facing = -1; }
      if (actionHeld('right')) { player.vx = speed; player.facing = 1; }
    }

    if (player.dashCooldown > 0) player.dashCooldown--;
    if (player.dashTimer > 0) {
      player.dashTimer--;
      player.vx = player.facing * player.dashPower * DASH_SPEED_MULT;
      if (player.dashTimer <= 0) player.dashing = false;
    }

    if (actionPressed('dash') && player.dashCooldown <= 0 && !player.blocking && !player.crouching) {
      player.dashing = true;
      player.dashTimer = DASH_TIMER_FRAMES;
      player.dashCooldown = player.race === 'bunny' ? RACES.bunny.dashCooldown : 45;
      player.invuln = 10;
      spawnDashParticles();
      if (gameState === STATE.TUTORIAL && tutorialRoom === TUTORIAL_ROOM.DASH) tutorialFlags.dashed = true;
    }

    if (actionPressed('jump') && player.jumps < player.maxJumps) {
      let canJump = true;
      if (player.crouching) {
        if (!canStandUp()) canJump = false;
        else expandPlayerFromCrouch();
      }
      if (canJump) {
        player.vy = -JUMP_FORCE;
        player.jumps++;
        player.onGround = false;
        if (gameState === STATE.TUTORIAL && tutorialRoom === TUTORIAL_ROOM.JUMP) tutorialFlags.jumped = true;
      }
    }

    player.blocking = actionHeld('block');
    if (player.blocking && gameState === STATE.TUTORIAL && tutorialRoom === TUTORIAL_ROOM.BLOCK) tutorialFlags.blocked = true;

    if (player.heavyCooldown > 0) player.heavyCooldown--;

    if (actionHeld('heavy') && player.heavyCooldown <= 0 && !player.blocking && !player.crouching) {
      player.heavyCharging = true;
      chargeTime = Math.min(chargeTime + 1, HEAVY_MAX_CHARGE);
      player.anim = 'charge';
    } else if (player.heavyCharging) {
      if (chargeTime >= HEAVY_MIN_CHARGE) {
        doHeavyAttack(chargeTime);
        player.heavyCooldown = HEAVY_COOLDOWN;
        if (gameState === STATE.TUTORIAL && tutorialRoom === TUTORIAL_ROOM.HEAVY) tutorialFlags.heavy = true;
      } else if (chargeTime > 0) {
        announce('Heavy not charged — hold R longer, then release!');
      }
      chargeTime = 0;
      player.heavyCharging = false;
    } else if (chargeTime > 0) {
      chargeTime = 0;
    }

    if ((actionPressed('attack') || mouse.down) && player.attackTimer <= 0 && !player.heavyCharging && !player.blocking) {
      doLightAttack();
    }

    if (actionPressed('useItem') && player.attackTimer <= 0 && !player.heavyCharging && !player.blocking) {
      useHotbarItem();
    }

    if (player.attackTimer > 0) player.attackTimer--;
    if (player.spellRelease && player.attackTimer === player.spellRelease.releaseAt) {
      releasePendingSpell();
    }
    if (player.invuln > 0) player.invuln--;

    player.chargeProgress = player.heavyCharging ? chargeTime / HEAVY_MAX_CHARGE : 0;

    if (player.attackTimer > 0 && (player.anim === 'attack' || player.anim === 'heavy' || player.anim === 'cast')) {
      /* keep combat pose until swing finishes */
    } else if (player.hurtTimer > 0) {
      player.anim = 'hurt';
      player.hurtTimer--;
    } else if (player.heavyCharging) {
      player.anim = 'charge';
    } else if (player.dashing) {
      player.anim = 'dash';
    } else if (player.blocking && player.onGround) {
      player.anim = 'block';
    } else if (player.crouching && player.onGround) {
      player.anim = 'crouch';
    } else if (Math.abs(player.vx) > 0.1 && player.onGround) {
      player.anim = 'run';
    } else {
      player.anim = player.onGround ? 'idle' : 'jump';
    }

    player.animTimer++;

    if (player.regenRate > 0 && player.hp < player.maxHp && animFrame % 60 === 0) {
      player.hp = Math.min(player.maxHp, player.hp + player.regenRate);
      updateHpBar();
    }

    Object.keys(player.spellCooldowns).forEach(k => {
      if (player.spellCooldowns[k] > 0) player.spellCooldowns[k]--;
    });

    resolvePlayerPlatform();
    updateTutorial();
    updateCamera();
  }

  function getNearestEnemy(maxRange = 720) {
    const px = player.x + player.w / 2;
    const py = player.y + player.h / 2;
    let nearest = null;
    let minDist = maxRange;
    enemies.forEach(e => {
      if (e.hp <= 0 || e._deathHandled || e.broken) return;
      if (e.type === 'dummy' && e.broken) return;
      const ex = e.x + e.w / 2;
      const ey = e.y + e.h / 2;
      const dist = Math.hypot(ex - px, ey - py);
      if (dist < minDist) {
        minDist = dist;
        nearest = e;
      }
    });
    return nearest;
  }

  function aimAtNearestEnemy(maxRange = 720) {
    const target = getNearestEnemy(maxRange);
    if (!target) return { fx: player.facing, fy: 0 };
    const px = player.x + player.w / 2;
    const py = player.y + player.h / 2;
    const tx = target.x + target.w / 2;
    const ty = target.y + target.h / 2;
    player.facing = tx >= px ? 1 : -1;
    const dx = tx - px;
    const dy = ty - py;
    const len = Math.hypot(dx, dy) || 1;
    return { fx: dx / len, fy: dy / len };
  }

  function meleeHitbox(w, h, yOff) {
    if (yOff === undefined) yOff = player.crouching ? Math.max(8, player.h - 34) : 8;
    const f = player.facing;
    return {
      x: f > 0 ? player.x + player.w : player.x - w,
      y: player.y + yOff,
      w, h: player.crouching ? Math.min(h, player.h - 8) : h,
    };
  }

  function useHotbarItem() {
    const item = player.hotbar[player.activeHotbar];
    if (!item) {
      announce('No spell in hotbar — pick a Spell card');
      return;
    }
    if (item.type === 'spell') castSpell(item);
    else announce('Hotbar is for spells only — sword is always equipped');
  }

  function castSpell(spell) {
    const mt = spell.magicType || 'arc';
    const mdef = MAGIC_TYPES[mt] || MAGIC_TYPES.arc;
    const cd = mdef.cooldown || 40;
    if ((player.spellCooldowns[mt] || 0) > 0) {
      const secs = (player.spellCooldowns[mt] / 60).toFixed(1);
      announce(`${mdef.label} on cooldown (${secs}s)`);
      return;
    }
    player.spellCooldowns[mt] = cd;

    const isGhoulShadow = player.race === 'ghoul' && mt === 'dark';
    const speed = mt === 'ice' ? 4.8 : mt === 'dark' ? 6 : 5.5;
    let fx;
    let fy;
    let homing = false;
    if (isGhoulShadow) {
      const aim = aimAtNearestEnemy();
      fx = aim.fx;
      fy = aim.fy;
      homing = true;
    } else {
      fx = player.facing;
      fy = -0.14;
      const len = Math.hypot(fx, fy) || 1;
      fx /= len;
      fy /= len;
    }

    player.attackTimer = 20;
    player.attackMax = 20;
    player.anim = 'cast';
    player.castMagicType = mt;
    player.spellRelease = {
      spell,
      fx,
      fy,
      homing,
      speed,
      dmg: getSpellDamage(spell),
      color: mdef.color,
      core: mdef.core,
      pierce: mdef.effect === 'pierce',
      releaseAt: 13,
    };
    spawnCastFX(player.x + player.w / 2 + fx * 10, player.y + 26, mt);
  }

  function releasePendingSpell() {
    const sr = player.spellRelease;
    if (!sr) return;
    projectiles.push({
      x: player.x + player.w / 2 + sr.fx * 8,
      y: player.y + 24 + sr.fy * 8,
      vx: sr.fx * sr.speed,
      vy: sr.fy * sr.speed,
      w: 16,
      h: 16,
      dmg: sr.dmg,
      life: 90,
      color: sr.color,
      core: sr.core,
      magicType: sr.spell.magicType || 'arc',
      pierce: sr.pierce,
      homing: sr.homing,
      homingStrength: sr.homing ? 0.16 : 0,
      seed: Math.random() * 100,
    });
    spawnCastFX(player.x + player.w / 2 + sr.fx * 18, player.y + 22 + sr.fy * 10, sr.spell.magicType || 'arc', true);
    player.spellRelease = null;
  }

  function spawnCastFX(x, y, magicType, impact = false) {
    const mdef = MAGIC_TYPES[magicType] || MAGIC_TYPES.arc;
    particles.push({
      x, y, vx: 0, vy: 0,
      life: impact ? 10 : 14,
      maxLife: impact ? 10 : 14,
      magicType,
      color: mdef.color,
      castBurst: true,
    });
    const n = impact ? 6 : 4;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.4;
      particles.push({
        x, y,
        vx: Math.cos(a) * (impact ? 2.5 : 1.2),
        vy: Math.sin(a) * (impact ? 2.5 : 1.2),
        life: 10 + Math.floor(Math.random() * 6),
        color: mdef.core || mdef.color,
        size: impact ? 3 : 2,
      });
    }
  }

  function updateProjectiles() {
    if (!isCombatGameplay()) return;
    projectiles.forEach(p => {
      if (p.homing) {
        const target = getNearestEnemy(680);
        if (target && !target.broken && !target._deathHandled) {
          const px = p.x + p.w / 2;
          const py = p.y + p.h / 2;
          const tx = target.x + target.w / 2;
          const ty = target.y + target.h / 2;
          const dx = tx - px;
          const dy = ty - py;
          const len = Math.hypot(dx, dy) || 1;
          const speed = Math.hypot(p.vx, p.vy) || 5.5;
          const str = p.homingStrength || 0.14;
          p.vx += (dx / len * speed - p.vx) * str;
          p.vy += (dy / len * speed - p.vy) * str;
        }
      }
      p.x += p.vx;
      p.y += p.vy;
      p.life--;
      enemies.forEach(e => {
        if (e._deathHandled || e.hp <= 0) return;
        if (e.broken) return;
        if (!aabb(p, e)) return;
        if (e.type === 'dummy') {
          breakTrainingDummy(e);
          if (!p.pierce) p.life = 0;
          return;
        }
        let dmg = Math.max(1, p.dmg - (e.def || 0));
        if (e.fortifying) dmg = Math.max(1, Math.floor(dmg * 0.15));
        e.hp -= dmg;
        e.flash = 10;
        applyMagicEffect(e, p.magicType, p.dmg);
        spawnHitParticles(e.x + e.w / 2, e.y + e.h / 2, p.color);
        if (!p.pierce) p.life = 0;
        if (e.hp <= 0) onEnemyKilled(e);
      });
    });
    projectiles = projectiles.filter(p => p.life > 0);
    purgeDeadEnemies();
  }

  function drawProjectiles() {
    projectiles.forEach(p => {
      C.drawSpellProjectile(ctx, p, animFrame);
    });
  }

  function doLightAttack() {
    aimAtNearestEnemy();
    player.attacking = true;
    player.attackTimer = 14;
    player.attackMax = 14;
    player.anim = 'attack';
    const hitbox = meleeHitbox(40, 40);
    const bonus = getWeaponBonus();
    hitEnemies(hitbox, player.atk + bonus.atk, false);
    spawnSlashFX(hitbox, false);
  }

  function doHeavyAttack(charge) {
    if (player.heavyCooldown > 0 || charge < HEAVY_MIN_CHARGE) return;
    aimAtNearestEnemy();
    player.attacking = true;
    player.attackTimer = 20;
    player.attackMax = 20;
    player.anim = 'heavy';
    const mult = 1 + charge / 30;
    const hitbox = meleeHitbox(56, 56, 0);
    const bonus = getWeaponBonus();
    const dmg = (player.atk + bonus.atk) * mult * 1.8;
    hitEnemies(hitbox, dmg, true);
    spawnSlashFX(hitbox, true);
    for (let i = 0; i < 5; i++) particles.push({
      x: hitbox.x + Math.random() * hitbox.w, y: hitbox.y + Math.random() * hitbox.h,
      vx: (Math.random() - 0.5) * 3, vy: -Math.random() * 2,
      life: 20, color: '#ffd700', size: 3,
    });
  }

  function hitEnemies(box, dmg, heavy) {
    enemies.forEach(e => {
      if (e._deathHandled || e.hp <= 0) return;
      if (!aabb(box, e)) return;
      if (e.type === 'dummy') {
        if (e.broken) return;
        breakTrainingDummy(e);
        return;
      }
      let damage = Math.max(1, dmg - (e.def || 0));
      if (e.type === 'blocker' && e.blocking) damage = Math.max(1, damage * 0.25);
      if (e.fortifying) damage = Math.max(1, Math.floor(damage * 0.15));
      e.hp -= damage;
      e.flash = 8;
      e.knockback = player.facing * (heavy ? 6 : 3);
      spawnHitParticles(e.x + e.w / 2, e.y + e.h / 2);
      if (e.hp <= 0) onEnemyKilled(e);
    });
  }

  function onEnemyKilled(e) {
    if (!e || e._deathHandled) return;
    e._deathHandled = true;
    e.hp = Math.min(e.hp || 0, 0);

    try {
      if (gameState === STATE.TUTORIAL) {
        if (e.boss && e.tutorial) {
          for (let i = 0; i < 30; i++) {
            particles.push({
              x: e.x + Math.random() * e.w, y: e.y + Math.random() * e.h,
              vx: (Math.random() - 0.5) * 6, vy: -Math.random() * 5,
              life: 30 + Math.random() * 20, color: '#886644', size: PIXEL + 2, gravity: 0.2,
            });
          }
          tutorialBossActive = false;
          finishTutorial();
        }
        return;
      }

      if (e.wave100 && e.boss && e.phase < 3) {
        runStats.enemiesKilled++;
        handleWave100BossDefeated(e);
        return;
      }

      runStats.enemiesKilled++;
      if (e.boss) runStats.bossesKilled++;
      if (e.wave100 && e.phase === 3) mapSpikes = [];

      if (gameState === STATE.MAIN && waveActive && countLivingEnemies() <= 0) {
        pendingWaveComplete = true;
      }
    } catch (err) {
      console.error('onEnemyKilled failed:', err, e);
    }
  }

  /* ─── Tutorial ─── */
  const TUTORIAL_OBJECTIVES = [
    { title: 'Room 1 — Movement', text: 'Use <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> to move right. Complete the lesson to earn a <strong>gate key</strong> — the bars fade, they never vanish.', check: () => tutorialFlags.moved },
    { title: 'Room 2 — Jump', text: 'Press <kbd>Space</kbd> across the platforms. Earn the gate key and walk through the fading bars.', check: () => tutorialFlags.jumped },
    { title: 'Room 3 — Light Attack', text: 'Press <kbd>E</kbd> on the training person. One hit breaks the straw body!', check: () => tutorialFlags.attacked },
    { title: 'Room 4 — Block', text: 'Hold <kbd>F</kbd> to block. Use your gate key once the lesson is done.', check: () => tutorialFlags.blocked },
    { title: 'Room 5 — Heavy Attack', text: 'Hold <kbd>R</kbd> until the bar passes the mark, then release. Heavy has a long cooldown.', check: () => tutorialFlags.heavy },
    { title: 'Room 6 — Dash', text: 'Press <kbd>Shift</kbd> to dash. Keys fade gates — you still cannot dash through solid bars.', check: () => tutorialFlags.dashed },
    { title: 'Boss Arena', text: 'A training dummy has <strong>come to life</strong>! Purple corruption pulses through its straw. Finish your lesson.', check: () => false },
  ];

  function skipTutorial() {
    if (gameState !== STATE.TUTORIAL) return;
    announce('Tutorial skipped.');
    finishTutorial();
  }

  function isTutorialRoomComplete(room) {
    if (room === TUTORIAL_ROOM.MOVE) return tutorialFlags.moved;
    if (room === TUTORIAL_ROOM.JUMP) return tutorialFlags.jumped;
    if (room === TUTORIAL_ROOM.ATTACK) return tutorialFlags.attacked;
    if (room === TUTORIAL_ROOM.BLOCK) return tutorialFlags.blocked;
    if (room === TUTORIAL_ROOM.HEAVY) return tutorialFlags.heavy;
    if (room === TUTORIAL_ROOM.DASH) return tutorialFlags.dashed;
    return false;
  }

  function getTutorialObjectiveForRoom(room) {
    return TUTORIAL_OBJECTIVES[room] || TUTORIAL_OBJECTIVES[0];
  }

  function updateTutorial() {
    if (gameState !== STATE.TUTORIAL) return;

    const roomW = ROOM_W;
    tutorialRoom = Math.floor((player.x + player.w / 2) / roomW);
    if (tutorialRoom > TUTORIAL_BOSS_ROOM) tutorialRoom = TUTORIAL_BOSS_ROOM;

    if (actionHeld('left') || actionHeld('right')) tutorialFlags.moved = true;

    const obj = getTutorialObjectiveForRoom(tutorialRoom);
    const objEl = document.getElementById('objective-text');
    const titleEl = document.getElementById('objective-title');
    document.getElementById('tutorial-objective').classList.remove('hidden');
    if (titleEl) titleEl.textContent = obj.title;
    objEl.innerHTML = obj.text;

    if (tutorialRoom === TUTORIAL_BOSS_ROOM && !tutorialBossSpawned) spawnTutorialBoss();

    doors.forEach(d => {
      if (d.room >= TUTORIAL_BOSS_ROOM) return;
      const objectiveMet = isTutorialRoomComplete(d.room);

      if (objectiveMet && !d.hasKey) {
        d.hasKey = true;
        tutorialKeys[d.room] = true;
        announce(`Gate key earned! Room ${d.room + 1} bars begin to fade…`);
      }
      if (d.hasKey) {
        d.fade = Math.min(1, (d.fade || 0) + 0.022);
        d.open = d.fade >= 0.92;
      }
      d.closed = (d.fade || 0) < 0.88;
    });

    const keyCount = Object.keys(tutorialKeys).length;
    const keyEl = document.getElementById('tutorial-key-count');
    if (keyEl) keyEl.textContent = `${keyCount} / ${TUTORIAL_BOSS_ROOM}`;
  }

  function finishTutorial() {
    gameState = STATE.CHARACTER_CREATE;
    tutorialBossActive = false;
    document.getElementById('tutorial-objective')?.classList.add('hidden');
    showCharacterCreate();
    announce('Tutorial complete! Customize your slayer.');
  }

  function showCharacterCreate() {
    if (!player.appearance) player.appearance = { ...DEFAULT_APPEARANCE };
    buildCharacterCreateUI();
    document.getElementById('character-create')?.classList.remove('hidden');
    renderCharacterPreview();
  }

  function buildCharacterCreateUI() {
    const root = document.getElementById('char-options');
    if (!root || root.dataset.built === '1') return;
    root.dataset.built = '1';

    const groups = [
      { key: 'skin', title: 'Skin' },
      { key: 'hair', title: 'Hair Color' },
      { key: 'hairStyle', title: 'Hair Style', style: true },
      { key: 'body', title: 'Clothes' },
      { key: 'trim', title: 'Accent / Trim' },
      { key: 'eyes', title: 'Eyes' },
    ];

    root.innerHTML = groups.map(g => {
      const opts = APPEARANCE_OPTIONS[g.key];
      const swatches = opts.map(o => {
        if (g.style) {
          const active = player.appearance.hairStyle === o.id ? ' active' : '';
          return `<button type="button" class="char-style-btn${active}" data-group="hairStyle" data-value="${o.id}">${o.label}</button>`;
        }
        const active = player.appearance[g.key] === o.color ? ' active' : '';
        return `<button type="button" class="char-swatch${active}" data-group="${g.key}" data-value="${o.color}" style="--swatch:${o.color}" title="${o.label}"></button>`;
      }).join('');
      return `<div class="char-option-group"><h3>${g.title}</h3><div class="char-swatches">${swatches}</div></div>`;
    }).join('');

    root.querySelectorAll('.char-swatch, .char-style-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const group = btn.dataset.group;
        const value = btn.dataset.value;
        player.appearance[group] = value;
        root.querySelectorAll(`[data-group="${group}"]`).forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderCharacterPreview();
      });
    });

    document.getElementById('char-create-continue')?.addEventListener('click', confirmCharacterCreate);
  }

  function renderCharacterPreview() {
    const cvs = document.getElementById('char-preview-canvas');
    if (!cvs || !window.Cartoon) return;
    const pctx = cvs.getContext('2d');
    C.setup(pctx);
    pctx.clearRect(0, 0, cvs.width, cvs.height);
    const grad = pctx.createLinearGradient(0, 0, 0, cvs.height);
    grad.addColorStop(0, '#1a1030');
    grad.addColorStop(1, '#0a0818');
    pctx.fillStyle = grad;
    pctx.fillRect(0, 0, cvs.width, cvs.height);
    pctx.fillStyle = 'rgba(255,255,255,0.06)';
    pctx.fillRect(16, cvs.height - 28, cvs.width - 32, 4);

    const bob = Math.sin(animFrame * 0.08) * 2;
    C.drawHero(pctx, {
      x: (cvs.width - PLAYER_W) / 2,
      y: cvs.height - PLAYER_H - 24 + bob,
      w: PLAYER_W,
      h: PLAYER_H,
      facing: 1,
      anim: 'idle',
      animTimer: animFrame,
      forceView: 'front',
      vx: 0,
      race: null,
      appearance: { ...player.appearance },
      armor: {},
      weapon: null,
      blocking: false,
    }, RACES, animFrame);
  }

  function confirmCharacterCreate() {
    document.getElementById('character-create')?.classList.add('hidden');
    gameState = STATE.RACE_SELECT;
    document.getElementById('race-select')?.classList.remove('hidden');
    announce('Choose your race — your custom look is saved.');
    setTimeout(() => {
      announce(`…Something is coming on wave ${FINAL_BOSS_WAVE}. You will feel the land rot long before it arrives. Survive if you can.`);
    }, 2400);
  }

  /* ─── Enemies ─── */
  function resolveEnemyPhysics(e) {
    if (e.boss && !e.vy) {
      e.y = GROUND_Y - e.h;
      e.onGround = true;
      return;
    }
    e.vy = (e.vy || 0) + GRAVITY;
    e.onGround = false;
    const prevY = e.y;
    e.y += e.vy;

    for (const p of platforms) {
      if (p.type === 'ceiling') continue;
      if (!aabb(e, p)) continue;
      if (e.vy > 0 && prevY + e.h <= p.y + 8) {
        e.y = p.y - e.h;
        e.vy = 0;
        e.onGround = true;
      } else if (e.vy < 0 && prevY >= p.y + p.h - 8) {
        e.y = p.y + p.h;
        e.vy = 0;
      }
    }
    if (e.y >= GROUND_Y - e.h) {
      e.y = GROUND_Y - e.h;
      e.vy = 0;
      e.onGround = true;
    }
    e.x = Math.max(8, Math.min(e.x, getMapWidth() - e.w - 8));
  }

  function tryEnemyJump(e, dist, dx) {
    if (!e.onGround || (e.jumpCd || 0) > 0 || e.type === 'blocker') return;
    const py = player.y + player.h / 2;
    const ey = e.y + e.h / 2;
    const vDiff = ey - py;
    if (vDiff > 40 && dist < 340 && Math.random() < 0.04) {
      e.vy = -JUMP_FORCE * (e.type === 'skirmisher' || e.type === 'duelist' ? 0.95 : 0.82);
      e.onGround = false;
      e.jumpCd = 65 + Math.floor(Math.random() * 35);
      return;
    }
    if (Math.abs(vDiff) < 40 && dist > 90 && dist < 280 && Math.random() < 0.025) {
      e.vy = -JUMP_FORCE * 0.78;
      e.onGround = false;
      e.jumpCd = 80;
    }
  }

  function getEnemySpeedMult(e) {
    let mult = 1;
    if (e.slow > 0) { e.slow--; mult *= 0.45; }
    if (e.burnTicks > 0 && e.anim % 22 === 0) {
      e.hp -= e.burn || 2;
      e.burnTicks--;
      e.flash = 4;
      if (e.hp <= 0) onEnemyKilled(e);
    }
    if (e.poisonTicks > 0 && e.anim % 28 === 0) {
      e.hp -= e.poison || 2;
      e.poisonTicks--;
      if (e.hp <= 0) onEnemyKilled(e);
    }
    return mult;
  }

  function updateEnemies() {
    if (!isCombatGameplay()) return;
    enemies.forEach(e => {
      if (e.hp <= 0 || e._deathHandled) return;
      const prevX = e.x;
      try {
      e.anim = (e.anim || 0) + 1;
      if (e.flash > 0) e.flash--;
      if (e.knockback) { e.x += e.knockback; e.knockback *= 0.7; if (Math.abs(e.knockback) < 0.2) e.knockback = 0; }

      if (e.jumpCd > 0) e.jumpCd--;

      if (e.tutorial && e.boss) {
        if (e.state !== 'cutscene') updateTutorialBoss(e);
        const tMin = TUTORIAL_BOSS_ROOM * ROOM_W + 32;
        const tMax = TUTORIAL_BOSS_ROOM * ROOM_W + ROOM_W - 32;
        bossUpdatePhysics(e, tMin, tMax);
        if (e.state !== 'cutscene' && aabb(e, player) && player.invuln <= 0) {
          let dmg = Math.max(1, e.atk - player.defense);
          if (player.blocking) dmg = Math.max(0, dmg * 0.18);
          if (player.dashing) dmg = 0;
          if (dmg > 0) {
            player.hp -= dmg;
            player.invuln = 30;
            updateHpBar();
            if (player.hp <= 0) handlePlayerDeath();
          }
        }
        return;
      }

      if (e.boss) {
        if (e.state === 'cutscene') return;
        updateBossById(e, 32, getMapWidth() - 32);
        if (e.jumpCd > 0) e.jumpCd--;
        tryBossJump(e);
        bossUpdatePhysics(e, 32, getMapWidth() - 32);
        if (aabb(e, player) && player.invuln <= 0 && e.state !== 'cutscene') {
          let dmg = Math.max(1, e.atk - player.defense);
          if (player.blocking) dmg = Math.max(0, dmg * 0.18);
          if (player.dashing) dmg = 0;
          if (dmg > 0) {
            player.hp -= dmg;
            player.invuln = 30;
            updateHpBar();
            if (player.hp <= 0) handlePlayerDeath();
          }
        }
        return;
      }

      if (e.type === 'dummy') {
        e.anim = (e.anim || 0) + 1;
        return;
      }

      const px = player.x + player.w / 2;
      const ex = e.x + e.w / 2;
      const dx = px - ex;
      const dist = Math.abs(dx);
      const speedMult = getEnemySpeedMult(e);
      const move = (e.speed || 1) * speedMult;

      if (e.type === 'bow') {
        e.shootCd = Math.max(0, (e.shootCd || 0) - 1);
        if (dist > 120 && dist < e.range && e.shootCd <= 0 && Math.abs(player.y - e.y) < 80) {
          e.shootCd = 65 + Math.floor(Math.random() * 35);
          const dir = Math.sign(dx) || 1;
          const leadY = player.y + 18 - (e.y + 16);
          enemyProjectiles.push({
            x: ex, y: e.y + 16, vx: dir * 5, vy: leadY * 0.02, w: 10, h: 6,
            dmg: e.atk, life: 120, color: '#ffcc44', enemy: true,
          });
        } else if (dist > 200) {
          e.x += Math.sign(dx) * move * 0.65;
        } else if (dist < 90) {
          e.x -= Math.sign(dx) * move * 1.1;
        } else if (dist > 130) {
          e.x += Math.sign(dx) * move * 0.4;
        }
        tryEnemyJump(e, dist, dx);
      } else if (e.type === 'blocker') {
        e.blocking = dist < 150;
        if (dist > 70) e.x += Math.sign(dx) * (e.blocking ? move * 0.45 : move * 0.85);
        else if (dist < 50 && Math.random() < 0.02) e.x -= Math.sign(dx) * move * 2;
      } else if (e.type === 'bomber') {
        e.x += Math.sign(dx) * move * 1.15;
        tryEnemyJump(e, dist, dx);
        if (dist < (e.explodeRange || 60)) {
          if (aabb(e, player) && player.invuln <= 0) {
            let dmg = Math.max(1, e.atk * 1.5 - player.defense);
            if (player.blocking) dmg *= 0.2;
            if (player.dashing) dmg = 0;
            if (dmg > 0) { player.hp -= dmg; player.invuln = 40; updateHpBar(); if (player.hp <= 0) handlePlayerDeath(); }
          }
          for (let i = 0; i < 12; i++) particles.push({
            x: e.x + Math.random() * e.w, y: e.y + Math.random() * e.h,
            vx: (Math.random() - 0.5) * 6, vy: -Math.random() * 5,
            life: 22, color: '#ff6600', size: 3, gravity: 0.15,
          });
          e.hp = 0;
          onEnemyKilled(e);
          return;
        }
      } else if (e.type === 'duelist') {
        e.aiTimer = (e.aiTimer || 0) + 1;
        if (e.aiTimer > 120 && dist < 200 && dist > 80) {
          e.x += Math.sign(dx) * 3.5;
          e.aiTimer = 0;
        } else {
          e.x += Math.sign(dx) * move * 1.1;
        }
        tryEnemyJump(e, dist, dx);
      } else if (e.type === 'skirmisher') {
        if (dist < 100) e.x -= Math.sign(dx) * move * 0.9;
        else if (dist > 160) e.x += Math.sign(dx) * move * 1.2;
        else e.x += Math.sign(dx) * move * 0.5;
        tryEnemyJump(e, dist, dx);
      } else {
        if (dist > 55) e.x += Math.sign(dx) * move;
        if (dist < 200) tryEnemyJump(e, dist, dx);
      }

      resolveEnemyPhysics(e);

      if (e.hp <= 0) return;

      if (aabb(e, player) && player.invuln <= 0 && e.type !== 'bomber') {
        let dmg = Math.max(1, e.atk - player.defense);
        if (e.type === 'blocker' && e.blocking) dmg = Math.max(1, dmg * 0.6);
        if (player.blocking) dmg = Math.max(0, dmg * 0.2);
        if (player.dashing) dmg = 0;
        if (dmg > 0) {
          player.hp -= dmg;
          player.invuln = 30;
          updateHpBar();
          if (player.hp <= 0) handlePlayerDeath();
        }
      }
      } catch (err) {
        console.error('updateEnemies failed for enemy:', err, e);
      } finally {
        e.vx = e.x - prevX;
        if (Math.abs(e.vx) > 0.5) e.facing = Math.sign(e.vx);
        else if (player) {
          const edx = (player.x + player.w / 2) - (e.x + (e.w || 0) / 2);
          if (Math.abs(edx) > 4) e.facing = edx >= 0 ? 1 : -1;
        }
      }
    });
    purgeDeadEnemies();
    updateEnemyProjectiles();
  }

  function updateEnemyProjectiles() {
    enemyProjectiles.forEach(p => {
      if (p.gravity) p.vy += p.gravity;
      p.x += p.vx;
      p.y += p.vy;
      p.life--;
      if (p.gravity && p.y >= GROUND_Y - p.h) p.life = 0;
      const pb = { x: p.x - 5, y: p.y - 3, w: p.w + 10, h: p.h + 6 };
      if (aabb(pb, player) && player.invuln <= 0) {
        let dmg = Math.max(1, p.dmg - player.defense);
        if (player.blocking) dmg = Math.max(0, dmg * 0.15);
        if (player.dashing) dmg = 0;
        if (dmg > 0) {
          player.hp -= dmg;
          player.invuln = 30;
          updateHpBar();
          if (player.hp <= 0) handlePlayerDeath();
        }
        p.life = 0;
      }
    });
    enemyProjectiles = enemyProjectiles.filter(p => p.life > 0 && p.x > -80 && p.x < getMapWidth() + 80);
  }

  function respawn() {
    handlePlayerDeath();
  }

  /* ─── Camera ─── */
  function updateCamera() {
    const targetX = player.x - W / 2 + player.w / 2;
    const shake = screenShake > 0.4 ? (Math.random() - 0.5) * screenShake : 0;
    camera.x = Math.max(0, Math.min(targetX + shake, getCameraMax()));
    if (screenShake > 0) screenShake *= 0.9;
  }

  /* ─── Particles ─── */
  function spawnHitParticles(x, y, color = '#ff4444') {
    for (let i = 0; i < 6; i++) {
      particles.push({
        x, y, vx: (Math.random() - 0.5) * 4, vy: (Math.random() - 0.5) * 4,
        life: 15 + Math.random() * 10, color, size: 2,
      });
    }
  }

  function spawnSlashFX(box, heavy) {
    const cx = box.x + box.w / 2;
    const cy = box.y + box.h / 2;
    const facing = player.facing;
    particles.push({
      x: cx,
      y: cy,
      vx: 0,
      vy: 0,
      life: heavy ? 14 : 10,
      color: heavy ? '#ffd700' : '#eef4ff',
      size: heavy ? 24 : 16,
      slash: true,
      slashAng: facing > 0 ? -0.25 : Math.PI - 0.25,
      slashArc: heavy ? 1.35 : 1.05,
    });
    particles.push({
      x: cx + facing * 6,
      y: cy - 2,
      vx: 0,
      vy: 0,
      life: heavy ? 10 : 7,
      color: heavy ? 'rgba(255,230,120,0.55)' : 'rgba(255,255,255,0.35)',
      size: heavy ? 18 : 12,
      slash: true,
      slashAng: facing > 0 ? -0.1 : Math.PI - 0.1,
      slashArc: heavy ? 1.1 : 0.85,
    });
    for (let i = 0; i < (heavy ? 6 : 4); i++) {
      particles.push({
        x: cx + facing * (4 + i * 5),
        y: cy - 6 + i * 3,
        vx: facing * (1.5 + Math.random() * 2.5),
        vy: -0.5 - Math.random() * 2,
        life: 8 + i * 2,
        color: heavy ? '#ffe680' : '#ffffff',
        size: 2 + (heavy ? 1 : 0),
      });
    }
  }

  function spawnDashParticles() {
    for (let i = 0; i < 4; i++) {
      particles.push({
        x: player.x + player.w / 2, y: player.y + player.h / 2,
        vx: -player.facing * 2, vy: (Math.random() - 0.5),
        life: 10, color: '#88ccff', size: 3,
      });
    }
  }

  function updateParticles() {
    particles.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      if (p.gravity) p.vy += p.gravity;
      p.life--;
    });
    particles = particles.filter(p => p.life > 0);
  }

  /* ─── Rendering ─── */
  function drawPx(x, y, w, h, color) {
    C.fill(ctx, x, y, w, h, color);
  }

  function drawPixelRect(x, y, w, h, color) {
    drawPx(x, y, w, h, color);
  }

  function drawSprite(baseX, baseY, pixels, scale = PIXEL) {
    pixels.forEach(([dx, dy, c]) => drawPx(baseX + dx * scale, baseY + dy * scale, scale, scale, c));
  }

  function drawBackground() {
    const biome = gameState === STATE.TUTORIAL ? null : MAP_BIOMES[mapBiome];
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    if (gameState === STATE.TUTORIAL) {
      grad.addColorStop(0, '#0e1a32');
      grad.addColorStop(0.45, '#1a2848');
      grad.addColorStop(1, '#243858');
    } else if (biome) {
      grad.addColorStop(0, biome.sky[0]);
      grad.addColorStop(0.45, biome.sky[1]);
      grad.addColorStop(1, biome.sky[2]);
    } else {
      grad.addColorStop(0, '#061208');
      grad.addColorStop(0.4, '#122818');
      grad.addColorStop(1, '#1e3820');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    drawCorruptionOverlay();

    ctx.save();
    ctx.translate(-camera.x, 0);

    for (let i = 0; i < 24; i++) {
      const sx = i * 140 + (animFrame * 0.12) % 140;
      const sy = 36 + (i % 5) * 18;
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.arc(sx, sy, 2 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
    if (gameState !== STATE.TUTORIAL) {
      C.drawCloud(ctx, 120 + (animFrame * 0.08) % 400, 70, 1.1);
      C.drawCloud(ctx, 480 + (animFrame * 0.05) % 500, 48, 0.9);
    }
  }

  function drawCorruptionOverlay() {
    if (gameState !== STATE.MAIN || !currentWave) return;
    const c = getCorruption(currentWave);
    if (c <= 0.04) return;

    ctx.fillStyle = `rgba(35, 0, 55, ${c * 0.2})`;
    ctx.fillRect(0, 0, W, H);

    const veinCount = Math.floor(6 + c * 22);
    for (let i = 0; i < veinCount; i++) {
      const gx = ((i * 151 + animFrame * (0.8 + c * 2.5)) % (W + 240)) - 120;
      const gy = 48 + (i * 53) % (H - 100);
      drawPx(gx, gy, 2 + (i % 4), 10 + (i % 16), `rgba(170, 0, 255, ${0.06 + c * 0.22})`);
    }

    if (c > 0.45) {
      const grad = ctx.createRadialGradient(W / 2, H / 2, W * 0.15, W / 2, H / 2, W * 0.75);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, `rgba(12, 0, 24, ${(c - 0.45) * 0.85})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
    }

    if (c >= 0.95) {
      if (animFrame % 90 < 4) {
        ctx.fillStyle = 'rgba(255, 0, 80, 0.08)';
        ctx.fillRect(0, 0, W, H);
      }
    }
  }

  function drawCorruptionOnWorld() {
    if (gameState !== STATE.MAIN || !currentWave) return;
    const c = getCorruption(currentWave);
    if (c <= 0.08) return;

    ctx.save();
    ctx.globalAlpha = c * 0.38;
    ctx.fillStyle = '#1a0028';
    platforms.forEach(p => {
      if (p.x + p.w < camera.x - 40 || p.x > camera.x + W + 40) return;
      if (p.type === 'ground' || p.type === 'plat') {
        ctx.fillRect(p.x, p.y, p.w, p.h);
      }
    });
    ctx.restore();

    if (c > 0.3) {
      platforms.forEach(p => {
        if (p.type !== 'ground' || p.x + p.w < camera.x - 40 || p.x > camera.x + W + 40) return;
        for (let tx = p.x; tx < p.x + p.w; tx += 64) {
          if ((tx + animFrame) % 97 < 3) {
            drawPx(tx + 8, p.y + 6, 4, 10, `rgba(255, 0, 120, ${c * 0.35})`);
          }
        }
      });
    }
  }

  function drawCorruptionHazards() {
    corruptionHazards.forEach(h => {
      const pulse = Math.sin(h.pulse) * 0.25 + 0.75;
      if (h.kind === 'ice') {
        ctx.fillStyle = `rgba(140, 210, 255, ${0.3 * pulse})`;
        ctx.fillRect(h.x, h.y, h.w, h.h);
        drawPx(h.x + 3, h.y + 2, h.w - 6, h.h - 4, '#aaddff');
        drawPx(h.x + h.w / 2 - 3, h.y + 2, 6, h.h - 6, '#eefaff');
      } else if (h.kind === 'shadow') {
        ctx.fillStyle = `rgba(20, 30, 60, ${0.45 * pulse})`;
        ctx.fillRect(h.x, h.y, h.w, h.h);
        drawPx(h.x + 4, h.y + 3, h.w - 8, h.h - 6, '#223355');
      } else {
        ctx.fillStyle = `rgba(100, 0, 160, ${0.25 * pulse})`;
        ctx.fillRect(h.x, h.y, h.w, h.h);
        drawPx(h.x + 3, h.y + 2, h.w - 6, h.h - 4, '#cc00ff');
        drawPx(h.x + h.w / 2 - 2, h.y + 2, 4, h.h - 6, '#ff66ff');
      }
    });
  }

  function drawPlatforms() {
    const biome = MAP_BIOMES[mapBiome] || MAP_BIOMES[0];
    platforms.forEach(p => {
      const b = MAP_BIOMES[p.biome ?? mapBiome] || biome;
      if (p.type === 'ground') {
        for (let tx = 0; tx < p.w; tx += TILE) {
          drawPx(p.x + tx, p.y, TILE, 14, b.ground);
          drawPx(p.x + tx, p.y + 14, TILE, 14, b.groundDark);
          drawPx(p.x + tx + 4, p.y + 4, 10, 8, b.accent);
          drawPx(p.x + tx + 14, p.y + 18, 8, 6, b.groundDark);
        }
        drawPx(p.x, p.y + 28, p.w, p.h - 28, b.groundDark);
      } else if (p.type === 'plat') {
        for (let tx = 0; tx < p.w; tx += TILE) {
          drawPx(p.x + tx, p.y + 4, TILE, p.h - 4, b.plat);
          drawPx(p.x + tx + 4, p.y, TILE - 8, 8, b.accent);
        }
      } else if (p.type === 'pillar') {
        drawPx(p.x, p.y, p.w, p.h, '#2a2018');
        drawPx(p.x + 4, p.y, p.w - 8, p.h, '#5a4838');
        drawPx(p.x + 8, p.y + 8, p.w - 16, 10, '#6a5848');
        drawPx(p.x + 8, p.y + p.h - 18, p.w - 16, 10, '#3a2818');
        drawPx(p.x + 12, p.y + 24, p.w - 24, 6, '#4a3828');
      } else if (p.type === 'ceiling') {
        drawPx(p.x, p.y, p.w, p.h, '#0e0e18');
        for (let tx = 0; tx < p.w; tx += 48) {
          drawPx(p.x + tx + 6, p.y + 6, 28, 6, '#1a1a28');
          drawPx(p.x + tx + 10, p.y + 14, 20, 4, '#12121e');
        }
      }
    });
  }

  function drawDoors() {
    doors.forEach(d => {
      const slide = d.slide || (d.open ? d.w : 0);
      const open = slide > d.w * 0.5;
      const gx = d.x + slide;

      if (d.gate) {
        const fade = d.fade || 0;
        ctx.save();
        ctx.globalAlpha = Math.max(0.1, 1 - fade * 0.9);
        drawPx(d.x, d.y, d.w, 8, '#1a1008');
        drawPx(d.x, d.y + d.h - 8, d.w, 8, '#2a1810');
        for (let bar = 0; bar < Math.floor(d.w / 10); bar++) {
          const bx = d.x + 4 + bar * 10;
          drawPx(bx, d.y + 8, 6, d.h - 16, fade > 0.5 ? '#3a5040' : '#4a3020');
          drawPx(bx + 1, d.y + 12, 4, d.h - 24, fade > 0.5 ? '#4a6848' : '#6a5030');
        }
        drawPx(d.x + 4, d.y + 20, d.w - 8, 6, '#8a6838');
        drawPx(d.x + 4, d.y + d.h - 28, d.w - 8, 6, '#8a6838');
        if (!d.hasKey) {
          drawPx(d.x + d.w / 2 - 14, d.y + d.h / 2 - 18, 28, 36, '#0a0804');
          drawPx(d.x + d.w / 2 - 10, d.y + d.h / 2 - 14, 20, 28, '#3a2818');
          drawPx(d.x + d.w / 2 - 4, d.y + d.h / 2 - 4, 8, 8, '#555');
        } else {
          drawPx(d.x + d.w / 2 - 8, d.y + 28, 16, 10, '#ffd700');
          drawPx(d.x + d.w / 2 - 2, d.y + 32, 4, 8, '#c8a030');
          drawPx(d.x + d.w / 2 + 2, d.y + 30, 6, 4, '#ffe680');
        }
        ctx.restore();
        return;
      }

      drawPx(d.x, d.y, d.w, 10, '#1a1008');
      drawPx(d.x, d.y + d.h - 10, d.w, 10, '#1a1008');
      drawPx(d.x + slide, d.y + 10, d.w, d.h - 20, open ? '#284828' : '#5a3820');
      drawPx(d.x + slide + 4, d.y + 18, d.w - 8, d.h - 36, open ? '#3a6838' : '#8a6838');
      drawPx(d.x + slide + 8, d.y + 24, d.w - 16, 12, open ? '#4a7848' : '#aa8858');
      drawPx(d.x + slide + 10, d.y + d.h - 32, 10, 10, '#ffd700');
      drawPx(d.x + slide + 12, d.y + d.h - 30, 6, 6, '#fff8c0');
      if (!open) {
        drawPx(d.x + slide + 8, d.y + 40, d.w - 16, 5, '#3a2818');
        drawPx(d.x + slide + 8, d.y + 60, d.w - 16, 5, '#3a2818');
        drawPx(d.x + slide + d.w / 2 - 5, d.y + 46, 10, 14, '#0a0804');
        drawPx(d.x + slide + d.w / 2 - 2, d.y + 52, 4, 4, '#ffd700');
      }
    });
  }

  function drawBrokenDummy(b) {
    const { x: ex, y: ey, w, h } = b;
    const a = b.anim || 0;
    const spill = Math.sin(a * 0.04) * 2;
    const hair = b.dummyLook?.hair || '#4a4a60';
    const eyes = b.dummyLook?.eyes || '#111';
    const skin = b.dummyLook?.skin || '#6a6a88';

    drawPx(ex + 2, ey + h - 10, w - 4, 10, '#1a1a24');
    drawPx(ex + 6, ey + h - 18 + spill, w - 14, 10, '#c8a855');
    drawPx(ex + 10, ey + h - 22 + spill, w - 22, 8, '#d4b868');
    drawPx(ex + w / 2 - 5, ey + h - 28, 10, 16, skin);
    drawPx(ex + w / 2 - 7, ey + h - 30, 14, 5, hair);
    drawPx(ex + w / 2 - 3, ey + h - 26, 3, 3, eyes);
    drawPx(ex + w / 2 + 1, ey + h - 26, 3, 3, eyes);
    drawPx(ex + 4, ey + h - 24, 20, 12, '#4a4a62');
    drawPx(ex + 8, ey + h - 22, 12, 4, '#882222');
    drawPx(ex + w - 20, ey + h - 20, 14, 11, skin);
    drawPx(ex + 2, ey + h - 16, 16, 6, '#5a5a78');
    drawPx(ex + 18, ey + h - 12 + spill, 4, 3, '#8844cc');
    drawPx(ex + 26, ey + h - 15, 3, 3, '#aa00ff');
  }

  function drawPlayerChar() {
    C.drawHero(ctx, player, RACES, animFrame);
    if (player.heavyCharging) {
      const pulse = Math.sin(animFrame * 0.3) * 5;
      ctx.fillStyle = 'rgba(255,215,0,0.2)';
      ctx.beginPath();
      ctx.ellipse(player.x + player.w / 2, player.y + player.h / 2, player.w / 2 + pulse, player.h / 2 + pulse, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawPlayerHealthBar() {
    const bx = player.x;
    const by = player.y - 14;
    const bw = player.w + 8;
    const maxHp = Math.max(1, player.maxHp || 1);
    const pct = Math.max(0, player.hp / maxHp);
    drawPx(bx - 4, by, bw, 8, '#0a0a12');
    drawPx(bx - 2, by + 2, (bw - 4) * pct, 4, pct > 0.3 ? '#e53935' : '#ff1744');
    drawPx(bx - 2, by + 2, Math.max(0, (bw - 4) * pct - 2), 2, '#ff6659');
  }

  function drawTrainingGolem(e) {
    const ex = e.x, ey = e.y, w = e.w, h = e.h;
    const flash = e.flash > 0;
    const bob = Math.sin(e.anim * 0.08) * 4;
    const windup = e.state === 'lessonSlam' || e.state === 'lessonChargeWindup';
    const charging = e.state === 'lessonCharge';
    const intro = e.state === 'cutscene';
    const stone = flash ? '#fff' : intro ? '#3a2848' : '#5a3828';
    const dark = flash ? '#ddd' : '#2a1038';
    const glow = windup ? (animFrame % 8 < 4 ? '#ff6600' : '#ffaa00') : intro ? '#aa66ff' : '#cc5522';
    const shake = windup ? Math.sin(e.anim * 0.5) * 3 : 0;

    drawPx(ex + 12 + shake, ey + h - 20 + bob, w - 24, 20, dark);
    drawPx(ex + 16 + shake, ey + 28 + bob, w - 32, h - 48, stone);
    drawPx(ex + 20 + shake, ey + 12 + bob, w - 40, 24, dark);
    drawPx(ex + 24 + shake, ey + 16 + bob, 14, 14, glow);
    drawPx(ex + w - 38 + shake, ey + 16 + bob, 14, 14, glow);
    drawPx(ex + w / 2 - 12 + shake, ey + 26 + bob, 24, 8, '#1a0808');
    drawPx(ex + 6 + shake, ey + h - 28 + bob, 22, 22, dark);
    drawPx(ex + w - 28 + shake, ey + h - 28 + bob, 22, 22, dark);
    drawPx(ex + 14 + shake, ey + 40 + bob, 12, 20, '#4a2818');
    drawPx(ex + w - 26 + shake, ey + 40 + bob, 12, 20, '#4a2818');
    drawPx(ex + 18 + shake, ey + 4 + bob, w - 36, 12, '#5a3420');
    drawPx(ex + 8 + shake, ey + 52 + bob, 10, 16, stone);
    drawPx(ex + w - 18 + shake, ey + 52 + bob, 10, 16, stone);

    if (windup && e.state === 'lessonSlam') {
      ctx.fillStyle = 'rgba(255,100,0,0.2)';
      ctx.fillRect(ex - 32, ey + h - 40, w + 64, 48);
    }
    if (charging) {
      for (let i = 1; i <= 3; i++) drawPx(ex - e.chargeDir * i * 14, ey + 24, 12, 56, `rgba(120,60,30,${0.4 - i * 0.1})`);
    }
    if (intro) {
      ctx.fillStyle = 'rgba(120,0,180,0.2)';
      ctx.fillRect(ex - 8, ey - 8, w + 16, h + 16);
    }
    drawBossCorruptionFx(e);
  }

  function drawWave100Boss(e) {
    if (e.form === 'map') {
      drawWave100MapCore(e);
      return;
    }
    if (e.form === 'zombie') {
      drawWave100ZombieBoss(e);
      return;
    }
    drawWave100NormalBoss(e);
  }

  function drawWave100NormalBoss(e) {
    const ex = e.x, ey = e.y, w = e.w, h = e.h;
    const flash = e.flash > 0;
    const bob = Math.sin(e.anim * 0.06) * 6;
    const windup = e.state === 'slamWindup' || e.state === 'chargeWindup' || e.state === 'screamWindup';
    const charging = e.state === 'charge';
    const shake = windup ? Math.sin(e.anim * 0.55) * 6 : 0;
    const voidCore = flash ? '#fff' : '#110018';
    const flesh = flash ? '#ddd' : '#280838';
    const eye = windup ? (animFrame % 6 < 3 ? '#ff0066' : '#ff66ff') : '#cc00ff';

    drawPx(ex + 8 + shake, ey + h - 28 + bob, w - 16, 28, '#0a0010');
    drawPx(ex + 16 + shake, ey + 32 + bob, w - 32, h - 60, flesh);
    drawPx(ex + 24 + shake, ey + 16 + bob, w - 48, 28, voidCore);
    for (let i = 0; i < 5; i++) {
      const ox = ex + 14 + (i * (w - 28)) / 4;
      drawPx(ox + shake, ey + 22 + bob, 8, 8, eye);
      drawPx(ox + 2 + shake, ey + 24 + bob, 3, 3, '#000');
    }
    drawPx(ex - 8 + shake, ey + 50 + bob, 24, 50, '#1a0028');
    drawPx(ex + w - 16 + shake, ey + 50 + bob, 24, 50, '#1a0028');
    if (e.state === 'voidRain') {
      ctx.fillStyle = 'rgba(120, 0, 200, 0.12)';
      ctx.fillRect(0, 0, getMapWidth(), H);
    }
    if (charging) {
      for (let i = 1; i <= 4; i++) drawPx(ex - e.chargeDir * i * 18, ey + 40, 16, 60, `rgba(80, 0, 120, ${0.4 - i * 0.08})`);
    }
    drawBossCorruptionFx(e);
  }

  function drawWave100ZombieBoss(e) {
    const ex = e.x, ey = e.y, w = e.w, h = e.h;
    const flash = e.flash > 0;
    const bob = Math.sin(e.anim * 0.1) * 8;
    const shake = e.state === 'rotLunge' ? Math.sin(e.anim * 0.8) * 8 : 0;
    const rot = flash ? '#ddeecc' : '#2a4030';
    const flesh = flash ? '#fff' : '#3a5840';
    const eye = '#55ff88';

    drawPx(ex + 10 + shake, ey + h - 24 + bob, w - 20, 24, '#1a2820');
    drawPx(ex + 14 + shake, ey + 28 + bob, w - 28, h - 52, flesh);
    drawPx(ex + 18 + shake, ey + 10 + bob, w - 36, 24, rot);
    drawPx(ex + 22 + shake, ey + 16 + bob, 10, 10, eye);
    drawPx(ex + w - 32 + shake, ey + 18 + bob, 8, 8, '#000');
    drawPx(ex + w / 2 - 8 + shake, ey + 22 + bob, 16, 6, '#1a2018');
    drawPx(ex + 4 + shake, ey + 40 + bob, 14, 30, rot);
    drawPx(ex + w - 18 + shake, ey + 44 + bob, 12, 24, rot);
    if (e.state === 'decayCloud') {
      ctx.fillStyle = 'rgba(80,160,80,0.25)';
      ctx.fillRect(ex - 40, ey + h - 20, w + 80, 40);
    }
    if (e.state === 'corpseCharge') {
      for (let i = 1; i <= 4; i++) drawPx(ex - e.chargeDir * i * 16, ey + 30, 14, 50, `rgba(60,100,60,${0.45 - i * 0.1})`);
    }
    drawBossCorruptionFx(e);
    ctx.fillStyle = 'rgba(60,255,120,0.08)';
    ctx.fillRect(ex - 6, ey - 6, w + 12, h + 12);
  }

  function drawWave100MapCore(e) {
    const ex = e.x, ey = e.y, w = e.w, h = e.h;
    const flash = e.flash > 0;
    const pulse = Math.sin(e.anim * 0.12) * 4;
    const core = flash ? '#fff' : (animFrame % 8 < 4 ? '#ff0066' : '#8800aa');

    ctx.fillStyle = 'rgba(255,0,80,0.06)';
    ctx.fillRect(0, GROUND_Y - 8, getMapWidth(), 12);

    drawPx(ex - 8, ey - 8 + pulse, w + 16, h + 16, 'rgba(120,0,60,0.35)');
    drawPx(ex + 4, ey + 4 + pulse, w - 8, h - 8, '#220018');
    drawPx(ex + 10, ey + 10 + pulse, w - 20, h - 20, core);
    drawPx(ex + w / 2 - 4, ey + h / 2 - 4 + pulse, 8, 8, '#fff');

    if (e.state === 'mapRipple') {
      ctx.strokeStyle = 'rgba(255,0,100,0.25)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ex + w / 2, GROUND_Y - 20, 60 + (55 - e.stateTimer) * 4, 0, Math.PI * 2);
      ctx.stroke();
    }
    drawBossCorruptionFx(e);
  }

  function drawStoneTitanBoss(e) {
    const ex = e.x, ey = e.y, w = e.w, h = e.h;
    const flash = e.flash > 0;
    const bob = Math.sin(e.anim * 0.08) * 4;
    const windup = e.state === 'seismicWindup' || e.state === 'stompWindup' || e.state === 'stomp';
    const shake = windup ? Math.sin(e.anim * 0.5) * 5 : 0;
    const stone = flash ? '#fff' : '#4a2838';
    const dark = flash ? '#ddd' : '#1a0818';
    const glow = windup ? (animFrame % 8 < 4 ? '#ff6600' : '#ffaa00') : '#aa44cc';

    drawPx(ex + 4 + shake, ey + h - 24 + bob, w - 8, 24, dark);
    drawPx(ex + 10 + shake, ey + 20 + bob, w - 20, h - 44, stone);
    drawPx(ex + 14 + shake, ey + 6 + bob, w - 28, 22, dark);
    drawPx(ex + 18 + shake, ey + 10 + bob, 16, 16, glow);
    drawPx(ex + w - 34 + shake, ey + 10 + bob, 16, 16, glow);
    drawPx(ex + 2 + shake, ey + h - 32 + bob, 22, 26, dark);
    drawPx(ex + w - 24 + shake, ey + h - 32 + bob, 22, 26, dark);
    drawPx(ex + 8 + shake, ey + bob, w - 16, 14, '#5a3020');
    if (e.state === 'stomp' || e.state === 'stompWindup') {
      ctx.fillStyle = 'rgba(200,100,50,0.25)';
      ctx.fillRect(ex - 28, ey + h - 36, w + 56, 40);
    }
    if (e.state === 'seismicWindup') {
      ctx.fillStyle = 'rgba(255,120,40,0.2)';
      ctx.fillRect(ex - 60, GROUND_Y - 32, w + 120, 24);
    }
    if (e.phase === 2) {
      ctx.fillStyle = 'rgba(255,80,80,0.12)';
      ctx.fillRect(ex - 6, ey - 6, w + 12, h + 12);
    }
    drawBossCorruptionFx(e);
  }

  function drawShadowWyrmBoss(e) {
    const ex = e.x, ey = e.y, w = e.w, h = e.h;
    const flash = e.flash > 0;
    const bob = Math.sin(e.anim * 0.12) * 5;
    const body = flash ? '#fff' : '#1a1830';
    const scale = flash ? '#ccc' : '#3a2868';
    const eye = e.state === 'blinkStrike' ? '#ff4466' : '#aa88ff';

    for (let s = 0; s < 5; s++) {
      const segX = ex + w - 20 - s * 22 + Math.sin(e.anim * 0.08 + s) * 4;
      const segY = ey + 8 + bob + s * 4;
      drawPx(segX, segY, 20, h - 16 - s * 2, s === 0 ? scale : body);
    }
    drawPx(ex + 4, ey + 10 + bob, 28, 20, scale);
    drawPx(ex + 10, ey + 14 + bob, 8, 8, eye);
    drawPx(ex + 22, ey + 14 + bob, 8, 8, eye);
    if (e.state === 'volley') {
      for (let i = 0; i < 3; i++) {
        drawPx(ex + w + 8 + i * 10, ey + 20 + bob, 6, 6, '#223355');
      }
    }
    if (e.state === 'blinkOut') {
      ctx.fillStyle = 'rgba(80,40,120,0.35)';
      ctx.fillRect(ex - 10, ey - 10, w + 20, h + 20);
    }
    drawBossCorruptionFx(e);
  }

  function drawFrostColossusBoss(e) {
    const ex = e.x, ey = e.y, w = e.w, h = e.h;
    const flash = e.flash > 0;
    const bob = Math.sin(e.anim * 0.07) * 3;
    const ice = flash ? '#fff' : '#5a7898';
    const dark = flash ? '#ddd' : '#2a3858';
    const core = e.state === 'fortify' ? (animFrame % 4 < 2 ? '#eefaff' : '#6688aa') : e.state === 'ringPulse' ? (animFrame % 6 < 3 ? '#eefaff' : '#88ddff') : '#99aacc';

    drawPx(ex + 6 + bob, ey + h - 22, w - 12, 22, dark);
    drawPx(ex + 10, ey + 18 + bob, w - 20, h - 40, ice);
    drawPx(ex + 14, ey + 6 + bob, w - 28, 20, dark);
    drawPx(ex + w / 2 - 10, ey + 12 + bob, 20, 20, core);
    drawPx(ex + 4, ey + 28 + bob, 14, 24, '#88bbdd');
    drawPx(ex + w - 18, ey + 28 + bob, 14, 24, '#88bbdd');
    if (e.state === 'pillarTelegraph' && e.pillarX != null) {
      ctx.fillStyle = 'rgba(170,220,255,0.35)';
      ctx.fillRect(e.pillarX, GROUND_Y - 28, 48, 28);
    }
    if (e.state === 'fortify') {
      ctx.strokeStyle = 'rgba(170,220,255,0.5)';
      ctx.lineWidth = 2;
      ctx.strokeRect(ex - 4, ey - 4, w + 8, h + 8);
    }
    if (e.state === 'ringPulse') {
      ctx.strokeStyle = 'rgba(136,221,255,0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ex + w / 2, ey + h / 2, 80 + Math.sin(e.anim * 0.1) * 8, 0, Math.PI * 2);
      ctx.stroke();
    }
    drawBossCorruptionFx(e);
  }

  function drawVoidHermitBoss(e) {
    const ex = e.x, ey = e.y, w = e.w, h = e.h;
    const flash = e.flash > 0;
    const bob = Math.sin(e.anim * 0.06) * 4;
    const robe = flash ? '#fff' : '#2a1048';
    const hood = flash ? '#ddd' : '#1a0830';
    const orbAng = e.orbitAngle || 0;

    drawPx(ex + 8, ey + 24 + bob, w - 16, h - 28, robe);
    drawPx(ex + 12, ey + 8 + bob, w - 24, 22, hood);
    drawPx(ex + w / 2 - 6, ey + 18 + bob, 12, 8, '#000');
    drawPx(ex + w / 2 - 3, ey + 20 + bob, 6, 4, '#cc88ff');
    for (let i = 0; i < 3; i++) {
      const ang = orbAng + (i / 3) * Math.PI * 2;
      drawPx(ex + w / 2 + Math.cos(ang) * 36 - 6, ey + 40 + bob + Math.sin(ang) * 16, 12, 12, '#bb66ff');
      drawPx(ex + w / 2 + Math.cos(ang) * 36 - 3, ey + 43 + bob + Math.sin(ang) * 16, 6, 6, '#eeddff');
    }
    if (e.state === 'gravityWell') {
      ctx.strokeStyle = 'rgba(180,100,255,0.3)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ex + w / 2, ey + h / 2, 60 + (60 - e.stateTimer), 0, Math.PI * 2);
      ctx.stroke();
    }
    if (e.state === 'riftWindup' || e.state === 'riftSlash') {
      const rx = (e.riftMark || player.x) - 12;
      ctx.fillStyle = 'rgba(200,120,255,0.4)';
      ctx.fillRect(rx, GROUND_Y - 120, 24, 100);
    }
    drawBossCorruptionFx(e);
  }

  function drawBossById(e) {
    switch (e.bossId) {
      case 'stone_titan': drawStoneTitanBoss(e); break;
      case 'shadow_wyrm': drawShadowWyrmBoss(e); break;
      case 'frost_colossus': drawFrostColossusBoss(e); break;
      case 'void_hermit': drawVoidHermitBoss(e); break;
      default: drawStoneTitanBoss(e);
    }
  }

  function drawGrunt(ex, ey, w, h, flash, bob) {
    const base = flash ? '#fff' : '#687880';
    const dark = flash ? '#ddd' : '#283038';
    const trim = flash ? '#ccc' : '#889098';
    drawPx(ex + 2, ey + h - 14 + bob, w - 4, 14, dark);
    drawPx(ex + 4, ey + h - 12 + bob, w - 8, 4, '#1a2028');
    drawPx(ex + 6, ey + 10 + bob, w - 12, h - 22, base);
    drawPx(ex + 8, ey + bob, w - 16, 16, dark);
    drawPx(ex + 10, ey + 4 + bob, 8, 8, '#cc3333');
    drawPx(ex + w - 18, ey + 4 + bob, 8, 8, '#cc3333');
    drawPx(ex + 12, ey + 14 + bob, w - 24, 6, '#111');
    drawPx(ex + 14, ey + 16 + bob, w - 28, 3, trim);
    drawPx(ex, ey + 18 + bob, 10, 16, dark);
    drawPx(ex + w - 10, ey + 18 + bob, 10, 16, dark);
    drawPx(ex + 2, ey + 20 + bob, 6, 10, trim);
    drawPx(ex + w - 8, ey + 20 + bob, 6, 10, trim);
  }

  function drawSkirmisher(ex, ey, w, h, flash, bob) {
    const base = flash ? '#fff' : '#3a8858';
    const dark = flash ? '#ccc' : '#1a5838';
    drawPx(ex + 2, ey + h - 10 + bob, w - 4, 10, dark);
    drawPx(ex + 4, ey + 10 + bob, w - 8, h - 18, base);
    drawPx(ex + 6, ey + bob, w - 12, 14, dark);
    drawPx(ex + 8, ey + 3 + bob, 6, 6, '#ffdd44');
    drawPx(ex + w - 14, ey + 3 + bob, 6, 6, '#ffdd44');
    drawPx(ex, ey + 18 + bob, 8, 16, '#286840');
    drawPx(ex + w - 8, ey + 18 + bob, 8, 16, '#286840');
    drawPx(ex + 10, ey + 14 + bob, w - 20, 4, '#ffd700');
    drawPx(ex + 4, ey + 8 + bob, 6, 8, '#4aaa68');
  }

  function drawElite(ex, ey, w, h, flash, bob) {
    const base = flash ? '#fff' : '#7038a8';
    const dark = flash ? '#ccc' : '#401860';
    drawPx(ex + 2, ey + h - 10 + bob, w - 4, 10, dark);
    drawPx(ex + 4, ey + 8 + bob, w - 8, h - 16, base);
    drawPx(ex + 6, ey + bob, w - 12, 16, dark);
    drawPx(ex + 8, ey + 4 + bob, 7, 7, '#ff55ff');
    drawPx(ex + w - 15, ey + 4 + bob, 7, 7, '#ff55ff');
    drawPx(ex, ey + 14 + bob, 6, 6, '#cc88ff');
    drawPx(ex + w - 6, ey + 14 + bob, 6, 6, '#cc88ff');
    drawPx(ex + w / 2 - 6, ey + 22 + bob, 12, 10, '#ffd700');
    drawPx(ex + w / 2 - 4, ey + 24 + bob, 8, 6, '#fff8c0');
    drawPx(ex + 4, ey + 12 + bob, 4, 8, '#9858c8');
    drawPx(ex + w - 8, ey + 12 + bob, 4, 8, '#9858c8');
  }

  function drawBlocker(ex, ey, w, h, flash, bob, blocking) {
    const base = flash ? '#fff' : '#506878';
    drawPx(ex + 2, ey + h - 10 + bob, w - 4, 10, '#283038');
    drawPx(ex + 4, ey + 10 + bob, w - 8, h - 18, base);
    drawPx(ex + 6, ey + 2 + bob, w - 12, 14, '#384858');
    if (blocking) {
      drawPx(ex - 12, ey + 8 + bob, 14, 28, '#8898a8');
      drawPx(ex - 10, ey + 12 + bob, 10, 20, '#c8d0e0');
    }
    drawPx(ex + w - 6, ey + 14 + bob, 6, 18, '#667888');
    drawPx(ex + 8, ey + 6 + bob, 6, 6, '#4488cc');
  }

  function drawBow(ex, ey, w, h, flash, bob) {
    const base = flash ? '#fff' : '#6a5840';
    drawPx(ex + 2, ey + h - 10 + bob, w - 4, 10, '#3a2818');
    drawPx(ex + 4, ey + 12 + bob, w - 8, h - 20, base);
    drawPx(ex + 6, ey + 2 + bob, w - 12, 12, '#4a3828');
    drawPx(ex + w - 6, ey + 16 + bob, 4, 16, '#8a6830');
    drawPx(ex + w - 10, ey + 20 + bob, 8, 2, '#ccc');
    drawPx(ex + 8, ey + 6 + bob, 5, 5, '#ffaa44');
  }

  function drawBomber(ex, ey, w, h, flash, bob) {
    const base = flash ? '#fff' : '#884422';
    drawPx(ex + 2, ey + h - 10 + bob, w - 4, 10, '#442210');
    drawPx(ex + 4, ey + 10 + bob, w - 8, h - 18, base);
    drawPx(ex + 6, ey + 2 + bob, w - 12, 12, '#663318');
    drawPx(ex + 10, ey + 20 + bob, w - 20, 10, '#ff6600');
    drawPx(ex + 12, ey + 22 + bob, w - 24, 4, '#ffaa00');
  }

  function drawDuelist(ex, ey, w, h, flash, bob) {
    const base = flash ? '#fff' : '#704838';
    drawPx(ex + 2, ey + h - 10 + bob, w - 4, 10, '#402818');
    drawPx(ex + 4, ey + 8 + bob, w - 8, h - 16, base);
    drawPx(ex + 6, ey + bob, w - 12, 14, '#503020');
    drawPx(ex + w - 8, ey + 14 + bob, 6, 18, '#ccc');
    drawPx(ex + w - 6, ey + 16 + bob, 4, 14, '#ffd700');
  }

  const bossCartoonHelpers = {
    fill: (c, x, y, w, h, color, opts) => C.fill(c, x, y, w, h, color, opts),
    shadow: (c, x, y, w, h, a) => C.shadow(c, x, y, w, h, a),
    corruptionFx: (c, boss) => drawBossCorruptionFx(boss),
  };

  function drawEnemy(e) {
    if (e._deathHandled || (e.hp <= 0 && !(e.type === 'dummy' && e.broken))) return;
    if (e.type === 'dummy') {
      if (e.broken) drawBrokenDummy(e);
      else C.drawTrainingPerson(ctx, { ...e, corrupted: true }, animFrame);
      return;
    }
    if (e.boss) {
      C.drawBoss(ctx, e, animFrame, bossCartoonHelpers);
    } else {
      C.drawEnemy(ctx, e, animFrame);
    }

    const ex = e.x, ey = e.y, w = e.w, h = e.h;
    if (e.burnTicks > 0) C.fill(ctx, ex + 2, ey + h - 10, w - 4, 6, 'rgba(255,80,0,0.55)', { flat: true, radius: 3 });
    if (e.slow > 0) C.fill(ctx, ex + 2, ey + 2, w - 4, 4, 'rgba(100,200,255,0.6)', { flat: true, radius: 2 });
    if (e.poisonTicks > 0) C.fill(ctx, ex + 4, ey + h - 6, w - 8, 4, 'rgba(80,200,80,0.55)', { flat: true, radius: 2 });

    if (e.maxHp > 1) {
      const hpPct = e.maxHp > 0 ? Math.max(0, Math.min(1, e.hp / e.maxHp)) : 0;
      C.fill(ctx, ex, ey - 10, w, 6, '#111', { radius: 3, flat: true });
      C.fill(ctx, ex + 1, ey - 9, (w - 2) * hpPct, 4, e.boss ? '#e53935' : '#43a047', { radius: 2, flat: true });
    }
  }

  function drawParticles() {
    particles.forEach(p => {
      if (p.castBurst) {
        C.drawCastBurst(ctx, p);
      } else if (p.slash) {
        ctx.globalAlpha = Math.min(1, p.life / (p.life > 12 ? 14 : 10));
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.size > 18 ? 4 : 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        const ang = p.slashAng ?? 0;
        const arc = p.slashArc ?? 1;
        ctx.arc(p.x, p.y, p.size, ang - arc * 0.45, ang + arc * 0.45);
        ctx.stroke();
        ctx.globalAlpha = 1;
      } else {
        C.drawParticle(ctx, p);
      }
    });
  }

  function drawChargeBar() {
    if (!player.heavyCharging) return;
    const bw = 60, bh = 8;
    const bx = player.x + player.w / 2 - bw / 2;
    const by = player.y - 18;
    drawPx(bx, by, bw, bh, '#1a1a2a');
    drawPx(bx + 2, by + 2, (bw - 4) * (chargeTime / 60), bh - 4, '#ffd700');
  }

  function drawActiveBossHpBar() {
    const boss = enemies.find(e => {
      if (!e.boss || e.hp <= 0) return false;
      if (e.tutorial) return tutorialBossActive;
      return gameState === STATE.MAIN && waveActive;
    });
    if (!boss) {
      document.getElementById('ui-overlay')?.classList.remove('boss-fight-active');
      return;
    }
    document.getElementById('ui-overlay')?.classList.add('boss-fight-active');

    const reg = BOSS_REGISTRY[boss.bossId] || {};
    const colors = getBossBarColors(boss);
    const barW = boss.wave100 ? 400 : 340;
    const barH = 18;
    const bx = (W - barW) / 2;
    const by = 112;
    const pct = boss.maxHp > 0 ? boss.hp / boss.maxHp : 0;
    const name = (boss.name || reg.name || 'BOSS').substring(0, 24);
    const sub = `${reg.gimmickLabel || 'CORRUPTED'} · ${getBossPhaseLabel(boss)}`;

    ctx.fillStyle = 'rgba(10, 0, 20, 0.72)';
    ctx.fillRect(bx - 6, by - 6, barW + 12, barH + 28);
    ctx.fillStyle = '#1a0028';
    ctx.fillRect(bx, by, barW, barH);
    ctx.fillStyle = colors.fill;
    ctx.fillRect(bx + 2, by + 2, (barW - 4) * pct, barH - 4);
    ctx.fillStyle = colors.accent;
    ctx.font = '7px "Nunito", sans-serif';
    ctx.fillText(name, bx, by - 10);
    ctx.fillStyle = '#cc88ff';
    ctx.font = '6px "Nunito", sans-serif';
    ctx.fillText(sub, bx, by + barH + 12);
    ctx.fillStyle = '#fff';
    ctx.fillText(`${Math.ceil(boss.hp)} / ${boss.maxHp}`, bx + barW - 108, by + barH + 12);
  }

  function drawEnemyProjectiles() {
    enemyProjectiles.forEach(p => {
      if (p.voidBolt) {
        drawPx(p.x - 5, p.y - 8, 10, 16, p.color);
        drawPx(p.x - 3, p.y - 5, 6, 10, '#ff88ff');
        drawPx(p.x - 1, p.y - 3, 2, 4, '#fff');
      } else if (p.groundWave) {
        drawPx(p.x, p.y, p.w, p.h, p.color);
        drawPx(p.x + 4, p.y + 2, p.w - 8, p.h - 4, '#ffaa66');
      } else if (p.ice) {
        drawPx(p.x - 4, p.y - 4, p.w, p.h, '#88ddff');
        drawPx(p.x - 2, p.y - 2, p.w - 4, p.h - 4, '#eefaff');
      } else if (p.shadow) {
        drawPx(p.x - 4, p.y - 4, 8, 8, '#223355');
        drawPx(p.x - 2, p.y - 2, 4, 4, '#667799');
      } else if (p.gravity) {
        drawPx(p.x - 6, p.y - 6, p.w, p.h, p.color);
        drawPx(p.x - 3, p.y - 3, p.w - 6, p.h - 6, '#886644');
      } else {
        drawPx(p.x - 5, p.y - 3, 10, 6, p.color);
        drawPx(p.x - 3, p.y - 2, 6, 4, '#fff8c0');
      }
    });
  }

  function render() {
    C.setup(ctx);
    drawBackground();
    drawPlatforms();
    drawCorruptionOnWorld();
    drawDoors();
    drawCorruptionHazards();
    drawMapSpikes();
    enemies.forEach(e => {
      try {
        drawEnemy(e);
      } catch (err) {
        console.error('drawEnemy failed:', err, e);
      }
    });
    drawProjectiles();
    drawEnemyProjectiles();
    drawPlayerChar();
    drawPlayerHealthBar();
    drawParticles();
    drawChargeBar();
    ctx.restore();
    drawActiveBossHpBar();
    if (cutscene) drawBossCutscene();
    else if (menuOpen && gameState === STATE.MAIN) drawPauseOverlay();
  }

  function drawPauseOverlay() {
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ffd700';
    ctx.font = '12px "Fredoka", sans-serif';
    ctx.fillText('PAUSED', W / 2 - 48, H / 2 - 20);
    ctx.fillStyle = '#aaa';
    ctx.font = '7px "Nunito", sans-serif';
    ctx.fillText('Press M to resume', W / 2 - 72, H / 2 + 8);
  }

  /* ─── UI ─── */
  function updateHpBar() {
    const maxHp = Math.max(1, player.maxHp || 1);
    const pct = Math.max(0, (player.hp / maxHp) * 100);
    const hpFill = document.getElementById('hp-fill');
    if (hpFill) hpFill.style.width = pct + '%';
    const hpText = document.getElementById('hp-text');
    if (hpText) hpText.textContent = `${Math.ceil(player.hp)} / ${player.maxHp}`;
    const bar = document.getElementById('hp-bar');
    if (bar) bar.setAttribute('aria-valuenow', Math.ceil(pct));
  }

  function updateWaveProgress() {
    const el = document.getElementById('wave-progress');
    if (!el) return;
    if (gameState !== STATE.MAIN) { el.classList.add('hidden'); return; }
    el.classList.remove('hidden');
    const waves = getDisplayWaves(currentWave || 1);
    el.innerHTML = waves.map(w => {
      let cls = 'wave-dot';
      if (w === currentWave) cls += ' current';
      else if (w < currentWave) cls += ' completed';
      if (w % 5 === 0) cls += ' boss';
      if (w === FINAL_BOSS_WAVE) cls += ' final-boss';
      const label = w === FINAL_BOSS_WAVE ? '!' : (w % 5 === 0 ? 'B' : w);
      return `<div class="${cls}" title="Wave ${w}${w === FINAL_BOSS_WAVE ? ' — The Unnameable' : ''}">${label}</div>`;
    }).join('');
  }

  function updateHudHotbar() {
    const el = document.getElementById('hud-hotbar');
    if (!el) return;
    el.innerHTML = player.hotbar.map((item, i) => {
      let cdCls = '';
      if (item?.type === 'spell' && item.magicType) {
        const rem = player.spellCooldowns[item.magicType] || 0;
        if (rem > 0) cdCls = ' on-cooldown';
      }
      return `<div class="hud-slot ${i === player.activeHotbar ? 'active' : ''}${cdCls}" title="${item ? item.name : `Spell slot ${i + 1}`}">${item ? item.name?.substring(0, 4) : `S${i + 1}`}</div>`;
    }).join('');
  }

  function updateHudWeapon() {
    const el = document.getElementById('hud-weapon');
    if (!el) return;
    const w = player.weapon;
    if (!w) { el.classList.add('hidden'); return; }
    el.classList.remove('hidden');
    const bonus = getWeaponBonus();
    el.innerHTML = `<span class="hud-weapon-label">⚔</span> ${w.name}${bonus.atk ? ` +${bonus.atk}` : ''}`;
  }

  function toggleMenu() {
    if (cutscene || gameState === STATE.TUTORIAL || gameState === STATE.CHARACTER_CREATE || gameState === STATE.RACE_SELECT || gameState === STATE.CARD_PICK || gameState === STATE.SHOP || gameState === STATE.GAME_OVER) return;
    menuOpen = !menuOpen;
    document.getElementById('menu-panel').classList.toggle('hidden', !menuOpen);
    if (menuOpen) {
      renderMenu();
      announce('Game paused — inventory open');
    } else {
      announce('Game resumed');
    }
  }

  function renderMenu() {
    autoEquipBestWeapon(true);
    autoEquipBestArmor();
    ensureWeapon();
    const w = player.weapon;
    const bonus = getWeaponBonus();
    document.getElementById('weapon-slot').innerHTML = w
      ? `<span class="weapon-name">${w.name}</span><span class="weapon-stats">+${bonus.atk} ATK${bonus.magic ? ` · +${bonus.magic} MAG` : ''}</span>`
      : 'Empty';

    const slots = ['head', 'body', 'legs'];
    const labels = { head: 'Head', body: 'Body', legs: 'Legs' };
    document.getElementById('armor-slots').innerHTML = slots.map(s => {
      const a = player.armor[s];
      return `<div class="armor-slot ${a ? 'filled' : ''}">${a ? `<span>${a.name.substring(0, 8)}</span><small>+${a.def}</small>` : labels[s]}</div>`;
    }).join('');

    document.getElementById('menu-hotbar').innerHTML = player.hotbar.map((item, i) =>
      `<div class="hotbar-slot ${item ? 'filled' : ''} ${i === player.activeHotbar ? 'active' : ''}">${item ? formatItemLabel(item) : `Spell ${i + 1}`}</div>`
    ).join('');

    document.getElementById('inv-grid').innerHTML = player.inventory.length
      ? player.inventory.map(it => `<div class="inv-item ${it.type || ''}">${formatItemLabel(it)}</div>`).join('')
      : '<div class="inv-item empty">Empty</div>';

    document.getElementById('stats-list').innerHTML = `
      <div class="stat-row"><span>HP</span><span>${Math.floor(player.hp)} / ${player.maxHp}</span></div>
      <div class="stat-row"><span>Weapon</span><span>${w?.name || 'None'}</span></div>
      <div class="stat-row"><span>Attack</span><span>${player.atk} + ${bonus.atk} = ${getTotalAttack()}</span></div>
      <div class="stat-row"><span>Magic</span><span>${Math.floor((player.magic + bonus.magic) * player.magicMult)}</span></div>
      <div class="stat-row"><span>Defense</span><span>${player.defense}</span></div>
      <div class="stat-row"><span>Speed</span><span>${player.moveSpeed.toFixed(1)}</span></div>
      <div class="stat-row"><span>Race</span><span>${player.race || 'None'}</span></div>
      <div class="stat-row"><span>Wave</span><span>${currentWave}</span></div>
      ${player.race === 'ghoul' ? `<div class="stat-row"><span>Dark Magic</span><span>${Math.floor(player.magic * player.magicMult)}</span></div>` : ''}
      ${player.regenRate ? `<div class="stat-row"><span>Regen</span><span>${player.regenRate}/s</span></div>` : ''}
      <div class="stat-row"><span>Gold</span><span>${player.gold}</span></div>
      <div class="stat-row"><span>Biome</span><span>${MAP_BIOMES[mapBiome]?.name || '—'}</span></div>
      ${getUnlockedSpecialTypes(currentWave).length ? `<div class="stat-row"><span>Enemies</span><span>${getUnlockedSpecialTypes(currentWave).join(', ')}</span></div>` : ''}
    `;

    const avCanvas = document.getElementById('avatar-canvas');
    if (avCanvas) {
      const avCtx = avCanvas.getContext('2d');
      C.setup(avCtx);
      avCtx.clearRect(0, 0, avCanvas.width, avCanvas.height);
      avCtx.fillStyle = '#120820';
      avCtx.fillRect(0, 0, avCanvas.width, avCanvas.height);
      const bob = Math.sin(animFrame * 0.08) * 1;
      C.drawHero(avCtx, {
        x: (avCanvas.width - PLAYER_W) / 2,
        y: Math.max(0, avCanvas.height - PLAYER_H) + bob,
        w: PLAYER_W, h: PLAYER_H,
        facing: 1, anim: 'idle', animTimer: animFrame,
        forceView: 'front',
        vx: 0,
        race: player.race,
        appearance: { ...(player.appearance || DEFAULT_APPEARANCE) },
        armor: player.armor,
        weapon: player.weapon,
        blocking: false,
      }, RACES, animFrame);
    }
  }

  function announce(msg) {
    const el = document.getElementById('live-region');
    if (el) el.textContent = msg;
  }

  /* ─── Game Loop ─── */
  let gamePaused = false;

  function update() {
    animFrame++;
    if (cutscene) {
      updateBossCutscene();
      updateCamera();
      updateParticles();
      updateHudHotbar();
      updateHudWeapon();
      updateHpBar();
      clearJustKeys();
      return;
    }
    if (!menuOpen && isCombatGameplay()) {
      updatePlayer();
      updateEnemies();
      if (gameState === STATE.MAIN && waveActive) {
        updateCorruptionHazards();
        updateMapSpikes();
        trackPlayerStillnessForMapBoss();
      }
      updateProjectiles();
      updateParticles();
    }
    if (!cutscene && pendingWaveComplete && gameState === STATE.MAIN && waveActive) {
      pendingWaveComplete = false;
      if (countLivingEnemies() <= 0) onWaveComplete();
    }
    if (gameState === STATE.CHARACTER_CREATE) {
      renderCharacterPreview();
    }
    updateHudHotbar();
    updateHudWeapon();
    updateHpBar();
    clearJustKeys();
  }

  function loop(timestamp) {
    if (!lastTime) lastTime = timestamp;
    if (!gamePaused) {
      try {
        update();
        render();
      } catch (err) {
        console.error('Game loop error:', err);
        pendingWaveComplete = false;
      }
    }
    requestAnimationFrame(loop);
  }

  /* ─── Init ─── */
  let gameStarted = false;

  function init() {
    buildTutorialMap();
    updateHpBar();
    document.getElementById('skip-tutorial')?.addEventListener('click', skipTutorial);
    announce('Welcome! Complete the tutorial to begin — or skip if you already know the controls.');
    requestAnimationFrame(loop);
  }

  window.joinUntitledWaveGame = function () {
    if (!gameStarted) {
      gameStarted = true;
      init();
    }
    gamePaused = false;
  };

  window.pauseUntitledWaveGame = function () {
    gamePaused = true;
    keys = {};
    keysJust = {};
  };

  window.resumeUntitledWaveGame = function () {
    if (gameStarted) gamePaused = false;
  };
})();
