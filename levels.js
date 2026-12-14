// 按送信路线排列。每封回信都为最后的点灯会添一样东西。
window.STOPS = [
  {
    name: '松果树屋', friend: '小松鼠',
    letter: '咱们在邮局开个点灯会吧！我做松果灯，请小刺猬帮忙做灯罩。',
    levels: [
      {
        kind: 'pattern', title: '水果排队',
        say: '苹果、梨，苹果，接下来是谁？',
        hint: '一个苹果，接一个梨。苹果后面又该放梨啦。',
        row: ['apple', 'pear', 'apple', null],
        options: ['carrot', 'pear', 'apple'], answer: 'pear'
      },
      {
        kind: 'echo', title: '花儿唱歌',
        say: '看哪朵花先亮，再照着顺序点一遍。',
        hint: '先点最左边的花，再点最右边的花。',
        seq: [0, 4]
      },
      {
        kind: 'find', title: '兔子点心',
        say: '帮小兔子找一根胡萝卜吧。',
        hint: '它橙橙的，尖尖的，头上还有绿叶子。',
        options: ['apple', 'acorn', 'carrot'], answer: 'carrot'
      },
      {
        kind: 'pairs', title: '树屋翻翻乐',
        say: '翻开两张牌，找出一样的图案。',
        hint: '记住刚才的图案藏在哪儿，找到它的朋友再回来。',
        pairs: ['acorn', 'apple']
      },
      {
        kind: 'path', title: '第一封信',
        say: '点箭头，带小兔子走到终点。',
        hint: '往右走两步，就到啦。',
        n: 3, start: 6, goal: 8, rocks: []
      },
      {
        kind: 'order', title: '树屋礼物',
        say: '先点苹果，再点小花。',
        hint: '红苹果排第一，小花跟在后面。',
        options: ['flower', 'apple'], seq: ['apple', 'flower']
      }
    ]
  },
  {
    name: '红叶草坡', friend: '小刺猬',
    letter: '树叶灯罩都做好啦！咦，怎么还有一顶挂在我背上？',
    levels: [
      {
        kind: 'pattern', title: '星星眨眼',
        say: '看看它们怎么排，下一位是谁？',
        hint: '星星、月亮，星星、月亮。又轮到星星啦。',
        row: ['star', 'moon', 'star', 'moon', null],
        options: ['star', 'moon', 'cloud'], answer: 'star'
      },
      {
        kind: 'echo', title: '草坡回声',
        say: '看哪朵花先亮，再照着顺序点一遍。',
        hint: '先点中间那朵，再点它左边紧挨着的花。',
        seq: [2, 1]
      },
      {
        kind: 'find', title: '新灯罩',
        say: '哪一样是绿色的，能从树上飘下来？',
        hint: '风一吹，绿叶子就飘下来啦。',
        options: ['flower', 'leaf', 'mushroom'], answer: 'leaf'
      },
      {
        kind: 'pairs', title: '草丛翻翻乐',
        say: '翻开两张牌，找出一样的图案。',
        hint: '记住刚才的图案藏在哪儿，找到它的朋友再回来。',
        pairs: ['leaf', 'flower', 'mushroom']
      },
      {
        kind: 'path', title: '爬上草坡',
        say: '点箭头，绕开石头，走到终点。',
        hint: '从起点往上走两步，再往右走一步。',
        n: 3, start: 6, goal: 1, rocks: [4]
      },
      {
        kind: 'order', title: '林间采集',
        say: '先点树叶，再点蘑菇。留下小花吧。',
        hint: '先找绿色的叶子，再找戴红帽子的蘑菇。',
        options: ['flower', 'mushroom', 'leaf'], seq: ['leaf', 'mushroom']
      }
    ]
  },
  {
    name: '铃铛小桥', friend: '小狐狸',
    letter: '风一吹，小桥就叮当响。点灯的时候，我来摇铃铛！',
    levels: [
      {
        kind: 'pattern', title: '桥边花环',
        say: '花环缺了一块，问号这里该放什么？',
        hint: '一朵花，一片叶。两片叶子中间藏着一朵花。',
        row: ['flower', 'leaf', null, 'leaf', 'flower', 'leaf'],
        options: ['leaf', 'acorn', 'flower'], answer: 'flower'
      },
      {
        kind: 'echo', title: '小桥合唱',
        say: '看哪朵花先亮，再照着顺序点一遍。',
        hint: '先点最左边，再点中间，最后点最右边。',
        seq: [0, 2, 4]
      },
      {
        kind: 'find', title: '云朵谜语',
        say: '谁白白软软，飘在天上，还会下雨？',
        hint: '雨滴从云朵里掉下来。找找白云吧。',
        options: ['moon', 'sun', 'mail', 'cloud'], answer: 'cloud'
      },
      {
        kind: 'pairs', title: '桥下翻翻乐',
        say: '翻开两张牌，找出一样的图案。',
        hint: '记住刚才的图案藏在哪儿，找到它的朋友再回来。',
        pairs: ['shell', 'bell', 'fish']
      },
      {
        kind: 'path', title: '过小桥',
        say: '点箭头，绕开石头，走到终点。',
        hint: '从起点往右走两步，再往上走两步。',
        n: 3, start: 6, goal: 2, rocks: [3, 4]
      },
      {
        kind: 'order', title: '叮当送信',
        say: '先点小花，再点铃铛，最后点信封。',
        hint: '摘朵小花，摇摇铃铛，再送出信封。',
        options: ['bell', 'mail', 'flower'], seq: ['flower', 'bell', 'mail']
      }
    ]
  },
  {
    name: '蜂蜜木屋', friend: '小熊',
    letter: '我烤了满满一盘星星饼干。放心，我只尝了一颗！',
    levels: [
      {
        kind: 'pattern', title: '野餐篮',
        say: '看看它们怎么排，下一位是谁？',
        hint: '两个苹果，一根胡萝卜。又有两个苹果啦，轮到谁呢？',
        row: ['apple', 'apple', 'carrot', 'apple', 'apple', null],
        options: ['apple', 'carrot', 'mushroom'], answer: 'carrot'
      },
      {
        kind: 'echo', title: '回头曲',
        say: '跟着花儿点，有的花会亮两次哦。',
        hint: '先点左边第二朵，再点最右边，最后回到第一朵亮的花。',
        seq: [1, 4, 1]
      },
      {
        kind: 'find', title: '果酱配料',
        say: '找一种红色的水果，身上有好多小点点。',
        hint: '红红的草莓，身上有一颗颗小籽。',
        options: ['strawberry', 'mushroom', 'apple', 'blueberry'], answer: 'strawberry'
      },
      {
        kind: 'pairs', title: '厨房翻翻乐',
        say: '翻开两张牌，找出一样的图案。',
        hint: '记住刚才的图案藏在哪儿，找到它的朋友再回来。',
        pairs: ['strawberry', 'apple', 'blueberry', 'pear']
      },
      {
        kind: 'path', title: '木屋小路',
        say: '点箭头，绕开石头，走到终点。',
        hint: '从起点往上走两步，往右走两步，再往下走一步。',
        n: 4, start: 12, goal: 10, rocks: [9, 11, 13]
      },
      {
        kind: 'order', title: '水果串串',
        say: '先点梨，再点草莓，最后点蓝莓。',
        hint: '黄黄的梨，红红的草莓，蓝蓝的蓝莓。',
        options: ['blueberry', 'pear', 'apple', 'strawberry'], seq: ['pear', 'strawberry', 'blueberry']
      }
    ]
  },
  {
    name: '月牙码头', friend: '小猫',
    letter: '我划船把月亮也请来啦！你瞧，它一路跟在小船后面。',
    levels: [
      {
        kind: 'pattern', title: '水边脚印',
        say: '看看它们怎么排，下一位是谁？',
        hint: '小鱼、贝壳、星星，三个一组。贝壳后面是什么？',
        row: ['fish', 'shell', 'star', 'fish', 'shell', null],
        options: ['star', 'shell', 'fish'], answer: 'star'
      },
      {
        kind: 'echo', title: '水波曲',
        say: '跟着花儿点，有的花会亮两次哦。',
        hint: '从最右边开始，点中间，再点最左边，最后回到中间。',
        seq: [4, 2, 0, 2]
      },
      {
        kind: 'find', title: '水中谜语',
        say: '它住在水里，没有鱼尾巴，外壳能打开。',
        hint: '两片硬壳合在一起，找找粉色的贝壳。',
        options: ['fish', 'acorn', 'shell', 'mail', 'moon'], answer: 'shell'
      },
      {
        kind: 'pairs', title: '夜空翻翻乐',
        say: '翻开两张牌，找出一样的图案。',
        hint: '记住刚才的图案藏在哪儿，找到它的朋友再回来。',
        pairs: ['sun', 'star', 'cloud', 'moon']
      },
      {
        kind: 'path', title: '弯弯栈桥',
        say: '点箭头，绕开石头，走到终点。',
        hint: '从起点往右一步，往下两步，往右两步，再往下一步。',
        n: 4, start: 0, goal: 15, rocks: [4, 6, 7, 8, 13]
      },
      {
        kind: 'order', title: '天黑啦',
        say: '先点太阳，再点白云，然后点月亮，最后点星星。',
        hint: '太阳躲进白云。月亮出来了，星星跟在后面。',
        options: ['moon', 'star', 'cloud', 'sun'], seq: ['sun', 'cloud', 'moon', 'star']
      }
    ]
  },
  {
    name: '星光邮局', friend: '猫头鹰',
    letter: '叮当，松果灯亮啦，点灯会开始啦！小邮差，快来和大家一起吃星星饼干吧！',
    levels: [
      {
        kind: 'pattern', title: '星光灯串',
        say: '灯串缺了一块，问号这里该放什么？',
        hint: '每个铃铛后面，都跟着两颗星星。',
        row: ['bell', 'star', 'star', 'bell', null, 'star'],
        options: ['bell', 'moon', 'star'], answer: 'star'
      },
      {
        kind: 'echo', title: '点灯歌',
        say: '跟着花儿点，有的花会亮两次哦。',
        hint: '先点最左边，再点中间，再点最右边。沿原路点回来。',
        seq: [0, 2, 4, 2, 0]
      },
      {
        kind: 'find', title: '开场暗号',
        say: '它是金色的，不能开锁，摇一摇就会叮当响。',
        hint: '小狐狸要摇铃啦，帮它找找金铃铛。',
        options: ['key', 'star', 'pear', 'bell', 'sun'], answer: 'bell'
      },
      {
        kind: 'pairs', title: '邮局翻翻乐',
        say: '翻开两张牌，找出一样的图案。',
        hint: '记住刚才的图案藏在哪儿，找到它的朋友再回来。',
        pairs: ['mail', 'key', 'star', 'bell', 'moon']
      },
      {
        kind: 'path', title: '送信回家',
        say: '点箭头，绕开石头，走到终点。',
        hint: '从起点往右两步，往上三步，最后往左两步。',
        n: 4, start: 12, goal: 0, rocks: [4, 5, 7, 9, 11]
      },
      {
        kind: 'order', title: '点灯仪式',
        say: '先点钥匙，再点信封，然后点铃铛，最后点星星。',
        hint: '用钥匙开门，取出信封，摇响铃铛，点亮星星。',
        options: ['bell', 'mail', 'star', 'moon', 'key'], seq: ['key', 'mail', 'bell', 'star']
      }
    ]
  }
];
