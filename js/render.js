var Render = (function() {
  var canvas = null;
  var ctx = null;
  var rafId = null;
  var swapAnim = null;
  var flashProgress = 0;
  var flashActive = false;

  function init(canvasEl) {
    canvas = canvasEl;
    ctx = canvas.getContext('2d');
    resize();
    window.addEventListener('resize', resize);
  }

  function resize() {
    if (!canvas) return;
    var state = GameState.get();
    var n = state.difficulty;
    var cols = n === 4 ? 4 : n === 9 ? 3 : 4;
    var rows = n === 4 ? 1 : n === 9 ? 3 : 4;
    var maxW = Math.min(window.innerWidth - 80, n === 16 ? 680 : 560);
    var maxH = Math.min(window.innerHeight - 320, n === 16 ? 680 : 560);
    var cellSize = Math.floor(Math.min(maxW / cols, maxH / rows));
    cellSize = Math.max(60, Math.min(cellSize, n === 4 ? 130 : n === 9 ? 120 : 100));
    var w = cellSize * cols;
    var h = cellSize * rows;
    var dpr = window.devicePixelRatio || 1;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    state.canvasSize = { cols: cols, rows: rows, cellW: cellSize, cellH: cellSize, width: w, height: h };
  }

  function startLoop() {
    function loop() {
      render();
      rafId = requestAnimationFrame(loop);
    }
    loop();
  }

  function stopLoop() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
  }

  function getBlockPosition(index) {
    var state = GameState.get();
    var cs = state.canvasSize;
    var col = index % cs.cols;
    var row = Math.floor(index / cs.cols);
    return { x: col * cs.cellW, y: row * cs.cellH };
  }

  function indexAtPoint(px, py) {
    var state = GameState.get();
    var cs = state.canvasSize;
    if (px < 0 || py < 0 || px >= cs.width || py >= cs.height) return -1;
    var col = Math.floor(px / cs.cellW);
    var row = Math.floor(py / cs.cellH);
    var idx = row * cs.cols + col;
    if (idx >= state.blocks.length) return -1;
    return idx;
  }

  function render() {
    if (!ctx || !canvas) return;
    var state = GameState.get();
    var cs = state.canvasSize;
    ctx.clearRect(0, 0, cs.width, cs.height);
    drawBackground(cs);
    Animation.updateAndDrawInk(ctx);
    drawGrid(cs);
    if (swapAnim) updateSwapAnim();
    for (var i = 0; i < state.blocks.length; i++) {
      if (state.isDragging && state.dragBlock === i) continue;
      drawBlock(i);
    }
    if (state.isDragging && state.dragBlock !== null) {
      drawDragBlock();
    }
    if (flashActive) {
      Animation.drawSuccessFlash(ctx, cs.width, cs.height, flashProgress);
      flashProgress += 0.03;
      if (flashProgress >= 1) flashActive = false;
    }
  }

  function drawBackground(cs) {
    var gradient = ctx.createLinearGradient(0, 0, cs.width, cs.height);
    gradient.addColorStop(0, 'rgba(255, 253, 245, 0.9)');
    gradient.addColorStop(1, 'rgba(245, 240, 230, 0.9)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, cs.width, cs.height);
    ctx.save();
    ctx.globalAlpha = 0.06;
    ctx.font = 'bold ' + (cs.cellH * 0.8) + 'px "Noto Serif SC", serif';
    ctx.fillStyle = '#8B7355';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.restore();
  }

  function drawGrid(cs) {
    ctx.save();
    ctx.strokeStyle = 'rgba(139, 115, 85, 0.15)';
    ctx.lineWidth = 1;
    for (var c = 1; c < cs.cols; c++) {
      ctx.beginPath();
      ctx.moveTo(c * cs.cellW, 0);
      ctx.lineTo(c * cs.cellW, cs.height);
      ctx.stroke();
    }
    for (var r = 1; r < cs.rows; r++) {
      ctx.beginPath();
      ctx.moveTo(0, r * cs.cellH);
      ctx.lineTo(cs.width, r * cs.cellH);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawBlock(index, customX, customY, customScale, customAlpha) {
    var state = GameState.get();
    var block = state.blocks[index];
    if (!block) return;
    var cs = state.canvasSize;
    var pad = cs.cellW * 0.08;
    var w = cs.cellW - pad * 2;
    var h = cs.cellH - pad * 2;
    var pos;
    if (customX !== undefined) {
      pos = { x: customX, y: customY };
    } else if (swapAnim && swapAnim.indices.indexOf(index) !== -1) {
      pos = getAnimPos(index);
    } else {
      pos = getBlockPosition(block.currentIndex);
    }
    var x = pos.x + pad;
    var y = pos.y + pad;
    var scale = customScale || 1;
    var alpha = customAlpha || 1;
    var cx = x + w / 2, cy = y + h / 2;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.translate(-cx, -cy);

    var isCorrect = block.currentIndex === block.correctIndex;
    var isHinted = state.hintBlockIndex === index;
    var isSelected = state.selectedBlock === index;

    var shadowSize = isSelected ? 18 : 8;
    var shadowBlur = isSelected ? 24 : 10;
    ctx.shadowColor = 'rgba(44, 44, 44, ' + (isSelected ? 0.25 : 0.12) + ')';
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = shadowSize / 2;
    ctx.shadowBlur = shadowBlur;

    var r = Math.min(w, h) * 0.08;
    roundRect(ctx, x, y, w, h, r);
    var bgGrad = ctx.createLinearGradient(x, y, x, y + h);
    if (isCorrect) {
      bgGrad.addColorStop(0, '#F5F0E6');
      bgGrad.addColorStop(1, '#EDE5D3');
    } else if (isHinted) {
      bgGrad.addColorStop(0, '#FCE4E4');
      bgGrad.addColorStop(1, '#F5D0D0');
    } else if (isSelected) {
      bgGrad.addColorStop(0, '#FFFBF0');
      bgGrad.addColorStop(1, '#F7EFD8');
    } else {
      bgGrad.addColorStop(0, '#FFFDF5');
      bgGrad.addColorStop(1, '#F8F2E5');
    }
    ctx.fillStyle = bgGrad;
    ctx.fill();

    ctx.shadowColor = 'transparent';
    var borderColor = isCorrect ? 'rgba(93, 123, 93, 0.5)' : isHinted ? 'rgba(178, 34, 34, 0.6)' : isSelected ? 'rgba(178, 34, 34, 0.5)' : 'rgba(139, 115, 85, 0.25)';
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = isSelected || isHinted ? 2 : 1;
    ctx.stroke();

    ctx.save();
    ctx.globalAlpha = 0.08;
    ctx.strokeStyle = '#8B7355';
    ctx.lineWidth = 0.5;
    for (var li = 0; li < 3; li++) {
      var ly = y + h * 0.25 + li * h * 0.25;
      ctx.beginPath();
      ctx.moveTo(x + w * 0.1 + Math.random() * 4, ly);
      ctx.bezierCurveTo(x + w * 0.35, ly + (Math.random() - 0.5) * 4, x + w * 0.65, ly + (Math.random() - 0.5) * 4, x + w * 0.9 - Math.random() * 4, ly);
      ctx.stroke();
    }
    ctx.restore();

    var fontSize = Math.min(w, h) * 0.55;
    ctx.font = 'bold ' + fontSize + 'px "Noto Serif SC", "STKaiti", "KaiTi", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    var textColor = isCorrect ? '#3D5A3D' : isHinted ? '#B22222' : '#2C2C2C';
    ctx.fillStyle = textColor;
    ctx.shadowColor = 'rgba(44, 44, 44, 0.08)';
    ctx.shadowOffsetY = 1;
    ctx.shadowBlur = 2;
    ctx.fillText(block.char, x + w / 2, y + h / 2 + 2);

    ctx.restore();
  }

  function drawDragBlock() {
    var state = GameState.get();
    var cs = state.canvasSize;
    var idx = state.dragBlock;
    var block = state.blocks[idx];
    if (!block) return;
    var pad = cs.cellW * 0.08;
    var w = cs.cellW - pad * 2;
    drawBlock(idx, state.dragPos.x - cs.cellW / 2, state.dragPos.y - cs.cellH / 2, 1.1, 0.95);
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function animateSwap(idxA, idxB, callback) {
    var state = GameState.get();
    var blockA = state.blocks[idxA];
    var blockB = state.blocks[idxB];
    swapAnim = {
      indices: [idxA, idxB],
      fromA: getBlockPosition(blockA.currentIndex),
      toA: getBlockPosition(blockB.currentIndex),
      fromB: getBlockPosition(blockB.currentIndex),
      toB: getBlockPosition(blockA.currentIndex),
      progress: 0,
      callback: callback
    };
    var tmp = blockA.currentIndex;
    blockA.currentIndex = blockB.currentIndex;
    blockB.currentIndex = tmp;
  }

  function updateSwapAnim() {
    swapAnim.progress += 0.07;
    if (swapAnim.progress >= 1) {
      swapAnim.progress = 1;
      var cb = swapAnim.callback;
      swapAnim = null;
      if (cb) cb();
    }
  }

  function getAnimPos(blockIdx) {
    var t = easeInOutCubic(swapAnim.progress);
    if (blockIdx === swapAnim.indices[0]) {
      return {
        x: lerp(swapAnim.fromA.x, swapAnim.toA.x, t),
        y: lerp(swapAnim.fromA.y, swapAnim.toA.y, t)
      };
    } else {
      return {
        x: lerp(swapAnim.fromB.x, swapAnim.toB.x, t),
        y: lerp(swapAnim.fromB.y, swapAnim.toB.y, t)
      };
    }
  }

  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeInOutCubic(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  function triggerFlash() { flashActive = true; flashProgress = 0; }

  return {
    init: init, resize: resize, startLoop: startLoop, stopLoop: stopLoop,
    render: render, indexAtPoint: indexAtPoint, getBlockPosition: getBlockPosition,
    animateSwap: animateSwap, triggerFlash: triggerFlash
  };
})();
