/* Untitled Games — lobby / join flow */

(() => {
  'use strict';

  let homeLobby;
  let waveSection;
  let familySection;
  let aboutSection;
  let leaveBtn;
  let leaveWrap;
  let navGames;
  let activeGameId = null;

  function pauseActiveGame() {
    if (activeGameId === 'wave') window.pauseUntitledWaveGame?.();
    if (activeGameId === 'family') window.resetUntitledFamilyGame?.();
  }

  function showLobby(scrollTop = true) {
    pauseActiveGame();
    activeGameId = null;
    document.body.classList.remove('in-game');
    homeLobby?.classList.remove('hidden');
    waveSection?.classList.add('hidden');
    familySection?.classList.add('hidden');
    aboutSection?.classList.remove('hidden');
    leaveWrap?.classList.add('hidden');
    if (scrollTop) window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function enterGame(gameId) {
    pauseActiveGame();
    activeGameId = gameId;
    document.body.classList.add('in-game');
    homeLobby?.classList.add('hidden');
    aboutSection?.classList.add('hidden');
    leaveWrap?.classList.remove('hidden');
    waveSection?.classList.toggle('hidden', gameId !== 'wave');
    familySection?.classList.toggle('hidden', gameId !== 'family');
    window.scrollTo(0, 0);
  }

  function joinWaveGame() {
    enterGame('wave');
    window.joinUntitledWaveGame?.();
    window.resumeUntitledWaveGame?.();
  }

  function joinFamilyGame() {
    enterGame('family');
    window.joinUntitledFamilyGame?.();
    window.resumeUntitledFamilyGame?.();
    familySection?.focus();
  }

  function init() {
    homeLobby = document.getElementById('home-lobby');
    waveSection = document.getElementById('untitled-wave-game');
    familySection = document.getElementById('untitled-family-game');
    aboutSection = document.getElementById('about-the-architect');
    leaveBtn = document.getElementById('leave-game-btn');
    leaveWrap = document.querySelector('.nav-leave-wrap');
    navGames = document.getElementById('nav-games');

    document.querySelector('a[href="#about-the-architect"]')?.addEventListener('click', e => {
      if (document.body.classList.contains('in-game')) {
        e.preventDefault();
        showLobby(false);
        requestAnimationFrame(() => {
          aboutSection?.scrollIntoView({ behavior: 'smooth' });
        });
      }
    });

    document.querySelectorAll('[data-join="wave"]').forEach(btn => {
      btn.addEventListener('click', joinWaveGame);
    });

    document.querySelectorAll('[data-join="family"]').forEach(btn => {
      btn.addEventListener('click', joinFamilyGame);
    });

    document.getElementById('family-member-bar')?.addEventListener('click', e => {
      const chip = e.target.closest('.family-member-chip');
      if (!chip) return;
      window.switchFamilyMember?.(Number(chip.dataset.member));
    });

    leaveBtn?.addEventListener('click', () => showLobby(true));

    navGames?.addEventListener('click', e => {
      if (document.body.classList.contains('in-game')) {
        e.preventDefault();
        showLobby(true);
      }
    });

    document.querySelector('.site-nav-brand')?.addEventListener('click', e => {
      if (document.body.classList.contains('in-game')) {
        e.preventDefault();
        showLobby(true);
      }
    });

    showLobby(false);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
