// Original schematic drawings: start and end position of each movement, as SVG.
// Joints are placed by hand; knees and elbows are solved so that limbs keep their length.
(function (root, factory) {
  if (typeof module === 'object') module.exports = factory();
  else root.Figures = factory();
})(this, function () {
  'use strict';
  const TORSO = 30, LEG = 21, ARM = 14, FLOOR = 92;
  const at = (p, deg, len) => [p[0] + Math.sin(deg * Math.PI / 180) * len, p[1] - Math.cos(deg * Math.PI / 180) * len];

  // Middle joint between p and q for two segments of equal length; side picks the bend.
  function bend(p, q, len, side) {
    const dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy) || 1;
    if (d >= 2 * len) { const k = 2 * len / d; return [[p[0] + dx * k / 2, p[1] + dy * k / 2], [p[0] + dx * k, p[1] + dy * k]]; }
    const off = Math.sqrt(len * len - d * d / 4) * side;
    return [[p[0] + dx / 2 + dy / d * off, p[1] + dy / 2 - dx / d * off], q];
  }

  // Pose: hip, t (torso angle, 0 = upright, 90 = leaning right), f/f2 feet, w/w2 hands,
  // kb/eb bend side of knee and elbow, k/k2 explicit knee, air = no foot drawn.
  const stand = { hip: [45, 50], t: 0, f: [45, 92], w: [46, 48] };
  const seated = { hip: [42, 64], t: 0, f: [62, 92] };
  const lying = { hip: [56, 66], t: 270, f: [78, 92] };
  const floor = { hip: [52, 87], t: 270, f: [72, 92] };
  const plank = { hip: [42, 72], t: 74, f: [1, 90], w: [72, 92], air: 1 };
  const bent = { hip: [36, 55], t: 70, f: [45, 92] };
  const squat = { hip: [33, 72], t: 35, f: [45, 92] };
  const seat = { box: [30, 54, 67] }, bench = { box: [16, 66, 70] };
  const P = (base, extra) => ({ ...base, ...extra });

  // Free pose: every line given by hand. Used for views from the front, the end of a bench or above.
  // ln body lines, far body lines behind, prop furniture, hold hand positions, cable band or cable.
  const mirror = pts => pts.map(p => [100 - p[0], p[1]]);
  const both = (...pts) => [pts, mirror(pts)];
  // Symmetric front view: o.sh shoulder height, o.hip hip height, elbow and hand of the left side.
  function front(elbow, hand, o = {}) {
    const sh = o.sh || 21, hip = o.hip || 50;
    const legs = o.legs || (o.sit ? both([50, hip], [42, hip + 5], [41, FLOOR]) : both([50, hip], [41, FLOOR]));
    return { head: [50, sh - 11], ln: [[[50, sh - 5], [50, hip]], ...both([50, sh], [42, sh], elbow, hand), ...legs], hold: [hand, mirror([hand])[0]],
      cable: (o.from || []).map((a, i) => [a, i ? mirror([hand])[0] : hand]), prop: o.prop };
  }
  const SIT = { sit: 1, sh: 37, hip: 66 }, FRONT_SEAT = { box: [36, 64, 68] };
  const lyingEnd = (e, h) => ({ head: [50, 58], ln: [...both([50, 66], [40, 65], e, h), ...both([47, 68], [34, 69], [34, FLOOR])], hold: [h, mirror([h])[0]] });
  const inclineEnd = (e, h) => ({ head: [50, 33], ln: [[[50, 39], [50, 68]], ...both([50, 45], [41, 45], e, h), ...both([50, 68], [36, 70], [34, FLOOR])], hold: [h, mirror([h])[0]], prop: [[[40, 26], [60, 26], [60, 74], [40, 74], [40, 26]], [[50, 74], [50, 92]]] });
  const bentEnd = (e, h) => ({ head: [50, 36], ln: [...both([50, 45], [41, 46], e, h)], far: [[[50, 45], [50, 54]], ...both([50, 54], [43, 72], [42, FLOOR])], hold: [h, mirror([h])[0]] });
  const chestEnd = (e, h) => ({ head: [50, 28], ln: [...both([50, 39], [41, 39], e, h)], far: both([50, 70], [36, 78], [30, FLOOR]), hold: [h, mirror([h])[0]], prop: [[[43, 40], [57, 40], [57, 78], [43, 78], [43, 40]], [[50, 78], [50, 92]]] });
  const skater = m => { const q = a => m ? mirror(a) : a; return { head: q([[42, 18]])[0], ln: [q([[40, 25], [34, 57]]), q([[39, 30], [31, 31], [22, 42], [32, 52]]), q([[39, 30], [47, 30], [59, 36], [68, 45]]), q([[34, 57], [26, 74], [32, FLOOR]])], far: [q([[34, 57], [38, 77], [18, 88]])] }; };
  const above = (e, h) => ({ head: [50, 66], ln: both([50, 66], [35, 64], e, h), hold: [h], cable: [[[-2, 44], h]] });
  const kneel = { legs: both([50, 66], [42, 91], [33, 91]), sh: 37, hip: 66 };

  const FIG = {
    squatGoblet: [P(stand, { w: [55, 30] }), P(squat, { w: [61, 57] })],
    squatSides: [stand, P(squat, { w: [50, 75] })],
    squatBack: [P(stand, { w: [41, 18], eb: 1 }), P(squat, { w: [46, 45], eb: 1 })],
    squatFront: [P(stand, { w: [52, 21] }), P(squat, { w: [57, 49] })],
    squatFree: [P(stand, { w: [57, 28] }), P(squat, { w: [77, 46] })],
    squatReach: [P(squat, { w: [77, 46] }), P(stand, { w: [47, -8] })],
    squatJump: [P(squat, { w: [38, 72] }), P(stand, { hip: [45, 39], f: [45, 81], w: [40, 36], air: 1 })],
    pistol: [P(stand, { w: [72, 22] }), P(squat, { hip: [33, 74], t: 42, f2: [74, 78], w: [80, 50] })],
    legPress: [{ hip: [34, 78], t: 318, f: [62, 47], w: [40, 72], pad: 1, foot: 45, air: 1 }, { hip: [34, 78], t: 318, f: [50, 60], kb: 1, w: [40, 72], pad: 1, foot: 45, air: 1 }],
    lunge: [{ hip: [50, 53], t: 0, f: [66, 92], f2: [34, 90], w: [51, 51] }, { hip: [50, 70], t: 0, f: [66, 92], f2: [28, 90], w: [51, 68] }],
    lungeBack: [{ hip: [50, 53], t: 0, f: [66, 92], f2: [34, 90], w: [46, 21], eb: 1 }, { hip: [50, 70], t: 0, f: [66, 92], f2: [28, 90], w: [46, 38], eb: 1 }],
    bulgarian: [{ hip: [50, 51], t: 5, f: [62, 92], f2: [22, 70], w: [53, 49] }, { hip: [46, 68], t: 10, f: [62, 92], f2: [22, 70], w: [51, 66] }, { box: [4, 28, 72] }],
    stepUp: [{ hip: [42, 50], t: 8, f: [64, 80], f2: [42, 92], w: [46, 48] }, { hip: [64, 38], t: 0, f: [64, 80], w: [65, 36] }, { box: [54, 82, 81] }],
    rdl: [P(stand, { w: [48, 48] }), { hip: [36, 53], t: 80, f: [45, 92], w: [61, 75] }],
    deadlift: [{ hip: [32, 66], t: 55, f: [46, 92], w: [54, 76] }, P(stand, { w: [48, 48] })],
    rdlOne: [P(stand, { hip: [52, 50], f: [52, 92], w: [54, 48] }), { hip: [44, 53], t: 80, f: [52, 92], f2: [4, 48], w: [70, 75] }],
    goodMorning: [P(stand, { w: [41, 18], eb: 1 }), { hip: [36, 53], t: 72, f: [45, 92], w: [62, 39], eb: 1 }],
    pullThrough: [{ hip: [36, 54], t: 70, f: [47, 92], w: [42, 68] }, P(stand, { hip: [47, 50], f: [47, 92], w: [51, 47] }), { anchor: [4, 84] }],
    swing: [{ hip: [34, 56], t: 66, f: [45, 92], w: [38, 66] }, P(stand, { w: [73, 22] })],
    bridge: [P(floor, { hip: [48, 87], f: [68, 92], w: [44, 90], eb: 1 }), { hip: [44, 72], t: 240, hd: 268, f: [68, 92], w: [44, 90], eb: 1 }],
    bridgeOne: [{ hip: [44, 87], t: 270, f: [62, 92], f2: [84, 75], w: [40, 90], eb: 1 }, { hip: [40, 72], t: 240, hd: 268, f: [62, 92], f2: [78, 55], w: [40, 90], eb: 1 }],
    bridgeMarch: [{ hip: [44, 72], t: 240, hd: 268, f: [68, 92], w: [44, 90], eb: 1 }, { hip: [44, 72], t: 240, hd: 268, f: [68, 92], k2: [46, 51], f2: [66, 57], w: [44, 90], eb: 1 }],
    bridgeLoad: [P(floor, { hip: [48, 87], f: [68, 92], w: [46, 82] }), { hip: [44, 72], t: 240, hd: 268, f: [68, 92], w: [43, 67] }],
    thrust: [{ hip: [42, 87], t: 318, f: [66, 92], w: [9, 69] }, { hip: [52, 69], t: 272, hd: 285, f: [68, 92], w: [9, 69] }, { box: [2, 25, 71] }],
    thrustLoad: [{ hip: [42, 87], t: 318, f: [66, 92], w: [47, 80] }, { hip: [52, 69], t: 272, hd: 285, f: [68, 92], w: [49, 63] }, { box: [2, 25, 71] }],
    legExt: [{ hip: [40, 62], t: 352, f: [62, 82], w: [40, 60], air: 1 }, { hip: [40, 62], t: 352, f: [81, 58], w: [40, 60], air: 1 }, { box: [28, 56, 66], atFoot: 1 }],
    curlSeated: [{ hip: [40, 62], t: 352, f: [81, 60], w: [40, 60], air: 1 }, { hip: [40, 62], t: 352, f: [55, 79], w: [40, 60], air: 1 }, { box: [28, 56, 66], atFoot: 1 }],
    curlLying: [{ hip: [52, 65], t: 270, f: [93, 64], w: [24, 82], air: 1 }, { hip: [52, 65], t: 270, k: [73, 65], f: [72, 44], w: [24, 82], air: 1 }, { box: [12, 74, 69], atFoot: 1 }],
    calf: [P(stand, { w: [46, 48] }), P(stand, { hip: [47, 43], f: [47, 85], toe: [54, 92], w: [48, 41] })],
    calfBack: [P(stand, { w: [41, 18], eb: 1 }), P(stand, { hip: [47, 43], f: [47, 85], toe: [54, 92], w: [43, 11], eb: 1 })],
    calfOne: [P(stand, { k2: [48, 71], f2: [28, 76] }), P(stand, { hip: [47, 43], f: [47, 85], toe: [54, 92], k2: [50, 64], f2: [30, 69], w: [48, 41] })],
    calfSeated: [{ hip: [38, 70], t: 0, f: [58, 92], w: [56, 66] }, { hip: [38, 70], t: 0, f: [57, 85], toe: [64, 92], w: [56, 62] }, { box: [26, 50, 73] }],
    pushup: [plank, P(plank, { hip: [44, 85], t: 89, f: [3, 90], w: [77, 92] })],
    pushupKnees: [{ hip: [43, 76], t: 66, k: [25, 88], f: [8, 77], w: [71, 92], air: 1 }, { hip: [45, 84], t: 88, k: [25, 90], f: [8, 79], w: [78, 92], air: 1 }],
    pushupIncline: [{ hip: [38, 61], t: 49, f: [8, 90], w: [74, 66], air: 1 }, { hip: [45, 71], t: 62, f: [8, 90], w: [75, 66], air: 1 }, { box: [68, 94, 67] }],
    pushupDecline: [{ hip: [50, 66], t: 93, f: [9, 68], w: [80, 92], air: 1 }, { hip: [50, 76], t: 106, f: [9, 68], w: [84, 92], air: 1 }, { box: [0, 18, 71] }],
    pikeCobra: [{ hip: [46, 58], t: 130, f: [18, 90], w: [90, 92], air: 1 }, { hip: [52, 87], t: 40, f: [11, 90], w: [77, 92], air: 1 }],
    handstand: [{ hip: [50, 34], t: 180, f: [50, -8], w: [50, 92], air: 1, headIn: 1 }, { hip: [50, 48], t: 180, f: [50, 6], w: [54, 92], air: 1, headIn: 1 }],
    shoulderTap: [plank, P(plank, { w2: [64, 66] })],
    climber: [plank, P(plank, { f2: [54, 90] })],
    benchPress: [P(lying, { w: [27, 38] }), P(lying, { w: [30, 55] }), bench],
    benchInclined: [{ hip: [50, 72], t: 310, f: [70, 92], w: [30, 25], pad: 1 }, { hip: [50, 72], t: 310, f: [70, 92], w: [38, 44], pad: 1 }],
    floorPress: [P(floor, { w: [23, 59] }), P(floor, { w: [28, 75] })],
    chestPress: [P(seated, { w: [51, 39], pad: 1 }), P(seated, { w: [70, 38], pad: 1 }), seat],
    dip: [{ hip: [44, 53], t: 8, f: [30, 82], w: [50, 51], air: 1 }, { hip: [42, 66], t: 26, f: [28, 95], w: [50, 51], air: 1 }, { rail: [50, 51] }],
    benchDip: [{ hip: [38, 66], t: 344, f: [78, 91], w: [27, 65], eb: -1, foot: 60 }, { hip: [38, 84], t: 346, f: [78, 91], w: [27, 65], foot: 60 }, { box: [4, 29, 67] }],
    press: [P(stand, { w: [53, 18] }), P(stand, { w: [46, -8] })],
    pressSeated: [P(seated, { w: [50, 32] }), P(seated, { w: [43, 6] }), seat],
    frontRaise: [P(stand, { w: [48, 48] }), P(stand, { w: [73, 21] })],
    lateral: [{ front: 1, arm: 172 }, { front: 1, arm: 94 }],
    lateralSeated: [{ front: 1, arm: 172, sit: 1 }, { front: 1, arm: 94, sit: 1 }, { box: [36, 64, 68] }],
    jack: [{ front: 1, arm: 172, legs: 4 }, { front: 1, arm: 22, legs: 22 }],
    row: [P(bent, { w: [63, 73] }), P(bent, { w: [51, 58] })],
    rowIncline: [{ hip: [38, 70], t: 45, f: [24, 92], w: [59, 77], chest: 1 }, { hip: [38, 70], t: 45, f: [24, 92], w: [50, 62], chest: 1 }],
    rowSeated: [{ hip: [32, 76], t: 0, f: [70, 88], w: [60, 54] }, { hip: [32, 76], t: 0, f: [70, 88], w: [43, 59] }, { box: [20, 44, 79], anchor: [98, 58] }],
    rowStanding: [P(stand, { t: 14, hip: [40, 51], w: [73, 36] }), P(stand, { t: 14, hip: [40, 51], w: [54, 43] }), { anchor: [98, 52] }],
    rowInverted: [{ hip: [59, 74], t: 284, f: [98, 89], w: [31, 40], foot: 60, eb: 1 }, { hip: [61, 69], t: 304, f: [98, 89], w: [35, 40], foot: 60, eb: 1 }, { rail: [32, 40] }],
    pullUp: [{ hip: [49, 52], t: 2, f: [38, 90], w: [50, -6], air: 1 }, { hip: [47, 35], t: 6, f: [36, 73], w: [50, -6], eb: 1, air: 1 }, { rail: [50, -6] }],
    legRaise: [{ hip: [40, 52], t: 2, f: [40, 94], w: [41, -6], air: 1 }, { hip: [40, 52], t: 2, f: [82, 50], w: [41, -6], air: 1 }, { rail: [41, -6] }],
    pulldown: [P(seated, { t: 355, w: [47, 8] }), P(seated, { t: 350, w: [49, 34] }), { box: [30, 54, 67], anchor: [50, -11] }],
    pulldownKneel: [{ hip: [40, 68], t: 4, k: [44, 89], f: [24, 90], w: [58, 14], air: 1 }, { hip: [40, 68], t: 4, k: [44, 89], f: [24, 90], w: [48, 44], air: 1 }, { anchor: [72, -8] }],
    pulldownStand: [P(stand, { t: 6, w: [66, 2] }), P(stand, { t: 6, w: [60, 28] }), { anchor: [90, -10] }],
    curl: [P(stand, { w: [48, 48] }), P(stand, { w: [55, 25] })],
    curlIncline: [{ hip: [46, 70], t: 325, f: [66, 92], w: [30, 73], pad: 1 }, { hip: [46, 70], t: 325, f: [66, 92], w: [45, 49], pad: 1 }],
    curlCable: [P(stand, { w: [49, 48] }), P(stand, { w: [56, 25] }), { anchor: [74, 90] }],
    pushdown: [P(stand, { w: [58, 30] }), P(stand, { w: [50, 47] }), { anchor: [64, -10] }],
    overheadExt: [P(stand, { w: [46, -8] }), P(stand, { w: [35, 8] })],
    kickback: [P(bent, { w: [52, 55] }), P(bent, { w: [37, 41] })],
    skullcrusher: [P(lying, { w: [27, 38] }), P(lying, { w: [14, 51] }), bench],
    crunch: [P(floor, { w: [15, 80] }), P(floor, { t: 298, w: [18, 67] })],
    reverseCrunch: [P(floor, { k: [55, 66], f: [76, 66], w: [48, 90], eb: 1 }), P(floor, { hip: [47, 80], t: 257, hd: 270, k: [34, 64], f: [52, 53], w: [45, 90], eb: 1 })],
    deadBug: [P(floor, { hip: [54, 87], k: [57, 66], f: [78, 66], w: [25, 59] }), P(floor, { hip: [54, 87], k: [57, 66], f: [78, 66], w: [25, 59], f2: [95, 82], w2: [-3, 82] })],
    cableCrunch: [{ hip: [40, 68], t: 8, k: [44, 89], f: [24, 90], w: [52, 28], air: 1 }, { hip: [40, 68], t: 72, k: [44, 89], f: [24, 90], w: [74, 66], air: 1 }, { anchor: [78, -8] }],
    highKnees: [P(stand, { hip: [50, 50], f: [50, 92], w: [74, 28] }), P(stand, { hip: [50, 50], f: [50, 92], k2: [71, 48], f2: [69, 69], w: [74, 28] }), { wall: 77 }],
    burpee: [plank, P(stand, { hip: [45, 44], f: [45, 86], w: [47, -14], air: 1 })],
    hackSquat: [{ hip: [44, 48], t: 335, f: [60, 86], w: [40, 24], pad: 1, foot: 337, air: 1 }, { hip: [36, 66], t: 335, f: [60, 86], w: [32, 42], pad: 1, foot: 337, air: 1 }],
    curtsy: [front([41, 35], [43, 48]), { head: [50, 26], ln: [[[50, 32], [50, 66]], [[50, 37], [42, 37], [38, 50], [49, 52]], [[50, 37], [58, 37], [62, 50], [51, 52]], [[50, 66], [59, 76], [57, FLOOR]]], far: [[[50, 66], [52, 86], [80, 91]]] }],
    sumo: [front([43, 60], [44, 74], { sh: 47, hip: 71, legs: both([50, 71], [29, 74], [27, FLOOR]) }), front([42, 38], [43, 51], { sh: 24, hip: 53, legs: both([50, 53], [27, FLOOR]) }), { bar: 1 }],
    calfMachine: [P(stand, { w: [53, 24] }), P(stand, { hip: [47, 43], f: [47, 85], toe: [54, 92], w: [55, 17] })],
    calfCable: [P(stand, { w: [50, 47] }), P(stand, { hip: [47, 43], f: [47, 85], toe: [54, 92], w: [52, 40] }), { anchor: [84, 88] }],
    archer: [{ head: [50, 60], ln: both([50, 72], [42, 72], [32, 82], [22, 91]), far: [[[50, 72], [50, 82]]] }, { head: [41, 72], ln: [[[42, 84], [34, 84], [21, 78], [22, 91]], [[42, 84], [50, 84], [64, 87], [78, 91]]], far: [[[42, 84], [47, 90]]] }],
    fly: [lyingEnd([37, 52], [45, 39]), lyingEnd([27, 62], [14, 55]), { box: [39, 61, 72] }],
    flyIncline: [inclineEnd([36, 33], [45, 20]), inclineEnd([28, 47], [15, 40])],
    flyMachine: [front([29, 39], [16, 35], SIT), front([34, 45], [46, 40], SIT), FRONT_SEAT],
    flyReverseMachine: [front([34, 45], [46, 40], SIT), front([29, 39], [15, 37], SIT), FRONT_SEAT],
    flyCable: [front([29, 25], [16, 22], { from: [[-3, 22], [103, 22]] }), front([33, 30], [46, 28], { from: [[-3, 22], [103, 22]] })],
    flyLow: [front([33, 32], [23, 42], { from: [[-3, 88], [103, 88]] }), front([35, 32], [46, 24], { from: [[-3, 88], [103, 88]] })],
    flyReverse: [bentEnd([39, 60], [43, 73]), bentEnd([28, 47], [14, 44])],
    flyReverseIncline: [chestEnd([36, 52], [37, 66]), chestEnd([28, 39], [14, 36])],
    flyReverseBand: [front([34, 30], [45, 28], { from: [[50, 34], [50, 34]] }), front([29, 23], [15, 21], { from: [[50, 34], [50, 34]] })],
    rowRope: [P(bent, { w: [84, 62] }), P(bent, { w: [66, 56] }), { anchor: [100, 88] }],
    rowChest: [{ hip: [36, 66], t: 8, f: [58, 92], w: [68, 46], chest: 1 }, { hip: [36, 66], t: 8, f: [58, 92], w: [49, 50], chest: 1 }, { box: [24, 46, 69] }],
    rowPole: [{ hip: [38, 56], t: 20, f: [56, 92], w: [76, 32] }, { hip: [54, 51], t: 6, f: [56, 92], w: [76, 32] }, { wall: 77 }],
    rowSquat: [P(stand, { w: [72, 26] }), P(squat, { w: [61, 54] })],
    curlConcentration: [{ hip: [32, 66], t: 42, f: [56, 92], w: [54, 71] }, { hip: [32, 66], t: 42, f: [56, 92], w: [63, 49] }, { box: [20, 42, 69] }],
    curlPreacher: [{ hip: [32, 66], t: 12, f: [54, 92], w: [61, 53] }, { hip: [32, 66], t: 12, f: [54, 92], w: [51, 32] }, { box: [20, 42, 69], extra: [[[42, 47], [58, 60], [58, 92]]] }],
    tricepsMachine: [P(seated, { w: [69, 28], pad: 1 }), P(seated, { w: [54, 18], pad: 1 }), seat],
    tricepsSide: [front([28, 22], [14, 22], { from: [[50, 24], [50, 24]] }), front([28, 22], [40, 28], { from: [[50, 24], [50, 24]] })],
    plankTwist: [plank, P(plank, { w: [71, 36], w2: [72, 92] })],
    bicycle: [P(floor, { t: 298, w: [18, 67], k: [55, 66], f: [76, 66] }), P(floor, { t: 302, w: [19, 65], k: [41, 69], f: [61, 63], f2: [93, 78] })],
    russianTwist: [{ head: [50, 38], ln: [[[50, 44], [50, 80]], ...both([50, 50], [42, 50], [37, 62], [49, 66])], far: both([50, 80], [39, 68], [42, 86]), hold: [[50, 66]] }, { head: [47, 38], ln: [[[47, 44], [50, 80]], [[47, 51], [40, 53], [28, 60], [20, 72]], [[47, 51], [55, 50], [40, 62], [22, 73]]], far: both([50, 80], [39, 68], [42, 86]), hold: [[21, 73]] }],
    pallof: [above([31, 50], [50, 44]), above([42, 39], [50, 16]), { top: 1 }],
    stepLunge: [P(stand, { hip: [50, 50], f: [50, 92], w: [51, 48] }), { hip: [50, 68], t: 0, f: [68, 92], f2: [26, 90], w: [51, 66] }],
    skater: [skater(0), skater(1)],
    elliptical: [{ hip: [44, 47], t: 5, f: [58, 84], f2: [32, 86], w: [68, 26], w2: [60, 32] }, { hip: [44, 47], t: 5, f: [32, 86], f2: [58, 84], w: [60, 32], w2: [68, 26] }, { extra: [[[72, 12], [72, 90]], [[24, 90], [72, 87]]] }],
    treadmill: [{ hip: [44, 42], t: 8, f: [58, 80], f2: [28, 86], w: [54, 34], w2: [44, 40] }, { hip: [44, 42], t: 8, f: [28, 86], f2: [58, 80], w: [44, 40], w2: [54, 34] }, { extra: [[[8, 92], [84, 77], [90, 34], [80, 36]]] }],
    ankleCircles: [{ hip: [30, 87], t: 352, f: [70, 76], toe: [69, 66], w: [16, 82] }, { hip: [30, 87], t: 352, f: [70, 76], toe: [80, 74], w: [16, 82] }, { ring: [72, 72, 13] }],
    pelvicTilt: [{ head: [9, 86], ln: [[[17, 88], [34, 81], [48, 88], [59, 70], [69, 92], [76, 92]], [[17, 88], [31, 91], [45, 91]]] }, { head: [9, 86], ln: [[[17, 89], [34, 90], [48, 84], [59, 68], [69, 92], [76, 92]], [[17, 89], [31, 91], [45, 91]]] }],
    greatestStretch: [{ hip: [40, 68], t: 74, f: [68, 92], f2: [2, 86], w: [72, 87] }, { hip: [40, 68], t: 74, f: [68, 92], f2: [2, 86], w: [70, 32], w2: [72, 87] }],
    chestSwing: [front([28, 21], [14, 21]), front([35, 31], [56, 31])],
    wristCircles: [P(stand, { w: [73, 22], x: [[[72, 22], [77, 16]]] }), P(stand, { w: [73, 22], x: [[[72, 22], [77, 28]]] }), { ring: [75, 22, 11] }],
    scapPushup: [{ head: [80, 60], ln: [[[1, 90], [42, 73], [58, 61], [71, 63], [72, 92]]] }, { head: [80, 65], ln: [[[1, 90], [42, 73], [58, 74], [71, 68], [72, 92]]] }],
    hamstring: [stand, { hip: [40, 54], t: 118, f: [58, 92], f2: [28, 92], w: [63, 90] }],
    gluteSeated: [{ hip: [36, 87], t: 352, f: [77, 89], w: [20, 84] }, { hip: [36, 87], t: 352, f2: [77, 89], k: [55, 70], f: [62, 88], w: [54, 68], w2: [20, 84] }],
    quadSide: [{ head: [10, 82], ln: [[[17, 85], [50, 87], [92, 88]], [[21, 85], [34, 79], [48, 82]]] }, { head: [10, 82], ln: [[[17, 85], [50, 86], [71, 82], [53, 71]], [[21, 85], [36, 75], [52, 71]]], far: [[[50, 87], [92, 89]]] }],
    calfWall: [P(stand, { hip: [56, 50], f: [56, 92], w: [77, 28] }), { hip: [48, 57], t: 22, f: [24, 91], f2: [64, 92], w: [77, 32] }, { wall: 79 }],
    armsForward: [stand, P(stand, { w: [73, 24] })],
    tricepsStretch: [{ ...front([41, 35], [43, 48]), ln: [[[50, 16], [50, 50]], [[50, 21], [42, 21], [41, 35], [43, 48]], [[50, 21], [58, 21], [61, 7], [62, -7]], ...both([50, 50], [41, FLOOR])], hold: [] }, { head: [50, 10], ln: [[[50, 16], [50, 50]], [[50, 21], [42, 21], [37, 6], [60, 1]], [[50, 21], [58, 21], [61, 2], [51, 14]], ...both([50, 50], [41, FLOOR])] }],
    latKneel: [front([40, 23], [49, 11], kneel), { head: [64, 30], ln: [[[60, 35], [50, 66]], [[59, 39], [51, 36], [59, 20], [76, 12]], [[59, 39], [67, 42], [78, 30], [77, 13]], ...both([50, 66], [42, 91], [33, 91])] }],
    armsUp: [P(stand, { w: [73, 22] }), P(stand, { w: [48, -7] })]
  };

  // exercise id -> figure. 0228 and 0339 are left out on purpose:
  // their steps contradict their names, so any drawing would be a guess. The app does not offer them.
  const MAP = {
    squatGoblet: '1760 0534', squatSides: '0413', squatBack: '0043 1436 0770', squatFront: '0042', squatFree: '1004', squatReach: '1685', squatJump: '0514', pistol: '1759',
    legPress: '0739', lunge: '2368 3470 1460 0336 0381', lungeBack: '0054 0078', bulgarian: '0410 0987', stepUp: '0431',
    rdl: '1459 0085 1009', deadlift: '0300 0032', rdlOne: '1757', goodMorning: '0044', pullThrough: '0196', swing: '0549',
    bridge: '3013 1408', bridgeOne: '3645', bridgeMarch: '3561', bridgeLoad: '1409', thrust: '3523', thrustLoad: '3562',
    legExt: '0585', curlSeated: '0599', curlLying: '0586', calf: '1373 0417 1369', calfBack: '1372', calfOne: '1387 0409', calfSeated: '0594',
    pushup: '0662 0259 0283', pushupKnees: '3211 2398', pushupIncline: '0493', pushupDecline: '0279', pikeCobra: '3662', handstand: '0471', shoulderTap: '3699', climber: '0630',
    benchPress: '0289 0340 0025 0748 1254 0030', benchInclined: '0314 0047 1299', floorPress: '1298', chestPress: '0577 2144', dip: '0251 0814', benchDip: '0129',
    press: '0426 0361 2137 1456 0997 0553', pressSeated: '0405 0091 0603', frontRaise: '0977', lateral: '0334 0178', lateralSeated: '0396 0584', jack: '3224',
    row: '0292 0293 0027 0118 3017 0541', rowIncline: '0327', rowSeated: '0861 0180 1350', rowStanding: '0988', rowInverted: '2300 0499',
    pullUp: '0652 1326 1429 0970 0017', legRaise: '0472', pulldown: '0198 2616 0245 0579', pulldownKneel: '0983', pulldownStand: '0974',
    curl: '0294 0313 0031 0968', curlIncline: '0318', curlCable: '0868 0165', pushdown: '0200 0201', overheadExt: '0430', kickback: '0333', skullcrusher: '0351 0060',
    crunch: '0274', reverseCrunch: '0872', deadBug: '0276', cableCrunch: '0175', highKnees: '3636', burpee: '1160',
    hackSquat: '0743', curtsy: '3769', sumo: '0117', calfMachine: '0605', calfCable: '1375', archer: '3294', fly: '0308', flyIncline: '0319', flyMachine: '0596', flyReverseMachine: '0602',
    flyCable: '0227', flyLow: '0179', flyReverse: '0383 0380', flyReverseIncline: '0326', flyReverseBand: '0993', rowRope: '0203', rowChest: '0606', rowPole: '3158', rowSquat: '3167',
    curlConcentration: '0297 1770', curlPreacher: '0592', tricepsMachine: '0607', tricepsSide: '0998', plankTwist: '0464', bicycle: '0003', russianTwist: '0687', pallof: '0979',
    stepLunge: '3672', skater: '3361', elliptical: '2141', treadmill: '3666', ankleCircles: '1368', pelvicTilt: '3147', greatestStretch: '1604', chestSwing: '1167', wristCircles: '1428',
    scapPushup: '3021', hamstring: '1511', gluteSeated: '1424', quadSide: '0613', calfWall: '1407', armsForward: '1271', tricepsStretch: '0643', latKneel: '1346', armsUp: '1365'
  };
  const BY_ID = {};
  for (const name in MAP) for (const id of MAP[name].split(' ')) BY_ID[id] = name;

  const n = v => Math.round(v * 10) / 10;
  const line = (...pts) => `<polyline points="${pts.map(p => p.map(n).join(',')).join(' ')}"/>`;
  const dot = (p, r, cls) => `<circle cx="${n(p[0])}" cy="${n(p[1])}" r="${r}"${cls ? ` class="${cls}"` : ''}/>`;

  function load(kind, p) {
    if (kind === 'bb') return dot(p, 7.5, 'plate') + dot(p, 1.8, 'solid');
    if (kind === 'db') return dot(p, 3.8, 'solid');
    if (kind === 'kb') return dot([p[0], p[1] + 5], 4.8, 'solid');
    return kind === 'grip' ? dot(p, 2.6, 'solid') : '';
  }

  function frontPose(p, kind) {
    const hipY = p.sit ? 66 : 50, neck = [50, hipY - 30], legs = p.legs || 9;
    let out = dot([50, neck[1] - 10], 6) + line([50, neck[1] - 4], [50, hipY]), over = '';
    for (const s of [-1, 1]) {
      const sh = [50 + 8 * s, neck[1] + 1], el = at(sh, p.arm * s, ARM), hand = at(el, p.arm * s, ARM);
      out += line([50, neck[1] + 1], sh, el, hand);
      out += p.sit ? line([50, hipY], [50 + 8 * s, hipY + 5], [50 + 9 * s, FLOOR]) : line([50, hipY], [50 + legs * s, FLOOR]);
      over += load(kind, hand);
    }
    return out + over;
  }

  function freePose(p, props, kind) {
    const group = (cls, lines) => lines && lines.length ? `<g class="${cls}">${lines.map(l => line(...l)).join('')}</g>` : '';
    let over = '';
    if (props.bar) { // barbell seen from the front
      const y = p.hold[0][1];
      over = group('cable', [[[4, y], [96, y]]]) + group('plate', [[[10, y - 9], [10, y + 9]], [[90, y - 9], [90, y + 9]]]);
    } else over = (p.hold || []).map(q => load(kind, q)).join('');
    return group('prop', p.prop) + group('far', p.far) + group('cable', p.cable) + p.ln.map(l => line(...l)).join('') + dot(p.head, 6) + over;
  }

  function sidePose(p, props, kind) {
    const sh = at(p.hip, p.t, TORSO), eb = p.eb || -1, kb = p.kb || 1;
    const head = p.headIn ? at(p.hip, p.t, TORSO + 9) : at(sh, p.hd || p.t, 10); // hd: head stays on the floor
    const limb = (from, to, len, side, mid) => { const [m, end] = bend(from, to, len, side); return [from, mid || m, mid ? to : end]; };
    const far = [];
    if (p.f2) far.push(line(...limb(p.hip, p.f2, LEG, kb, p.k2)));
    if (p.w2) far.push(line(...limb(sh, p.w2, ARM, eb)));
    const leg = limb(p.hip, p.f, LEG, kb, p.k), arm = limb(sh, p.w, ARM, eb), foot = leg[2], hand = arm[2];
    let back = '';
    if (p.pad) back += `<g class="prop">${line(at(p.hip, p.t - 90, 5), at(at(p.hip, p.t - 90, 5), p.t, 36))}</g>`;
    if (p.chest) back += `<g class="prop">${line(at(p.hip, p.t + 90, 5), at(at(p.hip, p.t + 90, 5), p.t, 30))}</g>`;
    if (props.anchor) back += `<g class="cable">${line(hand, props.anchor)}</g>` + `<g class="prop">${dot(props.anchor, 2)}</g>`;
    let toe = '';
    if (p.toe) toe = line(foot, p.toe);
    else if (p.foot) toe = `<g class="${p.air ? 'prop' : ''}">${line(at(foot, p.foot - 90, p.air ? 12 : 5), at(foot, p.foot + 90, p.air ? 12 : 1))}</g>`;
    else if (!p.air && foot[1] > 78) toe = line(foot, [foot[0] + 7, foot[1]]);
    return back + `<g class="far">${far.join('')}</g>` + dot(head, 6) + line(sh, p.hip) + line(...leg) + toe + line(...arm) + (p.x || []).map(l => line(...l)).join('') + load(kind, props.atFoot ? foot : hand);
  }

  // Visible load for an exercise: only what the hands really hold.
  function loadOf(ex) {
    const byEquipment = { barbell: 'bb', 'smith machine': 'bb', dumbbell: 'db', kettlebell: 'kb' }[ex.equipment];
    if (byEquipment) return byEquipment;
    return ['cable', 'leverage machine'].includes(ex.equipment) && !['0739', '0017', '0594', '3666'].includes(ex.id) ? 'grip' : '';
  }

  // Returns SVG markup built only from the constants above, never from user data.
  function svg(ex) {
    const fig = FIG[BY_ID[ex.id]];
    if (!fig) return null;
    const props = fig[2] || {}, kind = loadOf(ex);
    const scene = [];
    if (props.box) scene.push(`<path class="box" d="M${props.box[0]} ${FLOOR + 1}V${props.box[2]}H${props.box[1]}V${FLOOR + 1}"/>`);
    if (props.wall) scene.push(line([props.wall, -8], [props.wall, FLOOR]));
    for (const l of props.extra || []) scene.push(line(...l));
    if (props.ring) scene.push(dot(props.ring, props.ring[2], 'ring'));
    const floorLine = props.top ? '' : line([-4, FLOOR + 1], [102, FLOOR + 1]);
    const panel = (p, x) => `<g transform="translate(${x} 0)"><g class="prop">${floorLine}${scene.join('')}</g>${p.front ? frontPose(p, kind) : p.ln ? freePose(p, props, kind) : sidePose(p, props, kind)}${props.rail ? dot(props.rail, 3.6, 'rail') : ''}</g>`;
    return `<svg class="fig" viewBox="-6 -20 232 118" aria-hidden="true">${panel(fig[0], 0)}<path class="arrow" d="M107 40h8m-4-4 4 4-4 4"/>${panel(fig[1], 122)}</svg>`;
  }
  const fromAbove = id => !!((FIG[BY_ID[id]] || [])[2] || {}).top;
  return { svg, fromAbove, has: id => id in BY_ID, FIG, BY_ID };
});
