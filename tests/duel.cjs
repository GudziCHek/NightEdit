'use strict';

const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const scripts = [...read('index.html').matchAll(/<script defer src="([^"]+)"/g)]
  .map(match => match[1]).filter(file => file !== 'src/main.js');
const N = new Function(scripts.map(read).join('\n') + '\nreturn NightEdit;')();
const { game, binder, perk } = N;

function duel(seed = 42, perks = [perk.MIRROR, perk.FIRE], inventory = [null, null], hard = false) {
  const state = game.start(0, 0, seed, hard);
  state.inventory = inventory;
  state.perks = perks;
  binder.enter(state);
  return state;
}

function fire(state, angle, choice) {
  const aim = game.aimAt(state, angle, choice);
  const shot = game.beginShot(state, aim);
  assert.ok(shot);
  game.finishShot(state, shot);
  return shot;
}

const angles = Array.from({ length: 249 }, (_, i) => -62 + i * .5);
const readSave = state => N.widget.read({ privateContent: { nocturne: state } });
module.exports = { N, duel, fire, angles, readSave };
