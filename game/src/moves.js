// Every combat timing lives here. Frames are integers at 60 Hz; ranges are metres on the stage axis.
const move = (key, name, startup, active, recovery, near, far, damage, extra = {}) => ({
  key, name, startup, active, recovery, near, far, damage, chip: 0, hitstun: 27, blockstun: 15,
  pushback: .34, hitstop: 7, meterGain: 6, meterCost: 0, height: 'mid', motion: 'none',
  dash: 0, hop: 0, launch: 0, hits: null, cancel: false, ...extra,
});
export const MOVES = {
  volt: {
    light: move('light', 'RAZOR CUT', 8, 3, 9, .9, 3, 6, { cancel: true }),
    heavy: move('heavy', 'RISING ARC', 14, 4, 20, 1, 3.4, 13,
      { hitstun: 38, pushback: .44, hitstop: 10, meterGain: 10, launch: 1.8 }),
    special: move('special', 'STATIC LUNGE', 12, 5, 18, .6, 4.2, 11,
      { chip: 1, meterGain: 8, dash: 2.2, motion: 'dash', pushback: .5, hitstop: 9 }),
    super: move('super', 'THUNDERDRIFT', 9, 33, 25, .5, 4.5, 5,
      { chip: 1, hitstun: 26, blockstun: 14, hitstop: 5, meterGain: 0, meterCost: 50,
        hits: [{ at: 0, damage: 5 }, { at: 7, damage: 5 }, { at: 14, damage: 5 }, { at: 21, damage: 5 }, { at: 29, damage: 16 }], pushback: .12 }),
  },
  kiln: {
    light: move('light', 'PISTON JAB', 9, 3, 10, .7, 1.9, 8, { cancel: true, pushback: .39 }),
    heavy: move('heavy', 'ANVIL DROP', 18, 4, 24, .8, 2.1, 17,
      { height: 'high', hitstun: 38, hitstop: 12, meterGain: 10, pushback: .6, hop: .1, motion: 'hop' }),
    special: move('special', 'FURNACE SLAM', 20, 6, 26, 0, 5.5, 10,
      { chip: 2, height: 'low', hitstun: 28, hitstop: 9, meterGain: 8, pushback: .6, motion: 'shockwave' }),
    super: move('super', 'CORE BREACH', 16, 20, 30, .1, 3.7, 22,
      { chip: 3, height: 'low', meterCost: 50, meterGain: 0, hitstun: 36, hitstop: 13,
        pushback: .3, motion: 'shockwave', hits: [{ at: 0, damage: 22 }, { at: 14, damage: 8 }] }),
  },
};
export const MOVE_KEYS = ['light', 'heavy', 'special', 'super'];
