// Original pixel silhouettes. Each character is one pixel.
const sprites = {
  Pistol: [
    '................',
    '................',
    '................',
    '....i.......i...',
    '..iiiii...iii...',
    '.igggggggggggi..',
    '.igssssssswwi...',
    '..idggggggii....',
    '...idtti........',
    '...idti.........',
    '..idgi..........',
    '..idgi..........',
    '..iii...........',
    '................',
    '................',
    '................',
  ],
  Machete: [
    '.............ii.',
    '............iwi.',
    '...........iwsi.',
    '..........iwsi..',
    '.........iwsi...',
    '........iwsi....',
    '.......iwsi.....',
    '......iwsi......',
    '.....iwsi.......',
    '....igsi........',
    '...iiti.........',
    '..idgi..........',
    '.idgi...........',
    '.igi............',
    '.ii.............',
    '................',
  ],
};
const palette = { i: '#151521', g: '#737d89', s: '#adb9c5', w: '#e6edf0', d: '#765141', t: '#3b3440' };

export function paintItem(ctx, item) {
  const sprite = sprites[item];
  if (!sprite) return;
  sprite.forEach((row, y) => {
    [...row].forEach((pixel, x) => {
      if (!palette[pixel]) return;
      ctx.fillStyle = palette[pixel];
      ctx.fillRect(x, y, 1, 1);
    });
  });
}
