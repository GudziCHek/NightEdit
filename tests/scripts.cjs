'use strict';

// Повторяем порядок defer-скриптов игры. Параметр версии не входит в имя файла.
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
module.exports = [...html.matchAll(/<script defer src="([^"]+)"/g)]
  .map(match => match[1].split('?')[0])
  .filter(file => file !== 'src/main.js');
