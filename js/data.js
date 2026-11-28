// The lists that make up the game. Add content here.
window.GAME_DATA = {
  size: 8,

  // When nothing fits: false = plain game over (like the video).
  // true = also offer "Magic sweep & keep going" (clears some lines, keeps the score).
  magicSweep: false,

  // Block colors: every one is pink, purple, silver or gold. b = main, l = light edge, d = dark edge.
  colors: [
    { name: 'Bubblegum',  b: '#ff6fb5', l: '#ffc6e3', d: '#d23a84' },
    { name: 'Hot pink',   b: '#ff3d9e', l: '#ff9fd0', d: '#b8126a' },
    { name: 'Lavender',   b: '#c7a2ff', l: '#ece0ff', d: '#9068d6' },
    { name: 'Grape',      b: '#9a52f0', l: '#cfa6ff', d: '#6a26bf' },
    { name: 'Gold',       b: '#ffcb47', l: '#fff3b8', d: '#cf8d1c' },
    { name: 'Silver',     b: '#d6dbe8', l: '#ffffff', d: '#8f97ad' },
    { name: 'Rose gold',  b: '#f5a0a6', l: '#ffdcd6', d: '#c96a74' },
    { name: 'Magenta',    b: '#e04ee0', l: '#f7b0f5', d: '#9c1fa3' }
  ],

  // Piece shapes as [row, col] cells. w = how often it shows up.
  shapes: [
    { w: 3, c: [[0,0]] },
    { w: 3, c: [[0,0],[0,1]] }, { w: 3, c: [[0,0],[1,0]] },
    { w: 3, c: [[0,0],[0,1],[0,2]] }, { w: 3, c: [[0,0],[1,0],[2,0]] },
    { w: 2, c: [[0,0],[0,1],[0,2],[0,3]] }, { w: 2, c: [[0,0],[1,0],[2,0],[3,0]] },
    { w: 1, c: [[0,0],[0,1],[0,2],[0,3],[0,4]] }, { w: 1, c: [[0,0],[1,0],[2,0],[3,0],[4,0]] },
    { w: 3, c: [[0,0],[0,1],[1,0],[1,1]] },
    { w: 1, c: [[0,0],[0,1],[0,2],[1,0],[1,1],[1,2],[2,0],[2,1],[2,2]] },
    { w: 1, c: [[0,0],[0,1],[0,2],[1,0],[1,1],[1,2]] }, { w: 1, c: [[0,0],[0,1],[1,0],[1,1],[2,0],[2,1]] },
    // little corners
    { w: 2, c: [[0,0],[1,0],[1,1]] }, { w: 2, c: [[0,1],[1,0],[1,1]] },
    { w: 2, c: [[0,0],[0,1],[1,0]] }, { w: 2, c: [[0,0],[0,1],[1,1]] },
    // L shapes
    { w: 1, c: [[0,0],[1,0],[2,0],[2,1]] }, { w: 1, c: [[0,1],[1,1],[2,1],[2,0]] },
    { w: 1, c: [[0,0],[0,1],[1,0],[2,0]] }, { w: 1, c: [[0,0],[0,1],[1,1],[2,1]] },
    { w: 1, c: [[0,0],[0,1],[0,2],[1,0]] }, { w: 1, c: [[0,0],[0,1],[0,2],[1,2]] },
    { w: 1, c: [[0,0],[1,0],[1,1],[1,2]] }, { w: 1, c: [[0,2],[1,0],[1,1],[1,2]] },
    // T shapes
    { w: 1, c: [[0,0],[0,1],[0,2],[1,1]] }, { w: 1, c: [[0,1],[1,0],[1,1],[1,2]] },
    { w: 1, c: [[0,0],[1,0],[2,0],[1,1]] }, { w: 1, c: [[0,1],[1,1],[2,1],[1,0]] },
    // zig-zags
    { w: 1, c: [[0,0],[0,1],[1,1],[1,2]] }, { w: 1, c: [[0,1],[0,2],[1,0],[1,1]] },
    { w: 1, c: [[0,0],[1,0],[1,1],[2,1]] }, { w: 1, c: [[0,1],[1,1],[1,0],[2,0]] },
    // big corners
    { w: 1, c: [[0,0],[1,0],[2,0],[2,1],[2,2]] }, { w: 1, c: [[0,0],[0,1],[0,2],[1,0],[2,0]] },
    { w: 1, c: [[0,0],[0,1],[0,2],[1,2],[2,2]] }, { w: 1, c: [[0,2],[1,2],[2,2],[2,1],[2,0]] }
  ],

  // Background themes (all pink / purple / silver / gold).
  themes: [
    { id: 'pink',     emoji: '🌸', name: 'Pink sparkle',  bg1: '#ff9bd2', bg2: '#b066e0', board: '#5a2a7a', cell: '#6c3690', glow: '#ffd1f0' },
    { id: 'lavender', emoji: '🦄', name: 'Lavender dream',bg1: '#c9a8ff', bg2: '#7f56d9', board: '#43307e', cell: '#523c94', glow: '#e9ddff' },
    { id: 'rosegold', emoji: '🌹', name: 'Rose gold',     bg1: '#ffc7bd', bg2: '#d77fa1', board: '#6e3550', cell: '#82405f', glow: '#ffe3c2' },
    { id: 'silver',   emoji: '🌙', name: 'Silver moon',   bg1: '#e8e3f5', bg2: '#9a8fc4', board: '#4b4470', cell: '#5b5384', glow: '#ffffff' },
    { id: 'gold',     emoji: '👑', name: 'Gold glitter',  bg1: '#ffe39a', bg2: '#d26fb8', board: '#5e2c66', cell: '#703878', glow: '#fff0b0' },
    { id: 'night',    emoji: '💜', name: 'Purple night',  bg1: '#8a4fd6', bg2: '#3c1d6e', board: '#2a1450', cell: '#371c63', glow: '#f0b8ff' }
  ],

  // Happy words when lines clear (index = lines cleared at once).
  praise: ['', 'Nice!', 'Great!', 'Super!', 'Amazing!', 'Fabulous!', 'Magical!', 'Dazzling!'],

  // Generated songs. Notes are semitones from the key (null = rest), 8 steps per bar.
  songs: [
    { name: 'Twinkle Waltz', emoji: '⭐', tempo: 104, key: 72,
      melody: [0,null,4,null,7,null,12,null, 11,null,7,null,4,null,7,null, 9,null,5,null,9,null,12,null, 7,null,null,null,4,null,null,null],
      chords: [[0,4,7],[0,4,7],[5,9,12],[7,11,14]] },
    { name: 'Bubble Hop', emoji: '🫧', tempo: 120, key: 74,
      melody: [0,2,4,null,4,2,0,null, 7,null,5,4,2,null,null,null, 0,2,4,7,9,null,7,null, 4,2,0,2,0,null,null,null],
      chords: [[0,4,7],[-3,0,4],[-7,-3,0],[-5,-1,2]] },
    { name: 'Moonlight Dream', emoji: '🌙', tempo: 88, key: 69,
      melody: [7,null,null,4,null,null,2,null, 4,null,null,null,null,null,null,null, 5,null,null,4,null,null,2,null, 0,null,null,null,null,null,null,null],
      chords: [[0,4,7],[-3,0,4],[-7,-3,0],[-5,-1,2]] }
  ]
};
