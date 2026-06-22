var Game = (function() {
  function init() {
    Render.init(document.getElementById('gameCanvas'));
    Drag.init(document.getElementById('gameCanvas'));
    UI.init();
    UI.showScreen('menu');
    Render.startLoop();
  }

  function shuffle(array) {
    var arr = array.slice();
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
    }
    return arr;
  }

  function createBlocks(poem) {
    var chars = poem.content.split('');
    var n = chars.length;
    var indices = [];
    for (var i = 0; i < n; i++) indices.push(i);
    var shuffled = shuffle(indices);
    var isAllSame = shuffled.every(function(v, k) { return v === k; });
    if (isAllSame && n > 1) {
      var t = shuffled[0]; shuffled[0] = shuffled[1]; shuffled[1] = t;
    }
    var blocks = [];
    for (var k = 0; k < n; k++) {
      blocks.push({
        char: chars[k],
        correctIndex: k,
        currentIndex: shuffled.indexOf(k)
      });
    }
    return blocks;
  }

  function startGame(difficulty) {
    var state = GameState.get();
    GameState.resetForNewGame();
    state.difficulty = difficulty;
    state.currentPoem = getRandomPoem(difficulty, state.completedIds);
    state.blocks = createBlocks(state.currentPoem);
    state.currentScreen = 'playing';
    Render.resize();
    UI.showScreen('game');
    UI.updatePoemInfo();
    UI.updateTimer();
    Animation.clearInk();
    GameState.startTimer();
  }

  function resetLevel() {
    var state = GameState.get();
    if (!state.currentPoem) return;
    GameState.stopTimer();
    GameState.resetForNewGame();
    state.blocks = createBlocks(state.currentPoem);
    state.currentScreen = 'playing';
    UI.updatePoemInfo();
    UI.updateTimer();
    Animation.clearInk();
    GameState.startTimer();
  }

  function nextLevel() {
    UI.closeAllModals();
    var state = GameState.get();
    startGame(state.difficulty);
  }

  function backToMenu() {
    var state = GameState.get();
    GameState.stopTimer();
    GameState.resetForNewGame();
    state.currentScreen = 'menu';
    state.currentPoem = null;
    state.blocks = [];
    Animation.clearInk();
    UI.showScreen('menu');
    var best4 = Storage.getBestTime(4);
    var best9 = Storage.getBestTime(9);
    var best16 = Storage.getBestTime(16);
    document.getElementById('best4').textContent = best4 ? UI.formatTime(best4) : '--:--';
    document.getElementById('best9').textContent = best9 ? UI.formatTime(best9) : '--:--';
    document.getElementById('best16').textContent = best16 ? UI.formatTime(best16) : '--:--';
  }

  function useHint() {
    var state = GameState.get();
    if (state.hintUsed || state.isComplete) return;
    var wrongBlocks = [];
    for (var i = 0; i < state.blocks.length; i++) {
      if (state.blocks[i].currentIndex !== state.blocks[i].correctIndex) {
        wrongBlocks.push(i);
      }
    }
    if (wrongBlocks.length === 0) return;
    var blockIdx = wrongBlocks[Math.floor(Math.random() * wrongBlocks.length)];
    var block = state.blocks[blockIdx];
    var correctIdx = block.correctIndex;
    var currentAtCorrectIdx = -1;
    for (var j = 0; j < state.blocks.length; j++) {
      if (state.blocks[j].currentIndex === correctIdx) {
        currentAtCorrectIdx = j;
        break;
      }
    }
    if (currentAtCorrectIdx !== -1 && currentAtCorrectIdx !== blockIdx) {
      Render.animateSwap(blockIdx, currentAtCorrectIdx, function() {
        state.hintBlockIndex = blockIdx;
        setTimeout(function() { state.hintBlockIndex = -1; }, 2000);
        checkCompletion();
      });
    }
    state.hintUsed = true;
    UI.updatePoemInfo();
  }

  function checkCompletion() {
    var state = GameState.get();
    if (state.isComplete) return;
    var allCorrect = state.blocks.every(function(b) {
      return b.currentIndex === b.correctIndex;
    });
    if (allCorrect) {
      state.isComplete = true;
      GameState.stopTimer();
      Render.triggerFlash();
      var result = Storage.addComplete(state.currentPoem, state.difficulty, state.elapsedTime);
      state.completedIds.push(state.currentPoem.id);
      setTimeout(function() {
        UI.showComplete(result);
      }, 600);
    }
  }

  return {
    init: init, startGame: startGame, resetLevel: resetLevel,
    nextLevel: nextLevel, backToMenu: backToMenu,
    useHint: useHint, checkCompletion: checkCompletion
  };
})();

document.addEventListener('DOMContentLoaded', function() {
  Game.init();
});
