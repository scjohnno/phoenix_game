(function (global) {
  'use strict';

  var PhoenixFizz = (global.PhoenixFizz = global.PhoenixFizz || {});

  var WIDTH = 960;
  var HEIGHT = 600;
  var MIN_Y = 78;
  var MAX_Y = 230;
  var FLOOR_Y = 538;
  var TUB_Y = 496;

  var SCENTS = [
    {
      id: 'lavender',
      name: 'Lavender Dream',
      shortName: 'Lavender',
      primary: '#9B7EDE',
      secondary: '#E0D4FC',
      accent: '#6D4CC4',
      foam: '#EDE7FF',
      icon: 'lavender'
    },
    {
      id: 'citrus',
      name: 'Citrus Ember',
      shortName: 'Citrus',
      primary: '#F59E0B',
      secondary: '#FEF08A',
      accent: '#D97706',
      foam: '#FFF7D6',
      icon: 'citrus'
    },
    {
      id: 'rose',
      name: 'Rose Petal',
      shortName: 'Rose',
      primary: '#EC6B9E',
      secondary: '#FBCFE8',
      accent: '#BE346E',
      foam: '#FFE4F0',
      icon: 'rose'
    },
    {
      id: 'eucalyptus',
      name: 'Eucalyptus Mint',
      shortName: 'Eucalyptus',
      primary: '#3FA88F',
      secondary: '#BCEEE0',
      accent: '#1F7A65',
      foam: '#DCFBF2',
      icon: 'eucalyptus'
    }
  ];

  var GOLDEN_SCENT = {
    id: 'golden',
    name: 'Golden Phoenix Fizz',
    shortName: 'Golden Fizz',
    primary: '#FFB703',
    secondary: '#FFF3B0',
    accent: '#E85D04',
    foam: '#FFF9DB',
    icon: 'phoenix',
    isGolden: true
  };

  var WAVES = [
    {
      number: 1,
      title: 'Morning Soak',
      subtitle: 'Warm dawn breezes & gentle tubs',
      scentCount: 2,
      tubSpeed: [62, 84],
      spawnInterval: 3.1,
      tubsToClear: 8,
      vipChance: 0,
      ringChance: 0.25,
      skyTop: '#FFE4C4',
      skyMid: '#FFF1DC',
      skyBottom: '#FDE8EA',
      sunColor: '#FFB703',
      sunGlow: 'rgba(255, 183, 3, 0.32)',
      hasStars: false,
      archColor: '#E8C5B0',
      floorTop: '#F4DFCE',
      floorTile: '#E7C8B3'
    },
    {
      number: 2,
      title: 'Sunlit Apothecary',
      subtitle: 'Citrus blooms & floating bubble rings',
      scentCount: 3,
      tubSpeed: [76, 102],
      spawnInterval: 2.75,
      tubsToClear: 11,
      vipChance: 0.15,
      ringChance: 0.4,
      skyTop: '#BCE6F5',
      skyMid: '#E6F5FA',
      skyBottom: '#FFF3DE',
      sunColor: '#FDBA38',
      sunGlow: 'rgba(253, 186, 56, 0.3)',
      hasStars: false,
      archColor: '#D6C7C2',
      floorTop: '#EFE0D3',
      floorTile: '#DFC7B6'
    },
    {
      number: 3,
      title: 'Rose Dusk Spa',
      subtitle: 'All four scents & VIP double-fizz tubs',
      scentCount: 4,
      tubSpeed: [88, 118],
      spawnInterval: 2.45,
      tubsToClear: 14,
      vipChance: 0.22,
      ringChance: 0.5,
      skyTop: '#6A4C7B',
      skyMid: '#C87D8E',
      skyBottom: '#F9C5A7',
      sunColor: '#FF8E72',
      sunGlow: 'rgba(255, 142, 114, 0.35)',
      hasStars: true,
      archColor: '#8B627A',
      floorTop: '#DFC6C0',
      floorTile: '#C9A8A2'
    },
    {
      number: 4,
      title: 'Starlit Sanctuary',
      subtitle: 'Lantern glow & master chandler rush',
      scentCount: 4,
      tubSpeed: [100, 134],
      spawnInterval: 2.2,
      tubsToClear: 16,
      vipChance: 0.28,
      ringChance: 0.55,
      skyTop: '#241B3E',
      skyMid: '#453166',
      skyBottom: '#8C5278',
      sunColor: '#FFF3C4',
      sunGlow: 'rgba(255, 243, 196, 0.26)',
      hasStars: true,
      archColor: '#4E3966',
      floorTop: '#BFA9BC',
      floorTile: '#A38BA2'
    }
  ];

  function getWaveConfig(waveNumber) {
    if (waveNumber <= WAVES.length) {
      return WAVES[waveNumber - 1];
    }
    var extra = waveNumber - WAVES.length;
    var theme = WAVES[(waveNumber - 1) % WAVES.length];
    var minSpeed = Math.min(150, 100 + extra * 8);
    var maxSpeed = Math.min(175, 134 + extra * 9);
    var spawnInterval = Math.max(1.55, 2.2 - extra * 0.12);
    return {
      number: waveNumber,
      title: theme.title + ' (Encore ' + extra + ')',
      subtitle: 'Endless sanctuary rush',
      scentCount: 4,
      tubSpeed: [minSpeed, maxSpeed],
      spawnInterval: spawnInterval,
      tubsToClear: 16 + extra * 3,
      vipChance: Math.min(0.42, 0.28 + extra * 0.03),
      ringChance: Math.min(0.65, 0.55 + extra * 0.02),
      skyTop: theme.skyTop,
      skyMid: theme.skyMid,
      skyBottom: theme.skyBottom,
      sunColor: theme.sunColor,
      sunGlow: theme.sunGlow,
      hasStars: theme.hasStars,
      archColor: theme.archColor,
      floorTop: theme.floorTop,
      floorTile: theme.floorTile
    };
  }

  var PHYSICS = {
    GRAVITY: 680,
    PHOENIX_SPEED_X: 470,
    PHOENIX_SPEED_Y: 260,
    DROP_COOLDOWN: 0.26,
    BOMB_RADIUS: 19,
    BOMB_VX_INHERIT: 0.22,
    MAX_LIVES: 4,
    GOLDEN_CHARGE_MAX: 100
  };

  var STREAK_MULTIPLIERS = [1, 1.5, 2, 2.5, 3, 4];

  var RANKS = [
    { minScore: 0, title: 'Bubble Apprentice', note: 'Learning the art of the gentle splash.' },
    { minScore: 1000, title: 'Suds Crafter', note: 'Your botanical drops soothe every tub.' },
    { minScore: 2600, title: 'Fizz Artisan', note: 'Deft wings and fragrant precision!' },
    { minScore: 5000, title: 'Botanical Alchemist', note: 'Every spa guest leaves glowing.' },
    { minScore: 8500, title: 'Master Chandler', note: 'A legend of the Phoenix Bath & Body apothecary.' },
    { minScore: 13000, title: 'Grand Phoenix of Suds', note: 'Unmatched radiance, bubbles, and golden flame!' }
  ];

  function getRankForScore(score) {
    var chosen = RANKS[0];
    for (var i = 0; i < RANKS.length; i++) {
      if (score >= RANKS[i].minScore) {
        chosen = RANKS[i];
      }
    }
    return chosen;
  }

  function getScentById(id) {
    if (id === GOLDEN_SCENT.id) {
      return GOLDEN_SCENT;
    }
    for (var i = 0; i < SCENTS.length; i++) {
      if (SCENTS[i].id === id) {
        return SCENTS[i];
      }
    }
    return SCENTS[0];
  }

  PhoenixFizz.Config = {
    WIDTH: WIDTH,
    HEIGHT: HEIGHT,
    MIN_Y: MIN_Y,
    MAX_Y: MAX_Y,
    FLOOR_Y: FLOOR_Y,
    TUB_Y: TUB_Y,
    SCENTS: SCENTS,
    GOLDEN_SCENT: GOLDEN_SCENT,
    WAVES: WAVES,
    PHYSICS: PHYSICS,
    STREAK_MULTIPLIERS: STREAK_MULTIPLIERS,
    RANKS: RANKS,
    STORAGE_KEY: 'phoenixBathBody_fizzFlight_best',
    getWaveConfig: getWaveConfig,
    getRankForScore: getRankForScore,
    getScentById: getScentById
  };
})(window);
