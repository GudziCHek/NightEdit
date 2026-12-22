'use strict';

// Фиксированные расстановки v0.3.0 только для старых регрессионных маршрутов.
const layouts = [
    {
      slots: [1, 4, 10, 13, 15, 22, 26],
      guards: [],
      types: { 15: 'bomb', 26: 'bomb' },
    },
    {
      slots: [0, 2, 4, 6, 11, 13, 15, 20, 23, 26, 32, 34],
      guards: [2, 15, 20],
      types: { 6: 'swift', 13: 'bomb', 32: 'split' },
    },
    {
      slots: [0, 1, 2, 3, 4, 5, 6, 10, 12, 14, 16, 21, 23, 25, 30, 36, 33],
      guards: [0, 5, 12, 16, 23],
      types: { 1: 'swift', 3: 'healer', 6: 'split', 10: 'bomb', 21: 'bomb', 25: 'bomb' },
    },
  ];

module.exports = ({ pages }) => {
  pages.next = () => 14;
  pages.layout = (seed, page) => {
    const { slots, guards, types } = layouts[page];
    return slots.map((slot, i) => ({
      x: 64 + 32 * (slot % 10), y: 34 + 28 * Math.floor(slot / 10),
      kind: types[slot] || 'plain', guard: guards.includes(slot), style: (i + page) % 2,
    }));
  };
};
