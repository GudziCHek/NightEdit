'use strict';

// Короткие монофонические образцы. Окраска меняется при воспроизведении.
// Собственный генератор шума никогда не расходует случайные числа забега.
NightEdit.effects = (() => {
  const rate = 24000;
  const tau = 2 * Math.PI;
  const { sin, exp, min, round } = Math;

  function render(id) {
    const pcm = new Float32Array(rate * 3);
    let size = 0;
    let seed = 137;
    const random = () => {
      seed = Math.imul(1664525, seed) + 1013904223 >>> 0;
      return seed / 4294967296;
    };

    // Линейное скольжение высоты и короткая атака без щелчков.
    function voice(start, len, volume, sample, attack, decay) {
      const offset = round(start * rate);
      const n = round(len * rate);
      size = Math.max(size, offset + n);
      for (let i = 0; i < n; i++) {
        const u = i / n;
        const t = i / rate;
        const env = min(1, t / attack, (len - t) / .008) * exp(-decay * u);
        pcm[offset + i] += sample(t, u) * volume * env;
      }
    }
    function tone(at, f, len, vol, end = f, attack = .003, decay = 5) {
      voice(at, len, vol, (t, u) => sin(tau * t * (f + .5 * (end - f) * u)), attack, decay);
    }
    function noise(at, len, vol, low = .22, attack = .003, decay = 5) {
      let a = 0, b = 0;
      voice(at, len, vol, () => {
        a += low * (random() * 2 - 1 - a);
        b += low * .22 * (a - b);
        return (a - b) / Math.sqrt(low);
      }, attack, decay);
    }
    function ring(at, f, vol, len = .53) {
      tone(at, f, len, vol);
      tone(at, f * 2.013, len * .51, vol * .36);
      tone(at, f * 3.91, len * .27, vol * .15);
      tone(at + .023, f * .997, len * .9, vol * .24);
    }
    function paper(at, v) {
      noise(at, .21, v * .55, .28, .09, 2.7);
      noise(at + .065, .19, v * .45, .73, .045, 3.7);
      for (let i = 0; i < 12; i++) noise(at + .06 + random() * .14, .018, v * .105, .52);
      tone(at + .19, 195, .085, .15 * v, 80);
    }
    function thump(at, v) {
      tone(at, 128, .36, .51 * v, 32);
      noise(at, .28, .35 * v, .077);
      noise(at, .079, .16 * v, .6);
    }
    function crack(at, v) {
      noise(at, .065, .32 * v, .58);
      for (let i = 0; i < 6; i++) ring(at + i * .013, 900 + random() * 1150, v * .073, .16 + random() * .28);
    }
    function chord(notes, gap, v, len) {
      notes.forEach((f, i) => ring(i * gap, f, v / (1 + i * .18), len));
    }

    const recipes = {
      shot() {
        tone(0, 360, .17, .23, 1000, .009);
        tone(.012, 740, .21, .085, 1780);
        noise(0, .24, .12, .23, .017);
        ring(.035, 587.33, .115, .34);
      },
      bounce() { ring(0, 1174.66, .16, .29); tone(0, 2217, .07, .043, 2772); },
      pop() { tone(0, 500, .092, .29, 90); tone(.025, 306, .116, .14, 640); noise(0, .11, .13); },
      block() {
        noise(0, .084, .2, .5);
        for (const f of [293, 471, 723, 1081]) tone(0, f, .25, .143, f * .95);
        tone(0, 125, .13, .25, 77);
      },
      break() { thump(0, .58); crack(.01, 1.15); ring(.04, 784, .19); },
      bomb() { thump(0, 1); noise(.031, .58, .36, .08, .023); tone(.04, 72, .62, .32, 27); },
      split() { tone(0, 246, .17, .32, 840); tone(.072, 390, .18, .24, 1030); },
      swift() { noise(0, .31, .3, .46, .1, 2.8); tone(.015, 1120, .23, .086, 288, .06, 3); },
      heal() { chord([440, 554.37, 659.25, 880], .07, .19, .62); },
      frost() { noise(0, .37, .1, .74); crack(.016, .8); chord([1318, 1568, 2349], .038, .09, .6); },
      loss() { noise(0, .25, .24, .33, .025); tone(.07, 311, .71, .21, 189); tone(.06, 233, .86, .16, 110); },
      seal() { chord([293.66, 440, 587.33, 740], .037, .24, .77); },
      candle() {
        noise(0, .33, .21, .38, .021);
        for (let i = 0; i < 7; i++) noise(.08 + random() * .4, .037, .16, .74);
        tone(.09, 220, .45, .1, 330, .09, 2);
      },
      eraser() {
        // Три движения резинки, с нажимом в середине и паузой на смену направления.
        for (const [at, len, strength] of [[0, .125, 1], [.14, .108, .86], [.26, .088, .61]]) {
          let coarse = 0, fine = 0;
          voice(at, len, .44 * strength, (t, u) => {
            const grain = random() * 2 - 1;
            coarse += .12 * (grain - coarse);
            fine += .53 * (grain - fine);
            const pressure = sin(Math.PI * u);
            const drag = .66 + .34 * sin(tau * (85 + 95 * pressure) * t);
            return pressure * drag * (1.42 * coarse + .58 * (fine - coarse));
          }, .004, .22);
          tone(at + len * .42, 405, len * .43, .052 * strength, 232, .01, 2.8);
        }
        for (let i = 0; i < 8; i++) noise(.31 + random() * .113, .018, .078, .7, .002);
      },
      feather() { chord([880, 1318.51, 1760, 2217.46], .026, .18, .5); },
      scroll() { paper(0, 1.5); chord([392, 587.33, 784], .11, .14, .6); },
      ink() { crack(0, 1.25); thump(.061, 1); noise(.08, .42, .29, .135); },
      clock() {
        noise(0, .56, .28, .64, .29, 1.6);
        for (const f of [293.66, 440, 587.33, 880]) tone(0, f, .49, .128, f * 1.014, .4, 0);
        for (let i = 0; i < 35; i++) noise(random() * .44, .016, .079, .9);
        ring(.46, 1174.66, .16, .45);
      },
      enter() { thump(.02, 1.1); paper(.24, 1); tone(.04, 98, 1.38, .25, 49, .24, 2.9); },
      creak() {
        voice(0, .84, .19, (t, u) => {
          const a = tau * (124 * t - 29 * t * u + .068 * sin(t * 43));
          return (sin(a) + .42 * sin(a * 3) + .26 * sin(a * 5)) * (.67 + .33 * sin(t * 122));
        }, .063, 2.3);
        noise(.02, .87, .18, .135, .12, 3.2);
      },
      lock() { thump(0, .58); tone(.075, 326, .18, .34, 128); ring(.07, 622, .19, .25); },
      unlock() { thump(0, .63); crack(.024, 1.25); ring(.064, 587.33, .22); ring(.12, 880, .12); },
      wound() { thump(0, .64); tone(0, 235, .38, .23, 86); },
      summon() { tone(0, 92, .54, .24, 318, .11, 3); tone(.04, 196, .41, .18, 660, .12, 2.8); noise(0, .41, .18); },
      thread() { tone(0, 279, .6, .17, 1070, .12, 2.8); tone(0, 281, .56, .093, 1084, .18, 2.6); },
      cut() { noise(0, .083, .25, .92); tone(.01, 1280, .23, .19, 184); ring(.045, 987.77, .12, .31); },
      wall() { thump(0, .79); tone(.03, 147, .65, .21, 94); tone(.05, 156, .67, .18, 83); },
      curse() {
        tone(0, 587, .38, .14, 147, .026, 2);
        tone(.065, 622, .34, .12, 138, .026, 2);
        noise(0, .34, .2, .15, .12, 3);
      },
      transform() { crack(.015, .8); tone(0, 141, .34, .24, 562); ring(.12, 440, .12); },
      absorbed() { noise(0, .27, .29, .24, .035); tone(0, 520, .2, .23, 35); },
      opened() { thump(0, 1.15); paper(.054, 1.6); crack(.22, 1); tone(.06, 110, 1.2, .24, 41); },
      reading() { paper(0, .6); ring(.14, 659.25, .085, .54); },
      vault() { thump(0, .4); tone(.13, 135, .28, .12, 72); ring(.27, 370, .08, .3); },
      index() { for (const i of [0, 1, 2]) noise(i * .088, .065, .13, .52); },
      studio() { for (const i of [0, 1, 2]) ring(.12 * i, [523.25, 659.25, 784][i], .086, .33); },
      impress() {
        thump(0,.39);paper(.035,.48);
        ring(.09,523.25,.13,.36);ring(.19,783.99,.105,.48);ring(.32,1046.5,.09,.75);
      },
      champion(){noise(0,.06,.12,.68);ring(.015,987.77,.12,.21);ring(.074,1318.51,.06,.23);},
      wick(){
        for(let i=0;i<13;i++)noise(.07+i*.165+random()*.085,.018+random()*.07,.04+random()*.086,.35);
        noise(0,2.35,.04,.65);
      },
      rustle(){paper(0,.35);paper(.44,.16);},
      tick() {
        for (let i = 0; i < 4; i++) {
          noise(i * .53, .044, .24, .93);
          tone(i * .53, i % 2 ? 750 : 1080, .075, .12, i % 2 ? 440 : 700);
        }
      },
      pages() { for (let i = 0; i < 8; i++) paper(i * .14 + random() * .04, 1 - i * .073); },
      page() { paper(0, 1.05); },
      tap() { noise(0, .049, .18, .29); tone(.003, 587.33, .078, .14, 392); },
      select() { ring(0, 659.25, .17, .24); tone(.03, 880, .143, .095); },
      relic() {
        paper(0, .28);
        chord([392, 587.33, 783.99, 987.77], .091, .105, .52);
        ring(.38, 1567.98, .084, .82);
        ring(.51, 1174.66, .072, .92);
      },
      reward() { chord([440, 587.33, 880], .052, .18, .36); },
      discovery() { ring(0, 987.77, .14, .4); ring(.115, 1318.51, .115, .51); },
      record() { chord([587.33, 740, 880, 1174.66], .083, .21, .78); },
      archive() { paper(0, .95); ring(.104, 493.88, .105, .36); },
      close() { paper(0, .7); thump(.098, .29); },
    };
    recipes[id]();
    return pcm.slice(0, size);
  }

  return { rate, render };
})();
