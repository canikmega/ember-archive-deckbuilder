// Shared constants for the Ember Archive: canvas size, combat tuning,
// the Kindle/Lantern signature mechanic and the map's shape.
export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;

export const PLAYER_MAX_HP = 68;
export const PLAYER_START_GOLD = 42;
export const HAND_SIZE = 5;
export const BASE_ENERGY = 3;

// The Lantern: Kindle embers gather here. At LANTERN_THRESHOLD embers the
// next attack bursts for double damage and the Lantern empties.
export const LANTERN_THRESHOLD = 5;
export const LANTERN_BURST_MULTIPLIER = 2;

// Map: MAP_ROWS rows of branching rooms, then the boss room ends the run.
export const MAP_ROWS = 5;
export const MAP_COLS = 3;
export const MAP_ROOM_COUNT = 15;

export const COLORS = {
  bg: '#171019',
  panel: '#241a26',
  panelEdge: '#4a3350',
  gold: '#e8b64c',
  ember: '#ff7a3c',
  emberDim: '#8a4a2a',
  ink: '#7fd4c1',
  paper: '#f2e7d0',
  paperDim: '#b8a888',
  red: '#e05252',
  green: '#7fc97f',
  blue: '#6aa8e0',
  purple: '#b48ae0',
  enemy: '#c96a5a',
  block: '#6aa8e0',
};

export const CARD_WIDTH = 148;
export const CARD_HEIGHT = 196;
export const ENEMY_RADIUS = 46;
