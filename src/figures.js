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
  const T = (...pts) => Object.assign(pts, { r: 'torso' }), A = (...pts) => Object.assign(pts, { r: 'arm' }), L = (...pts) => Object.assign(pts, { r: 'leg' });
  // Symmetric front view: o.sh shoulder height, o.hip hip height, elbow and hand of the left side.
  function front(elbow, hand, o = {}) {
    const sh = o.sh || 21, hip = o.hip || 50;
    const legs = o.legs || (o.sit ? both([50, hip], [42, hip + 5], [41, FLOOR]) : both([50, hip], [41, FLOOR]));
    return { head: [50, sh - 11], ln: [[[50, sh - 5], [50, hip]], ...both([50, sh], [42, sh], elbow, hand), ...legs], hold: [hand, mirror([hand])[0]],
      cable: (o.from || []).map((a, i) => [a, i ? mirror([hand])[0] : hand]), prop: o.prop };
  }
  const SIT = { sit: 1, sh: 37, hip: 66 }, FRONT_SEAT = { box: [36, 64, 68] };
  const lyingEnd = (e, h) => ({ head: [50, 57], chest: [50, 66], ln: [...both([50, 66], [40, 65], e, h), ...both([47, 68], [34, 69], [34, FLOOR])], hold: [h, mirror([h])[0]] });
  const inclineEnd = (e, h) => ({ head: [50, 33], ln: [[[50, 39], [50, 68]], ...both([50, 45], [41, 45], e, h), ...both([50, 68], [36, 70], [34, FLOOR])], hold: [h, mirror([h])[0]], prop: [[[40, 26], [60, 26], [60, 74], [40, 74], [40, 26]], [[50, 74], [50, 92]]] });
  const bentEnd = (e, h) => ({ head: [50, 36], ln: [...both([50, 45], [41, 46], e, h)], chest: [50, 48], far: [...both([50, 54], [43, 72], [42, FLOOR])], hold: [h, mirror([h])[0]] });
  const chestEnd = (e, h) => ({ head: [50, 28], ln: [T([50, 36], [50, 66]), ...both([50, 39], [41, 39], e, h)], far: both([50, 70], [36, 78], [30, FLOOR]), hold: [h, mirror([h])[0]], prop: [[[43, 40], [57, 40], [57, 78], [43, 78], [43, 40]], [[50, 78], [50, 92]]] });
  const skater = m => { const q = a => m ? mirror(a) : a; return { head: q([[42, 18]])[0], ln: [q([[40, 25], [34, 57]]), q([[39, 30], [31, 31], [22, 42], [32, 52]]), q([[39, 30], [47, 30], [59, 36], [68, 45]]), q([[34, 57], [26, 74], [32, FLOOR]])], far: [q([[34, 57], [38, 77], [18, 88]])] }; };
  const above = (e, h) => ({ head: [50, 66], ln: [T([38, 66], [50, 66], [62, 66]), A([38, 65], e, h), A([62, 65], mirror([e])[0], h)], hold: [h], cable: [[[-2, 44], h]] });
  const kneel = { legs: both([50, 66], [42, 91], [33, 91]), sh: 37, hip: 66 };

  const FIG = {
    squatGoblet: [P(stand, { w: [55, 30] }), P(squat, { w: [61, 57] })],
    squatSides: [stand, P(squat, { w: [50, 75] })],
    squatBack: [P(stand, { w: [41, 18], eb: 1 }), P(squat, { w: [46, 45], eb: 1 })],
    squatFront: [P(stand, { w: [52, 21] }), P(squat, { w: [57, 49] })],
    squatFree: [P(stand, { w: [57, 28] }), P(squat, { w: [77, 46] }), { arrows: [[[60, 4], [70, 30]]] }],
    squatReach: [P(squat, { w: [77, 46] }), P(stand, { w: [47, -8] }), { arrows: [[[78, 40], [62, 2]]] }],
    squatJump: [P(squat, { w: [38, 72] }), P(stand, { hip: [45, 39], f: [45, 81], w: [40, 36], air: 1 })],
    pistol: [P(stand, { w: [72, 22] }), P(squat, { hip: [33, 74], t: 42, f2: [74, 78], w: [80, 50] }), { arrows: [[[62, 6], [74, 34]]] }],
    legPress: [{ hip: [34, 78], t: 318, f: [62, 47], w: [40, 72], pad: 1, foot: 45, air: 1 }, { hip: [34, 78], t: 318, f: [50, 60], kb: 1, w: [40, 72], pad: 1, foot: 45, air: 1 }],
    lunge: [{ hip: [50, 53], t: 0, f: [66, 92], f2: [34, 90], w: [51, 51] }, { hip: [50, 70], t: 0, f: [66, 92], f2: [28, 90], w: [51, 68] }],
    lungeBack: [{ hip: [50, 53], t: 0, f: [66, 92], f2: [34, 90], w: [46, 21], eb: 1 }, { hip: [50, 70], t: 0, f: [66, 92], f2: [28, 90], w: [46, 38], eb: 1 }],
    bulgarian: [{ hip: [50, 51], t: 5, f: [62, 92], f2: [22, 70], w: [53, 49] }, { hip: [46, 68], t: 10, f: [62, 92], f2: [22, 70], w: [51, 66] }, { box: [4, 28, 72] }],
    stepUp: [{ hip: [42, 50], t: 8, f: [64, 80], f2: [42, 92], w: [46, 48] }, { hip: [64, 38], t: 0, f: [64, 80], w: [65, 36] }, { box: [54, 82, 81], arrows: [[[86, 44], [86, 12]]] }],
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
    thrust: [{ hip: [42, 87], t: 318, f: [66, 92], e: [17, 68], w: [8, 70] }, { hip: [52, 69], t: 272, hd: 285, f: [68, 92], e: [16, 70], w: [8, 70] }, { box: [2, 25, 71] }],
    thrustLoad: [{ hip: [42, 87], t: 318, f: [66, 92], w: [47, 80] }, { hip: [52, 69], t: 272, hd: 285, f: [68, 92], w: [49, 63] }, { box: [2, 25, 71], arrows: [[[63, 92], [63, 78]]] }],
    legExt: [{ hip: [40, 62], t: 352, f: [62, 82], w: [40, 60], air: 1 }, { hip: [40, 62], t: 352, f: [81, 58], w: [40, 60], air: 1 }, { box: [28, 56, 66], atFoot: 1 }],
    curlSeated: [{ hip: [40, 62], t: 352, f: [81, 60], w: [40, 60], air: 1 }, { hip: [40, 62], t: 352, f: [55, 79], w: [40, 60], air: 1 }, { box: [28, 56, 66], atFoot: 1 }],
    curlLying: [{ hip: [52, 65], t: 270, f: [93, 64], w: [24, 82], air: 1, prone: 1 }, { hip: [52, 65], t: 270, k: [73, 65], f: [72, 44], w: [24, 82], air: 1, prone: 1 }, { box: [12, 74, 69], atFoot: 1 }],
    calf: [P(stand, { w: [46, 48] }), P(stand, { hip: [47, 43], f: [47, 85], toe: [54, 92], w: [48, 41] })],
    calfBack: [P(stand, { w: [41, 18], eb: 1 }), P(stand, { hip: [47, 43], f: [47, 85], toe: [54, 92], w: [43, 11], eb: 1 })],
    calfOne: [P(stand, { k2: [48, 71], f2: [28, 76] }), P(stand, { hip: [47, 43], f: [47, 85], toe: [54, 92], k2: [50, 64], f2: [30, 69], w: [48, 41] })],
    calfSeated: [{ hip: [38, 70], t: 0, f: [58, 92], w: [56, 66] }, { hip: [38, 70], t: 0, f: [57, 85], toe: [64, 92], w: [56, 62] }, { box: [26, 50, 73], arrows: [[[78, 92], [78, 76]]] }],
    pushup: [plank, P(plank, { hip: [44, 85], t: 89, f: [3, 90], w: [77, 92] })],
    pushupKnees: [{ hip: [43, 76], t: 66, k: [25, 88], f: [8, 77], w: [71, 92], air: 1 }, { hip: [45, 84], t: 88, k: [25, 90], f: [8, 79], w: [78, 92], air: 1 }],
    pushupIncline: [{ hip: [38, 61], t: 49, f: [8, 90], w: [74, 66], air: 1 }, { hip: [45, 71], t: 62, f: [8, 90], w: [75, 66], air: 1 }, { box: [68, 94, 67] }],
    pushupDecline: [{ hip: [50, 66], t: 93, f: [9, 68], w: [80, 92], air: 1 }, { hip: [50, 76], t: 106, f: [9, 68], w: [84, 92], air: 1 }, { box: [0, 18, 71] }],
    pikeCobra: [{ hip: [46, 58], t: 130, f: [18, 90], w: [90, 92], air: 1 }, { hip: [52, 87], t: 40, f: [11, 90], w: [77, 92], air: 1 }],
    handstand: [{ hip: [50, 34], t: 180, f: [50, -8], w: [50, 92], air: 1, headIn: 1 }, { hip: [50, 48], t: 180, f: [50, 6], w: [54, 92], air: 1, headIn: 1 }],
    shoulderTap: [plank, P(plank, { w: [65, 70], w2: [72, 92] }), { arrows: [[[86, 92], [84, 76]]] }],
    climber: [plank, P(plank, { f2: [54, 90] })],
    benchPress: [P(lying, { w: [27, 38] }), P(lying, { w: [30, 55] }), bench],
    benchInclined: [{ hip: [50, 72], t: 310, f: [70, 92], w: [30, 25], pad: 1 }, { hip: [50, 72], t: 310, f: [70, 92], w: [38, 44], pad: 1 }],
    floorPress: [P(floor, { w: [23, 59] }), P(floor, { w: [28, 75] })],
    chestPress: [P(seated, { w: [51, 39], pad: 1 }), P(seated, { w: [70, 38], pad: 1 }), seat],
    dip: [{ hip: [44, 53], t: 8, f: [30, 82], w: [50, 51], air: 1 }, { hip: [42, 66], t: 26, f: [30, 90], w: [50, 51], air: 1 }, { rail: [50, 51] }],
    benchDip: [{ hip: [38, 66], t: 344, f: [78, 91], w: [27, 65], eb: -1, foot: 60 }, { hip: [38, 84], t: 346, f: [78, 91], w: [27, 65], foot: 60 }, { box: [4, 29, 67] }],
    press: [P(stand, { w: [53, 18] }), P(stand, { w: [46, -8] })],
    pressSeated: [P(seated, { w: [50, 32] }), P(seated, { w: [43, 6] }), seat],
    frontRaise: [P(stand, { w: [48, 48] }), P(stand, { w: [73, 21] })],
    lateral: [{ front: 1, arm: 172 }, { front: 1, arm: 94 }],
    lateralSeated: [{ front: 1, arm: 172, sit: 1 }, { front: 1, arm: 94, sit: 1 }, { box: [36, 64, 68] }],
    jack: [{ front: 1, arm: 172, legs: 4 }, { front: 1, arm: 22, legs: 22 }],
    row: [P(bent, { w: [63, 73] }), P(bent, { w: [51, 58] }), { arrows: [[[78, 80], [68, 62]]] }],
    rowIncline: [{ hip: [38, 70], t: 45, f: [24, 92], w: [59, 77], chest: 1 }, { hip: [38, 70], t: 45, f: [24, 92], w: [50, 62], chest: 1 }, { arrows: [[[76, 82], [68, 66]]] }],
    rowSeated: [{ hip: [32, 76], t: 0, f: [70, 88], w: [60, 54] }, { hip: [32, 76], t: 0, f: [70, 88], w: [43, 59] }, { box: [20, 44, 79], anchor: [98, 58] }],
    rowStanding: [P(stand, { t: 14, hip: [40, 51], w: [73, 36] }), P(stand, { t: 14, hip: [40, 51], w: [54, 43] }), { anchor: [98, 52] }],
    rowInverted: [{ hip: [59, 74], t: 284, f: [98, 89], w: [31, 40], foot: 60, eb: 1 }, { hip: [61, 69], t: 304, f: [98, 89], w: [35, 40], foot: 60, eb: 1 }, { rail: [32, 40] }],
    pullUp: [{ hip: [49, 52], t: 2, f: [38, 90], w: [50, -6], air: 1 }, { hip: [47, 35], t: 6, f: [36, 73], w: [50, -6], eb: 1, air: 1 }, { rail: [50, -6] }],
    legRaise: [{ hip: [40, 52], t: 2, f: [40, 94], w: [41, -6], air: 1 }, { hip: [40, 52], t: 2, f: [82, 50], w: [41, -6], air: 1 }, { rail: [41, -6], arrows: [[[62, 88], [88, 62], [40, 52]]] }],
    pulldown: [P(seated, { t: 355, w: [47, 8] }), P(seated, { t: 350, w: [49, 34] }), { box: [30, 54, 67], anchor: [50, -11] }],
    pulldownKneel: [{ hip: [40, 68], t: 4, k: [44, 89], f: [24, 90], w: [58, 14], air: 1 }, { hip: [40, 68], t: 4, k: [44, 89], f: [24, 90], w: [48, 44], air: 1 }, { anchor: [72, -8] }],
    pulldownStand: [P(stand, { t: 6, w: [66, 2] }), P(stand, { t: 6, w: [60, 28] }), { anchor: [90, -10] }],
    curl: [P(stand, { w: [48, 48] }), P(stand, { w: [55, 25] })],
    curlIncline: [{ hip: [46, 70], t: 325, f: [66, 92], w: [30, 73], pad: 1 }, { hip: [46, 70], t: 325, f: [66, 92], w: [45, 49], pad: 1 }, { arrows: [[[64, 60], [58, 38]]] }],
    curlCable: [P(stand, { w: [49, 48] }), P(stand, { w: [56, 25] }), { anchor: [74, 90] }],
    pushdown: [P(stand, { w: [58, 30] }), P(stand, { w: [50, 47] }), { anchor: [64, -10] }],
    overheadExt: [P(stand, { w: [46, -8] }), P(stand, { w: [35, 8] })],
    kickback: [P(bent, { w: [52, 55] }), P(bent, { w: [37, 41] }), { arrows: [[[22, 66], [17, 48]]] }],
    skullcrusher: [P(lying, { w: [27, 38] }), P(lying, { w: [14, 51] }), bench],
    crunch: [P(floor, { w: [15, 80] }), P(floor, { t: 298, w: [18, 67] })],
    reverseCrunch: [P(floor, { k: [55, 66], f: [76, 66], w: [48, 90], eb: 1 }), P(floor, { hip: [47, 80], t: 257, hd: 270, k: [34, 64], f: [52, 53], w: [45, 90], eb: 1 })],
    deadBug: [P(floor, { hip: [54, 87], k: [57, 66], f: [78, 66], w: [25, 59] }), P(floor, { hip: [54, 87], k: [57, 66], f: [78, 66], w: [25, 59], f2: [95, 82], w2: [-3, 82] })],
    cableCrunch: [{ hip: [40, 68], t: 8, k: [44, 89], f: [24, 90], w: [52, 28], air: 1 }, { hip: [40, 68], t: 72, k: [44, 89], f: [24, 90], w: [74, 66], air: 1 }, { anchor: [78, -8] }],
    highKnees: [P(stand, { hip: [50, 50], f: [50, 92], w: [74, 28] }), P(stand, { hip: [50, 50], f: [50, 92], k2: [71, 48], f2: [69, 69], w: [74, 28] }), { wall: 77, arrows: [[[60, 92], [60, 74]]] }],
    burpee: [plank, P(stand, { hip: [45, 44], f: [45, 86], w: [47, -14], air: 1 }), { arrows: [[[72, 62], [72, 8]]] }],
    hackSquat: [{ hip: [44, 48], t: 335, f: [60, 86], w: [40, 24], pad: 1, foot: 337, air: 1 }, { hip: [36, 66], t: 335, f: [60, 86], w: [32, 42], pad: 1, foot: 337, air: 1 }],
    curtsy: [front([41, 35], [43, 48]), { head: [50, 26], ln: [[[50, 32], [50, 66]], [[50, 37], [42, 37], [38, 50], [49, 52]], [[50, 37], [58, 37], [62, 50], [51, 52]], [[50, 66], [59, 76], [57, FLOOR]]], far: [[[50, 66], [52, 86], [80, 91]]] }],
    sumo: [front([43, 60], [44, 74], { sh: 47, hip: 71, legs: both([50, 71], [29, 74], [27, FLOOR]) }), front([42, 38], [43, 51], { sh: 24, hip: 53, legs: both([50, 53], [27, FLOOR]) }), { bar: 1 }],
    calfMachine: [P(stand, { w: [53, 24], onShoulder: 1 }), P(stand, { hip: [47, 43], f: [47, 85], toe: [54, 92], w: [55, 17], onShoulder: 1 })],
    calfCable: [P(stand, { w: [50, 47] }), P(stand, { hip: [47, 43], f: [47, 85], toe: [54, 92], w: [52, 40] }), { anchor: [84, 88] }],
    archer: [{ head: [50, 60], chest: [50, 75], ln: both([50, 72], [42, 72], [32, 82], [22, 91]) }, { head: [41, 72], ln: [[[42, 84], [34, 84], [21, 78], [22, 91]], [[42, 84], [50, 84], [64, 87], [78, 91]]], chest: [42, 84] }],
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
    rowSquat: [P(stand, { w: [72, 26] }), P(squat, { w: [61, 54] }), { arrows: [[[66, 8], [76, 34]]] }],
    curlConcentration: [{ hip: [32, 66], t: 42, f: [56, 92], w: [54, 71] }, { hip: [32, 66], t: 42, f: [56, 92], w: [63, 49] }, { box: [20, 42, 69] }],
    curlPreacher: [{ hip: [32, 66], t: 12, f: [54, 92], w: [61, 53] }, { hip: [32, 66], t: 12, f: [54, 92], w: [51, 32] }, { box: [20, 42, 69], extra: [[[42, 47], [58, 60], [58, 92]]] }],
    tricepsMachine: [P(seated, { w: [69, 28], pad: 1 }), P(seated, { w: [54, 18], pad: 1 }), seat],
    tricepsSide: [front([28, 22], [14, 22], { from: [[50, 24], [50, 24]] }), front([28, 22], [40, 28], { from: [[50, 24], [50, 24]] })],
    plankTwist: [plank, P(plank, { w: [71, 36], w2: [72, 92] })],
    bicycle: [P(floor, { t: 298, w: [18, 67], k: [55, 66], f: [76, 66] }), P(floor, { t: 302, w: [19, 65], k: [41, 69], f: [61, 63], f2: [93, 78] })],
    russianTwist: [{ head: [50, 38], ln: [[[50, 44], [50, 80]], ...both([50, 50], [42, 50], [37, 62], [49, 66])], far: both([50, 80], [39, 68], [42, 86]), hold: [[50, 66]] }, { head: [47, 38], ln: [[[47, 44], [50, 80]], [[47, 51], [40, 53], [28, 60], [20, 72]], [[47, 51], [55, 50], [40, 62], [22, 73]]], far: both([50, 80], [39, 68], [42, 86]), hold: [[21, 73]] }],
    pallof: [above([31, 50], [50, 44]), above([42, 39], [50, 16]), { top: 1 }],
    stepLunge: [P(stand, { hip: [50, 50], f: [50, 92], w: [51, 48] }), { hip: [50, 68], t: 0, f: [68, 92], f2: [26, 90], w: [51, 66] }, { arrows: [[[36, 14], [36, 36]]] }],
    skater: [skater(0), skater(1), { arrows: [[[36, 4], [66, 4], [50, 60]]] }],
    elliptical: [{ hip: [44, 47], t: 5, f: [58, 84], f2: [32, 86], w: [68, 26], w2: [60, 32] }, { hip: [44, 47], t: 5, f: [32, 86], f2: [58, 84], w: [60, 32], w2: [68, 26] }, { arrows: [], extra: [[[72, 12], [72, 90]], [[24, 90], [72, 87]]] }],
    treadmill: [{ hip: [44, 42], t: 8, f: [58, 80], f2: [28, 86], w: [54, 34], w2: [44, 40] }, { hip: [44, 42], t: 8, f: [28, 86], f2: [58, 80], w: [44, 40], w2: [54, 34] }, { arrows: [], extra: [[[8, 94], [84, 80], [90, 34], [80, 36]]] }],
    ankleCircles: [{ hip: [30, 87], t: 352, f: [70, 76], toe: [69, 66], w: [16, 82] }, { hip: [30, 87], t: 352, f: [70, 76], toe: [80, 74], w: [16, 82] }, { ring: [74, 73, 17] }],
    pelvicTilt: [{ head: [8, 85], lie: 270, ln: [L([48, 86], [59, 68], [69, 91]), T([18, 87], [34, 80], [48, 86])] }, { head: [8, 85], lie: 270, ln: [L([48, 85], [59, 67], [69, 91]), T([18, 87], [34, 88], [48, 85])] }, { arrows: [[[34, 62], [34, 78]]] }],
    greatestStretch: [{ hip: [40, 68], t: 74, f: [68, 92], f2: [2, 86], w: [72, 87] }, { hip: [40, 68], t: 74, f: [68, 92], f2: [2, 86], w: [70, 32], w2: [72, 87] }],
    chestSwing: [front([28, 22], [14, 22]), front([37, 34], [57, 25]), { arrows: [[[14, 34], [30, 42], [22, -99]], [[86, 34], [70, 42], [78, -99]]] }],
    wristCircles: [P(stand, { w: [73, 22], x: [[[72, 22], [77, 16]]] }), P(stand, { w: [73, 22], x: [[[72, 22], [77, 28]]] }), { ring: [77, 22, 14], crop: [28, -6, 100, 56] }],
    scapPushup: [{ head: [82, 61], lie: 75, ln: [L([42, 73], [22, 82], [1, 90]), T([42, 73], [58, 61], [70, 62]), A([71, 63], [71, 78], [72, 92])] }, { head: [82, 67], lie: 80, ln: [L([42, 73], [22, 82], [1, 90]), T([42, 73], [58, 74], [70, 70]), A([71, 69], [72, 80], [72, 92])] }, { arrows: [[[60, 42], [60, 60]]] }],
    hamstring: [stand, { hip: [40, 54], t: 118, f: [58, 92], f2: [28, 92], w: [63, 90] }, { arrows: [[[58, 14], [82, 48]]] }],
    gluteSeated: [{ hip: [36, 87], t: 352, f: [77, 89], w: [20, 84] }, { hip: [36, 87], t: 352, f2: [77, 89], k: [51, 72], f: [62, 89], w: [50, 70], w2: [20, 84] }, { arrows: [[[70, 48], [62, 64]]] }],
    quadSide: [{ head: [9, 42], lie: 270, ln: [L([50, 47], [71, 47], [92, 47]), T([20, 46], [35, 46], [50, 46]), A([22, 47], [35, 53], [48, 55])] }, { head: [9, 42], lie: 270, ln: [L([50, 47], [71, 50], [54, 62]), T([20, 46], [35, 46], [50, 46]), A([22, 47], [36, 57], [51, 62])], far: [L([50, 46], [71, 44], [92, 43])] }, { noFloor: 1, arrows: [[[92, 56], [68, 72], [70, 40]]] }],
    calfWall: [P(stand, { hip: [56, 50], f: [56, 92], w: [77, 28] }), { hip: [48, 57], t: 22, f: [24, 91], f2: [64, 92], w: [77, 32] }, { wall: 79, arrows: [[[36, 34], [50, 22]]] }],
    armsForward: [stand, P(stand, { w: [73, 24] })],
    tricepsStretch: [{ ...front([41, 35], [43, 48]), ln: [[[50, 16], [50, 50]], [[50, 21], [42, 21], [41, 35], [43, 48]], [[50, 21], [58, 21], [61, 7], [62, -7]], ...both([50, 50], [41, FLOOR])], hold: [] }, { head: [50, 10], ln: [[[50, 16], [50, 50]], [[50, 21], [42, 21], [37, 6], [60, 1]], [[50, 21], [58, 21], [61, 2], [51, 14]], ...both([50, 50], [41, FLOOR])] }, { oneArm: 1, arrows: [[[82, 2], [68, 2]]] }],
    latKneel: [front([40, 23], [49, 11], kneel), { head: [64, 30], ln: [[[60, 35], [50, 66]], [[59, 39], [51, 36], [59, 20], [76, 12]], [[59, 39], [67, 42], [78, 30], [77, 13]], ...both([50, 66], [42, 91], [33, 91])] }, { arrows: [[[46, 6], [70, 2]]] }],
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

  // ---------- rendering ----------
  let box = null; // bounds of everything drawn, to frame both positions alike
  const n = v => Math.round(v * 10) / 10;
  const see = p => { box[0] = Math.min(box[0], p[0]); box[1] = Math.min(box[1], p[1]); box[2] = Math.max(box[2], p[0]); box[3] = Math.max(box[3], p[1]); return p; };
  const line = (cls, ...pts) => `<polyline class="${cls}" points="${pts.map(p => see(p).map(n).join(',')).join(' ')}"/>`;
  const dot = (p, r, cls) => `<circle cx="${n(see(p)[0])}" cy="${n(p[1])}" r="${r}" class="${cls}"/>`;
  const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

  // Head with hair and face; deg points from neck to crown, flip looks the other way.
  function head(p, deg, side, flip) {
    const f = flip ? -1 : 1, g = a => at(p, deg + a * f, 7).map(n).join(' '), sweep = flip ? 1 : 0;
    if (side) return line('nose', at(p, deg + 95 * f, 6), at(p, deg + 98 * f, 8.6)) + dot(p, 7, 'skin-fill')
      + `<path class="hair" d="M${g(28)}A7 7 0 0 ${sweep} ${g(-125)}Q${at(p, deg - 50 * f, 1.5).map(n).join(' ')} ${g(28)}Z"/>` + dot(at(p, deg + 72 * f, 4), 0.95, 'eye');
    return dot(p, 7, 'skin-fill') + `<path class="hair" d="M${g(-82)}A7 7 0 0 1 ${g(82)}Q${at(p, deg, 3).map(n).join(' ')} ${g(-82)}Z"/>`
      + [-1, 1].map(k => dot(at(at(p, deg + 90, 2.5 * k), deg, -0.6), 0.95, 'eye')).join('')
      + `<path class="mouth" d="M${at(at(p, deg + 90, -1.8), deg, -3.4).map(n).join(' ')}Q${at(p, deg, -4.8).map(n).join(' ')} ${at(at(p, deg + 90, 1.8), deg, -3.4).map(n).join(' ')}"/>`;
  }
  const headTop = p => line('nose', [50, 59], [50, 57]) + dot(p.head, 7.5, 'hair');

  const torso = (a, b) => line('neck', a, mix(a, b, 0.2)) + line('shirt', mix(a, b, 0.17), mix(a, b, 0.96));
  // Chest and waist seen from the front, from the base of the neck to the hip.
  function torsoFront(a, b) {
    const d = gap(a, b) || 1, u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d], w = [-u[1], u[0]];
    const q = (k, half) => { const m = mix(a, b, k); return [m[0] + w[0] * half, m[1] + w[1] * half]; };
    return line('neck', mix(a, b, -0.12), mix(a, b, 0.15)) + `<polygon class="shirt-front" points="${[q(0.2, 7.5), q(0.62, 5), q(0.95, 5.5), q(0.95, -5.5), q(0.62, -5), q(0.2, -7.5)].map(p => see(p).map(n).join(',')).join(' ')}"/>`;
  }
  // Outline first, so the arm stays readable over the body; then forearm, hand and sleeve.
  function armLine(...pts) {
    if (pts.length > 3) pts = pts.slice(-3); // lines that start at the middle of the chest
    if (pts.length === 2) pts = [pts[0], mix(pts[0], pts[1], 0.5), pts[1]];
    return line('halo', ...pts) + line('skin', ...pts) + dot(pts[2], 3.7, 'skin-fill') + line('sleeve', pts[0], mix(pts[0], pts[1], 0.8));
  }
  function legLine(...pts) {
    if (pts.length === 2) pts = [pts[0], mix(pts[0], pts[1], 0.5), pts[1]];
    return line('shin', ...pts.slice(1)) + line('thigh', pts[0], pts[1]);
  }

  // Yellow patch over the muscle that does the work. Limbs run from the body outwards; their
  // front is on the left of that direction. s: sh, hip, elbow, hand, knee, foot, t, flip.
  const degOf = (a, b) => Math.atan2(b[0] - a[0], a[1] - b[1]) * 180 / Math.PI;
  function muscleSide(m, s) {
    const f = s.flip ? -1 : 1;
    const strip = (a, b, k1, k2, off, w) => { const d = degOf(a, b) - 90 * f, o = p => at(p, d, off); return line('muscle w' + w, o(mix(a, b, k1)), o(mix(a, b, k2))); };
    return {
      'Cuádriceps': () => strip(s.hip, s.knee, 0.25, 0.8, 1.8, 4), 'Isquiotibiales': () => strip(s.hip, s.knee, 0.3, 0.85, -1.8, 4),
      'Glúteos': () => dot(at(at(s.hip, s.t, 2), s.t - 90 * f, 2.8), 4.2, 'muscle-fill'), 'Pantorrillas': () => strip(s.knee, s.foot, 0.2, 0.55, -1, 4),
      'Pecho': () => strip(s.sh, s.hip, 0.2, 0.4, 3.2, 5), 'Espalda': () => strip(s.sh, s.hip, 0.2, 0.6, -3.2, 5), 'Abdomen': () => strip(s.sh, s.hip, 0.5, 0.85, 3.2, 5),
      'Hombros': () => dot(mix(s.sh, s.elbow, 0.1), 3.4, 'muscle-fill'), 'Bíceps': () => strip(s.sh, s.elbow, 0.35, 0.8, 0.8, 3), 'Tríceps': () => strip(s.sh, s.elbow, 0.35, 0.8, -0.8, 3)
    }[m];
  }
  const OVER_ARM = ['Hombros', 'Bíceps', 'Tríceps'];
  function muscleFront(m, a, b, arms, legs) {
    const d = gap(a, b) || 1, u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d], w = [-u[1], u[0]];
    const q = (k, x) => { const p = mix(a, b, k); return [p[0] + w[0] * x, p[1] + w[1] * x]; }, two = g => g(-1) + g(1);
    return {
      'Pecho': () => two(k => line('muscle w5', q(0.3, 2.8 * k), q(0.3, 5.6 * k))), 'Abdomen': () => line('muscle w5', q(0.58, 0), q(0.86, 0)),
      'Espalda': () => two(k => line('muscle w3', q(0.3, 8 * k), q(0.62, 6 * k))),
      'Hombros': () => arms.map(l => dot(mix(l[0], l[1], 0.1), 3.6, 'muscle-fill')).join(''), 'Bíceps': () => arms.map(l => line('muscle w3', mix(l[0], l[1], 0.35), mix(l[0], l[1], 0.8))).join(''),
      'Tríceps': () => arms.map(l => line('muscle w3', mix(l[0], l[1], 0.35), mix(l[0], l[1], 0.8))).join(''),
      'Cuádriceps': () => legs.map(l => line('muscle w4', mix(l[0], l[1], 0.3), mix(l[0], l[1], l.length > 2 ? 0.8 : 0.42))).join(''),
      'Glúteos': () => two(k => dot(q(1, 6 * k), 3.2, 'muscle-fill')), 'Isquiotibiales': () => legs.map(l => line('muscle w4', mix(l[0], l[1], 0.3), mix(l[0], l[1], l.length > 2 ? 0.8 : 0.42))).join('')
    }[m];
  }

  function load(kind, p) {
    const [x, y] = p.map(n);
    if (kind === 'bb') return dot(p, 9.5, 'plate') + dot(p, 2.4, 'iron-fill');
    if (kind === 'db') return line('handle', [x - 6, y], [x + 6, y]) + line('iron', [x - 6, y - 3], [x - 6, y + 3]) + line('iron', [x + 6, y - 3], [x + 6, y + 3]);
    if (kind === 'kb') return `<path class="handle" d="M${x - 3.5} ${y + 5}Q${x - 4} ${y - 1.5} ${x} ${y - 1.5}T${x + 3.5} ${y + 5}"/>` + dot([x, y + 9], 6, 'iron-fill');
    return kind === 'grip' ? dot(p, 3.4, 'iron-fill') : '';
  }

  // Each pose returns its markup and the points used to work out what moves.
  function frontPose(p, kind, muscle) {
    const hipY = p.sit ? 66 : 50, sh = hipY - 29, legs = p.legs || 9, hands = [], arms = [], limbs = [];
    let body = '', load2 = '';
    for (const s of [-1, 1]) {
      const a = [50 + 8 * s, sh], el = at(a, p.arm * s, ARM), hand = at(el, p.arm * s, ARM), foot = [50 + (p.sit ? 9 : legs) * s, FLOOR];
      hands.push(hand); arms.push([a, el, hand]); limbs.push(p.sit ? [[50 + 3 * s, hipY], [50 + 8 * s, hipY + 5], foot] : [[50 + 3 * s, hipY], foot]);
      load2 += load(kind, hand);
      body += legLine(...limbs[limbs.length - 1]) + line('shoe', foot, [foot[0] + 2 * s, foot[1]]);
    }
    const hd = [50, sh - 12], a = [50, sh - 4], b = [50, hipY], mark = muscleFront(muscle, a, b, arms, limbs), over = OVER_ARM.includes(muscle);
    return { svg: body + torsoFront(a, b) + (mark && !over ? mark() : '') + arms.map(l => armLine(...l)).join('') + (mark && over ? mark() : '') + load2 + head(hd, 0), hands, feet: [], head: hd, hip: b, sh: [50, sh], t: 0 };
  }

  // Lines of a free pose: marked by hand (r), or told apart by shape.
  function freePose(p, props, kind, muscle) {
    const role = l => l.q || l.r || (l.length === 2 && gap(l[0], p.head) <= 10 ? 'torso' : l.length >= 4 ? 'arm' : 'leg');
    const all = p.ln.concat(p.far || []), of = r => all.filter(l => role(l) === r);
    const draw = l => role(l) === 'torso' ? l.length > 2 ? line('shirt', ...l) : torsoFront(l[0], l[1]) : role(l) === 'arm' ? armLine(...l) : legLine(...l) + (l[l.length - 1][1] > 88 && !l.r ? line('shoe', l[l.length - 1], [l[l.length - 1][0] + 1, l[l.length - 1][1]]) : '');
    const layer = (list, r) => list.filter(l => role(l) === r).map(draw).join('');
    const every = list => ['leg', 'torso', 'arm'].map(r => layer(list, r)).join('');
    let held = '';
    if (props.bar) { // barbell seen from the front
      const y = p.hold[0][1];
      held = line('handle', [4, y], [96, y]) + line('iron', [10, y - 9], [10, y + 9]) + line('iron', [90, y - 9], [90, y + 9]);
    } else held = (p.hold || []).map(q => load(kind, q)).join('');
    const hands = p.hold && p.hold.length ? p.hold : of('arm').map(l => l[l.length - 1]);
    const tor = of('torso')[0] || [p.head, p.head];
    const chest = p.chest ? dot(p.chest, 9, 'shirt-fill') : '';
    const lying = p.lie != null, over = OVER_ARM.includes(muscle);
    let mark = null;
    const arms = of('arm').map(l => l.slice(-3)), legs = of('leg');
    if (lying) { const [k, l] = [tor[0], tor[tor.length - 1]], g = p.ln.find(x => role(x) === 'leg'); mark = muscleSide(muscle, { sh: k, hip: l, knee: g[1], foot: g[2], elbow: (arms[0] || [])[1] || k, t: degOf(l, k) }); }
    else if (props.top) mark = null;
    else if (p.chest) mark = muscleFront(muscle, [p.chest[0], p.chest[1] - 9], [p.chest[0], p.chest[1] + 21], arms, legs);
    else mark = muscleFront(muscle, tor[0], tor[tor.length - 1], arms, legs);
    if (props.oneArm) mark = muscleFront(muscle, tor[0], tor[1], arms.slice(-1), legs);
    const markUnder = mark && !over ? mark() : '', markOver = mark && over ? mark() : '';
    return { svg: (p.prop || []).map(l => line('prop', ...l)).join('') + `<g class="far">${every(p.far || [])}</g>` + layer(p.ln, 'leg') + (p.cable || []).map(l => line('cable', ...l)).join('') + layer(p.ln, 'torso') + chest + markUnder
      + (props.top ? layer(p.ln, 'arm') + headTop(p) : layer(p.ln, 'arm') + markOver + (lying ? head(p.head, p.lie, 1) : head(p.head, p.tilt || 0))) + held,
      hands, feet: [], head: p.head, hip: tor[tor.length - 1], sh: tor[0], t: 0 };
  }

  // Limbs of a side pose as [root, middle joint, end]; leg2 and arm2 only when they are apart.
  function solve(p) {
    const sh = at(p.hip, p.t, TORSO), eb = p.eb || -1, kb = p.kb || 1;
    const limb = (from, to, len, side, mid) => { const [m, end] = bend(from, to, len, side); return [from, mid || m, mid ? to : end]; };
    return { sh, leg: limb(p.hip, p.f, LEG, kb, p.k), arm: p.e ? [sh, p.e, p.w] : limb(sh, p.w, ARM, eb), leg2: p.f2 && limb(p.hip, p.f2, LEG, kb, p.k2), arm2: p.w2 && limb(sh, p.w2, ARM, eb) };
  }

  function sidePose(p, props, kind, band, muscle) {
    const { sh, leg, arm, leg2, arm2 } = p.j || solve(p), hdeg = p.hd == null ? p.t : p.hd;
    const hd = p.headIn ? at(p.hip, p.t, TORSO + 10) : at(sh, hdeg, 10.5); // hd: head stays on the floor
    let far = '';
    if (leg2) { const l = leg2; far += legLine(...l) + (l[2][1] > 78 && !p.air ? line('shoe', l[2], [l[2][0] + 6, l[2][1]]) : ''); }
    const foot = leg[2], hand = arm[2], hands = [hand], feet = [foot];
    if (arm2) { far += armLine(...arm2); hands.push(arm2[2]); } else hands.push(hand);
    feet.push(p.f2 || foot);
    let back = '';
    if (p.pad) back += line('pad', at(p.hip, p.t - 90, 9), at(at(p.hip, p.t - 90, 9), p.t, 36));
    if (p.chest) back += line('pad', at(p.hip, p.t + 90, 9), at(at(p.hip, p.t + 90, 9), p.t, 30));
    if (props.anchor) back += line('cable', hand, props.anchor);
    if (band) back += line('cable', hand, foot);
    if (p.onShoulder) back += line('pad', [sh[0] - 4, sh[1] - 5], [sh[0] + 3, sh[1] - 5]);
    const mark = muscleSide(muscle, { sh, hip: p.hip, elbow: arm[1], hand, knee: leg[1], foot, t: p.t, flip: p.prone }), over = OVER_ARM.includes(muscle);
    let shoe = '';
    if (p.toe) shoe = line('shoe', foot, p.toe);
    else if (p.foot) shoe = p.air ? line('pad', at(foot, p.foot - 90, 13), at(foot, p.foot + 90, 13)) : line('shoe', at(foot, p.foot - 90, 5), at(foot, p.foot + 90, 1));
    else if (!p.air && foot[1] > 78) shoe = line('shoe', foot, [foot[0] + 7, foot[1]]);
    else shoe = line('shoe', foot, mix(foot, leg[1], -0.12));
    return { svg: back + (far && `<g class="far">${far}</g>`) + legLine(...leg) + shoe + torso(sh, p.hip) + (mark && !over ? mark() : '') + head(hd, hdeg, 1, p.prone) + armLine(...arm) + (mark && over ? mark() : '') + (p.x || []).map(l => line('skin', ...l)).join('')
      + (props.atFoot ? dot(mix(foot, leg[1], 0.12), 4.2, 'iron-fill') : load(kind, hand)), hands, feet, head: hd, hip: p.hip, sh, t: p.t };
  }

  // ---------- positions in between ----------
  const mixN = (a, b, k) => a + (b - a) * k;
  const wrap = d => ((d % 360) + 540) % 360 - 180;
  const turn = (a, b, k) => a + wrap(b - a) * k;
  // Turns each segment instead of sliding the joints, so that limbs keep their length.
  function swing(a, b, k, root) {
    const a1 = degOf(a[0], a[1]), b1 = degOf(b[0], b[1]), up = turn(a1, b1, k);
    const low = up + mixN(wrap(degOf(a[1], a[2]) - a1), wrap(degOf(b[1], b[2]) - b1), k);
    const mid = at(root, up, mixN(gap(a[0], a[1]), gap(b[0], b[1]), k));
    return [root, mid, at(mid, low, mixN(gap(a[1], a[2]), gap(b[1], b[2]), k))];
  }
  function sideBetween(a, b, k) {
    const A = solve(a), B = solve(b), hip = mix(a.hip, b.hip, k), t = turn(a.t, b.t, k), sh = at(hip, t, TORSO);
    // Hands and feet that rest on something stay there; the rest swing from the body.
    const limb = (p, q, root, len, side, fixed) => {
      const d = gap(p[2], q[2]);
      if (d >= 10 && !(d < 40 && p[2][1] >= 84 && q[2][1] >= 84)) {
        const l = swing(p, q, k, root);
        if (l[2][1] <= FLOOR) return l;
        const [m, e] = bend(root, [l[2][0], FLOOR], len, side); return [root, m, e]; // never through the floor
      }
      const end = mix(p[2], q[2], k);
      if (fixed) return [root, mix(p[1], q[1], k), end];
      const [m, e] = bend(root, end, len, side); return [root, m, e];
    };
    const kb = b.kb || 1, eb = b.eb || -1;
    const j = { sh, leg: limb(A.leg, B.leg, hip, LEG, kb, a.k || b.k), arm: limb(A.arm, B.arm, sh, ARM, eb, a.e || b.e),
      leg2: (A.leg2 || B.leg2) && limb(A.leg2 || A.leg, B.leg2 || B.leg, hip, LEG, kb, a.k2 || b.k2), arm2: (A.arm2 || B.arm2) && limb(A.arm2 || A.arm, B.arm2 || B.arm, sh, ARM, eb) };
    const sole = (p, l) => { const f = l[2], e = p.toe || (!p.air && f[1] > 78 ? [f[0] + 7, f[1]] : mix(f, l[1], -0.12)); return [e[0] - f[0], e[1] - f[1]]; };
    const s = mix(sole(a, A.leg), sole(b, B.leg), k), foot = j.leg[2];
    return { ...(k < 0.5 ? a : b), hip, t, hd: turn(a.hd == null ? a.t : a.hd, b.hd == null ? b.t : b.hd, k), j,
      toe: a.foot ? null : [foot[0] + s[0], foot[1] + s[1]], x: a.x && a.x.map((l, i) => l.map((p, h) => mix(p, b.x[i][h], k))) };
  }
  function freeBetween(a, b, k) {
    const role = (l, p) => l.r || (l.length === 2 && gap(l[0], p.head) <= 10 ? 'torso' : l.length >= 4 ? 'arm' : 'leg');
    const lines = (p, r) => [...p.ln.map(l => [l, 0]), ...(p.far || []).map(l => [l, 1])].filter(([l]) => role(l, p) === r)
      .map(([l, far]) => ({ far, r: l.r, pts: r === 'arm' ? l.slice(-3) : r === 'leg' && l.length === 2 ? [l[0], mix(l[0], l[1], 0.5), l[1]] : l }));
    const ln = [], far = [], ends = [];
    for (const r of ['torso', 'arm', 'leg']) {
      let p = lines(a, r), q = lines(b, r);
      const last = x => x.pts[x.pts.length - 1], near = (x, list) => list.reduce((m, y) => gap(last(x), last(y)) < gap(last(x), last(m)) ? y : m);
      let pairs = [];
      if (r === 'arm') { const byX = (x, y) => x.pts[0][0] - y.pts[0][0]; p.sort(byX); q.sort(byX); pairs = p.map((x, i) => [x, q[i]]); }
      else {
        // Closest feet first; a leg hidden behind the other one starts from it.
        const all = p.flatMap(x => q.map(y => [x, y])).sort((x, y) => gap(last(x[0]), last(x[1])) - gap(last(y[0]), last(y[1])));
        const used = new Set();
        for (const [x, y] of all) if (!used.has(x) && !used.has(y)) { pairs.push([x, y]); used.add(x).add(y); }
        q.filter(y => !used.has(y)).forEach(y => pairs.push([near(y, p), y]));
        p.filter(x => !used.has(x)).forEach(x => pairs.push([x, near(x, q)]));
      }
      for (const [x, y] of pairs) {
        const pts = a.lie != null && r === 'leg' ? swing(x.pts, y.pts, k, mix(x.pts[0], y.pts[0], k)) : x.pts.map((pt, i) => mix(pt, y.pts[i], k));
        pts.q = r; pts.r = x.r;
        ((k < 0.5 ? x : y).far ? far : ln).push(pts);
        if (r === 'arm') ends.push([last(x), last(y), pts[pts.length - 1]]);
      }
    }
    // Whatever the hands hold follows them.
    const hold = (a.hold || []).map((p, i) => {
      const q = (b.hold || [])[i] || p, e = ends.length && ends.reduce((m, x) => gap(x[0], p) + gap(x[1], q) < gap(m[0], p) + gap(m[1], q) ? x : m);
      if (!e) return mix(p, q, k);
      const o = mix([p[0] - e[0][0], p[1] - e[0][1]], [q[0] - e[1][0], q[1] - e[1][1]], k);
      return [e[2][0] + o[0], e[2][1] + o[1]];
    });
    return { ...(k < 0.5 ? a : b), head: mix(a.head, b.head, k), chest: a.chest && mix(a.chest, b.chest, k), tilt: mixN(a.tilt || 0, b.tilt || 0, k), ln, far, hold,
      cable: (a.cable || []).map((l, i) => [mix(l[0], b.cable[i][0], k), hold[i]]) };
  }
  const between = (a, b, k) => a.front ? { ...a, arm: mixN(a.arm, b.arm, k), legs: mixN(a.legs || 9, b.legs || 9, k) } : a.ln ? freeBetween(a, b, k) : sideBetween(a, b, k);

  // Curved arrow beside the path from a to b, on the side away from c.
  function arrow(a, b, c, off = 10) {
    let d = gap(a, b);
    const u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d], m = mix(a, b, 0.5);
    if (d < 15) { a = [m[0] - u[0] * 7.5, m[1] - u[1] * 7.5]; b = [m[0] + u[0] * 7.5, m[1] + u[1] * 7.5]; d = 15; }
    const out = (m[0] - c[0]) * -u[1] + (m[1] - c[1]) * u[0] >= 0 ? 1 : -1, k = [-u[1] * out, u[0] * out];
    const s = [a[0] + k[0] * off, a[1] + k[1] * off], e = [b[0] + k[0] * off, b[1] + k[1] * off], q = [m[0] + k[0] * (off + d * 0.22), m[1] + k[1] * (off + d * 0.22)];
    [s, e, q].forEach(see);
    const ang = Math.atan2(e[1] - q[1], e[0] - q[0]), tip = w => `${n(e[0] - 7 * Math.cos(ang + w))} ${n(e[1] - 7 * Math.sin(ang + w))}`;
    return `<path class="arrow" d="M${s.map(n).join(' ')}Q${q.map(n).join(' ')} ${e.map(n).join(' ')}M${tip(0.6)}L${e.map(n).join(' ')}L${tip(-0.6)}"/>`;
  }

  // What moves between both positions: the body, and hands or feet that move on their own.
  function arrows(a, b, props) {
    if (props.arrows) return props.arrows.map(([p, q, c]) => arrow(p, q, c || [50, 60], 0)).join('');
    const rel = (p, q, o1, o2) => Math.hypot((q[0] - p[0]) - (o2[0] - o1[0]), (q[1] - p[1]) - (o2[1] - o1[1]));
    const out = [], mid = mix(b.hip, b.sh, 0.5), body = Math.max(gap(a.head, b.head), gap(a.hip, b.hip)) >= 6;
    if (body) out.push(gap(a.hip, b.hip) > gap(a.head, b.head) + 3 ? (b.hip[1] < a.hip[1] && a.hip[1] > 80 ? arrow([b.hip[0] + 2, FLOOR], [b.hip[0] + 2, b.hip[1] + 9], b.sh, 9) : arrow(a.hip, b.hip, b.sh, 12)) : arrow(a.head, b.head, mix(b.hip, b.feet[0] || b.hip, 0.3), 14));
    b.hands.forEach((q, i) => {
      const p = a.hands[i];
      if (!p || (i && gap(q, b.hands[0]) < 1)) return;
      // Seen from the front, sideways arrows go under the arms to keep the face clear.
      if (!b.feet.length && Math.abs(q[0] - p[0]) > 2.2 * Math.abs(q[1] - p[1])) {
        const inward = Math.abs(q[0] - 50) < Math.abs(p[0] - 50);
        if (gap(p, q) >= 10) out.push(arrow(inward ? p : mix(p, q, 0.3), inward ? mix(p, q, 0.7) : q, [p[0], -99], 12));
        return;
      }
      if (body && gap(p, a.head) < 20 && gap(q, b.head) < 24) return;
      if ( gap(p, q) >= 10 && rel(p, q, a.sh, b.sh) >= 12 && !(body && gap(p, q) < 16)) out.push(arrow(p, q, mid, 11));
    });
    b.feet.forEach((q, i) => { const p = a.feet[i]; if (p && !(i && gap(q, b.feet[0]) < 1) && gap(p, q) >= 9 && rel(p, q, a.hip, b.hip) >= 14) out.push(arrow(p, q, b.hip, 9)); });
    return out.join('');
  }

  // Visible load for an exercise: only what the hands really hold.
  function loadOf(ex) {
    const byEquipment = { barbell: 'bb', 'smith machine': 'bb', dumbbell: 'db', kettlebell: 'kb' }[ex.equipment];
    if (byEquipment) return byEquipment;
    return ['cable', 'leverage machine'].includes(ex.equipment) && !['0739', '0017', '0594', '3666'].includes(ex.id) ? 'grip' : '';
  }

  function scenery(props) {
    const s = [];
    if (!props.top && !props.noFloor) s.push(`<path class="floor" d="M-60 ${FLOOR + 3}H170"/>`);
    if (props.box) { const [l, r, y] = props.box; s.push(line('prop', [l + 4, y], [l + 4, FLOOR + 2]) + line('prop', [r - 4, y], [r - 4, FLOOR + 2]) + line('pad', [l + 1, y + 2], [r - 1, y + 2])); }
    if (props.wall) s.push(line('wall', [props.wall + 3, -4], [props.wall + 3, FLOOR]));
    if (props.anchor) {
      const [x, y] = props.anchor;
      s.push(x > 40 && x < 60 ? line('prop', [x - 14, y], [x + 14, y]) : line('prop', [x, Math.min(y, 20)], [x, FLOOR + 2]), dot(props.anchor, 3.2, 'iron-fill'));
    }
    if (props.rail) { const [x, y] = props.rail; s.push(y < 10 ? line('prop', [x, y], [x, y - 9]) + line('prop', [x - 16, y - 9], [x + 16, y - 9]) : line('prop', [x, y], [x, FLOOR + 2])); }
    for (const l of props.extra || []) s.push(line('prop', ...l));
    return s.join('');
  }

  // Start and end position as two SVG strings with the same frame, built only from the
  // constants above, never from user data.
  function panels(ex, muscle) {
    return render(ex, muscle, (fig, pose, front, ring) => {
      const a = pose(fig[0]), b = pose(fig[1]);
      return [a.svg + front, b.svg + front + arrows(a, b, fig[2] || {}) + ring];
    });
  }
  // The whole movement in count drawings, from the start to the end position.
  function frames(ex, muscle, count) {
    return render(ex, muscle, (fig, pose, front, ring) => Array.from({ length: count }, (_, i) => pose(between(fig[0], fig[1], i / (count - 1))).svg + front + ring));
  }
  function render(ex, muscle, draw) {
    const name = BY_ID[ex.id], fig = FIG[name];
    if (!fig) return null;
    box = [999, 999, -999, -999];
    const props = fig[2] || {}, kind = loadOf(ex), band = ex.equipment === 'band' && STEP_ON.includes(name);
    const pose = p => p.front ? frontPose(p, kind, muscle) : p.ln ? freePose(p, props, kind, muscle) : sidePose(p, props, kind, band, muscle);
    const back = scenery(props);
    const front = (props.rail ? dot(props.rail, 3.8, 'iron-fill') : '');
    let ring = '';
    if (props.ring) { // almost a full turn around the joint
      const [x, y, r] = props.ring, q = a => at([x, y], a, r).map(n).join(' ');
      see([x - r, y - r]); see([x + r, y + r]);
      ring = `<path class="arrow" d="M${q(60)}A${r} ${r} 0 1 1 ${q(20)}M${at([x, y], 6, r + 6).map(n).join(' ')}L${q(20)}L${at([x, y], -4, r - 5).map(n).join(' ')}"/>`;
    }
    const pics = draw(fig, pose, front, ring);
    let [x1, y1, x2, y2] = [box[0] - 9, box[1] - 9, box[2] + 9, props.top || props.noFloor ? box[3] + 9 : FLOOR + 6];
    if (props.crop) [x1, y1, x2, y2] = props.crop;
    // Never narrower than a standing body needs, never flatter than 2:1.
    const w = Math.max(x2 - x1, (y2 - y1) * 0.72), h = Math.max(y2 - y1, w * 0.44);
    x1 -= (w - (x2 - x1)) / 2; y1 = y2 - h;
    const svg = inner => `<svg class="fig" viewBox="${[x1, y1, w, h].map(n).join(' ')}" aria-hidden="true">${inner}</svg>`;
    return pics.map(p => svg(back + p));
  }
  // Bands held under the feet.
  const STEP_ON = ['rdl', 'calf', 'press', 'curl', 'frontRaise'];
  const VIEW = { pallof: 'desde arriba', fly: 'desde los pies', quadSide: 'desde arriba' };
  function view(id) {
    const p = (FIG[BY_ID[id]] || [])[0];
    return p ? VIEW[BY_ID[id]] || (p.front || (p.ln && p.lie == null) ? 'de frente' : 'de lado') : '';
  }
  // Muscle of the warm-ups and stretches, which the plan does not count as work.
  const STRETCHED = { chestSwing: 'Pecho', hamstring: 'Isquiotibiales', gluteSeated: 'Glúteos', quadSide: 'Cuádriceps', calfWall: 'Pantorrillas', tricepsStretch: 'Tríceps', latKneel: 'Espalda', armsUp: 'Espalda', armsForward: 'Hombros' };
  return { panels, frames, nameOf: id => BY_ID[id], view, stretched: id => STRETCHED[BY_ID[id]] || '', has: id => id in BY_ID, FIG, BY_ID };
});
