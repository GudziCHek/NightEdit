'use strict';

// «Голос библиотеки». Одна партитура для игры и экспорта в MIDI.
// Время в четвертях, высота в номерах MIDI. Листы нумеруются с нуля.
NightEdit.score = (() => {
  const parts = {
    box:     { name: '01 Music box',    channel: 0, program: 10, pan: .14 },
    piano:   { name: '02 Felt piano',   channel: 1, program: 0,  pan: -.23 },
    harp:    { name: '03 Harp',         channel: 2, program: 46, pan: .38 },
    pad:     { name: '04 Strings',      channel: 3, program: 49, pan: -.32 },
    bass:    { name: '05 Cello',        channel: 4, program: 42, pan: -.05 },
    bell:    { name: '06 Glass bells',  channel: 5, program: 9,  pan: -.47 },
    pulse:   { name: '07 Pizzicato',    channel: 6, program: 45, pan: .25 },
    gold:    { name: '08 Perfect win',  channel: 7, program: 8,  pan: .45 },
    drums:   { name: '10 Percussion',   channel: 9, pan: -.09 },
  };

  // Бас, три голоса струнных и верхняя нота арпеджио.
  const harmony = {
    d: [38, 53, 57, 62, 69], b: [34, 53, 58, 62, 65], f: [41, 53, 57, 60, 69],
    c: [36, 52, 55, 60, 67], g: [43, 55, 58, 62, 70], a: [33, 52, 57, 60, 64],
    A: [33, 52, 57, 61, 64], e: [40, 55, 58, 62, 67], s: [33, 52, 57, 62, 69],
    D: [38, 54, 57, 62, 69], G: [43, 55, 59, 62, 67], E: [39, 51, 55, 58, 67],
  };

  function piece(id, name, bpm, changes, loop, arrange) {
    const notes = [];
    const beats = changes.length * 4;
    for (let bar = 0; bar < changes.length; bar++) {
      const chord = harmony[changes[bar]];
      function put(part, offset, pitch, length, velocity, layer = 0, room) {
        const at = bar * 4 + offset;
        notes.push({ part, at, pitch, length: Math.min(length, beats - at), velocity, layer, ...(room?{room}:{}) });
      }
      // Относительное смещение, высота, длительность и акцент.
      function phrase(part, line, volume) {
        for (const [at, pitch, length, accent = 0] of line) put(part, at, pitch, length, volume + accent);
      }
      arrange({ bar, chord, put, phrase });
    }
    notes.sort((a, b) => a.at - b.at);
    return { id, name, bpm, beats, loop, notes };
  }

  const lamp = [
    [[.5, 69, .65], [1.5, 74, 1, 7], [2.75, 76, .2, -13], [3, 77, .85]],
    [[0, 76, .45, -5], [.5, 74, 1.65], [3, 69, .55, -9]],
    [[0, 72, 1.3], [1.5, 69, .7, -5], [2.5, 67, 1.25]],
    [[.5, 64, 1.7, -4], [3.5, 67, .34, -12]],
    [[0, 70, .75], [1, 74, 1.25, 4], [2.5, 81, .3, -11], [3, 79, .75]],
    [[0, 77, 1.9], [2.5, 76, .42, -8], [3, 74, .82]],
    [[.5, 72, .6], [1.5, 70, .6], [2.25, 69, .45, -8], [3, 67, .85]],
    [[0, 64, 1.45], [2, 73, .8, -8]],
  ];
  const margin = [
    [[0, 77, 1.45], [1.5, 79, .4, -10], [2, 81, 1.5, 4]],
    [[.5, 79, .4], [1, 76, 1.5], [3, 72, .7, -6]],
    [[0, 74, 1.2], [1.5, 69, .45, -8], [2, 65, 1.75]],
    [[1, 62, 1, -6], [2.5, 65, .25, -10], [3, 69, .8]],
    [[.5, 70, .85], [1.5, 74, 1.65], [3.5, 77, .45, -9]],
    [[0, 76, 1.2], [1.5, 72, .7], [2.5, 67, 1.1, -7]],
    [[0, 70, .7], [1, 69, .42], [1.5, 67, 1.3], [3, 62, .75, -9]],
    [[.5, 64, 1.5], [2.5, 73, .4, -10], [3, 76, .6, -6]],
  ];

  // Ответ Котёнка. В уроках фразу ведёт шкатулка. После двенадцатого
  // письма она отзывается в паузах рояля за пустым стулом (слой 1).
  const answer = [
    [[.5, 77, .44], [1, 72, .76, -6], [2, 74, 1.41, 4], [3.5, 69, .36, -8]],
    [[0, 70, .83], [1.5, 74, .44], [2, 77, 1.5, 3]],
    [[.5, 76, .64], [1.25, 77, .21, -11], [1.5, 79, .84], [2.75, 76, .9, -4]],
    [[0, 74, 1.73], [2.5, 69, .44, -8], [3, 72, .65]],
  ];
  const menu = piece('menu', 'Пока горит свеча', 64, 'dbfcgbes' + 'dbcdfgba', true,
    ({ bar, chord:c, put, phrase }) => {
      put('bass', 0, c[0], bar % 4 === 3 ? 2.25 : 3.63, 48);
      put('piano', .05, c[1], 1.74, 57);
      put('piano', .14, c[2], 1.53, 44);
      put('harp', 1.52, c[3], .71, 48);
      if (bar % 4 !== 3) {
        put('harp', 2.55, c[2]+12, .72, 39);
        put('piano', 3.02, c[1], .64, 34);
      }
      if (bar < 8) {
        phrase('piano', [
          [[.46, 65, .71], [1.31, 69, .35, -7], [1.94, 76, 1.59]],
          [[.08, 74, 1.78], [2.5, 70, .36, -9], [3, 69, .75]],
          [[.48, 72, 1.14], [2.29, 65, .45, -6], [3, 67, .9]],
          [[.1, 64, 1.75], [2.52, 60, .85, -9]],
          [[0, 67, 1.55], [1.74, 70, .33], [2.52, 77, 1.28]],
          [[.12, 74, .93], [1.24, 72, .6], [2.13, 70, 1.45]],
          [[.2, 67, .77], [1, 70, .7, -6], [2, 74, 1.4]],
          [[.43, 69, 2.34]],
        ][bar], 72);
      } else if (bar < 12) {
        put('piano', 0, c[3], 2.13, 50);
        for (const [at, pitch, duration, accent=0] of answer[bar-8])
          put('box', at, pitch, duration, 52+accent, 1);
      } else {
        const notes = [[72,69],[70,67],[65,62],[64,61]][bar-12];
        phrase('piano', [[.26,notes[0],1.61],[2,notes[1],1.17,-8]], 63);
      }
      if (bar === 3 || bar === 7 || bar === 14) put('bell', 2.02, c[4]+12, 1.57, 42);
    });

  const lesson = piece('lesson', 'Маленький хранитель', 88, 'dbcdgbcs' + 'fbcegbcA' + 'dbcdfbgs', true,
    ({ bar, chord:c, put, phrase }) => {
      const i=bar % 8;
      put('pulse', 0, c[0]+12, .55, 62);
      put('pulse', 2, c[1], .48, 49);
      put('piano', .53, c[2], .84, 52);
      put('piano', 2.56, c[3], .75, 43);
      for (const t of i % 2 ? [1.48,3.48] : [1,1.52,3])
        put('harp', t, t > 2 ? c[4] : c[1]+12, .42, t===1 ? 46 : 36);
      if (bar < 8 || bar >= 16) {
        if (i<4) phrase('box', answer[i], bar<8?65:60);
        else if (i===7) put('box', .5, 69, 1.7, 53);
        else phrase('box', [
          [[0, 70, .9], [1.5, 74, .34], [2, 79, 1.25]],
          [[.5, 77, .68], [1.5, 70, 1.03], [3, 74, .85]],
          [[0, 72, .44], [.5, 76, .83], [2, 67, 1.5]],
        ][i-4], 58);
        if (bar>=16 && !(bar%2)) put('bell', 3.1, c[3]+24, .72, 32);
      } else {
        const p = [69,70,72,74,79,77,76,73][i];
        phrase('piano', [[0,p,.8],[1.26,p+2,.28,-9],[1.8,p,1.4]], 69);
        if (i%2) put('box', 3, c[4]+12, .62, 40);
      }
    });

  // Три коротких вопроса. В последней фразе на них отвечает фортепиано.
  const trials = piece('trials','Три медные печати',96,
    'gbdfecgA'+'dfgbfbcs'+'gbefgbes'+'dfcbgeAA',true,
    ({bar,put,chord:c})=>{
      const i=bar%8, answer=bar>=16, quiet=bar>=8 && bar<16;
      put('bass',0,c[0],i===7?3.7:1.55,53);
      if(i!==7)put('bass',2.55,c[1]-12,.81,33);
      for(const n of [1,3])put('pad',0,c[n],3.7,quiet?30:24);
      const pulse=quiet?[0,1.5,3]:[0,.75,1.5,2.5,3.5];
      pulse.forEach((v,n)=>put('pulse',v,c[1+(n+i)%3],.3,n%2?34:49));
      const shape=[[3,2,4,3],[2,3,1,2],[4,2,3,1],[3,1,2,3],
        [2,3,4,2],[4,3,2,3],[3,4,3,1],[2,3,2,2]][i];
      const voice=answer?'piano':'box';
      for(const [j,at] of [0,.5,1.75,2.5].entries()){
        if((i===7 || quiet) && j===3)continue;
        put(voice,at,c[shape[j]]+12,[.4,1.04,.5,1.25][j],(answer?69:60)-[0,7,3,12][j]);
      }
      if(i===7 || (answer && i%2))put('bell',3,c[3]+24,.93,34);
      if(!quiet)put('harp',2,c[4],1.2,46);
    });

  const library = piece('library', 'Под лампой хранителя', 72,
    'dbfcgdgA' + 'fccbgbes' + 'fcdbbceA' + 'dbfcgdgA' + 'bdgA', true,
    ({ bar, chord: c, put, phrase }) => {
      // Один метроном на весь этаж. На развилке меняются только следующие ноты.
      if(bar%2===0 && (bar<8 || bar>=16))put('bell',.75,c[4]+12,1.32,29,0,'hall');
      put('harp',.25,c[2]+12,.92,47,1,'reading');
      put('harp',2.5,c[3]+12,1.1,39,1,'reading');
      put('pulse',.5,c[1]-12,.62,55,1,'vault');
      put('pulse',2.75,c[0]+12,.74,44,1,'vault');
      for(const offset of [.25,1.75,3.25])put('pulse',offset,c[offset===1.75?2:3],.21,48,2,'index');
      if(bar<8 || bar>=16 || bar%2)put('bell',.1,c[4]+12,1.4,41,2,'studio');
      if(bar!==35)put('bell',2.25,c[1]+24,.75,35,2,'studio');
      const bridge = bar >= 8 && bar < 16;
      const reprise = bar >= 24;
      put('bass', 0, c[0], 3.38, bridge ? 43 : 51);
      for (const p of c.slice(1, 4)) put('pad', .1, p, 3.72, 31, 1);
      const pattern = (bar % 2 ? [1, 3, 2, 4] : [1, 2, 3, 2]);
      pattern.forEach((v, i) => put('piano', i + (i % 2 ? .03 : 0), c[v], .85, [61, 40, 55, 36][i]));
      for (const [at, index] of [[.5, 3], [1.5, 4], [2.5, 2], [3.5, 3]]) {
        put('harp', at, c[index] + (index === 2 ? 12 : 0), .44, at === 1.5 ? 46 : 36, 2);
      }
      if (bridge) {
        if (bar % 2 === 0) {
          phrase('bell', [[.5, c[2] + 24, .65], [1.5, c[3] + 24, 1.3, -8]], 44);
        } else {
          phrase('box', [[0, c[3] + 12, 1.7], [2.5, c[2] + 12, .75, -9]], 57);
        }
      } else if (bar < 32) {
        phrase('box', (bar >= 16 && !reprise ? margin : lamp)[bar % 8], reprise ? 67 : 72);
        if (reprise && bar % 2) put('bell', 2, c[2] + 24, 1.58, 37);
      } else if (bar === 32) phrase('box', [[0, 74, 1.3], [2, 69, .7], [3, 65, .7]], 61);
      else if (bar === 33) put('box', 0, 62, 1.9, 62);
      else if (bar === 35) put('bell', 2.5, 76, .65, 34);
    });

  // Та же восходящая кварта в нижнем регистре. Во второй фазе
  // ритм 3 + 3 + 2 переходит от виолончели к щипковым и томам.
  const binding = [
    [[0, 57, 1.28], [1.5, 62, 1.17, 7], [3, 64, .68]],
    [[0, 65, 1.65], [2, 64, .45], [2.5, 62, 1.08]],
    [[.5, 58, .92], [1.5, 55, .91], [3, 51, .65]],
    [[0, 52, 1.78], [2.5, 61, 1.35]],
    [[0, 62, 1.3], [1.5, 65, .68], [2.5, 69, 1.45]],
    [[0, 70, .7, 5], [1, 69, .45], [1.5, 67, 1.36], [3, 62, .65]],
    [[0, 65, .78], [1, 62, .42], [1.5, 58, 1.38], [3, 55, .73]],
    [[0, 57, 1.7], [2, 61, 1.1], [3.5, 64, .43, -13]],
  ];
  function boss(second, last = false) {
    const changes = second ? 'dbEAdgbA' + 'gcbAdbEA' + 'dbEAdgeA' : 'dbEAdgbA' + 'dbEAdgeA';
    return piece(last ? 'binder_phase3' : second ? 'binder_phase2' : 'binder_phase1',
      last ? 'Последняя редакция' : second ? 'Запретная правка' : 'Два замка',
      last ? 132 : second ? 115 : 90, changes, true,
      ({ bar, chord: c, put, phrase }) => {
        const middle = second && bar >= 8 && bar < 16;
        const line = middle ? margin[(bar + 4) % 8] : binding[bar % 8];
        phrase('piano', line.map(([at, p, len, v]) =>
          [at, p + (second && !middle ? 12 : 0), len, v]), second ? 94 : 82);
        if (!second && bar % 4 === 3) put('box', 1.5, 76, .63, 54);
        if (bar % 4 === 0) put('bell', 0, c[3] + 12, 2.5, second ? 76 : 62);
        if (second && bar % 2) put('box', 3.5, c[3] + 12, .41, 57);
        for (const p of c.slice(1, 4)) put('pad', 0, p, 3.82, second ? 52 : 45);
        put('bass', 0, c[0], 1.37, 75);
        put('bass', 1.5, c[0] + 12, 1.15, 58);
        put('bass', 3, c[0], .76, 69);
        const pattern = second ? [1, 2, 3, 1, 4, 3, 2, 3] : [1, 0, 2, 3, 0, 2, 1, 0];
        pattern.forEach((v, i) => {
          if (v) put('pulse', i / 2, c[v], .39, [80, 46, 60, 76, 49, 56, 68, 46][i]);
        });
        if (last) {
          // На третьем замке арфа отвечает роялю в паузах щипковых.
          const ripple = bar % 2 ? [4, 3, 2, 1, 3, 2, 4, 3] : [1, 2, 4, 3, 2, 4, 2, 3];
          ripple.forEach((v, i) => put('harp', i * .5 + .25, c[v] + 12, .21, i % 3 ? 46 : 70));
          if (bar % 4 === 2) put('bell', 1.5, c[4] + 12, 1.87, 67);
          for (const t of [.75, 2.25, 2.75]) put('drums', t, 45, .2, t < 2 ? 40 : 54);
        }
        if (second) {
          for (const t of [.5, 1.5, 2.5, 3.5]) put('drums', t, 42, .13, 30 + (t % 2) * 8);
          put('drums', 1.5, 45, .45, 70);
          if (bar % 4 === 3) put('drums', 3.5, 45, .44, 64);
        }
        put('drums', 0, 41, .67, second ? 91 : 76);
        put('drums', 3, 41, .57, second ? 77 : 54);
      });
  }
  const victory = piece('victory', 'Страницы снова свободны', 80, 'GDAD', false,
    ({ bar, chord: c, put, phrase }) => {
      put('bass', 0, c[0], 3.1, 55);
      c.slice(1, 4).forEach((p, i) => {
        put('pad', 0, p, 3.36, 42);
        put('harp', i * .25, p, 1.08, 64);
      });
      phrase('box', [
        [[.5, 69, .55], [1.5, 74, .94], [2.75, 76, .21, -11], [3, 78, .77]],
        [[0, 81, 1.6], [2, 78, .83], [3, 74, .78]],
        [[0, 73, 1.25], [1.5, 76, .65], [2.5, 81, 1.1]],
        [[0, 86, 2.15]],
      ][bar], 75);
      if (bar === 3) phrase('gold', [[.75, 81, .38], [1.25, 86, .38], [1.75, 90, 1.17]], 58);
    });

  const defeat = piece('defeat', 'Угасшая свеча', 60, 'bd', false,
    ({ bar, chord: c, put, phrase }) => {
      put('bass', 0, c[0], 3, 46);
      c.slice(1, 4).forEach((p, i) => put('pad', .12 * i, p, 2.8, 34));
      if (!bar) phrase('piano', [[0, 69, 1.15], [1.5, 65, .83], [2.5, 64, 1.1, -6]], 70);
      else put('box', 0, 62, 2, 49);
    });
  const songs = { menu, lesson, trials, library, binder_phase1: boss(false), binder_phase2: boss(true), binder_phase3: boss(true, true), victory, defeat };
  return { parts, songs };
})();
