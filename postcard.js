// 保存笔迹和图章的坐标，重开时仍可逐笔撤销。不读取或上传画布中的像素。
window.Postcard = (() => {
  'use strict';
  const storageKey = 'starpost.postcard.v1';
  const W = 984, H = 514;
  const colors = ['#ef4345', '#ff8934', '#ffcb17', '#41b85c', '#17bdb8', '#3386f3', '#865add', '#f46caa', '#864c32', '#263b58'];
  const colorNames = '红 橙 黄 绿 青 蓝 紫 粉 棕 黑'.split(' ');
  const nibs = [7, 16, 31];
  const patterns = [[12, 13, 14, 15, 8, 9, 10, 11], [0, 1, 2, 3, 4, 5, 6, 7]];
  const icon = name => `<i class="fa fa-${name}" aria-hidden="true"></i>`;
  const isIndex = (n, length) => Number.isInteger(n) && n >= 0 && n < length;
  const commandOK = cmd => {
    if (!cmd) return false;
    if (cmd.type === 'stamp') return isIndex(cmd.id, 16) && Number.isFinite(cmd.x) && Number.isFinite(cmd.y);
    return cmd.type === 'line' && (cmd.color === -1 || isIndex(cmd.color, colors.length))
      && isIndex(cmd.size, nibs.length) && Array.isArray(cmd.points)
      && cmd.points.length > 1 && cmd.points.length % 2 === 0 && cmd.points.every(Number.isFinite);
  };

  function mount(root, {unlocked, back, speak, play, friend, item}) {
    const {names, items} = window.PostWorld;
    const friends = [...new Set(unlocked)].filter(i => isIndex(i, names.length));
    let selected = friends[0], commands = [];
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      if (friends.includes(saved?.selected)) selected = saved.selected;
      if (Array.isArray(saved?.commands)) commands = saved.commands.filter(commandOK);
    } catch { /* 无本地存储时仍能在当前画面中创作。 */ }

    const shell = document.createElement('section');
    shell.className = 'pc-shell';
    shell.setAttribute('aria-label', '画张明信片');
    const control = (action, ico, text) => `<button class="pc-tool" data-pc="${action}">${icon(ico)}${text}</button>`;
    shell.innerHTML = `
      <div class="pc-editor">
        <div class="pc-head">
          <button class="pc-bubble pc-back" data-pc="back" aria-label="返回邮票册">${icon('chevron-left')}</button>
          <button class="pc-bubble" data-pc="help" aria-label="听一听怎么玩">${icon('volume-up')}</button>
          <h2>${item(12, 48)}<span>画张明信片</span>${item(12, 48)}</h2>
          <button class="pc-pill pc-gold" data-pc="save">${icon('envelope')} 收好</button>
        </div>
        <div class="pc-paper">
          <div class="pc-board">
            <canvas class="pc-canvas" width="${W * 2}" height="${H * 2}" aria-label="明信片画纸"></canvas>
            <div class="pc-placeholder">${icon('pencil')} 在这里画画吧</div>
            <div class="pc-cursor" hidden></div>
          </div>
          <div class="pc-address">
            <div class="pc-postage">
              <div class="pc-postmark">
                <span>星星邮局</span>
                ${icon('paper-plane')}
                <svg width="150" height="65" viewBox="0 0 150 65" aria-hidden="true">
                  <path d="M1 14 Q38 -1 75 14 T149 14 M1 32 Q38 17 75 32 T149 32 M1 50 Q38 35 75 50 T149 50" fill="none" stroke="currentColor" stroke-width="4"/>
                </svg>
              </div>
              <button class="pc-ticket" data-pc="animal"></button>
            </div>
            <div class="pc-to">给亲爱的家人 ${icon('heart')}</div>
            <div class="pc-stamps">
              <div class="pc-row"><strong>图案章</strong><button data-pc="page">${icon('refresh')} 换一组</button></div>
              <div class="pc-patterns"></div>
            </div>
            <div class="pc-sign">
              <div class="pc-sign-lines"></div>
              <div>你的小邮差</div>
              ${item(12, 56)}
            </div>
          </div>
        </div>
        <div class="pc-tray">
          <div class="pc-pencils" role="group" aria-label="画笔颜色">
            ${colors.map((color, i) => `<button class="pc-pencil" data-pc="color" data-id="${i}" aria-label="${colorNames[i]}色画笔" style="--ink:${color}">
              <span class="pc-crayon">${icon('check')}</span>
            </button>`).join('')}
          </div>
          <div class="pc-tools">
            <button class="pc-tool" data-pc="width"><span class="pc-nib"></span>粗细</button>
            ${control('eraser', 'eraser', '橡皮')}
            ${control('undo', 'undo', '撤销')}
            ${control('redo', 'repeat', '重做')}
            ${control('new', 'file-o', '新纸')}
          </div>
        </div>
        <div class="pc-preview">
          <button class="pc-pill" data-pc="edit">${icon('pencil')} 接着画</button>
          <button class="pc-pill pc-gold" data-pc="back">${icon('book')} 回邮票册</button>
        </div>
      </div>
      <div class="pc-dialog" role="dialog" aria-modal="true" aria-labelledby="pc-dialog-title" hidden></div>`;
    root.replaceChildren(shell);

    const find = selector => shell.querySelector(selector);
    const button = key => find(`[data-pc="${key}"]`);
    const canvas = find('.pc-canvas');
    const ctx = canvas.getContext('2d');
    ctx.scale(2, 2);
    ctx.lineCap = ctx.lineJoin = 'round';
    const dialog = find('.pc-dialog');
    const cursor = find('.pc-cursor');
    const atlas = new Image();
    let color = 0, size = 1, page = 0, pattern = null;
    let active = null, preview = false, disposed = false, dirty = false;
    let lastFocus, saveTimer;
    const redo = [];
    const instructions = '给家人画张明信片吧！选一支彩笔，画一画。也可以选个图案，在纸上盖个章！';

    // 画纸更换可在本次绘画中撤销。本机只保留最后一张。
    function persist() {
      clearTimeout(saveTimer);
      if (!dirty) return true;
      try {
        const start = commands.lastIndexOf(null) + 1;
        localStorage.setItem(storageKey, JSON.stringify({selected, commands: commands.slice(start)}));
        dirty = false;
        return true;
      } catch {
        return false;
      }
    }
    function changed() {
      dirty = true;
      clearTimeout(saveTimer);
      saveTimer = setTimeout(persist, 250);
      syncTools();
    }
    function syncTools() {
      const count = commands.length - commands.lastIndexOf(null) - 1;
      button('undo').disabled = !commands.length;
      button('redo').disabled = !redo.length;
      button('new').disabled = !count;
      find('.pc-placeholder').hidden = Boolean(count || active || preview);
      find('.pc-nib').style.setProperty('--size', nibs[size] + 'px');
      button('eraser').setAttribute('aria-pressed', pattern === null && color === -1);
      shell.querySelectorAll('.pc-pencil').forEach(b => b.setAttribute('aria-pressed', pattern === null && +b.dataset.id === color));
      shell.querySelectorAll('.pc-pattern').forEach(b => b.setAttribute('aria-pressed', +b.dataset.id === pattern));
    }
    function showPage() {
      find('.pc-patterns').innerHTML = patterns[page].map(i => `
        <button class="pc-pattern" data-pc="pattern" data-id="${i}" aria-label="${items[i]}印章">${item(i, 62)}</button>`).join('');
    }
    function showTicket() {
      const many = friends.length > 1;
      const label = names[selected] + '邮票';
      const ticket = button('animal');
      ticket.innerHTML = `<span class="pc-perforated">${friend(selected, 116)}</span>
        <span class="pc-caption">${many ? icon('exchange') + ' 换邮票' : label}</span>`;
      ticket.setAttribute('aria-label', many ? label + '，换张邮票' : label);
      ticket.disabled = !many || preview;
    }
    function segment(cmd, i) {
      const {points, size: width, color: index} = cmd;
      ctx.globalCompositeOperation = index === -1 ? 'destination-out' : 'source-over';
      ctx.strokeStyle = colors[index] || '#000';
      ctx.lineWidth = index === -1 ? nibs[width] * 2.4 : nibs[width];
      ctx.beginPath();
      ctx.moveTo(points[Math.max(0, i-2)], points[Math.max(1, i-1)]);
      ctx.lineTo(points[i], points[i+1]);
      ctx.stroke();
    }
    function draw(cmd) {
      if (cmd.type === 'stamp') {
        if (!atlas.naturalWidth) return;
        const w = atlas.naturalWidth / 4, h = atlas.naturalHeight / 4;
        ctx.globalCompositeOperation = 'source-over';
        ctx.drawImage(atlas, cmd.id % 4 * w, Math.floor(cmd.id / 4) * h, w, h, cmd.x-59, cmd.y-59, 118, 118);
      } else {
        for (let i = 0; i < cmd.points.length; i += 2) segment(cmd, i);
      }
    }
    function redraw() {
      ctx.clearRect(0, 0, W, H);
      for (let i = commands.lastIndexOf(null)+1; i < commands.length; ++i) draw(commands[i]);
      if (active) draw(active.command);
    }
    function append(cmd) {
      commands.push(cmd);
      redo.length = 0;
      changed();
    }

    // offsetX/Y 是相对画布的 CSS 坐标，已由浏览器逆转舞台的缩放和旋转。
    function position(event) {
      const x = Math.round(event.offsetX), y = Math.round(event.offsetY);
      return pattern === null ? [x, y] : [Math.max(59, Math.min(W-59, x)), Math.max(59, Math.min(H-59, y))];
    }
    function move(event) {
      if (preview || (active && active.id !== event.pointerId)) return;
      const [x, y] = position(event);
      if (event.pointerType !== 'touch' && !active) {
        cursor.style.transform = `translate(${x}px, ${y}px)`;
        cursor.hidden = false;
      }
      if (!active) return;
      const {command} = active;
      const p = command.points, i = p.length;
      if (p[i-2] === x && p[i-1] === y) return;
      p.push(x, y);
      segment(command, i);
    }
    function begin(event) {
      if (preview || active || event.button !== 0 || !event.isPrimary) return;
      const [x, y] = position(event);
      cursor.hidden = true;
      if (pattern !== null) {
        const cmd = {type:'stamp', id:pattern, x, y};
        draw(cmd);
        append(cmd);
        play('stamp');
      } else {
        canvas.setPointerCapture(event.pointerId);
        const command = {type:'line', color, size, points:[x, y]};
        active = {id:event.pointerId, command};
        draw(command);
        find('.pc-placeholder').hidden = true;
      }
    }
    function finish(event) {
      if (!active || (event?.pointerId != null && event.pointerId !== active.id)) return;
      const {command, id} = active;
      active = null;
      if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
      append(command);
    }
    function refreshCursor() {
      cursor.hidden = true;
      cursor.innerHTML = pattern === null ? '' : item(pattern, 118);
      const diameter = pattern === null ? nibs[size] * (color === -1 ? 2.4 : 1) : 118;
      cursor.style.setProperty('--diameter', diameter + 'px');
      cursor.style.setProperty('--dot', pattern === null ? (colors[color] || '#fff') : 'transparent');
    }
    function closeDialog() {
      dialog.hidden = true;
      find('.pc-editor').inert = false;
      lastFocus?.focus({preventScroll:true});
    }
    function openDialog(title, contents) {
      lastFocus = document.activeElement;
      dialog.innerHTML = `<div class="pc-box"><h3 id="pc-dialog-title">${title}</h3>${contents}</div>`;
      find('.pc-editor').inert = true;
      dialog.hidden = false;
      dialog.querySelector('button').focus({preventScroll:true});
      speak(title);
    }
    function share(on) {
      preview = on;
      shell.classList.toggle('pc-sharing', on);
      const saved = !on || persist();
      const label = on ? (saved ? '明信片收好啦' : '空间不足，暂时没能保存') : '画张明信片';
      find('.pc-head h2 > span:nth-child(2)').textContent = label;
      showTicket();
      play(on ? 'mail' : 'page');
      if (on) speak(label + '，给家人看看你的画吧！');
      button(on ? 'edit' : 'save').focus({preventScroll:true});
    }

    function handle(event) {
      const target = event.target.closest('button[data-pc]');
      if (!target || target.disabled || active || disposed) return;
      const id = Number(target.dataset.id);
      switch (target.dataset.pc) {
        case 'back':
          if (dirty && !persist()) {
            openDialog('画还没存好，要离开吗？', `<div class="pc-actions"><button class="pc-pill pc-gold" data-pc="cancel">留下</button><button class="pc-pill" data-pc="leave">离开</button></div>`);
            return;
          }
          return back();
        case 'leave': return back();
        case 'help': return speak(instructions);
        case 'save': dirty = true; share(true); break;
        case 'edit': share(false); break;
        case 'color': pattern = null; color = id; play('tap'); break;
        case 'width': pattern = null; size = (size + 1) % nibs.length; play('tap'); break;
        case 'eraser': pattern = null; color = -1; play('tap'); break;
        case 'page': page = 1 - page; pattern = null; showPage(); play('page'); break;
        case 'pattern': pattern = id; play('tap'); break;
        case 'undo': redo.push(commands.pop()); redraw(); changed(); play('tap'); break;
        case 'redo': commands.push(redo.pop()); redraw(); changed(); play('tap'); break;
        case 'new':
          openDialog('换一张新画纸吗？', `<div class="pc-actions"><button class="pc-pill" data-pc="cancel">接着画</button><button class="pc-pill pc-gold" data-pc="clear">换新纸</button></div>`);
          break;
        case 'clear': closeDialog(); append(null); redraw(); play('page'); break;
        case 'cancel': closeDialog(); play('tap'); break;
        case 'animal':
          openDialog('想贴哪张邮票？', `<div class="pc-choices">${friends.map(i => `
            <button data-pc="choose" data-id="${i}" aria-label="${names[i]}邮票" aria-pressed="${i === selected}">
              <span class="pc-perforated">${friend(i, 116)}</span>
            </button>`).join('')}</div><button class="pc-pill" data-pc="cancel">返回</button>`);
          break;
        case 'choose':
          selected = id; showTicket(); changed(); closeDialog(); play('stamp'); break;
      }
      syncTools();
      refreshCursor();
    }
    function flush() { finish(); persist(); }
    function onKey(event) {
      if (event.key !== 'Escape' || (dialog.hidden && !preview)) return;
      event.preventDefault();
      event.stopPropagation();
      if (dialog.hidden) share(false);
      else closeDialog();
      syncTools();
    }
    shell.addEventListener('click', handle);
    canvas.addEventListener('pointerdown', begin);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerleave', () => { cursor.hidden = true; });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(type, finish);
    window.addEventListener('pagehide', flush);
    window.addEventListener('blur', flush);
    window.addEventListener('keydown', onKey, true);
    atlas.onload = redraw;
    atlas.src = 'assets/items.png';
    showPage();
    showTicket();
    refreshCursor();
    syncTools();
    redraw();
    speak(instructions);
    return () => {
      if (disposed) return;
      disposed = true;
      flush();
      atlas.onload = null;
      window.removeEventListener('pagehide', flush);
      window.removeEventListener('blur', flush);
      window.removeEventListener('keydown', onKey, true);
      shell.remove();
    };
  }
  return Object.freeze({ mount, storageKey });
})();
