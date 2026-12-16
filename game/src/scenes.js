// Scene catalogue for Twinlight Harbours. Each scene is painted twice by
// paint.js: once plain (left picture) and once with every difference id in
// its `altered` set flipped (right picture). A difference carries the centre
// and click radius in panel coordinates (600 x 520) plus the label the game
// announces when it is found, so the hunt teaches the eye what changed.

export const PANEL_W = 600;
export const PANEL_H = 520;

export const SCENES = [
  {
    id: 'harbour',
    name: 'Scene 1 · Dawn Harbour',
    short: 'Dawn Harbour',
    blurb: 'Fishing boats, a striped lighthouse and first light on the water.',
    timeLimit: 210,
    differences: [
      { id: 'cloud', x: 118, y: 68, r: 44, label: 'the little cloud vanished' },
      { id: 'gull', x: 362, y: 92, r: 32, label: 'an extra gull joined the flock' },
      { id: 'bunting', x: 330, y: 252, r: 32, label: 'one bunting flag changed colour' },
      { id: 'lighthouse', x: 496, y: 228, r: 36, label: 'the lighthouse stripe turned teal' },
      { id: 'window', x: 96, y: 302, r: 30, label: 'the cottage window went dark' },
      { id: 'sail', x: 264, y: 302, r: 38, label: 'the big sail turned coral' },
      { id: 'sign', x: 398, y: 322, r: 32, label: 'the fish sign points the other way' },
      { id: 'crate', x: 98, y: 456, r: 36, label: 'the star left the fish crate' },
      { id: 'buoy', x: 522, y: 446, r: 32, label: 'the buoy swapped its colours' },
    ],
  },
  {
    id: 'market',
    name: 'Scene 2 · Lantern Night Market',
    short: 'Lantern Night Market',
    blurb: 'Paper lanterns, fruit stalls and a cat who owns the rooftops.',
    timeLimit: 240,
    differences: [
      { id: 'moon', x: 522, y: 68, r: 38, label: 'the crescent moon flipped' },
      { id: 'balloon', x: 392, y: 112, r: 34, label: 'a balloon drifted in' },
      { id: 'lantern', x: 108, y: 122, r: 34, label: 'the round lantern turned gold' },
      { id: 'cat', x: 318, y: 198, r: 36, label: 'the rooftop cat slipped away' },
      { id: 'awning', x: 148, y: 252, r: 42, label: 'the awning stripes changed' },
      { id: 'sign', x: 456, y: 258, r: 36, label: 'the hanging sign changed its mark' },
      { id: 'fruit', x: 148, y: 392, r: 40, label: 'the oranges became plums' },
      { id: 'jars', x: 482, y: 402, r: 38, label: 'the spice jars swapped colours' },
      { id: 'umbrella', x: 318, y: 430, r: 38, label: 'the parasol opened up' },
    ],
  },
  {
    id: 'reef',
    name: 'Scene 3 · The Coral Observatory',
    short: 'The Coral Observatory',
    blurb: 'A turtle, a treasure chest and ten quiet changes under the waves.',
    timeLimit: 270,
    differences: [
      { id: 'jelly', x: 112, y: 108, r: 38, label: 'a jellyfish floated in' },
      { id: 'bubbles', x: 252, y: 118, r: 32, label: 'the bubble column grew' },
      { id: 'turtle', x: 336, y: 182, r: 42, label: 'the turtle gained a shell spot' },
      { id: 'school', x: 178, y: 262, r: 36, label: 'one fish in the school changed colour' },
      { id: 'coral', x: 72, y: 382, r: 42, label: 'the fan coral turned violet' },
      { id: 'anemone', x: 392, y: 392, r: 36, label: 'the little fish left its anemone' },
      { id: 'flower', x: 542, y: 356, r: 36, label: 'the seaweed bloomed' },
      { id: 'starfish', x: 122, y: 468, r: 34, label: 'the starfish wandered off' },
      { id: 'pearl', x: 302, y: 466, r: 36, label: 'the clam is hiding its pearl' },
      { id: 'chest', x: 472, y: 452, r: 44, label: 'the treasure chest opened' },
    ],
  },
];

export function totalDifferences() {
  return SCENES.reduce((sum, scene) => sum + scene.differences.length, 0);
}
