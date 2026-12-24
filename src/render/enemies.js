'use strict';

// Семи пикселей хватает между верхушкой кляксы и соседним рядом.
NightEdit.drawMark = (() => {
  const rows = {
    lasting: ['.#####.', '##...##', '#.....#', '#.....#', '#.....#', '##...##', '.#####.'],
    rush:    ['##...##', '.##.##.', '..###..', '...#...', '##...##', '.##.##.', '..###..'],
    scribe:  ['...#...', '..###..', '..###..', '.###+#.', '#####+#', '.####+.', '..###..'],
    grudge:  ['...###.', '..###..', '.###...', '#######', '...###.', '..###..', '.##....'],
    mirror:  ['...#...', '..###..', '.##.##.', '##...##', '.##.##.', '..###..', '...#...'],
  };
  return (g, x, y, id) => {
    const { box, sprite } = NightEdit.createPixels(g);
    box(x - 5, y - 5, 9, 9, '#1a102a');
    sprite(x, y, rows[id], { '#': NightEdit.enemies.marks[id][2], '+': '#fff9df' });
  };
})();

// Одна палитра и одни силуэты для игрового поля и пояснений под ним.
NightEdit.createSprites = function createSprites(g) {
  const { box, dot, line, oval, glow, glint, sprite } = NightEdit.createPixels(g);
  const { light, ink, brass, butter, ice } = NightEdit.palette;

  function guard(x, y) {
    sprite(x, y, [
      '.........k.........',
      '..k.....kgk.....k..',
      '.kgkkkkkgygkkkkkgk.',
      '.kygghhhhyhhhhggyk.',
      '.kgyygggggggggyygk.',
      '..kgdkbbbbbbbkdgk..',
      '..kgkbbtttttbbkgk..',
      '..kgkbttkkkttbkgk..',
      '...kgkttkykttkgk...',
      '...kgkbttkttbkgk...',
      '....kgkbbtbbkgk....',
      '.....kgkkkkkgk.....',
      '......kgyyygk......',
      '.......kgygk.......',
      '........kgk........',
      '.........k.........'
    ], { k: ink, y: butter, h: light, g: brass, d: '#914635', b: '#32325b', t: '#68bec5' });
  }

  function plain(x, y, style = 0) {
    const colors = style === 0
      ? { k: '#180e29', d: '#591c51', m: '#b52e61', l: '#f65b74', w: '#ffaf86' }
      : { k: '#140d28', d: '#3f1e65', m: '#7e38a2', l: '#b76be0', w: '#ffacd4' };
    sprite(x, y, [
      '....k.........k....',
      '...klk...k...klk...',
      '...klmkkkmkkkmlk...',
      '....klllwlllllk....',
      '...klwwllmmmlllk...',
      '..klwlmmmmmmmmmlk..',
      '..kllmmdddddddmkk..',
      '.klmmddkkkkkkkdmkk.',
      '.klmdkkkkkkkkkkdmk.',
      '.kmmkkkkkkkkkkkdmk.',
      'kmmddkkkkkkkkkdddmk',
      'kdmdddddkkkdddddddk',
      '.kkdmdddddddddmdkk.',
      '...kmmdkkkkkddmk...',
      '..kdmkk.....kkmdk..',
      '...kk.........kk...'
    ], colors);
    for (const i of [-3, 3]) {
      box(x + i - 1, y, 2, 3, light);
      dot(x + i - 1, y + 3, butter);
    }
    dot(x - 10, y + 5, colors.l);
    dot(x + 10, y - 4, colors.m);
  }

  function bomb(x, y) {
    glow(x + 2, y - 4, 15, '#ff63112a');
    sprite(x, y + 1, [
      '........kkk........',
      '.......kbbbk.......',
      '......kgggggk......',
      '....kkbbbbbbbkk....',
      '...krrooooooorrk...',
      '..kroyyyooooorrrk..',
      '..koyyorrmmrrrrrk..',
      '.koyormmmmmmmrrrmk.',
      '.kormmkkkkkkkmmmmb.',
      '.krmmkkkkkkkkkmmmb.',
      '.krmkyykkkkkyykmmb.',
      '.kmmkkyykkkyykkmbb.',
      '..kmmkkykkkykkmbb..',
      '..kbmmkkkkkkkmmbk..',
      '...kbbmrrrrrmmbk...',
      '..kbkkbooyyobbkbk..',
      '..kk..kkkkkkk..kk..'
    ], { k: ink, b: '#60213c', m: '#b52840', r: '#fb412c',
      o: '#ff8234', y: '#ffed81', g: '#fdac43' });
    line(x, y - 7, x + 3, y - 10, '#ef7a2c');
    line(x + 3, y - 10, x + 6, y - 10, butter);
    glow(x + 6, y - 10, 7, '#ff8b2880');
    glint(x + 6, y - 10, 2, light);
    dot(x + 9, y - 8, '#ff702c');
    dot(x + 3, y - 12, '#ff8e40');
  }

  function droplet(x, y) {
    sprite(x, y, [
      '.....k.....',
      '....klk....',
      '...klwlk...',
      '..klwllpk..',
      '.klwppppdk.',
      '.klpdddddq.',
      'kppdkkkkkdq',
      'kpdkwkkkwkq',
      'kpdkwkkkwkq',
      '.qpdkkkkdq.',
      '..qppddpq..',
      '.qqqpppqqq.',
      '....qqq....'
    ], { k: ink, q: '#581e66', p: '#dc43bd', l: '#ff97dd', w: '#fffadc', d: '#901887' });
  }

  function split(x, y) {
    glow(x, y, 16, '#ee5ac12b');
    oval(x, y + 3, 10, 5, '#d635ac');
    droplet(x - 5, y + 1);
    droplet(x + 5, y + 1);
    glint(x, y - 8, 2, '#ffc3ec');
    dot(x - 3, y - 10, '#f976ef');
  }

  function swift(x, y) {
    sprite(x, y, [
      'k...................k',
      'kwk...............kwk',
      '.kwak....kkk....kawk.',
      '.kwbak..kacak..kabwk.',
      '..kcbakkacccakkabck..',
      '.kkabbbccwwwccbbbakk.',
      '..kwcabbbcccbbbacwk..',
      '...kcabdddddddback...',
      '..kkcabkkkkkkkbackk..',
      '...kcakwkkkkkwkack...',
      '....kakwwkkkwwkak....',
      '.....kbddkkkddbk.....',
      '......kacbbbcak......',
      '.......kawwwak.......',
      '........kacak........',
      '.........kck.........',
      '..........k..........'
    ], { k: ink, a: '#119cd4', c: '#7af3fa', w: '#e7ffff',
      b: '#2453b5', d: '#282867' });
    line(x - 3, y + 7, x, y + 10, ice);
    line(x, y + 10, x + 3, y + 7, ice);
    dot(x, y + 10, light);
  }

  function healer(x, y) {
    glow(x, y, 17, '#43ffc32c');
    oval(x, y - 9, 7, 2, butter);
    oval(x, y - 9, 5, 1, '#3c3b4e');
    sprite(x, y + 2, [
      '.......kkk.......',
      '.....kkwwwkk.....',
      '....kwwgbggwk....',
      '...kwgggbggggk...',
      '..kwggbbbbbgggk..',
      '..kgggggbggggdk..',
      '.kggddggbggddgdk.',
      '.kgdkkkkkkkkkdgk.',
      '.kdkkkwkkkwkkkdk.',
      '.kdkkkwkkkwkkkdk.',
      '..kddkkkkkkkddk..',
      '.kgggdbbbbbdgggk.',
      '.kgddgdbbbdgddgk.',
      'kgdddgddbddgdddgk',
      'kkddgggdddgggddkk',
      '..kkwkkgggkkwkk..',
      '.......kkk.......'
    ], { k: ink, g: '#44d7a1', w: '#daffdc', d: '#19716b', b: '#fff28b' });
    glint(x + 9, y - 3, 2, butter);
    glint(x - 9, y + 2, 1, '#92fbc1');
  }

  return { plain, guard, bomb, swift, split, small: droplet, healer };
};
