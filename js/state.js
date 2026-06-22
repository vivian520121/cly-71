var GameState = (function() {
  var state = {
    currentScreen: 'menu',
    difficulty: 4,
    currentPoem: null,
    blocks: [],
    selectedBlock: null,
    dragBlock: null,
    dragOffset: { x: 0, y: 0 },
    dragPos: { x: 0, y: 0 },
    isDragging: false,
    startTime: 0,
    elapsedTime: 0,
    timerInterval: null,
    hintUsed: false,
    hintBlockIndex: -1,
    previewOpen: false,
    isComplete: false,
    completedIds: [],
    canvasSize: { cols: 0, rows: 0, cellW: 0, cellH: 0 }
  };

  function get() { return state; }

  function set(partial) {
    Object.assign(state, partial);
  }

  function resetForNewGame() {
    state.selectedBlock = null;
    state.dragBlock = null;
    state.isDragging = false;
    state.elapsedTime = 0;
    state.hintUsed = false;
    state.hintBlockIndex = -1;
    state.previewOpen = false;
    state.isComplete = false;
    if (state.timerInterval) {
      clearInterval(state.timerInterval);
      state.timerInterval = null;
    }
  }

  function startTimer() {
    state.startTime = Date.now();
    state.timerInterval = setInterval(function() {
      state.elapsedTime = Date.now() - state.startTime;
      if (window.UI) UI.updateTimer();
    }, 100);
  }

  function stopTimer() {
    if (state.timerInterval) {
      clearInterval(state.timerInterval);
      state.timerInterval = null;
    }
    state.elapsedTime = Date.now() - state.startTime;
  }

  return { get: get, set: set, resetForNewGame: resetForNewGame, startTimer: startTimer, stopTimer: stopTimer };
})();
