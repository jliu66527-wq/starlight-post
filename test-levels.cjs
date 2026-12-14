// 在项目根目录运行 node --test work/test-levels.cjs，无需浏览器或第三方依赖。
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const context = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'levels.js'), 'utf8'), context);
const stops = structuredClone(context.window.STOPS);
const kinds = ['pattern', 'echo', 'find', 'pairs', 'path', 'order'];
const items = new Set([
  'apple', 'pear', 'carrot', 'strawberry', 'blueberry', 'mushroom', 'acorn', 'leaf', 'flower',
  'star', 'moon', 'cloud', 'sun', 'fish', 'shell', 'bell', 'key', 'mail'
]);

function checkList(values, min, max, allowed = items) {
  assert.ok(Array.isArray(values));
  assert.ok(values.length >= min && values.length <= max);
  assert.equal(new Set(values).size, values.length, '有重复选项');
  for (const value of values) assert.ok(allowed.has(value), '未知选项 ' + value);
}

function solvePattern({ row, options, answer }) {
  checkList(options, 3, 3);
  assert.ok(row.length >= 3 && row.length <= 6);
  assert.equal(row.filter(item => item === null).length, 1);
  assert.ok(row.every(item => item === null || items.has(item)));
  // 枚举能看出至少两轮的所有重复规律，不能让另一种放法也成立。
  const solutions = options.filter(choice => {
    const filled = row.map(item => item ?? choice);
    for (let period = 1; period * 2 <= filled.length; period++) {
      if (filled.every((item, index) => item === filled[index % period])) return true;
    }
    return false;
  });
  assert.deepEqual(solutions, [answer], '找规律题必须有唯一答案');
}

const directions = { 上: [-1, 0], 下: [1, 0], 左: [0, -1], 右: [0, 1] };
const counts = { 一: 1, 两: 2, 三: 3 };

function tracePath({ n, start, goal, rocks, hint }) {
  assert.ok(n === 3 || n === 4);
  const board = new Set(Array.from({ length: n * n }, (_, index) => index));
  checkList([start, goal, ...rocks], 2, board.size, board);
  const step = (pos, [dr, dc]) => {
    const r = Math.floor(pos / n) + dr;
    const c = pos % n + dc;
    if (r < 0 || r >= n || c < 0 || c >= n || rocks.includes(r * n + c)) return null;
    return r * n + c;
  };
  // 广度优先搜索独立求解，再按小朋友听到的方向实际走一遍。
  const distance = new Map([[start, 0]]);
  const queue = [start];
  for (const pos of queue) {
    for (const delta of Object.values(directions)) {
      const next = step(pos, delta);
      if (next === null || distance.has(next)) continue;
      distance.set(next, distance.get(pos) + 1);
      queue.push(next);
    }
  }
  assert.ok(distance.has(goal), '终点不可达');
  let pos = start;
  let length = 0;
  for (const [, dir, count] of hint.matchAll(/往([上下左右])走?([一两三])步/g)) {
    for (let i = 0; i < counts[count]; i++) {
      pos = step(pos, directions[dir]);
      assert.notEqual(pos, null, '口播路径越界或撞到障碍');
      length++;
    }
  }
  assert.equal(pos, goal, '口播路径没有走到终点');
  assert.equal(length, distance.get(goal), '提示应走最短路径');
  return length;
}

// 依据听到的线索列出属性相符的物品，防止替换选项时引入歧义。
const traits = {
  胡萝卜: ['carrot'], 绿色: ['leaf'], 飘落: ['leaf', 'flower'],
  天上: ['cloud', 'moon', 'star', 'sun'], 下雨: ['cloud'],
  红色: ['strawberry', 'apple', 'mushroom'], 水果: ['apple', 'pear', 'blueberry', 'strawberry'],
  小点点: ['strawberry', 'mushroom'], 水里: ['shell', 'fish'], 能打开: ['shell', 'mail'],
  金色: ['key', 'bell', 'star', 'sun', 'moon'], 叮当响: ['bell', 'key']
};
const clues = [
  ['胡萝卜'], ['绿色', '飘落'], ['天上', '下雨'], ['红色', '水果', '小点点'],
  ['水里', '能打开'], ['金色', '叮当响', '不能开锁']
];
const nouns = {
  苹果: 'apple', 小花: 'flower', 树叶: 'leaf', 蘑菇: 'mushroom', 铃铛: 'bell', 信封: 'mail',
  梨: 'pear', 草莓: 'strawberry', 蓝莓: 'blueberry', 太阳: 'sun', 白云: 'cloud',
  月亮: 'moon', 星星: 'star', 钥匙: 'key'
};

test('六封回信、六种玩法和朗读文本均齐全', () => {
  assert.deepEqual(stops.map(s => s.friend), ['小松鼠', '小刺猬', '小狐狸', '小熊', '小猫', '猫头鹰']);
  assert.equal(new Set(stops.map(s => s.name)).size, 6);
  assert.equal(new Set(stops.flatMap(s => s.levels.map(l => l.title))).size, 36);
  for (const stop of stops) {
    assert.equal(stop.name.length, 4);
    assert.ok(stop.letter.trim());
    assert.deepEqual(stop.levels.map(level => level.kind), kinds);
    for (const level of stop.levels) {
      assert.ok(level.title.length >= 3 && level.title.length <= 5);
      assert.ok(level.say.trim() && level.hint.trim());
    }
  }
});

stops.forEach(({ name, levels }, index) => {
  test(name + ' · 六道题都能完成', () => {
    const [pattern, echo, find, pairs, pathLevel, order] = levels;
    solvePattern(pattern);
    assert.ok(echo.seq.length >= 2 && echo.seq.length <= 5);
    assert.ok(echo.seq.every(v => Number.isInteger(v) && v >= 0 && v < 5));
    checkList(find.options, 3, 5);
    const possible = find.options.filter(item => clues[index].every(clue =>
      clue === '不能开锁' ? item !== 'key' : traits[clue].includes(item)
    ));
    assert.deepEqual(possible, [find.answer]);
    checkList(pairs.pairs, 2, 5);
    assert.equal(tracePath(pathLevel), index + 2, '每站最短路径增加一步');
    checkList(order.options, 2, 5);
    checkList(order.seq, 2, 4, new Set(order.options));
    const heard = [...order.say.matchAll(/点([^，。]+)/g)].map(([, noun]) => nouns[noun]);
    assert.deepEqual(heard, order.seq, '口播与点击顺序不一致');
  });
});

test('难度逐站递进', () => {
  for (let i = 1; i < stops.length; i++) {
    const prev = stops[i - 1].levels;
    const next = stops[i].levels;
    for (const [index, key] of [[0, 'row'], [1, 'seq'], [2, 'options'], [3, 'pairs'], [5, 'seq']]) {
      assert.ok(next[index][key].length >= prev[index][key].length);
    }
  }
});
