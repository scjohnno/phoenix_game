(function (global) {
  'use strict';

  var PhoenixFizz = (global.PhoenixFizz = global.PhoenixFizz || {});

  var STAR_FIELD = [
    { x: 64, y: 46, r: 1.5, p: 0.4 },
    { x: 148, y: 88, r: 1.2, p: 1.2 },
    { x: 222, y: 36, r: 1.8, p: 2.1 },
    { x: 318, y: 74, r: 1.3, p: 0.9 },
    { x: 408, y: 42, r: 1.6, p: 2.8 },
    { x: 512, y: 92, r: 1.2, p: 1.7 },
    { x: 604, y: 50, r: 1.9, p: 0.2 },
    { x: 696, y: 84, r: 1.4, p: 2.4 },
    { x: 782, y: 38, r: 1.7, p: 1.1 },
    { x: 868, y: 72, r: 1.3, p: 2.9 },
    { x: 920, y: 44, r: 1.6, p: 0.7 },
    { x: 112, y: 132, r: 1.1, p: 1.8 },
    { x: 274, y: 118, r: 1.4, p: 2.5 },
    { x: 462, y: 124, r: 1.2, p: 0.5 },
    { x: 650, y: 120, r: 1.5, p: 1.5 },
    { x: 834, y: 118, r: 1.2, p: 2.2 }
  ];

  function drawRoundedRect(ctx, x, y, w, h, r) {
    var rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function drawScentIcon(ctx, icon, x, y, r, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color || '#FFFFFF';
    ctx.strokeStyle = color || '#FFFFFF';
    ctx.lineWidth = Math.max(1.4, r * 0.18);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (icon === 'lavender') {
      // Botanical stem with three paired florets
      ctx.beginPath();
      ctx.moveTo(0, r * 0.72);
      ctx.lineTo(0, -r * 0.65);
      ctx.stroke();

      var offsets = [-0.45, -0.1, 0.25];
      for (var i = 0; i < offsets.length; i++) {
        var oy = offsets[i] * r;
        ctx.beginPath();
        ctx.ellipse(-r * 0.24, oy, r * 0.19, r * 0.12, -0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(r * 0.24, oy, r * 0.19, r * 0.12, 0.45, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.68, r * 0.14, r * 0.18, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (icon === 'citrus') {
      // Citrus wheel with radial segments
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      for (var s = 0; s < 6; s++) {
        var ang = (s * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(ang) * r * 0.66, Math.sin(ang) * r * 0.66);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.14, 0, Math.PI * 2);
      ctx.fill();
    } else if (icon === 'rose') {
      // Layered petal blossom
      for (var p = 0; p < 5; p++) {
        var a = (p * Math.PI * 2) / 5 - Math.PI / 2;
        ctx.beginPath();
        ctx.ellipse(
          Math.cos(a) * r * 0.34,
          Math.sin(a) * r * 0.34,
          r * 0.34,
          r * 0.24,
          a,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
    } else if (icon === 'eucalyptus') {
      // Twin crisp spa leaves
      ctx.beginPath();
      ctx.ellipse(-r * 0.22, 0, r * 0.26, r * 0.54, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(r * 0.22, 0.05 * r, r * 0.24, r * 0.48, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = Math.max(1, r * 0.12);
      ctx.beginPath();
      ctx.moveTo(-r * 0.32, r * 0.38);
      ctx.lineTo(-r * 0.12, -r * 0.36);
      ctx.stroke();
    } else {
      // Phoenix star crest for Golden Phoenix Fizz
      ctx.beginPath();
      for (var k = 0; k < 8; k++) {
        var rad = k % 2 === 0 ? r * 0.78 : r * 0.32;
        var ka = (k * Math.PI) / 4 - Math.PI / 2;
        if (k === 0) {
          ctx.moveTo(Math.cos(ka) * rad, Math.sin(ka) * rad);
        } else {
          ctx.lineTo(Math.cos(ka) * rad, Math.sin(ka) * rad);
        }
      }
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  function renderBackdrop(ctx, state, cfg, wave) {
    var w = cfg.WIDTH;
    var h = cfg.HEIGHT;
    var time = state.time;

    // Sky gradient
    var skyGrad = ctx.createLinearGradient(0, 0, 0, cfg.FLOOR_Y);
    skyGrad.addColorStop(0, wave.skyTop);
    skyGrad.addColorStop(0.58, wave.skyMid);
    skyGrad.addColorStop(1, wave.skyBottom);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // Stars for dusk/starlit waves
    if (wave.hasStars) {
      for (var s = 0; s < STAR_FIELD.length; s++) {
        var star = STAR_FIELD[s];
        var alpha = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(time * 2.2 + star.p));
        ctx.fillStyle = 'rgba(255, 248, 224, ' + alpha.toFixed(2) + ')';
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Sun or moon orb with halo
    var orbX = 795;
    var orbY = 104;
    var halo = ctx.createRadialGradient(orbX, orbY, 16, orbX, orbY, 95);
    halo.addColorStop(0, wave.sunGlow);
    halo.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(orbX, orbY, 95, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = wave.sunColor;
    ctx.beginPath();
    ctx.arc(orbX, orbY, 34, 0, Math.PI * 2);
    ctx.fill();

    // Soft drifting spa steam clouds
    ctx.fillStyle = wave.hasStars ? 'rgba(255, 240, 245, 0.14)' : 'rgba(255, 255, 255, 0.55)';
    for (var c = 0; c < 4; c++) {
      var cx = ((c * 270 + time * (10 + c * 3)) % (w + 180)) - 90;
      var cy = 66 + (c % 2) * 34;
      ctx.beginPath();
      ctx.arc(cx, cy, 24, 0, Math.PI * 2);
      ctx.arc(cx + 24, cy - 8, 30, 0, Math.PI * 2);
      ctx.arc(cx + 52, cy, 22, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle arched bathhouse colonnade silhouette in the distance
    ctx.save();
    ctx.fillStyle = wave.archColor;
    ctx.globalAlpha = 0.28;
    var colonnadeTop = 305;
    ctx.fillRect(0, colonnadeTop, w, cfg.FLOOR_Y - colonnadeTop);
    ctx.globalCompositeOperation = 'source-over';
    ctx.restore();

    // Cutout-style sunlit arch windows along the colonnade
    ctx.save();
    var archSpacing = 120;
    for (var ax = 36; ax < w; ax += archSpacing) {
      var aw = 68;
      var ah = 138;
      var ay = cfg.FLOOR_Y - ah - 18;
      var archGrad = ctx.createLinearGradient(0, ay, 0, ay + ah);
      archGrad.addColorStop(0, wave.skyBottom);
      archGrad.addColorStop(1, 'rgba(255, 248, 240, 0.45)');
      ctx.fillStyle = archGrad;
      ctx.beginPath();
      ctx.moveTo(ax, ay + ah);
      ctx.lineTo(ax, ay + aw * 0.5);
      ctx.arc(ax + aw * 0.5, ay + aw * 0.5, aw * 0.5, Math.PI, 0, false);
      ctx.lineTo(ax + aw, ay + ah);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Warm festooned lantern garland along the top edges
    ctx.save();
    ctx.strokeStyle = 'rgba(74, 44, 58, 0.26)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, 18);
    ctx.quadraticCurveTo(w * 0.25, 42, w * 0.5, 22);
    ctx.quadraticCurveTo(w * 0.75, 42, w, 18);
    ctx.stroke();

    for (var lx = 60; lx < w; lx += 120) {
      var sag = Math.sin((lx / w) * Math.PI * 2);
      var ly = 24 + Math.abs(sag) * 10;
      var glowAlpha = 0.24 + 0.1 * Math.sin(time * 3 + lx);
      ctx.fillStyle = 'rgba(255, 196, 92, ' + glowAlpha.toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(lx, ly + 8, 13, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFE3A3';
      ctx.beginPath();
      ctx.ellipse(lx, ly + 7, 5.5, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Tiled spa promenade floor
    ctx.fillStyle = wave.floorTop;
    ctx.fillRect(0, cfg.FLOOR_Y, w, h - cfg.FLOOR_Y);

    ctx.fillStyle = wave.floorTile;
    ctx.fillRect(0, cfg.FLOOR_Y, w, 7);

    // Subtle tile joints
    ctx.strokeStyle = 'rgba(92, 56, 48, 0.12)';
    ctx.lineWidth = 1.5;
    for (var tx = 0; tx <= w; tx += 48) {
      ctx.beginPath();
      ctx.moveTo(tx, cfg.FLOOR_Y + 7);
      ctx.lineTo(tx - 16, h);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(0, cfg.FLOOR_Y + 30);
    ctx.lineTo(w, cfg.FLOOR_Y + 30);
    ctx.stroke();
  }

  function renderBubbleRings(ctx, rings, time) {
    for (var i = 0; i < rings.length; i++) {
      var ring = rings[i];
      var bobY = ring.y + Math.sin(time * 2.5 + ring.phase) * 7;

      ctx.save();
      ctx.translate(ring.x, bobY);

      // Soft outer aura
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.ellipse(0, 0, ring.rx, ring.ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Iridescent soap film rim
      var rimGrad = ctx.createLinearGradient(-ring.rx, -ring.ry, ring.rx, ring.ry);
      rimGrad.addColorStop(0, '#FF9EBB');
      rimGrad.addColorStop(0.35, '#FFE29A');
      rimGrad.addColorStop(0.7, '#9BF6FF');
      rimGrad.addColorStop(1, '#BDB2FF');
      ctx.strokeStyle = rimGrad;
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, ring.rx, ring.ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Specular highlight arc
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, ring.rx - 4, ring.ry - 3, 0, -2.5, -1.6);
      ctx.stroke();

      // ×2 badge
      ctx.fillStyle = '#3D243B';
      ctx.beginPath();
      ctx.arc(ring.rx - 4, -ring.ry + 4, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFE29A';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.fillStyle = '#FFF8F0';
      ctx.font = '700 10px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('×2', ring.rx - 4, -ring.ry + 4.5);

      ctx.restore();
    }
  }

  function renderTubs(ctx, tubs, time, cfg) {
    for (var i = 0; i < tubs.length; i++) {
      var tub = tubs[i];
      var x = tub.x;
      var y = tub.y;
      var hw = tub.width * 0.5;
      var h = tub.height;
      var scent = PhoenixFizz.Config.getScentById(tub.scentId);
      var isFizzed = tub.fizzed;

      // Urgency pulse when close to leaving screen un-fizzed
      var nearExit =
        !isFizzed &&
        ((tub.vx > 0 && x > cfg.WIDTH - 190) || (tub.vx < 0 && x < 190));
      var urgencyPulse = nearExit ? 0.5 + 0.5 * Math.sin(time * 12) : 0;

      ctx.save();
      ctx.translate(x, y);

      // Soft floor shadow
      ctx.fillStyle = 'rgba(61, 36, 59, 0.16)';
      ctx.beginPath();
      ctx.ellipse(0, h + 13, hw * 0.88, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      // Brass claw feet
      ctx.fillStyle = '#C98A2C';
      ctx.strokeStyle = '#7A4E10';
      ctx.lineWidth = 1.5;
      var footPositions = [-hw * 0.58, hw * 0.58];
      for (var f = 0; f < footPositions.length; f++) {
        var fx = footPositions[f];
        ctx.beginPath();
        ctx.moveTo(fx - 7, h - 4);
        ctx.quadraticCurveTo(fx - 10, h + 10, fx - 2, h + 11);
        ctx.lineTo(fx + 6, h + 11);
        ctx.quadraticCurveTo(fx + 9, h + 5, fx + 6, h - 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Water surface inside tub top
      var waterColor = isFizzed
        ? tub.fizzColor || scent.primary
        : tub.hitsDone > 0
          ? scent.secondary
          : '#A7D8E8';
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(0, 2, hw - 7, 11, 0, 0, Math.PI * 2);
      ctx.fillStyle = waterColor;
      ctx.fill();

      // Sloshing water wave highlight
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      var slosh = Math.sin(time * 4 + tub.phase) * 2.5;
      ctx.moveTo(-hw * 0.55, 2 + slosh);
      ctx.quadraticCurveTo(0, -3 - slosh, hw * 0.55, 2 + slosh);
      ctx.stroke();
      ctx.restore();

      // Fizzed blissful foam & bobbing tiny ducky
      if (isFizzed) {
        var foamColor = tub.foamColor || scent.foam;
        ctx.fillStyle = foamColor;
        var foamPuffs = [-32, -16, 0, 18, 33];
        for (var fp = 0; fp < foamPuffs.length; fp++) {
          var puffR = 9 + (fp % 2) * 3;
          var puffY = -3 + Math.sin(time * 3.5 + fp + tub.phase) * 1.5;
          ctx.beginPath();
          ctx.arc(foamPuffs[fp], puffY, puffR, 0, Math.PI * 2);
          ctx.fill();
        }
        // Tiny golden rubber ducky bobbing in bliss
        var duckX = Math.sin(time * 1.7 + tub.phase) * 14;
        var duckY = -10 + Math.sin(time * 4.2 + tub.phase) * 2;
        ctx.fillStyle = '#FFD166';
        ctx.beginPath();
        ctx.ellipse(duckX, duckY + 2, 7.5, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(duckX + 5, duckY - 3.5, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#F77F00';
        ctx.beginPath();
        ctx.moveTo(duckX + 8.5, duckY - 4);
        ctx.lineTo(duckX + 12.5, duckY - 2.5);
        ctx.lineTo(duckX + 8.5, duckY - 1.5);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#3D243B';
        ctx.beginPath();
        ctx.arc(duckX + 6.3, duckY - 4.5, 0.9, 0, Math.PI * 2);
        ctx.fill();
      }

      // Porcelain clawfoot tub body
      var bodyGrad = ctx.createLinearGradient(0, 0, 0, h);
      bodyGrad.addColorStop(0, '#FFFFFF');
      bodyGrad.addColorStop(0.6, '#FAF3EC');
      bodyGrad.addColorStop(1, '#E8D8CC');

      ctx.fillStyle = bodyGrad;
      ctx.strokeStyle = tub.isVip ? '#D99B26' : '#CBB5A6';
      ctx.lineWidth = tub.isVip ? 2.6 : 2;
      ctx.beginPath();
      ctx.moveTo(-hw + 4, 2);
      ctx.bezierCurveTo(-hw + 6, h * 0.85, -hw * 0.72, h, -hw * 0.52, h);
      ctx.lineTo(hw * 0.52, h);
      ctx.bezierCurveTo(hw * 0.72, h, hw - 6, h * 0.85, hw - 4, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Rolled porcelain lip
      ctx.fillStyle = tub.isVip ? '#FFF5D6' : '#FFFFFF';
      ctx.strokeStyle = tub.isVip ? '#D99B26' : '#CBB5A6';
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, -hw, -5, tub.width, 11, 5.5);
      ctx.fill();
      ctx.stroke();

      // Signature Phoenix Bath & Body emblem band on tub front
      ctx.fillStyle = tub.isVip ? '#F4B43A' : '#E7D4C5';
      drawRoundedRect(ctx, -20, h * 0.42, 40, 10, 5);
      ctx.fill();

      // VIP crown/ribbon accent
      if (tub.isVip) {
        ctx.fillStyle = '#E86A4A';
        ctx.font = '700 9px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('VIP', 0, h * 0.42 + 5.3);
      }

      // Thought bubble showing requested scent (if not yet fizzed)
      if (!isFizzed) {
        var bubbleY = -44 + Math.sin(time * 3 + tub.phase) * 3;
        var bubbleR = tub.isVip ? 23 : 20;

        // Thought trail dots
        ctx.fillStyle = '#FFFDF9';
        ctx.strokeStyle = nearExit ? 'rgba(232, 74, 74, 0.85)' : 'rgba(130, 96, 110, 0.35)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(-6, -16, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Main bubble
        ctx.save();
        if (nearExit) {
          ctx.shadowColor = 'rgba(232, 74, 74, ' + (0.35 + urgencyPulse * 0.45).toFixed(2) + ')';
          ctx.shadowBlur = 12;
        }
        ctx.fillStyle = '#FFFDF9';
        ctx.strokeStyle = nearExit ? '#E84A4A' : scent.accent;
        ctx.lineWidth = nearExit ? 2.6 : 2.2;
        ctx.beginPath();
        ctx.arc(0, bubbleY, bubbleR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Scent swatch inside thought bubble
        ctx.fillStyle = scent.primary;
        ctx.beginPath();
        ctx.arc(0, bubbleY, bubbleR - 5, 0, Math.PI * 2);
        ctx.fill();

        drawScentIcon(ctx, scent.icon, 0, bubbleY, bubbleR - 7, '#FFFFFF');

        // VIP hits remaining dots
        if (tub.hitsNeeded > 1) {
          var remaining = tub.hitsNeeded - tub.hitsDone;
          for (var d = 0; d < tub.hitsNeeded; d++) {
            var dx = (d - (tub.hitsNeeded - 1) * 0.5) * 10;
            var dy = bubbleY + bubbleR + 7;
            ctx.beginPath();
            ctx.arc(dx, dy, 3.5, 0, Math.PI * 2);
            ctx.fillStyle = d < remaining ? scent.accent : '#E7D8CE';
            ctx.fill();
            ctx.strokeStyle = '#FFFDF9';
            ctx.lineWidth = 1.2;
            ctx.stroke();
          }
        }
      }

      ctx.restore();
    }
  }

  function renderDropSightline(ctx, state, cfg) {
    if (state.mode !== 'playing' || !state.currentBomb) {
      return;
    }
    var px = state.phoenix.x;
    var startY = state.phoenix.y + 24;
    var endY = cfg.TUB_Y - 4;
    var currentScent = PhoenixFizz.Config.getScentById(state.currentBomb);

    // Check if aligned over an un-fizzed matching tub
    var alignedMatch = false;
    var alignedAny = false;
    for (var i = 0; i < state.tubs.length; i++) {
      var tub = state.tubs[i];
      if (!tub.fizzed && Math.abs(px - tub.x) < tub.width * 0.45) {
        alignedAny = true;
        if (tub.scentId === state.currentBomb || currentScent.isGolden) {
          alignedMatch = true;
        }
      }
    }

    ctx.save();
    ctx.setLineDash([5, 8]);
    ctx.lineDashOffset = -(state.time * 40) % 13;
    ctx.lineWidth = alignedMatch ? 2.6 : 1.6;
    ctx.strokeStyle = alignedMatch
      ? currentScent.primary
      : alignedAny
        ? 'rgba(255, 255, 255, 0.55)'
        : 'rgba(255, 255, 255, 0.3)';
    ctx.beginPath();
    ctx.moveTo(px, startY);
    ctx.lineTo(px, endY);
    ctx.stroke();

    // Target reticle on water plane
    if (alignedMatch) {
      ctx.setLineDash([]);
      ctx.strokeStyle = currentScent.primary;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(px, endY, 16, 5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function renderBathBombEntity(ctx, x, y, r, scent, rot, ringBoosted, time) {
    ctx.save();
    ctx.translate(x, y);

    if (ringBoosted || scent.isGolden) {
      var glowR = r * (ringBoosted ? 1.85 : 1.65);
      var glow = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, glowR);
      glow.addColorStop(
        0,
        scent.isGolden ? 'rgba(255, 214, 70, 0.55)' : 'rgba(189, 240, 255, 0.55)'
      );
      glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, glowR, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.rotate(rot);

    // Base marbled sphere
    var grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.15, 0, 0, r);
    grad.addColorStop(0, scent.secondary);
    grad.addColorStop(0.55, scent.primary);
    grad.addColorStop(1, scent.accent);

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Signature equatorial bath-bomb seam band
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = Math.max(2, r * 0.16);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.96, r * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Scent emblem
    drawScentIcon(ctx, scent.icon, 0, 0, r * 0.58, '#FFFFFF');

    // Specular highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.32, -r * 0.36, r * 0.25, r * 0.14, -0.5, 0, Math.PI * 2);
    ctx.fill();

    if (ringBoosted) {
      ctx.rotate(-rot);
      var sparkleAngle = time * 5;
      for (var s = 0; s < 3; s++) {
        var sa = sparkleAngle + (s * Math.PI * 2) / 3;
        ctx.fillStyle = '#FFF9DB';
        ctx.beginPath();
        ctx.arc(Math.cos(sa) * (r + 5), Math.sin(sa) * (r + 5), 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  function renderBombs(ctx, bombs, time) {
    for (var i = 0; i < bombs.length; i++) {
      var b = bombs[i];
      var scent = PhoenixFizz.Config.getScentById(b.scentId);
      renderBathBombEntity(ctx, b.x, b.y, b.r, scent, b.rot, b.ringBoosted, time);
    }
  }

  function renderSoaps(ctx, soaps, time) {
    for (var i = 0; i < soaps.length; i++) {
      var soap = soaps[i];
      var scent = PhoenixFizz.Config.getScentById(soap.scentId);
      var pulse = 1 + 0.06 * Math.sin(time * 5 + soap.phase);

      ctx.save();
      ctx.translate(soap.x, soap.y);
      ctx.scale(pulse, pulse);
      ctx.rotate(Math.sin(time * 2.5 + soap.phase) * 0.12);

      // Golden glow halo
      var glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 28);
      glow.addColorStop(0, 'rgba(255, 224, 130, 0.55)');
      glow.addColorStop(1, 'rgba(255, 224, 130, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 28, 0, Math.PI * 2);
      ctx.fill();

      // Handmade rectangular soap bar with rounded corners
      var w = 28;
      var h = 20;
      ctx.fillStyle = scent.foam;
      ctx.strokeStyle = scent.accent;
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, -w * 0.5, -h * 0.5, w, h, 6);
      ctx.fill();
      ctx.stroke();

      // Botanical swirl stripe across soap
      ctx.strokeStyle = scent.primary;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-w * 0.34, 3);
      ctx.bezierCurveTo(-4, -6, 4, 7, w * 0.34, -3);
      ctx.stroke();

      // Glint star
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-8, -5, 2.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  function renderPhoenix(ctx, state) {
    var p = state.phoenix;
    var time = state.time;
    var currentScent = state.currentBomb
      ? PhoenixFizz.Config.getScentById(state.currentBomb)
      : null;
    var holdingGolden = currentScent && currentScent.isGolden;

    // Flowing tail ribbon from trail points
    if (p.trail.length > 1) {
      for (var t = p.trail.length - 1; t >= 1; t--) {
        var pt = p.trail[t];
        var ratio = 1 - t / p.trail.length;
        var flutter = Math.sin(time * 9 + t * 0.8) * (3 + t * 0.4);
        ctx.save();
        ctx.globalAlpha = ratio * 0.72;
        ctx.fillStyle =
          t % 3 === 0 ? '#FFB703' : t % 2 === 0 ? '#FB8500' : '#E63946';
        ctx.beginPath();
        ctx.ellipse(
          pt.x - p.facing * (12 + t * 2.5),
          pt.y + 4 + flutter,
          8 + ratio * 7,
          3.5 + ratio * 3.5,
          p.tilt * 0.5,
          0,
          Math.PI * 2
        );
        ctx.fill();
        ctx.restore();
      }
    }

    ctx.save();
    ctx.translate(p.x, p.y);

    // Radiant golden aura when holding Golden Phoenix Fizz
    if (holdingGolden) {
      var aura = ctx.createRadialGradient(0, 0, 12, 0, 0, 58);
      aura.addColorStop(0, 'rgba(255, 209, 102, 0.5)');
      aura.addColorStop(0.6, 'rgba(232, 106, 74, 0.22)');
      aura.addColorStop(1, 'rgba(255, 209, 102, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, 58, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.rotate(p.tilt);
    ctx.scale(p.facing, 1);

    var wingFlap = Math.sin(p.wingPhase);
    var wingLift = wingFlap * 18;

    // Back wing
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-4, -4);
    ctx.quadraticCurveTo(-22, -32 - wingLift, -42, -14 - wingLift * 0.7);
    ctx.quadraticCurveTo(-26, 2, -6, 4);
    ctx.closePath();
    ctx.fillStyle = '#D64550';
    ctx.fill();
    ctx.restore();

    // Warm phoenix body
    var bodyGrad = ctx.createLinearGradient(-16, -12, 18, 14);
    bodyGrad.addColorStop(0, '#E85D04');
    bodyGrad.addColorStop(0.55, '#F48C06');
    bodyGrad.addColorStop(1, '#FFBA08');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(0, 2, 22, 13, -0.1, 0, Math.PI * 2);
    ctx.fill();

    // Soft cream/gold chest
    ctx.fillStyle = '#FFE8B6';
    ctx.beginPath();
    ctx.ellipse(8, 5, 11, 7.5, -0.2, 0, Math.PI * 2);
    ctx.fill();

    // Front layered wing (crimson -> coral -> gold tips)
    ctx.save();
    var wGrad = ctx.createLinearGradient(0, -4, -36, -24 - wingLift);
    wGrad.addColorStop(0, '#DC2F02');
    wGrad.addColorStop(0.55, '#F48C06');
    wGrad.addColorStop(1, '#FFD166');
    ctx.fillStyle = wGrad;
    ctx.beginPath();
    ctx.moveTo(4, -2);
    ctx.quadraticCurveTo(-12, -36 - wingLift, -38, -20 - wingLift * 0.85);
    ctx.quadraticCurveTo(-28, -4 - wingLift * 0.3, -18, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Head & golden crest
    ctx.fillStyle = '#F48C06';
    ctx.beginPath();
    ctx.arc(17, -7, 10.5, 0, Math.PI * 2);
    ctx.fill();

    // Plume crest feathers
    ctx.fillStyle = '#FFD166';
    ctx.beginPath();
    ctx.moveTo(14, -16);
    ctx.quadraticCurveTo(4, -30, -4, -23);
    ctx.quadraticCurveTo(6, -18, 12, -13);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#E85D04';
    ctx.beginPath();
    ctx.moveTo(17, -17);
    ctx.quadraticCurveTo(10, -28, 3, -25);
    ctx.quadraticCurveTo(11, -18, 15, -14);
    ctx.closePath();
    ctx.fill();

    // Beak
    ctx.fillStyle = '#FFB703';
    ctx.beginPath();
    ctx.moveTo(26, -8);
    ctx.lineTo(35, -4.5);
    ctx.lineTo(25, -2);
    ctx.closePath();
    ctx.fill();

    // Expressive eye
    ctx.fillStyle = '#3D243B';
    ctx.beginPath();
    ctx.arc(20, -8.5, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(20.7, -9.2, 0.9, 0, Math.PI * 2);
    ctx.fill();

    // Talons clutching current bath bomb
    ctx.strokeStyle = '#C97A16';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(3, 12);
    ctx.lineTo(1, 20);
    ctx.moveTo(9, 12);
    ctx.lineTo(10, 20);
    ctx.stroke();

    ctx.restore();

    // Draw held bath bomb right beneath talons (unrotated with body tilt)
    if (currentScent && state.dropCooldown <= 0.08) {
      renderBathBombEntity(
        ctx,
        p.x + p.facing * 4,
        p.y + 24,
        13,
        currentScent,
        time * 1.4,
        false,
        time
      );
    }
  }

  function renderParticles(ctx, particles) {
    for (var i = 0; i < particles.length; i++) {
      var pt = particles[i];
      var alpha = Math.max(0, Math.min(1, pt.life / pt.maxLife));
      ctx.save();
      ctx.globalAlpha = alpha;

      if (pt.kind === 'bubble') {
        ctx.strokeStyle = pt.color;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.beginPath();
        ctx.arc(pt.x - pt.r * 0.32, pt.y - pt.r * 0.32, pt.r * 0.25, 0, Math.PI * 2);
        ctx.fill();
      } else if (pt.kind === 'foam') {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r * (0.7 + 0.4 * (1 - alpha)), 0, Math.PI * 2);
        ctx.fill();
      } else if (pt.kind === 'petal') {
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot || 0);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, pt.r * 1.3, pt.r * 0.7, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Ember spark
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  function renderPopups(ctx, popups) {
    for (var i = 0; i < popups.length; i++) {
      var pop = popups[i];
      var alpha = Math.min(1, pop.life / (pop.maxLife * 0.45));
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.font = '800 ' + (pop.size || 17) + 'px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(46, 24, 42, 0.85)';
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color || '#FFF8F0';
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }
  }

  function renderWaveBanner(ctx, banner, cfg) {
    if (!banner || banner.timer <= 0) {
      return;
    }
    var progress = banner.timer / banner.duration;
    var alpha =
      progress > 0.82
        ? (1 - progress) / 0.18
        : progress < 0.2
          ? progress / 0.2
          : 1;

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    var boxW = 360;
    var boxH = 56;
    var bx = (cfg.WIDTH - boxW) * 0.5;
    var by = 22;

    ctx.fillStyle = 'rgba(61, 36, 59, 0.86)';
    ctx.strokeStyle = '#F5B951';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, bx, by, boxW, boxH, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFD166';
    ctx.font = '700 11px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('WAVE ' + banner.waveNumber, cfg.WIDTH * 0.5, by + 18);

    ctx.fillStyle = '#FFF8F0';
    ctx.font = '700 19px "Fraunces", Georgia, serif';
    ctx.fillText(banner.title, cfg.WIDTH * 0.5, by + 39);
    ctx.restore();
  }

  function render(ctx, state) {
    var cfg = PhoenixFizz.Config;
    var wave = cfg.getWaveConfig(state.wave || 1);

    ctx.save();
    if (state.shake > 0.1) {
      var sx = (Math.random() - 0.5) * state.shake * 2;
      var sy = (Math.random() - 0.5) * state.shake * 2;
      ctx.translate(sx, sy);
    }

    renderBackdrop(ctx, state, cfg, wave);
    renderBubbleRings(ctx, state.rings, state.time);
    renderTubs(ctx, state.tubs, state.time, cfg);
    renderDropSightline(ctx, state, cfg);
    renderSoaps(ctx, state.soaps, state.time);
    renderBombs(ctx, state.bombs, state.time);
    renderPhoenix(ctx, state);
    renderParticles(ctx, state.particles);
    renderPopups(ctx, state.popups);
    renderWaveBanner(ctx, state.waveBanner, cfg);

    ctx.restore();
  }

  PhoenixFizz.Renderer = {
    render: render,
    drawScentIcon: drawScentIcon
  };
})(window);
