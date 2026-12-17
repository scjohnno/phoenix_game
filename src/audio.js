(function (global) {
  'use strict';

  var PhoenixFizz = (global.PhoenixFizz = global.PhoenixFizz || {});

  var ctx = null;
  var noiseBuffer = null;
  var muted = false;

  var PENTATONIC_FREQS = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];

  function ensureContext() {
    if (muted) {
      return null;
    }
    try {
      if (!ctx) {
        var AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (!AudioCtx) {
          return null;
        }
        ctx = new AudioCtx();
      }
      if (ctx.state === 'suspended') {
        ctx.resume().catch(function () {});
      }
      if (!noiseBuffer && ctx) {
        var sampleRate = ctx.sampleRate || 44100;
        var length = Math.floor(sampleRate * 0.6);
        noiseBuffer = ctx.createBuffer(1, length, sampleRate);
        var data = noiseBuffer.getChannelData(0);
        for (var i = 0; i < length; i++) {
          data[i] = Math.random() * 2 - 1;
        }
      }
      return ctx;
    } catch (e) {
      return null;
    }
  }

  function unlock() {
    ensureContext();
  }

  function setMuted(value) {
    muted = Boolean(value);
  }

  function isMuted() {
    return muted;
  }

  function playTone(freqStart, freqEnd, duration, type, gainPeak, delay) {
    var audio = ensureContext();
    if (!audio) {
      return;
    }
    try {
      var now = audio.currentTime + (delay || 0);
      var osc = audio.createOscillator();
      var gain = audio.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freqStart, now);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak || 0.12, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch (e) {
      // Ignore Web Audio errors cleanly
    }
  }

  function playNoiseFizz(duration, centerFreq, qVal, gainPeak, delay) {
    var audio = ensureContext();
    if (!audio || !noiseBuffer) {
      return;
    }
    try {
      var now = audio.currentTime + (delay || 0);
      var src = audio.createBufferSource();
      src.buffer = noiseBuffer;
      var filter = audio.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(centerFreq || 2600, now);
      filter.frequency.exponentialRampToValueAtTime((centerFreq || 2600) * 1.45, now + duration);
      filter.Q.setValueAtTime(qVal || 1.4, now);

      var gain = audio.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak || 0.11, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(audio.destination);
      src.start(now);
      src.stop(now + duration + 0.02);
    } catch (e) {
      // Ignore Web Audio errors cleanly
    }
  }

  function playDrop() {
    playTone(540, 260, 0.13, 'triangle', 0.11, 0);
    playTone(740, 420, 0.08, 'sine', 0.05, 0.02);
  }

  function playSwap() {
    playTone(440, 620, 0.08, 'sine', 0.08, 0);
    playTone(620, 760, 0.08, 'sine', 0.07, 0.05);
  }

  function playFizz(isMatch, streak) {
    // Water plop
    playTone(230, 560, 0.11, 'sine', 0.14, 0);
    // Effervescent fizz
    playNoiseFizz(isMatch ? 0.34 : 0.22, isMatch ? 3000 : 2100, 1.3, isMatch ? 0.13 : 0.08, 0.03);
    if (isMatch) {
      var idx = Math.min(PENTATONIC_FREQS.length - 1, Math.max(0, (streak || 1) - 1));
      var baseFreq = PENTATONIC_FREQS[idx];
      playTone(baseFreq, baseFreq * 1.01, 0.22, 'triangle', 0.12, 0.05);
      playTone(baseFreq * 1.5, baseFreq * 1.5, 0.24, 'sine', 0.08, 0.11);
    } else {
      playTone(392, 349.23, 0.16, 'sine', 0.07, 0.05);
    }
  }

  function playGoldenBurst() {
    playTone(220, 680, 0.14, 'sine', 0.16, 0);
    playNoiseFizz(0.48, 3400, 1.0, 0.16, 0.02);
    var chord = [523.25, 659.25, 783.99, 1046.5];
    for (var i = 0; i < chord.length; i++) {
      playTone(chord[i], chord[i] * 1.02, 0.36, 'triangle', 0.1, i * 0.055);
    }
  }

  function playSoapCollect() {
    playTone(698.46, 880, 0.12, 'sine', 0.1, 0);
    playTone(880, 1174.66, 0.16, 'triangle', 0.1, 0.07);
  }

  function playRingPass() {
    playTone(587.33, 987.77, 0.18, 'sine', 0.1, 0);
    playTone(987.77, 1318.51, 0.16, 'triangle', 0.08, 0.06);
  }

  function playMiss() {
    playTone(210, 110, 0.16, 'triangle', 0.09, 0);
    playNoiseFizz(0.14, 900, 1.8, 0.05, 0);
  }

  function playWaveClear() {
    var notes = [523.25, 659.25, 783.99, 1046.5];
    for (var i = 0; i < notes.length; i++) {
      playTone(notes[i], notes[i], 0.28, 'triangle', 0.11, i * 0.085);
    }
  }

  function playFeatherLost() {
    playTone(360, 210, 0.22, 'sawtooth', 0.07, 0);
    playTone(240, 150, 0.26, 'triangle', 0.08, 0.08);
  }

  function playGameOver() {
    var notes = [440, 392, 349.23, 293.66];
    for (var i = 0; i < notes.length; i++) {
      playTone(notes[i], notes[i] * 0.96, 0.3, 'triangle', 0.09, i * 0.14);
    }
  }

  PhoenixFizz.Audio = {
    unlock: unlock,
    setMuted: setMuted,
    isMuted: isMuted,
    playDrop: playDrop,
    playSwap: playSwap,
    playFizz: playFizz,
    playGoldenBurst: playGoldenBurst,
    playSoapCollect: playSoapCollect,
    playRingPass: playRingPass,
    playMiss: playMiss,
    playWaveClear: playWaveClear,
    playFeatherLost: playFeatherLost,
    playGameOver: playGameOver
  };
})(window);
