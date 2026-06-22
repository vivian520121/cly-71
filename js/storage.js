var Storage = (function() {
  var KEY = 'poem_puzzle_save_v1';

  function getDefault() {
    return {
      completedPoems: [],
      bestTimes: { '4': null, '9': null, '16': null },
      totalCompleted: 0
    };
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return getDefault();
      var data = JSON.parse(raw);
      var def = getDefault();
      return Object.assign(def, data);
    } catch (e) {
      return getDefault();
    }
  }

  function save(data) {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
      return true;
    } catch (e) {
      return false;
    }
  }

  function addComplete(poem, difficulty, time) {
    var data = load();
    var isNew = true;
    var existing = data.completedPoems.find(function(p) {
      return p.poemId === poem.id && p.difficulty === difficulty;
    });
    var isBest = false;
    if (!data.bestTimes[difficulty] || time < data.bestTimes[difficulty]) {
      data.bestTimes[difficulty] = time;
      isBest = true;
    }
    if (existing) {
      if (time < existing.time) existing.time = time;
      existing.completedAt = new Date().toISOString();
      isNew = false;
    } else {
      data.completedPoems.push({
        poemId: poem.id,
        title: poem.title,
        author: poem.author,
        difficulty: difficulty,
        time: time,
        completedAt: new Date().toISOString()
      });
      data.totalCompleted++;
    }
    save(data);
    return { isNew: isNew, isBest: isBest };
  }

  function getBestTime(difficulty) {
    var data = load();
    return data.bestTimes[difficulty] || null;
  }

  function clearAll() {
    localStorage.removeItem(KEY);
  }

  return { load: load, save: save, addComplete: addComplete, getBestTime: getBestTime, clearAll: clearAll };
})();
