var UI = (function() {
  var screens = {};
  var modals = {};
  var timerEl = null;

  function $(id) { return document.getElementById(id); }

  function init() {
    screens.menu = $('menuScreen');
    screens.game = $('gameScreen');
    modals.preview = $('previewModal');
    modals.complete = $('completeModal');
    modals.history = $('historyModal');
    modals.help = $('helpModal');
    timerEl = $('timer');

    $('btnLevel4').addEventListener('click', function() { Game.startGame(4); });
    $('btnLevel9').addEventListener('click', function() { Game.startGame(9); });
    $('btnLevel16').addEventListener('click', function() { Game.startGame(16); });
    $('btnHistory').addEventListener('click', function() { showHistory(); });
    $('btnHelp').addEventListener('click', function() { showHelp(); });
    $('btnBackMenu').addEventListener('click', function() { Game.backToMenu(); });

    $('btnHint').addEventListener('click', function() { Game.useHint(); });
    $('btnPreview').addEventListener('click', function() { showPreview(); });
    $('btnReset').addEventListener('click', function() { Game.resetLevel(); });

    document.querySelectorAll('.modal-close, .modal-overlay').forEach(function(el) {
      el.addEventListener('click', function(e) {
        if (e.target.classList.contains('modal-overlay') || e.target.classList.contains('modal-close')) {
          closeAllModals();
        }
      });
    });

    $('btnPreviewClose').addEventListener('click', closeAllModals);
    $('btnNext').addEventListener('click', function() { Game.nextLevel(); });
    $('btnMenu').addEventListener('click', function() { closeAllModals(); Game.backToMenu(); });
    $('btnHistoryClose').addEventListener('click', closeAllModals);
    $('btnHelpClose').addEventListener('click', closeAllModals);

    var best4 = Storage.getBestTime(4);
    var best9 = Storage.getBestTime(9);
    var best16 = Storage.getBestTime(16);
    $('best4').textContent = best4 ? formatTime(best4) : '--:--';
    $('best9').textContent = best9 ? formatTime(best9) : '--:--';
    $('best16').textContent = best16 ? formatTime(best16) : '--:--';
  }

  function showScreen(name) {
    Object.keys(screens).forEach(function(k) {
      if (screens[k]) screens[k].classList.add('hidden');
    });
    if (screens[name]) screens[name].classList.remove('hidden');
  }

  function updateTimer() {
    if (!timerEl) return;
    var state = GameState.get();
    timerEl.textContent = formatTime(state.elapsedTime);
  }

  function formatTime(ms) {
    var totalSec = Math.floor(ms / 1000);
    var m = Math.floor(totalSec / 60);
    var s = totalSec % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }

  function updatePoemInfo() {
    var state = GameState.get();
    if (!state.currentPoem) return;
    $('poemTitle').textContent = state.currentPoem.title;
    $('poemMeta').textContent = '[' + state.currentPoem.dynasty + '] ' + state.currentPoem.author;
    $('btnHint').disabled = state.hintUsed;
    var hintLabel = state.hintUsed ? '提示已用' : '单次提示';
    if ($('btnHint').querySelector('.btn-label'))
      $('btnHint').querySelector('.btn-label').textContent = hintLabel;
  }

  function showPreview() {
    var state = GameState.get();
    if (!state.currentPoem) return;
    $('previewTitle').textContent = state.currentPoem.title;
    $('previewAuthor').textContent = '[' + state.currentPoem.dynasty + '] ' + state.currentPoem.author;
    $('previewContent').textContent = splitPoem(state.currentPoem.content);
    openModal('preview');
  }

  function splitPoem(text) {
    if (text.length <= 8) return text;
    var mid = Math.ceil(text.length / 2);
    return text.slice(0, mid) + '\n' + text.slice(mid);
  }

  function showComplete(result) {
    var state = GameState.get();
    $('completeTime').textContent = formatTime(state.elapsedTime);
    $('completeDiff').textContent = (state.difficulty === 4 ? '四言' : state.difficulty === 9 ? '九言' : '长诗') + ' · ' + state.difficulty + '格';
    $('completePoem').textContent = splitPoem(state.currentPoem.content);
    $('completePoemTitle').textContent = state.currentPoem.title + ' · ' + '[' + state.currentPoem.dynasty + '] ' + state.currentPoem.author;
    $('recordFlag').style.display = result.isBest ? 'inline-block' : 'none';
    if (result.isBest) $('completeTime').classList.add('highlight');
    else $('completeTime').classList.remove('highlight');
    openModal('complete');
    setTimeout(function() {
      Animation.initFlowerCanvas($('flowerCanvas'));
      Animation.triggerFlowerBurst();
    }, 50);
  }

  function showHistory() {
    var data = Storage.load();
    $('hBest4').textContent = data.bestTimes['4'] ? formatTime(data.bestTimes['4']) : '--:--';
    $('hBest9').textContent = data.bestTimes['9'] ? formatTime(data.bestTimes['9']) : '--:--';
    $('hBest16').textContent = data.bestTimes['16'] ? formatTime(data.bestTimes['16']) : '--:--';
    $('totalCompleted').textContent = '共通关 ' + data.totalCompleted + ' 次';
    var list = $('historyList');
    list.innerHTML = '';
    if (data.completedPoems.length === 0) {
      list.innerHTML = '<div class="history-empty">暂无通关记录<br/>开始游戏解锁成就吧</div>';
    } else {
      var sorted = data.completedPoems.slice().sort(function(a, b) {
        return new Date(b.completedAt) - new Date(a.completedAt);
      });
      sorted.slice(0, 50).forEach(function(item) {
        var div = document.createElement('div');
        div.className = 'history-item';
        var d = new Date(item.completedAt);
        var dateStr = d.getMonth() + 1 + '月' + d.getDate() + '日';
        div.innerHTML =
          '<div class="history-info">' +
            '<div class="history-title">' + item.title + ' <span style="color:#8B7355;font-weight:400;font-size:13px">·' + item.difficulty + '格</span></div>' +
            '<div class="history-meta">' + item.author + ' · ' + dateStr + '</div>' +
          '</div>' +
          '<div class="history-time">' + formatTime(item.time) + '</div>';
        list.appendChild(div);
      });
    }
    openModal('history');
  }

  function showHelp() {
    openModal('help');
  }

  function openModal(name) {
    closeAllModals();
    if (modals[name]) modals[name].classList.add('active');
  }

  function closeAllModals() {
    Object.keys(modals).forEach(function(k) {
      if (modals[k]) modals[k].classList.remove('active');
    });
  }

  return {
    init: init, showScreen: showScreen, updateTimer: updateTimer,
    updatePoemInfo: updatePoemInfo, showComplete: showComplete,
    formatTime: formatTime, openModal: openModal, closeAllModals: closeAllModals
  };
})();
