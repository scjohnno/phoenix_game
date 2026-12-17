(function (global) {
  'use strict';

  var PhoenixFizz = (global.PhoenixFizz = global.PhoenixFizz || {});

  function createGame(callbacks) {
    var cfg = PhoenixFizz.Config;
    var audio = PhoenixFizz.Audio;
    var cb = callbacks || {};

    var state = {
      mode: 'title', // 'title' | 'playing' | 'paused' | 'gameover'
      time: 0,
      score: 0,
      bestScore: loadBestScore(),
      isNewBest: false,
      wave: 1,
      tubsClearedInWave: 0,
      lives: cfg.PHYSICS.MAX_LIVES,
      streak: 0,
      bestStreak: 0,
      tubsPampered: 0,
      soapsCollected: 0,
      ringShots: 0,
      goldenCharge: 0,
      currentBomb: 'lavender',
      nextBomb: 'citrus',
      dropCooldown: 0,
      spawnTimer: 1.0,
      ringTimer: 3.5,
      shake: 0,
      waveBanner: null,
      phoenix: {
        x: cfg.WIDTH * 0.5,
        y: 138,
        vx: 0,
        vy: 0,
        facing: 1,
        tilt: 0,
        wingPhase: 0,
        trail: []
      },
      tubs: [],
      bombs: [],
      particles: [],
      soaps: [],
      rings: [],
      popups: []
    };

    var input = {
      keys: {},
      pointerActive: false,
      pointerX: cfg.WIDTH * 0.5,
      pointerY: 138
    };

    function loadBestScore() {
      try {
        var raw = global.localStorage.getItem(cfg.STORAGE_KEY);
        var parsed = parseInt(raw, 10);
        return isNaN(parsed) ? 0 : parsed;
      } catch (e) {
        return 0;
      }
    }

    function saveBestScore(val) {
      try {
        global.localStorage.setItem(cfg.STORAGE_KEY, String(val));
      } catch (e) {
        // Ignore storage errors cleanly
      }
    }

    function notifyHud() {
      if (typeof cb.onHudUpdate === 'function') {
        cb.onHudUpdate(getHudSnapshot());
      }
    }

    function notifyMode() {
      if (typeof cb.onModeChange === 'function') {
        cb.onModeChange(state.mode, getHudSnapshot());
      }
    }

    function getActiveScents() {
      var waveCfg = cfg.getWaveConfig(state.wave);
      return cfg.SCENTS.slice(0, waveCfg.scentCount);
    }

    function pickNextScent(excludeId) {
      var activeScents = getActiveScents();
      var needed = [];
      for (var i = 0; i < state.tubs.length; i++) {
        var tub = state.tubs[i];
        if (!tub.fizzed) {
          needed.push(tub.scentId);
        }
      }

      if (needed.length > 0 && Math.random() < 0.72) {
        var preferred = [];
        for (var j = 0; j < needed.length; j++) {
          if (needed[j] !== excludeId) {
            preferred.push(needed[j]);
          }
        }
        var pool = preferred.length > 0 ? preferred : needed;
        return pool[Math.floor(Math.random() * pool.length)];
      }

      var idx = Math.floor(Math.random() * activeScents.length);
      return activeScents[idx].id;
    }

    function resetRun() {
      state.score = 0;
      state.isNewBest = false;
      state.wave = 1;
      state.tubsClearedInWave = 0;
      state.lives = cfg.PHYSICS.MAX_LIVES;
      state.streak = 0;
      state.bestStreak = 0;
      state.tubsPampered = 0;
      state.soapsCollected = 0;
      state.ringShots = 0;
      state.goldenCharge = 0;
      state.dropCooldown = 0;
      state.spawnTimer = 0.7;
      state.ringTimer = 3.2;
      state.shake = 0;

      state.tubs = [];
      state.bombs = [];
      state.particles = [];
      state.soaps = [];
      state.rings = [];
      state.popups = [];

      state.phoenix.x = cfg.WIDTH * 0.5;
      state.phoenix.y = 138;
      state.phoenix.vx = 0;
      state.phoenix.vy = 0;
      state.phoenix.facing = 1;
      state.phoenix.tilt = 0;
      state.phoenix.trail = [];

      var firstScents = getActiveScents();
      state.currentBomb = firstScents[0].id;
      state.nextBomb = firstScents[Math.min(1, firstScents.length - 1)].id;

      var waveCfg = cfg.getWaveConfig(1);
      state.waveBanner = {
        waveNumber: 1,
        title: waveCfg.title,
        timer: 2.3,
        duration: 2.3
      };

      spawnTub();
    }

    function startGame() {
      audio.unlock();
      resetRun();
      state.mode = 'playing';
      notifyMode();
      notifyHud();
    }

    function togglePause() {
      if (state.mode === 'playing') {
        state.mode = 'paused';
        notifyMode();
      } else if (state.mode === 'paused') {
        audio.unlock();
        state.mode = 'playing';
        notifyMode();
      }
    }

    function setPaused(shouldPause) {
      if (shouldPause && state.mode === 'playing') {
        state.mode = 'paused';
        notifyMode();
      } else if (!shouldPause && state.mode === 'paused') {
        audio.unlock();
        state.mode = 'playing';
        notifyMode();
      }
    }

    function addScore(points) {
      state.score += points;
      if (state.score > state.bestScore) {
        state.bestScore = state.score;
        state.isNewBest = true;
        saveBestScore(state.bestScore);
      }
    }

    function addGoldenCharge(amount) {
      if (state.currentBomb === cfg.GOLDEN_SCENT.id) {
        return;
      }
      state.goldenCharge += amount;
      if (state.goldenCharge >= cfg.PHYSICS.GOLDEN_CHARGE_MAX) {
        state.goldenCharge = 0;
        if (state.currentBomb !== cfg.GOLDEN_SCENT.id) {
          state.nextBomb = state.currentBomb;
          state.currentBomb = cfg.GOLDEN_SCENT.id;
        }
        addPopup(state.phoenix.x, state.phoenix.y - 36, 'GOLDEN PHOENIX READY!', '#FFD166', 18);
        spawnParticles(state.phoenix.x, state.phoenix.y, 18, 'ember', '#FFD166', 130);
        audio.playWaveClear();
      }
    }

    function getStreakMultiplier() {
      var steps = cfg.STREAK_MULTIPLIERS;
      var idx = Math.min(steps.length - 1, Math.floor(state.streak / 2));
      return steps[idx];
    }

    function addPopup(x, y, text, color, size) {
      state.popups.push({
        x: Math.max(70, Math.min(cfg.WIDTH - 70, x)),
        y: y,
        vy: -38,
        text: text,
        color: color || '#FFF8F0',
        size: size || 16,
        life: 1.15,
        maxLife: 1.15
      });
    }

    function spawnParticles(x, y, count, kind, color, speedScale) {
      var scale = speedScale || 100;
      for (var i = 0; i < count; i++) {
        var ang = Math.random() * Math.PI * 2;
        var spd = (0.25 + Math.random() * 0.75) * scale;
        state.particles.push({
          x: x,
          y: y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - (kind === 'bubble' || kind === 'foam' ? 50 : 15),
          r: kind === 'bubble' ? 3 + Math.random() * 5 : 2.5 + Math.random() * 4,
          kind: kind,
          color: color,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 6,
          life: 0.45 + Math.random() * 0.55,
          maxLife: 1.0
        });
      }
    }

    function spawnTub() {
      var waveCfg = cfg.getWaveConfig(state.wave);
      var activeScents = getActiveScents();
      var fromLeft = Math.random() < 0.5;
      var speed =
        waveCfg.tubSpeed[0] + Math.random() * (waveCfg.tubSpeed[1] - waveCfg.tubSpeed[0]);
      var spawnX = fromLeft ? -72 : cfg.WIDTH + 72;

      // Enforce horizontal spacing so tubs traveling in the same direction never overlap
      for (var i = 0; i < state.tubs.length; i++) {
        var existing = state.tubs[i];
        if ((fromLeft && existing.vx > 0 && existing.x < 115) || (!fromLeft && existing.vx < 0 && existing.x > cfg.WIDTH - 115)) {
          fromLeft = !fromLeft;
          spawnX = fromLeft ? -72 : cfg.WIDTH + 72;
          break;
        }
      }

      var isVip = Math.random() < waveCfg.vipChance;
      var scent = activeScents[Math.floor(Math.random() * activeScents.length)];

      state.tubs.push({
        x: spawnX,
        y: cfg.TUB_Y,
        vx: fromLeft ? speed : -speed,
        width: isVip ? 116 : 104,
        height: 44,
        scentId: scent.id,
        isVip: isVip,
        hitsNeeded: isVip ? 2 : 1,
        hitsDone: 0,
        fizzed: false,
        fizzColor: null,
        foamColor: null,
        phase: Math.random() * Math.PI * 2
      });
    }

    function maybeSpawnRing() {
      if (state.rings.length >= 2) {
        return;
      }
      var waveCfg = cfg.getWaveConfig(state.wave);
      if (Math.random() > waveCfg.ringChance) {
        return;
      }
      var x = 150 + Math.random() * (cfg.WIDTH - 300);
      var y = 265 + Math.random() * 120;
      state.rings.push({
        x: x,
        y: y,
        rx: 34,
        ry: 14,
        phase: Math.random() * Math.PI * 2,
        life: 11
      });
    }

    function spawnSoap(x, y, scentId) {
      state.soaps.push({
        x: x,
        y: y,
        vy: -54,
        scentId: scentId,
        phase: Math.random() * Math.PI * 2,
        life: 9.5
      });
    }

    function swapBombs() {
      if (state.mode !== 'playing') {
        return;
      }
      audio.unlock();
      var temp = state.currentBomb;
      state.currentBomb = state.nextBomb;
      state.nextBomb = temp;
      audio.playSwap();
      spawnParticles(state.phoenix.x, state.phoenix.y + 18, 6, 'ember', '#FFE5B4', 65);
      notifyHud();
    }

    function dropBomb() {
      if (state.mode !== 'playing' || state.dropCooldown > 0) {
        return;
      }
      audio.unlock();

      var scentId = state.currentBomb;
      state.bombs.push({
        x: state.phoenix.x + state.phoenix.facing * 4,
        y: state.phoenix.y + 24,
        vx: state.phoenix.vx * cfg.PHYSICS.BOMB_VX_INHERIT,
        vy: 65,
        r: cfg.PHYSICS.BOMB_RADIUS,
        rot: 0,
        vrot: state.phoenix.facing * 3.2,
        scentId: scentId,
        dropY: state.phoenix.y,
        ringBoosted: false
      });

      state.currentBomb = state.nextBomb;
      state.nextBomb = pickNextScent(state.currentBomb);
      state.dropCooldown = cfg.PHYSICS.DROP_COOLDOWN;

      audio.playDrop();
      spawnParticles(state.phoenix.x, state.phoenix.y + 22, 5, 'ember', '#FFD166', 55);
      notifyHud();
    }

    function completeTubFizz(tub, scent, isMatch, isHighDrop, isRingBoosted, isGolden) {
      tub.fizzed = true;
      tub.fizzColor = scent.primary;
      tub.foamColor = scent.foam;
      state.tubsPampered += 1;
      state.tubsClearedInWave += 1;

      if (isGolden) {
        state.streak += 1;
        if (state.streak > state.bestStreak) {
          state.bestStreak = state.streak;
        }
        var gPts = 250;
        addScore(gPts);
        addPopup(tub.x, tub.y - 34, '+' + gPts + ' GOLDEN FIZZ!', '#FFD166', 18);
        spawnParticles(tub.x, tub.y, 24, 'bubble', '#FFD166', 160);
        spawnParticles(tub.x, tub.y, 14, 'foam', '#FFF9DB', 120);
        spawnSoap(tub.x, tub.y - 18, tub.scentId);
      } else if (isMatch) {
        state.streak += 1;
        if (state.streak > state.bestStreak) {
          state.bestStreak = state.streak;
        }
        var mult = getStreakMultiplier();
        var base = 120;
        if (isHighDrop) {
          base += 40;
        }
        if (tub.isVip) {
          base += 200;
        }
        var total = Math.round(base * mult * (isRingBoosted ? 2 : 1));
        addScore(total);
        addGoldenCharge(tub.isVip ? 28 : 22);

        var label = '+' + total + (tub.isVip ? ' VIP JACKPOT!' : isHighDrop ? ' HIGH DROP!' : ' PERFECT!');
        addPopup(tub.x, tub.y - 34, label, scent.foam, tub.isVip ? 18 : 16);
        spawnParticles(tub.x, tub.y, 20, 'bubble', scent.primary, 145);
        spawnParticles(tub.x, tub.y, 14, 'foam', scent.foam, 110);
        spawnParticles(tub.x, tub.y, 8, 'petal', scent.secondary, 125);
        audio.playFizz(true, state.streak);

        if (tub.isVip || isRingBoosted || Math.random() < 0.65) {
          spawnSoap(tub.x, tub.y - 18, tub.scentId);
        }
      } else {
        state.streak = 0;
        var softPts = isRingBoosted ? 100 : 50;
        addScore(softPts);
        addGoldenCharge(8);
        addPopup(tub.x, tub.y - 30, '+' + softPts + ' Lovely Fizz!', '#FFF8F0', 15);
        spawnParticles(tub.x, tub.y, 14, 'bubble', scent.primary, 110);
        spawnParticles(tub.x, tub.y, 8, 'foam', scent.foam, 90);
        audio.playFizz(false, 0);
      }

      checkWaveProgress();
    }

    function handleBombHitTub(bomb, tub) {
      var scent = cfg.getScentById(bomb.scentId);
      var isHighDrop = bomb.dropY < 135;

      if (scent.isGolden) {
        state.shake = 7;
        audio.playGoldenBurst();
        completeTubFizz(tub, scent, true, isHighDrop, bomb.ringBoosted, true);

        // Splash nearby un-fizzed tubs within 230px
        for (var i = 0; i < state.tubs.length; i++) {
          var other = state.tubs[i];
          if (other !== tub && !other.fizzed && Math.abs(other.x - tub.x) <= 230) {
            completeTubFizz(other, scent, true, false, false, true);
          }
        }
        return;
      }

      var isMatch = bomb.scentId === tub.scentId;
      tub.hitsDone += 1;

      if (tub.hitsDone >= tub.hitsNeeded) {
        completeTubFizz(tub, scent, isMatch, isHighDrop, bomb.ringBoosted, false);
      } else {
        // First hit on a VIP 2-hit tub
        if (isMatch) {
          state.streak += 1;
          if (state.streak > state.bestStreak) {
            state.bestStreak = state.streak;
          }
          var hitPts = Math.round(90 * getStreakMultiplier() * (bomb.ringBoosted ? 2 : 1));
          addScore(hitPts);
          addGoldenCharge(14);
          addPopup(tub.x, tub.y - 30, '+' + hitPts + ' VIP 1/2!', '#FFD166', 15);
          audio.playFizz(true, state.streak);
        } else {
          state.streak = 0;
          var mildPts = bomb.ringBoosted ? 80 : 40;
          addScore(mildPts);
          addGoldenCharge(6);
          addPopup(tub.x, tub.y - 30, '+' + mildPts + ' Fizz 1/2', '#FFF8F0', 14);
          audio.playFizz(false, 0);
        }
        spawnParticles(tub.x, tub.y, 12, 'bubble', scent.primary, 100);
      }
    }

    function checkWaveProgress() {
      var waveCfg = cfg.getWaveConfig(state.wave);
      if (state.tubsClearedInWave >= waveCfg.tubsToClear) {
        var bonus = 300 * state.wave;
        addScore(bonus);
        state.wave += 1;
        state.tubsClearedInWave = 0;

        if (state.lives < cfg.PHYSICS.MAX_LIVES) {
          state.lives += 1;
          addPopup(state.phoenix.x, state.phoenix.y + 30, '+1 PHOENIX FEATHER!', '#FFD166', 16);
        }

        var nextCfg = cfg.getWaveConfig(state.wave);
        state.waveBanner = {
          waveNumber: state.wave,
          title: nextCfg.title,
          timer: 2.5,
          duration: 2.5
        };
        addPopup(cfg.WIDTH * 0.5, 165, 'WAVE CLEAR! +' + bonus, '#FFD166', 20);
        audio.playWaveClear();
      }
    }

    function updatePhoenix(dt) {
      var p = state.phoenix;
      var dx = 0;
      var dy = 0;

      if (input.keys['ArrowLeft'] || input.keys['KeyA']) dx -= 1;
      if (input.keys['ArrowRight'] || input.keys['KeyD']) dx += 1;
      if (input.keys['ArrowUp'] || input.keys['KeyW']) dy -= 1;
      if (input.keys['ArrowDown'] || input.keys['KeyS']) dy += 1;

      if (dx !== 0 || dy !== 0) {
        input.pointerActive = false;
        var len = Math.hypot(dx, dy);
        dx /= len;
        dy /= len;
        p.vx = dx * cfg.PHYSICS.PHOENIX_SPEED_X;
        p.vy = dy * cfg.PHYSICS.PHOENIX_SPEED_Y;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      } else if (input.pointerActive) {
        var targetX = Math.max(46, Math.min(cfg.WIDTH - 46, input.pointerX));
        var targetY = Math.max(cfg.MIN_Y, Math.min(cfg.MAX_Y, input.pointerY));
        var diffX = targetX - p.x;
        var diffY = targetY - p.y;
        var lerp = Math.min(1, dt * 11);
        var prevX = p.x;
        var prevY = p.y;
        p.x += diffX * lerp;
        p.y += diffY * lerp;
        p.vx = (p.x - prevX) / Math.max(dt, 0.001);
        p.vy = (p.y - prevY) / Math.max(dt, 0.001);
      } else {
        p.vx *= Math.pow(0.001, dt);
        p.vy *= Math.pow(0.001, dt);
      }

      p.x = Math.max(46, Math.min(cfg.WIDTH - 46, p.x));
      p.y = Math.max(cfg.MIN_Y, Math.min(cfg.MAX_Y, p.y));

      if (Math.abs(p.vx) > 22) {
        p.facing = p.vx > 0 ? 1 : -1;
      }
      var targetTilt = Math.max(-0.24, Math.min(0.24, p.vx * 0.00045));
      p.tilt += (targetTilt - p.tilt) * Math.min(1, dt * 10);

      var flapSpeed = 7.5 + Math.min(6, Math.hypot(p.vx, p.vy) * 0.012);
      p.wingPhase += dt * flapSpeed;

      p.trail.unshift({ x: p.x, y: p.y });
      if (p.trail.length > 9) {
        p.trail.pop();
      }
    }

    function updateIdleTitle(dt) {
      var p = state.phoenix;
      p.x = cfg.WIDTH * 0.5 + Math.sin(state.time * 0.9) * 190;
      p.y = 142 + Math.sin(state.time * 1.8) * 22;
      var dx = Math.cos(state.time * 0.9) * 190 * 0.9;
      p.facing = dx >= 0 ? 1 : -1;
      p.tilt = Math.max(-0.18, Math.min(0.18, dx * 0.0008));
      p.wingPhase += dt * 8.2;
      p.trail.unshift({ x: p.x, y: p.y });
      if (p.trail.length > 9) {
        p.trail.pop();
      }
    }

    function update(dtRaw) {
      var dt = Math.min(0.05, Math.max(0, dtRaw));
      state.time += dt;

      if (state.mode === 'title') {
        updateIdleTitle(dt);
        return;
      }
      if (state.mode !== 'playing') {
        return;
      }

      if (state.dropCooldown > 0) {
        state.dropCooldown = Math.max(0, state.dropCooldown - dt);
      }
      if (state.shake > 0) {
        state.shake = Math.max(0, state.shake - dt * 18);
      }
      if (state.waveBanner) {
        state.waveBanner.timer -= dt;
        if (state.waveBanner.timer <= 0) {
          state.waveBanner = null;
        }
      }

      updatePhoenix(dt);

      // Spawners
      var waveCfg = cfg.getWaveConfig(state.wave);
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        spawnTub();
        state.spawnTimer = waveCfg.spawnInterval * (0.85 + Math.random() * 0.3);
      }

      state.ringTimer -= dt;
      if (state.ringTimer <= 0) {
        maybeSpawnRing();
        state.ringTimer = 4.6 + Math.random() * 2.4;
      }

      // Update rings
      for (var r = state.rings.length - 1; r >= 0; r--) {
        state.rings[r].life -= dt;
        if (state.rings[r].life <= 0) {
          state.rings.splice(r, 1);
        }
      }

      // Update bombs
      for (var b = state.bombs.length - 1; b >= 0; b--) {
        var bomb = state.bombs[b];
        bomb.vy += cfg.PHYSICS.GRAVITY * dt;
        bomb.x += bomb.vx * dt;
        bomb.y += bomb.vy * dt;
        bomb.rot += bomb.vrot * dt;

        // Subtle effervescent fall trail
        if (Math.random() < 0.45) {
          var bScent = cfg.getScentById(bomb.scentId);
          state.particles.push({
            x: bomb.x + (Math.random() - 0.5) * 8,
            y: bomb.y - 6,
            vx: (Math.random() - 0.5) * 20,
            vy: -20 - Math.random() * 20,
            r: 2.5 + Math.random() * 2,
            kind: 'bubble',
            color: bScent.secondary,
            life: 0.32,
            maxLife: 0.32
          });
        }

        // Check bubble ring pass-through
        if (!bomb.ringBoosted) {
          for (var ri = state.rings.length - 1; ri >= 0; ri--) {
            var ring = state.rings[ri];
            var bobY = ring.y + Math.sin(state.time * 2.5 + ring.phase) * 7;
            if (Math.abs(bomb.x - ring.x) < ring.rx + 8 && Math.abs(bomb.y - bobY) < ring.ry + 12) {
              bomb.ringBoosted = true;
              state.ringShots += 1;
              addGoldenCharge(12);
              addPopup(ring.x, bobY - 18, 'RING SHOT ×2!', '#9BF6FF', 16);
              spawnParticles(ring.x, bobY, 16, 'bubble', '#9BF6FF', 135);
              audio.playRingPass();
              state.rings.splice(ri, 1);
              break;
            }
          }
        }

        // Check tub rim collision
        var hitTub = null;
        if (bomb.y >= cfg.TUB_Y - 10 && bomb.y <= cfg.TUB_Y + 32) {
          for (var ti = 0; ti < state.tubs.length; ti++) {
            var tub = state.tubs[ti];
            if (!tub.fizzed && Math.abs(bomb.x - tub.x) <= tub.width * 0.48) {
              hitTub = tub;
              break;
            }
          }
        }

        if (hitTub) {
          handleBombHitTub(bomb, hitTub);
          state.bombs.splice(b, 1);
          notifyHud();
          continue;
        }

        // Check floor splash miss
        if (bomb.y >= cfg.FLOOR_Y - 6) {
          var missScent = cfg.getScentById(bomb.scentId);
          state.streak = 0;
          spawnParticles(bomb.x, cfg.FLOOR_Y - 6, 10, 'foam', missScent.secondary, 85);
          audio.playMiss();
          state.bombs.splice(b, 1);
          notifyHud();
        }
      }

      // Update tubs
      for (var t = state.tubs.length - 1; t >= 0; t--) {
        var curTub = state.tubs[t];
        curTub.x += curTub.vx * dt;

        // Gentle fizz trail behind pampered tubs
        if (curTub.fizzed && Math.random() < 0.25) {
          state.particles.push({
            x: curTub.x + (Math.random() - 0.5) * 44,
            y: curTub.y - 4,
            vx: (Math.random() - 0.5) * 16,
            vy: -32 - Math.random() * 25,
            r: 3 + Math.random() * 3,
            kind: 'bubble',
            color: curTub.fizzColor || '#FFE4F0',
            life: 0.65,
            maxLife: 0.65
          });
        }

        var exited =
          (curTub.vx > 0 && curTub.x > cfg.WIDTH + 90) ||
          (curTub.vx < 0 && curTub.x < -90);

        if (exited) {
          if (!curTub.fizzed) {
            state.lives -= 1;
            state.streak = 0;
            state.shake = 5;
            var edgeX = curTub.vx > 0 ? cfg.WIDTH - 75 : 75;
            addPopup(edgeX, cfg.TUB_Y - 46, 'UN-FIZZED TUB! -1 FEATHER', '#FF6B6B', 15);
            audio.playFeatherLost();

            if (state.lives <= 0) {
              state.lives = 0;
              state.mode = 'gameover';
              audio.playGameOver();
              notifyHud();
              notifyMode();
              return;
            }
            notifyHud();
          }
          state.tubs.splice(t, 1);
        }
      }

      // Update rising artisan soap bars
      for (var s = state.soaps.length - 1; s >= 0; s--) {
        var soap = state.soaps[s];
        soap.y += soap.vy * dt;
        soap.x += Math.sin(state.time * 3 + soap.phase) * 26 * dt;
        soap.life -= dt;

        var dist = Math.hypot(soap.x - state.phoenix.x, soap.y - state.phoenix.y);
        if (dist < 46) {
          state.soapsCollected += 1;
          addScore(100);
          addGoldenCharge(18);
          addPopup(soap.x, soap.y - 16, '+100 ARTISAN SOAP!', '#FFE599', 15);
          spawnParticles(soap.x, soap.y, 12, 'bubble', '#FFF3B0', 110);
          audio.playSoapCollect();
          state.soaps.splice(s, 1);
          notifyHud();
          continue;
        }

        if (soap.life <= 0 || soap.y < -30) {
          state.soaps.splice(s, 1);
        }
      }

      // Update particles
      for (var pi = state.particles.length - 1; pi >= 0; pi--) {
        var pt = state.particles[pi];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        if (pt.kind === 'ember' || pt.kind === 'petal') {
          pt.vy += 120 * dt;
        } else {
          pt.vy -= 18 * dt;
        }
        if (pt.vrot) {
          pt.rot += pt.vrot * dt;
        }
        pt.life -= dt;
        if (pt.life <= 0) {
          state.particles.splice(pi, 1);
        }
      }

      // Update popups
      for (var po = state.popups.length - 1; po >= 0; po--) {
        var pop = state.popups[po];
        pop.y += pop.vy * dt;
        pop.life -= dt;
        if (pop.life <= 0) {
          state.popups.splice(po, 1);
        }
      }
    }

    function getHudSnapshot() {
      var waveCfg = cfg.getWaveConfig(state.wave);
      return {
        mode: state.mode,
        score: state.score,
        bestScore: state.bestScore,
        isNewBest: state.isNewBest,
        wave: state.wave,
        waveTitle: waveCfg.title,
        tubsClearedInWave: state.tubsClearedInWave,
        tubsToClear: waveCfg.tubsToClear,
        lives: state.lives,
        maxLives: cfg.PHYSICS.MAX_LIVES,
        streak: state.streak,
        multiplier: getStreakMultiplier(),
        bestStreak: state.bestStreak,
        tubsPampered: state.tubsPampered,
        soapsCollected: state.soapsCollected,
        ringShots: state.ringShots,
        goldenCharge: state.goldenCharge,
        goldenMax: cfg.PHYSICS.GOLDEN_CHARGE_MAX,
        currentBomb: state.currentBomb,
        nextBomb: state.nextBomb
      };
    }

    function setPointerPosition(x, y) {
      input.pointerActive = true;
      input.pointerX = x;
      input.pointerY = y;
    }

    function setKeyState(code, isDown) {
      input.keys[code] = isDown;
    }

    return {
      state: state,
      startGame: startGame,
      togglePause: togglePause,
      setPaused: setPaused,
      dropBomb: dropBomb,
      swapBombs: swapBombs,
      update: update,
      setPointerPosition: setPointerPosition,
      setKeyState: setKeyState,
      getHudSnapshot: getHudSnapshot
    };
  }

  PhoenixFizz.Game = {
    createGame: createGame
  };
})(window);
