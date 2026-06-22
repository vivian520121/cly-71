var Drag = (function() {
  var canvas = null;
  var clickMode = false;
  var lastTapTime = 0;

  function init(canvasEl) {
    canvas = canvasEl;
    canvas.addEventListener('mousedown', onPointerDown);
    canvas.addEventListener('mousemove', onPointerMove);
    document.addEventListener('mouseup', onPointerUp);
    canvas.addEventListener('touchstart', onTouchStart, { passive: false });
    canvas.addEventListener('touchmove', onTouchMove, { passive: false });
    document.addEventListener('touchend', onTouchEnd);
  }

  function getCanvasPos(e) {
    var rect = canvas.getBoundingClientRect();
    var clientX = e.clientX !== undefined ? e.clientX : (e.touches && e.touches[0] ? e.touches[0].clientX : e.changedTouches[0].clientX);
    var clientY = e.clientY !== undefined ? e.clientY : (e.touches && e.touches[0] ? e.touches[0].clientY : e.changedTouches[0].clientY);
    return { x: clientX - rect.left, y: clientY - rect.top };
  }

  function onPointerDown(e) {
    var state = GameState.get();
    if (state.isComplete) return;
    var pos = getCanvasPos(e);
    var idx = Render.indexAtPoint(pos.x, pos.y);
    if (idx === -1) return;
    var block = state.blocks[idx];
    if (!block) return;
    state.dragBlock = idx;
    state.dragPos = { x: pos.x, y: pos.y };
    state.dragStartPos = { x: pos.x, y: pos.y };
    state.dragMoved = false;
    state.isDragging = true;
    canvas.classList.add('dragging');
    Animation.emitInkTrail(pos.x, pos.y);
  }

  function onPointerMove(e) {
    var state = GameState.get();
    if (!state.isDragging || state.dragBlock === null) return;
    var pos = getCanvasPos(e);
    state.dragPos = { x: pos.x, y: pos.y };
    var dx = pos.x - state.dragStartPos.x;
    var dy = pos.y - state.dragStartPos.y;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) state.dragMoved = true;
    if (Math.random() < 0.6) Animation.emitInkTrail(pos.x, pos.y);
  }

  function onPointerUp(e) {
    var state = GameState.get();
    if (!state.isDragging || state.dragBlock === null) return;
    var pos = getCanvasPos(e);
    var cs = state.canvasSize;
    pos.x = Math.max(0, Math.min(pos.x, cs.width - 1));
    pos.y = Math.max(0, Math.min(pos.y, cs.height - 1));
    var targetIdx = Render.indexAtPoint(pos.x, pos.y);
    var dragIdx = state.dragBlock;

    if (!state.dragMoved) {
      handleBlockClick(dragIdx);
    } else if (targetIdx !== -1 && targetIdx !== dragIdx) {
      performSwap(dragIdx, targetIdx);
    }
    state.isDragging = false;
    state.dragBlock = null;
    canvas.classList.remove('dragging');
  }

  function onTouchStart(e) {
    e.preventDefault();
    if (e.touches.length > 0) onPointerDown(e.touches[0]);
  }

  function onTouchMove(e) {
    e.preventDefault();
    if (e.touches.length > 0) onPointerMove(e.touches[0]);
  }

  function onTouchEnd(e) {
    e.preventDefault();
    if (e.changedTouches.length > 0) onPointerUp(e.changedTouches[0]);
  }

  function handleBlockClick(idx) {
    var state = GameState.get();
    if (state.selectedBlock === null) {
      state.selectedBlock = idx;
    } else if (state.selectedBlock === idx) {
      state.selectedBlock = null;
    } else {
      performSwap(state.selectedBlock, idx);
      state.selectedBlock = null;
    }
  }

  function performSwap(idxA, idxB) {
    var state = GameState.get();
    if (state.hintBlockIndex === idxA || state.hintBlockIndex === idxB) {
      state.hintBlockIndex = -1;
    }
    Render.animateSwap(idxA, idxB, function() {
      Game.checkCompletion();
    });
  }

  return { init: init };
})();
