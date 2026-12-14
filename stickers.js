// 《星光邮局》手绘邮票图案。每张图只建立用到的渐变，多个副本可在同一文档中使用。
(() => {
  'use strict';
  const ink = '#643825', eye = '#452927', cream = '#fff5ce';
  const pine = '#365842', bronze = '#915220', mahogany = '#823332';
  const paints = {
    red: ['#ffad6f','#fa5543','#db353c','#a52937'],
    leaf: ['#dded75','#9dce4c','#5fa754','#357c54'],
    pear: ['#fff59a','#ffe152','#fbbb2f','#e98837'],
    orange: ['#ffdb72','#ff9746','#f56830','#cf4130'],
    gold: ['#fff499','#ffdd55','#ffb62e','#e87625'],
    bronze: ['#ffd977','#ef9a2e','#c35e21'],
    berry: ['#c8d4ff','#668adb','#4855a2','#333772'],
    ivory: ['#fffef1','#fff7d7','#fbdca5','#e6ad79'],
    peach: ['#ffc79d','#ff8a7c','#eb5f65','#bf4355'],
    pink: ['#ffe0cd','#ffa2ad','#ff7487','#dc516c'],
    cloud: ['#fffdf4','#fffcf0','#d5eff8','#90c0d9'],
    sky: ['#aefff8','#58cbe3','#3596ca','#315e9f'],
    teal: ['#c8f5d4','#65cec2','#36a3a2','#227381'],
    cocoa: ['#d79a6c','#a05f40','#81432d','#563023'],
    toast: ['#fdd696','#e9a054','#bd6d35','#944329'],
    hazel: ['#ffd98e','#faac5b','#e1763d','#aa4829'],
    paper: ['#fffdea','#fff4c3','#ffdb94','#eda962'],
  };
  const group = (transform, data) => '<g transform="' + transform + '">' + data + '</g>';
  const path = (d, fill, stroke=ink, w=3.6) => '<path d="' + d + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + w + '"/>';
  const draw = (d, color, w=2.8) => path(d,'none',color,w);
  const blob = (d, color, opacity=1) => '<path d="' + d + '" fill="' + color + '" opacity="' + opacity + '"/>';
  const dot = (x,y,r,fill) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + fill + '"/>';
  const oval = (x,y,rx,ry,fill,stroke='none',w=3.6) => '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + w + '"/>';
  const turn = (deg,x,y,data) => group('rotate(' + [deg,x,y].join(' ') + ')',data);
  const repeat = (count,fn) => Array.from({length:count},(_,i) => fn(i)).join('');
  const mirror = data => data + group('translate(120 0) scale(-1 1)', data);
  const gleam = (x,y,r=4) => turn(35,x,y,oval(x,y,r*.72,r*1.25,'#fffce4'));
  const spark = (x,y,r,c=cream) => group('translate(' + x + ' ' + y + ') scale(' + r/10 + ')',blob('M-8 0Q-1-1 0-10Q1-1 8 0Q1 1 0 10Q-1 1-8 0', c));
  const pupil = (x,y,r=4.8) => oval(x,y,r,r*1.24,eye) + dot(x-r*.28,y-r*.5,r*.34,'#fffdf4');
  const smile = (x,y,s=1) => group('translate(' + x + ' ' + y + ') scale(' + s + ')',draw('M-5 0Q0 7 5 0',eye,3));
  const roundFace = (x,y,w,blush='#ff8875') =>
    oval(x-w-3,y+6,5.4,3.1,blush) + oval(x+w+3,y+6,5.4,3.1,blush) +
    pupil(x-w,y,3.1) + pupil(x+w,y,3.1) + smile(x,y+3,.75);
  const newLeaf = (g) =>
    path('M59 29Q62 10 91 11Q88 33 59 29Z',g('leaf'),pine,3.1) +
    draw('M61 28Q68 22 77 19',pine,2.2);
  const cap = d => draw(d,ink,7.2) + draw(d,'#a96039',3);

  const art = {
    apple: g =>
      path('M59 36C38 23 17 34 14 56C10 77 30 118 54 105Q60 102 66 105C91 118 111 77 106 55C102 34 82 25 66 34Q62 37 59 36Z',g('red'),mahogany,4) +
      blob('M22 78Q42 106 61 96C76 105 95 87 99 79Q86 110 66 102Q61 99 54 102Q35 110 22 78','#a11f39',.47) +
      draw('M47 38Q60 47 72 37','#ae293a',3.3) +
      cap('M60 39Q60 22 48 14') + newLeaf(g) +
      draw('M25 59Q26 46 38 42','#ffe8be',6) + dot(25,68,2.5,'#ffd59f') +
      oval(87,52,4,2.8,'#ff9680') + dot(93,60,2.1,'#ff9985') +
      roundFace(60,70,14,'#ff8c74'),
    pear: g =>
      turn(8,60,60,
        path('M59 23C36 23 43 46 26 62C6 83 23 109 55 109C96 111 113 83 93 61C78 44 83 22 59 23Z',g('pear'),bronze) +
        blob('M24 80Q37 102 65 98Q91 96 97 75C98 113 25 119 24 80','#f6a030',.7) +
        draw('M52 27Q59 32 67 27','#ce7725',3) + cap('M59 27Q57 14 66 9') +
        group('translate(119 -1) scale(-1 .88)',newLeaf(g)) +
        draw('M46 47Q47 39 52 36','#fffac4',5) + gleam(34,68,4) +
        dot(81,61,1.8,'#ce8428') + dot(87,68,1.3,'#ce8428') + dot(74,55,1.2,'#ce8428') +
        roundFace(58,77,13,'#ff9a58')),
    carrot: g =>
      turn(42,60,60,
        path('M51 43C24 30 27 9 41 16C45 18 47 23 49 24C46 8 53 1 60 1C69 1 71 12 68 23C76 10 89 11 89 22C88 30 76 39 68 44Z',g('leaf'),pine,3.4) +
        draw('M60 39L60 13M52 39L43 26M67 39L78 24','#47884d',3.3) +
        path('M60 32C43 32 32 38 36 58Q40 84 53 112C56 119 63 120 67 112Q86 72 85 50Q85 32 60 32Z',g('orange'),'#984121',3.8) +
        blob('M75 43Q84 57 62 115Q66 114 76 81Q87 47 75 43','#d44525',.62) +
        draw('M44 49Q46 42 56 41','#fff3af',4.3) +
        draw('M85 54Q78 51 72 54M39 65L51 66M78 80Q73 78 68 79M47 91L55 92M67 100L62 100','#b44621',3) +
        draw('M44 58L46 57M64 70L67 70M55 81L57 81','#ffcd74',3.3)),
    strawberry: g =>
      turn(10,60,60,
        path('M60 30C22 17 7 45 23 75Q42 106 57 109Q72 114 95 79C116 45 99 17 60 30Z',g('red'),mahogany,4) +
        blob('M35 84Q56 103 73 94Q84 88 97 60Q92 80 73 99Q57 117 35 84','#a82b39',.52) +
        [[31,50],[45,58],[61,64],[76,57],[90,49],[31,68],[47,77],[63,83],[79,75],[55,95]].map(([x,y]) =>
          turn((60-x)*.7,x,y,blob('M'+x+' '+(y-4)+'q5 0 2 7q-2 4-4 0q-3-7 2-7','#a92c35') + oval(x,y-1.5,2,3.2,'#ffe38d'))).join('') +
        draw('M24 53Q23 44 31 40','#fee6b3',4.4) +
        cap('M60 25Q59 17 64 11') +
        path('M59 24Q41 9 34 18L41 26Q29 27 22 38Q37 44 49 36Q47 46 58 54Q69 47 69 36Q82 44 97 37Q90 26 77 25L84 17Q74 11 59 24Z',g('leaf'),pine,3.2) +
        draw('M44 31L54 30M59 35L59 43M65 30L77 32','#549348',2.6)),
    blueberry: g => {
      const berry = (x,y,s,a) => group('translate('+x+' '+y+') scale('+s+') rotate('+a+')',
        oval(0,0,26,25,g('berry'),'#383461',3.3) +
        blob('M-22 6Q0 25 22 5C17 27-15 31-22 6','#372e72',.55) +
        draw('M-18-5Q-16-14-7-16','#e5ecff',4.6) +
        path('M2-6L-1-14L9-12L16-16L16-8L21-2L13-1L8 4L5-2L-2-1Z','#5869ae','#39386c',2.2) +
        oval(10,-6,4,3,'#312c60') + dot(-17,3,1.9,'#ccd4ff'));
      return group('translate(-15 1) scale(1.22 1.25)',newLeaf(g)) +
        group('translate(12 10) scale(.86 .9)',turn(-77,60,28,newLeaf(g))) +
        berry(39,51,1,-51) + berry(82,56,1.07,4) + berry(55,79,1.16,-18);
    },
    mushroom: g =>
      path('M42 50C45 76 24 83 38 99Q44 108 60 108Q80 108 86 96C92 80 76 74 78 50Z',g('ivory'),ink) +
      blob('M42 70L43 60L77 59L80 74Q61 81 42 70','#e2a06f',.76) +
      path('M12 58C12 39 35 13 59 12C84 10 107 38 108 57C109 76 13 76 12 58Z',g('red'),ink,4) +
      turn(37,33,38,oval(33,38,8.4,12,cream)) +
      turn(-25,82,31,oval(82,31,9.5,7.8,cream)) +
      oval(60,51,11,9.5,cream) + oval(94,52,5.5,5,cream) + dot(54,26,4.8,cream) +
      draw('M22 58Q25 61 30 61','#ffb382',3.3) +
      roundFace(60,86,10,'#f78d76'),
    acorn: g =>
      turn(22,60,60,
        path('M25 44Q19 88 49 100Q55 103 57 109Q60 115 64 109Q66 103 72 100Q101 85 94 45Z',g('hazel'),ink,3.8) +
        blob('M27 58Q58 72 92 55L94 46L26 45','#9c4323',.83) +
        draw('M36 65Q37 75 42 80','#ffdf98',5) + draw('M84 68Q82 83 69 92','#b2492a',3.1) +
        cap('M60 33Q55 18 63 10') +
        path('M18 45Q19 22 59 22Q99 22 102 45C104 67 15 67 18 45Z',g('cocoa'),ink,3.8) +
        draw('M25 42L32 48L39 42L46 49L53 42L60 49L67 42L74 49L81 42L88 48L95 42M37 32L44 37L51 31L58 37L65 31L72 37L79 32','#643422',3) +
        draw('M33 34L39 30M45 29L49 28','#f6be80',3) +
        group('translate(0 3) scale(.93 .88)',newLeaf(g))),
    leaf: g =>
      path('M28 89C9 29 58 30 90 11Q95 8 97 15Q113 67 79 87Q58 100 28 89Z',g('leaf'),pine,4) +
      blob('M34 89Q75 53 94 21C95 72 79 99 34 89','#478a4f',.63) +
      draw('M18 105Q57 59 80 37',pine,6.4) + draw('M18 105Q57 59 80 37','#bdda68',2.6) +
      draw('M42 69Q37 58 40 51M56 55Q53 47 56 39M45 78Q61 79 70 72M64 58Q71 60 84 53','#deed8d',3.2) +
      draw('M74 28L84 24M71 30L69 31','#effbb6',3.4) +
      oval(80,69,5,5,'#77c890','#386b4c',1.7) + dot(79,67,2,'#e8ffdb'),
    flower: g =>
      repeat(6,i=> turn(i*60+10,60,60,
        path('M60 64C51 52 35 34 43 20C48 11 56 10 60 15C66 9 76 14 79 22C83 36 70 53 60 64Z',g('pink'),'#963c50',3.4) +
        draw('M51 27Q52 22 55 22','#ffded0',3.8) +
        draw('M58 43L56 34M63 43L67 34','#d55769',2.6))) +
      oval(60,60,24,24,g('gold'),'#a85027',3.5) + roundFace(60,60,10,'#fa8c50'),
    star: g =>
      turn(7,60,60,
        path('M52 17Q60 2 68 17L79 37L102 41Q117 44 107 57L90 74L93 99Q94 113 80 106L60 95L39 106Q25 112 28 96L31 74L14 57Q4 43 21 40L41 37Z',g('gold'),bronze,4) +
        blob('M17 55L36 70L35 97L60 85L86 97L82 71L108 48Q109 51 105 56L87 73L91 99Q92 109 79 103L60 92L38 104Q28 110 31 94L34 73Z','#e88324',.52) +
        draw('M52 34L59 21M34 46L23 48','#fffbe3',5.4) +
        roundFace(60,61,13,'#ff995d') + spark(77,48,6)),
    moon: g =>
      turn(-5,60,60,
        path('M68 12C41 5 10 26 10 59C10 90 36 113 67 108Q93 104 104 81Q107 72 99 75C60 85 38 41 70 20Q77 15 68 12Z',g('gold'),bronze,3.8) +
        blob('M15 67Q27 104 68 97Q89 93 101 79Q90 104 65 106Q25 109 15 67','#ed922d',.68) +
        draw('M22 46Q27 30 43 25','#fffde5',5) + dot(20,55,2.5,'#fffad7') +
        oval(31,68,7,4.6,'#ff9761') + draw('M28 55Q36 66 44 55M40 73Q45 78 50 73',eye,3.1) +
        path('M83 23Q86 43 102 45Q86 48 83 64Q80 47 65 45Q80 43 83 23Z',g('gold'),bronze,2.7) +
        spark(102,23,8,'#f49f29')),
    cloud: g =>
      path('M23 53C13 33 38 19 51 30C70 9 99 27 94 50C122 54 116 91 93 91Q76 103 61 93Q41 106 27 93C1 95 0 58 23 53Z',g('cloud'),'#48647a',3.8) +
      blob('M11 73Q16 88 35 83Q47 93 61 85Q78 94 91 83Q104 85 109 69Q111 87 92 89Q78 100 61 90Q41 102 28 91Q14 91 11 73','#a8d5e2') +
      draw('M47 42Q50 32 56 27M23 53Q27 51 32 52M94 50Q93 54 91 56','#7cafc3',3.1) +
      draw('M61 30Q69 26 77 31','#fff',5.5) +
      roundFace(60,65,14,'#f4a696'),
    sun: g =>
      repeat(10,i=>turn(i*36,60,60,
        path('M49 25L56 10Q60 2 64 10L71 25Q60 30 49 25Z',g('orange'),'#b94e24',2.9))) +
      oval(60,60,35,35,g('gold'),'#a75222',3.5) +
      draw('M34 56Q36 43 48 38','#fff4ac',4) + dot(55,35,2,'#fff4ac') +
      oval(43,65,6.3,4.7,'#ff8553') + oval(77,65,6.3,4.7,'#ff8553') +
      draw('M42 56Q47 48 52 56M68 56Q73 48 78 56',eye,3.5) +
      path('M53 63Q60 65 67 63C66 76 54 76 53 63Z','#e95d46',eye,2.7),
    fish: g =>
      turn(-7,60,60,
        path('M78 59C90 43 99 33 108 35Q114 37 107 60Q115 84 107 84Q95 86 78 65Z',g('sky'),'#334965',3.4) +
        draw('M93 57L103 48M94 65L103 71','#346d98',2.8) +
        path('M29 39Q45 15 68 26Q73 30 68 42M41 83Q51 106 72 93L66 83Z',g('teal'),'#334965',3.3) +
        path('M9 63Q19 30 49 32Q76 33 90 61Q72 94 43 91C24 90 9 77 9 63Z',g('sky'),'#334965',3.8) +
        blob('M12 63Q32 80 66 74L82 68Q63 94 36 88Q18 83 12 63','#b2efe1') +
        draw('M13 62Q19 68 24 63',eye,2.6) + pupil(32,54,5.2) +
        oval(36,65,6,3.4,'#f89f80') +
        draw('M48 47Q56 59 47 70M60 44Q70 49 61 55M72 52Q81 57 72 63','#2b709d',2.7) +
        path('M51 67Q62 60 72 69C77 85 54 78 51 67Z',g('teal'),'#335e75',2.6) +
        draw('M26 44L34 41','#dcffff',3.4)),
    shell: g =>
      turn(9,60,60,
        path('M36 81Q21 104 45 101Q60 113 75 101Q98 104 84 81Z',g('peach'),'#8f4042',3.4) +
        path('M49 96Q31 88 15 68C5 56 11 43 22 42Q18 23 40 23Q58 3 77 22Q97 20 98 41Q121 47 104 69Q94 84 70 96Z',g('pink'),'#944447',3.7) +
        mirror(draw('M22 42Q35 69 52 87M40 23Q43 57 56 85','#bd505e',3.1) +
          draw('M19 51Q16 56 20 62M31 34Q29 42 33 47M50 27Q48 36 51 42','#fff2cf',4.2)) +
        draw('M59 88L60 32','#ffddbf',4.7) +
        oval(60,89,14,14,g('cloud'),'#ad505b',2.7) + dot(55,84,4,'#fff')),
    bell: g =>
      turn(13,60,60,
        oval(60,24,12,13,'none',ink,7) + oval(60,24,12,13,'none','#ffc342',3.2) +
        oval(60,90,15,16,g('bronze'),ink) +
        path('M20 79Q29 71 30 51Q33 24 60 24Q87 24 90 51Q91 71 100 79Z',g('gold'),ink,3.9) +
        draw('M31 68Q59 63 89 68','#c3692a',3.4) +
        path('M15 83Q18 74 36 73Q60 70 84 73Q103 74 105 83Q109 96 60 95Q12 96 15 83Z',g('gold'),ink,3.8) +
        draw('M23 85Q29 80 44 80M40 54Q41 39 55 36','#fff9ca',5.5) + spark(74,50,8,'#fff5b1') +
        draw('M10 50L15 55M15 35L21 45M105 42L109 34','#d38b30',3.2)),
    key: g =>
      turn(44,60,60,
        path('M42 10Q60-11 78 10C106 14 93 54 69 56V86H84V98H72V105H82V117H51V56C27 54 14 14 42 10ZM60 42Q85 24 72 21Q66 17 60 24Q54 17 48 21Q35 24 60 42Z',g('gold'),ink,3.9)
          .replace('<path','<path fill-rule="evenodd"') +
        draw('M47 57H73M47 65H73',ink,4.3) + draw('M58 73V109M38 28Q37 20 44 18','#fff3bf',4.5) +
        draw('M55 61H68','#ffae2b',4)),
    mail: g =>
      turn(-9,60,60,
        path('M10 38Q10 25 24 25H96Q110 25 110 38V85Q110 97 98 97H22Q10 97 10 85Z',g('paper'),ink,4) +
        path('M13 90L54 55Q60 50 66 55L107 90Q106 96 97 96H23Q15 96 13 90Z',g('paper'),ink,3.1) +
        blob('M13 37L108 37V46L68 78Q60 84 52 78L12 46Z','#d1873e',.46) +
        path('M11 36Q11 25 24 25H96Q109 25 109 36L68 69Q60 76 52 69Z',g('ivory'),ink,3.4) +
        draw('M23 33H77M85 33H93','#fffdf1',4.2) +
        oval(60,66,17,17,g('red'),'#9d372c',3.1) + oval(60,66,12,12,'#cc353c','#ff9070',2) +
        blob('M60 74C40 61 56 55 60 62C64 55 80 61 60 74Z','#ffe19d'))
  };

  // 六位收信人。脸颊、眼睛和服装纽扣沿用同一套笔触，外轮廓和配饰各不相同。
  const cheeks = (x,y,c='#ff9074',rx=7) => mirror(
    oval(x,y,rx,4.6,c) + draw('M'+(x-3)+' '+(y+1)+'l1 -2m3 2l1 -2','#ffc191',1.6)
  );
  const nose = (x,y,s=1) => group('translate('+x+' '+y+') scale('+s+')',
    blob('M-6 0Q-6-4 0-4Q6-4 6 0Q5 4 0 5Q-5 4-6 0',eye) + oval(-1.4,-1,2,1,'#ad7966'));
  const snout = (y,s=1) => group('translate(60 '+y+') scale('+s+')',
    draw('M0 1V6Q-4 12-9 7M0 6Q4 12 9 7',eye,2.5) + nose(0,0));
  const body = fill => path('M29 99Q31 78 60 78Q89 78 91 99C95 120 25 120 29 99Z',fill,ink,3.4);
  const scarf = (g,c) =>
    path('M80 86Q100 80 106 94L94 97L99 108Q83 108 75 90Z',g(c),ink,3.1) +
    path('M32 83Q59 88 84 81Q95 89 85 97Q56 106 31 96Q26 88 32 83Z',g(c),ink,3.2) +
    draw('M38 91Q50 96 61 94','#fff5c7',2.3);
  const bell = g => oval(60,103,9,9,g('gold'),ink,2.5) + draw('M56 106H64M60 107V110',ink,2.1) + dot(57,100,2.2,cream);
  const paw = (x,y,c) => turn(-22,x,y,
    oval(x,y,7.3,9,c,ink,2.8) + draw('M'+(x-4)+' '+y+'l0 -4m4 3l0 -4','#aa5835',1.5));
  const furrow = (x,y,c) => draw('M'+x+' '+y+'l3 4l3-4m3 0l3 4l3-4',c,2.4);

  Object.assign(art,{
    squirrel: g =>
      path('M36 92C17 94 6 81 6 65Q7 40 28 38C48 35 57 56 41 64Q32 67 27 61C20 75 34 79 48 74Z',g('hazel'),ink) +
      draw('M10 65Q11 46 27 45M12 74Q14 80 19 82','#ffdd97',4) +
      group('translate(11 7) scale(.93 .93)',
        body(g('hazel')) + oval(60,98,16,13,cream) +
        mirror(path('M21 45Q8 21 24 6Q43 10 45 31Z',g('hazel'),ink,3.5) +
          blob('M25 35Q19 22 26 16Q35 19 37 31','#ad4d2b')) +
        path('M17 53C19 32 34 25 49 22L45 16Q54 15 61 20L60 13Q73 16 77 24Q100 31 102 53C119 76 91 92 60 92C26 92 3 77 17 53Z',g('hazel'),ink,3.8) +
        mirror(draw('M28 37L20 26M36 31L25 19','#813a26',2.9)) +
        blob('M19 61Q22 53 35 59Q45 63 52 59Q60 54 68 59Q77 63 87 59Q98 54 102 61Q111 80 78 87Q59 91 41 87Q11 81 19 61',g('ivory')) +
        cheeks(31,66) + mirror(pupil(40,54,5.2) + draw('M35 42L41 40','#863c26',2.8)) +
        path('M55 70H65V78Q59 82 55 78Z','#fff8d7',ink,2.4) +
        snout(62,.95) + scarf(g,'leaf') +
        group('translate(37 74) scale(.38)',art.acorn(g)) +
        mirror(paw(45,102,g('hazel')))),
    hedgehog: g =>
      turn(-5,60,60,
        path('M16 85L8 83L13 72L5 66L12 55L6 45L18 40L15 27L28 26L32 14L44 18L52 7L62 14L73 7L80 18L94 16L95 30L107 34L103 44L114 53L108 62L115 72L103 78L106 88L90 92L85 100L34 100L23 94L13 96Z',g('cocoa'),'#542e27',3.5) +
        draw('M23 39L29 41L28 34M41 28L47 31L48 24M65 20L66 27L71 23M97 47L97 53L103 50M13 60L19 63L20 57','#eeb479',2.8) +
        body(g('teal')) + mirror(draw('M38 93L47 106','#237670',5) + dot(46,104,3.2,'#ffde79')) +
        mirror(oval(31,50,10,11,g('peach'),ink,3)) +
        path('M25 62Q25 35 44 35Q54 35 60 44Q67 35 77 35Q95 35 95 62Q112 96 60 96Q10 96 25 62Z',g('ivory'),ink,3.4) +
        cheeks(35,75) + mirror(pupil(43,64,4.9)) +
        smile(60,82,.95) + nose(60,73,1.42) +
        group('translate(7 3) scale(.49) rotate(20 60 60)',art.leaf(g)) +
        mirror(paw(36,100,g('ivory')))),
    fox: g =>
      turn(5,60,60,
        body(g('orange')) + oval(60,97,17,13,cream) +
        mirror(path('M19 54Q6 27 13 11Q27 8 49 33Z',g('orange'),ink,3.8) +
          blob('M21 41Q16 27 19 19Q31 23 39 35','#833e2f') +
          blob('M25 40L23 28L30 33L31 29L36 35',cream)) +
        path('M23 40Q38 27 55 27L51 21Q61 20 69 26L70 21Q81 23 85 31Q98 36 102 52Q104 59 112 62L105 68L110 75Q86 77 73 88Q60 99 46 88Q33 77 10 75L15 68L8 62Q18 56 23 40Z',g('orange'),ink,3.8) +
        blob('M14 63Q32 48 52 65Q60 70 68 65Q88 48 106 63L101 68L104 72Q85 75 71 86Q60 95 48 86Q35 76 16 72L19 68Z',g('ivory')) +
        cheeks(31,66) + mirror(pupil(42,54,4.5) + draw('M37 43Q40 40 44 42','#7c351e',2.5)) +
        snout(69,1.1) + scarf(g,'teal') + bell(g)),
    bear: g =>
      body(g('peach')) + mirror(draw('M41 92L45 108',cream,5)) +
      mirror(oval(24,37,17,17,g('toast'),ink,3.7) + dot(24,37,10,'#8e4f32') + dot(24,39,8,'#e79968')) +
      path('M16 62Q17 26 60 26Q103 26 104 62Q111 99 60 99Q9 99 16 62Z',g('toast'),ink,3.8) +
      oval(60,79,21,16,g('ivory')) +
      cheeks(30,73) + mirror(pupil(40,62,5.2) + draw('M33 51Q37 47 42 49','#743b26',3)) +
      snout(72,1.23) +
      turn(-10,60,28,
        path('M41 36L39 28C23 25 29 5 43 10Q53-3 66 9Q83 5 86 18Q89 25 79 29L78 36Q59 32 41 36Z',g('cloud'),ink,3.2) +
        draw('M42 29Q62 26 78 29M51 28L49 21M67 27L70 19','#90b8c2',2.6)) +
      mirror(paw(41,101,g('toast'))) +
      group('translate(44 85) scale(.27)',art.star(g)),
    cat: g =>
      turn(-5,60,60,
        body(g('cloud')) + draw('M33 103Q60 111 87 103','#4489ad',5) +
        path('M15 61Q12 29 17 15Q25 10 43 31Q60 25 77 31Q95 10 103 15Q108 29 105 61Q112 95 60 96Q8 95 15 61Z',g('cloud'),'#493538',3.8) +
        mirror(blob('M18 55Q14 30 19 16Q26 13 40 32Q48 31 55 31Q48 51 18 55','#667c93') +
          blob('M22 41Q19 28 22 22Q26 22 35 34','#ff9983') +
          draw('M29 68L9 64M29 74L10 77','#493538',2.6)) +
        cheeks(34,72) + mirror(pupil(41,59,5.3)) + snout(68,.95) +
        blob('M56 67Q60 65 64 67Q60 73 56 67','#ea7e70') +
        path('M47 94L35 88Q30 107 51 103L46 113L61 108L71 115L68 103Q89 110 84 89L68 94Q58 100 47 94Z',g('peach'),ink,3.1) +
        oval(59,100,8,6,g('red'),ink,2.4) +
        turn(10,60,25,
          path('M40 33Q24 18 42 13Q61 3 77 13Q93 19 80 32Z',g('cloud'),'#493538',3.1) +
          path('M39 29Q60 25 81 29L79 38Q57 34 41 38Z',g('sky'),'#493538',2.8) +
          blob('M58 16Q58 23 66 21C63 29 51 24 58 16','#d18326'))),
    owl: g =>
      body(g('toast')) +
      oval(60,94,23,18,g('ivory')) + furrow(52,103,'#c9935e') +
      mirror(path('M29 76Q14 93 21 107Q32 112 44 87Z',g('cocoa'),ink,3.3)) +
      path('M20 45L11 22Q22 19 39 29Q60 21 81 29Q98 19 109 22L100 45C118 80 91 96 60 96C29 96 2 80 20 45Z',g('cocoa'),ink,3.8) +
      mirror(blob('M20 28L36 36L25 41Z','#ffc078') +
        oval(39,63,23,24,g('ivory'),ink,2.7) +
        oval(39,61,18,17,'#fff8cd','#cb822a',3.2) +
        oval(40,61,10.5,12,eye) + dot(37,57,3.8,'#fff') + dot(45,65,1.8,'#d7a991')) +
      cheeks(32,81,'#ff976b',5.5) +
      path('M52 72Q60 62 68 72L60 81Z',g('gold'),ink,2.5) +
      path('M42 92L52 98L42 106Q37 100 42 92ZM78 92L68 98L78 106Q83 100 78 92Z',g('red'),ink,2.6) +
      oval(60,98,10,6,g('peach'),ink,2.6) +
      path('M35 32C9 12 39 8 59 7Q105 8 85 32Z',g('teal'),ink,3.4) +
      path('M34 28H86Q90 38 60 39Q30 38 34 28Z',g('cocoa'),ink,2.8) +
      group('translate(48 8) scale(.20)',art.mail(g))
  });

  const positions = {
    pear:'translate(5 3)', carrot:'translate(-4 3)', acorn:'translate(-4 0)',
    key:'translate(0 3) scale(.94)', cloud:'translate(2 2) scale(.97)',
    hedgehog:'translate(5 5) scale(.92)', bear:'translate(3 5) scale(.95)',
    fox:'translate(2 2) scale(.97)', owl:'translate(2 2) scale(.97)'
  };
  let serial = 0;
  window.sticker = id => {
    if (!Object.prototype.hasOwnProperty.call(art,id)) return '';
    const prefix = 'sp-icon-' + (++serial) + '-';
    const used = new Set();
    const g = color => { used.add(color); return 'url(#'+prefix+color+')'; };
    // 斜向图案的视觉重心需要单独校准。
    const rendered = art[id](g);
    const scene = positions[id] ? group(positions[id],rendered) : rendered;
    const defs = Array.from(used, color => {
      const stops = paints[color];
      return '<radialGradient id="'+prefix+color+'" cx="36%" cy="18%" r="85%">' +
        stops.map((shade,i) => '<stop offset="'+(i/(stops.length-1))+'" stop-color="'+shade+'"/>').join('') +
        '</radialGradient>';
    }).join('');
    return '<svg xmlns="http://www.w3.org/2000/svg" class="sticker sticker-'+id+'" viewBox="0 0 120 120" width="100%" height="100%" aria-hidden="true" focusable="false" stroke-linecap="round" stroke-linejoin="round"><defs>'+defs+'</defs>'+scene+'</svg>';
  };
})();
