(function (global) {
  'use strict';

  var PhoenixFizz = (global.PhoenixFizz = global.PhoenixFizz || {});

  global.addEventListener('DOMContentLoaded', function () {
    var cfg = PhoenixFizz.Config;
    var audio = PhoenixFizz.Audio;
    var renderer = PhoenixFizz.Renderer;
    var Game = PhoenixFizz.Game;

    var canvas = document.getElementById('game-canvas');
    var ctx = canvas.getContext('2d');

    var hudScore = document.getElementById('hud-score');
    var hudBest = document.getElementById('hud-best');
    var hudStreakPill = document.getElementById('hud-streak-pill');
    var hudStreak = document.getElementById('hud-streak');
    var hudWave = document.getElementById('hud-wave');
    var hudWaveProgress = document.getElementById('hud-wave-progress');
    var hudFeathers = document.getElementById('hud-feathers');

    var titleBest = document.getElementById('title-best');
    var overlayTitle = document.getElementById('overlay-title');
    var overlayPause = document.getElementById('overlay-pause');
    var overlayGameover = document.getElementById('overlay-gameover');

    var btnStart = document.getElementById('btn-start');
    var btnPause = document.getElementById('btn-pause');
    var btnMute = document.getElementById('btn-mute');
    var iconSoundOn = document.getElementById('icon-sound-on');
    var iconSoundOff = document.getElementById('icon-sound-off');

    var btnResume = document.getElementById('btn-resume');
    var btnPauseRestart = document.getElementById('btn-pause-restart');
    var btnPauseMute = document.getElementById('btn-pause-mute');
    var btnRestart = document.getElementById('btn-restart');

    var btnSwap = document.getElementById('btn-swap');
    var btnDrop = document.getElementById('btn-drop');
    var swatchCurrent = document.getElementById('swatch-current');
    var nameCurrent = document.getElementById('name-current');
    var swatchNext = document.getElementById('swatch-next');
    var nameNext = document.getElementById('name-next');
    var goldenPct = document.getElementById('golden-pct');
    var goldenFill = document.getElementById('golden-fill');

    var gameoverRank = document.getElementById('gameover-rank');
    var gameoverRankNote = document.getElementById('gameover-rank-note');
    var gameoverScore = document.getElementById('gameover-score');
    var gameoverNewBest = document.getElementById('gameover-new-best');
    var statTubs = document.getElementById('stat-tubs');
    var statStreak = document.getElementById('stat-streak');
    var statSoaps = document.getElementById('stat-soaps');
    var statRings = document.getElementById('stat-rings');
    var statWave = document.getElementById('stat-wave');

    var featherNodes = [];

    function initFeathers() {
      hudFeathers.innerHTML = '';
      featherNodes = [];
      for (var i = 0; i < cfg.PHYSICS.MAX_LIVES; i++) {
        var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('class', 'feather-icon');
        svg.setAttribute('aria-hidden', 'true');
        var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute(
          'd',
          'M19.5 3.5c-5.5.4-10.2 3.3-12.9 8.1l3.1 1.1-4.1 2.2c-.7 1.7-1.1 3.6-1.2 5.6l1.7.2c.6-2 1.5-3.6 2.8-4.9 4.7-.5 9.1-4.1 10.6-12.3z'
        );
        path.setAttribute('fill', '#E86A4A');
        svg.appendChild(path);
        hudFeathers.appendChild(svg);
        featherNodes.push(svg);
      }
    }

    function updateSwatch(el, scent) {
      el.style.background =
        'radial-gradient(circle at 30% 30%, ' +
        scent.secondary +
        ' 0%, ' +
        scent.primary +
        ' 60%, ' +
        scent.accent +
        ' 100%)';
    }

    function renderHud(snap) {
      hudScore.textContent = snap.score.toLocaleString();
      hudBest.textContent = snap.bestScore.toLocaleString();
      titleBest.textContent = snap.bestScore.toLocaleString();
      hudWave.textContent = String(snap.wave);
      hudWaveProgress.textContent = snap.tubsClearedInWave + '/' + snap.tubsToClear;

      if (snap.streak >= 2) {
        hudStreakPill.hidden = false;
        hudStreak.textContent = '×' + snap.multiplier + ' (' + snap.streak + ')';
      } else {
        hudStreakPill.hidden = true;
      }

      for (var i = 0; i < featherNodes.length; i++) {
        if (i < snap.lives) {
          featherNodes[i].classList.remove('feather-icon--lost');
        } else {
          featherNodes[i].classList.add('feather-icon--lost');
        }
      }

      var curScent = cfg.getScentById(snap.currentBomb);
      var nxtScent = cfg.getScentById(snap.nextBomb);
      updateSwatch(swatchCurrent, curScent);
      nameCurrent.textContent = curScent.name;
      updateSwatch(swatchNext, nxtScent);
      nameNext.textContent = nxtScent.name;

      var pct = Math.min(100, Math.round((snap.goldenCharge / snap.goldenMax) * 100));
      if (curScent.isGolden) {
        pct = 100;
      }
      goldenPct.textContent = curScent.isGolden ? 'READY!' : pct + '%';
      goldenFill.style.width = pct + '%';
    }

    function renderMode(mode, snap) {
      overlayTitle.hidden = mode !== 'title';
      overlayPause.hidden = mode !== 'paused';
      overlayGameover.hidden = mode !== 'gameover';

      btnPause.disabled = mode !== 'playing' && mode !== 'paused';

      if (mode === 'gameover') {
        var rank = cfg.getRankForScore(snap.score);
        gameoverRank.textContent = rank.title;
        gameoverRankNote.textContent = rank.note;
        gameoverScore.textContent = snap.score.toLocaleString();
        gameoverNewBest.hidden = !snap.isNewBest;
        statTubs.textContent = String(snap.tubsPampered);
        statStreak.textContent = String(snap.bestStreak);
        statSoaps.textContent = String(snap.soapsCollected);
        statRings.textContent = String(snap.ringShots);
        statWave.textContent = String(snap.wave);
      }
    }

    function setSvgHidden(el, shouldHide) {
      if (shouldHide) {
        el.setAttribute('hidden', '');
      } else {
        el.removeAttribute('hidden');
      }
    }

    function syncMuteUi() {
      var muted = audio.isMuted();
      setSvgHidden(iconSoundOn, muted);
      setSvgHidden(iconSoundOff, !muted);
      btnPauseMute.textContent = muted ? 'Sound: Off' : 'Sound: On';
    }

    function toggleMute() {
      audio.setMuted(!audio.isMuted());
      if (!audio.isMuted()) {
        audio.unlock();
      }
      syncMuteUi();
    }

    function blurActiveElement() {
      if (document.activeElement && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
      }
    }

    function resizeCanvasDpr() {
      var dpr = Math.min(2, global.devicePixelRatio || 1);
      var targetW = Math.round(cfg.WIDTH * dpr);
      var targetH = Math.round(cfg.HEIGHT * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function clientToLogical(clientX, clientY) {
      var rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) {
        return { x: cfg.WIDTH * 0.5, y: 138 };
      }
      return {
        x: ((clientX - rect.left) / rect.width) * cfg.WIDTH,
        y: ((clientY - rect.top) / rect.height) * cfg.HEIGHT
      };
    }

    var game = Game.createGame({
      onHudUpdate: renderHud,
      onModeChange: renderMode
    });

    initFeathers();
    resizeCanvasDpr();
    syncMuteUi();
    renderHud(game.getHudSnapshot());
    renderMode('title', game.getHudSnapshot());

    // Button listeners
    btnStart.addEventListener('click', function () {
      blurActiveElement();
      game.startGame();
    });

    btnRestart.addEventListener('click', function () {
      blurActiveElement();
      game.startGame();
    });

    btnPauseRestart.addEventListener('click', function () {
      blurActiveElement();
      game.startGame();
    });

    btnResume.addEventListener('click', function () {
      blurActiveElement();
      game.setPaused(false);
    });

    btnPause.addEventListener('click', function () {
      blurActiveElement();
      game.togglePause();
    });

    btnMute.addEventListener('click', function () {
      blurActiveElement();
      toggleMute();
    });

    btnPauseMute.addEventListener('click', function () {
      blurActiveElement();
      toggleMute();
    });

    btnSwap.addEventListener('click', function () {
      blurActiveElement();
      game.swapBombs();
    });

    btnDrop.addEventListener('click', function () {
      blurActiveElement();
      game.dropBomb();
    });

    // Canvas pointer controls
    canvas.addEventListener('pointermove', function (e) {
      var pos = clientToLogical(e.clientX, e.clientY);
      game.setPointerPosition(pos.x, pos.y);
    });

    canvas.addEventListener('pointerdown', function (e) {
      var pos = clientToLogical(e.clientX, e.clientY);
      game.setPointerPosition(pos.x, pos.y);
      if (e.button === 2) {
        game.swapBombs();
      } else {
        game.dropBomb();
      }
    });

    canvas.addEventListener('contextmenu', function (e) {
      e.preventDefault();
    });

    // Keyboard controls
    global.addEventListener('keydown', function (e) {
      if (
        e.code === 'Space' ||
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight'
      ) {
        e.preventDefault();
      }

      game.setKeyState(e.code, true);

      if (e.code === 'Space' && !e.repeat) {
        if (game.state.mode === 'playing') {
          game.dropBomb();
        }
      } else if ((e.code === 'KeyE' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') && !e.repeat) {
        game.swapBombs();
      } else if ((e.code === 'KeyP' || e.code === 'Escape') && !e.repeat) {
        game.togglePause();
      } else if (e.code === 'KeyM' && !e.repeat) {
        toggleMute();
      }
    });

    global.addEventListener('keyup', function (e) {
      game.setKeyState(e.code, false);
    });

    global.addEventListener('resize', resizeCanvasDpr);

    // Main animation loop
    var lastTime = performance.now();
    function frame(now) {
      var dt = (now - lastTime) / 1000;
      lastTime = now;
      game.update(dt);
      resizeCanvasDpr();
      renderer.render(ctx, game.state);
      global.requestAnimationFrame(frame);
    }
    global.requestAnimationFrame(frame);
  });
})(window);
