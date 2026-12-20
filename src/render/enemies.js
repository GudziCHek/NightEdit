'use strict';

// Одна палитра и одни силуэты для игрового поля и пояснений под ним.
NightEdit.createSpecials = function createSpecials(g) {
  const { dot, line, oval, glow, glint, sprite } = NightEdit.createPixels(g);
  const { light, ink, butter, ice } = NightEdit.palette;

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

  return { bomb, swift, split, small: droplet, healer };
};
