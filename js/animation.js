var Animation = (function() {
  var inkParticles = [];
  var flowerParticles = [];
  var flowerCanvas = null;
  var flowerCtx = null;
  var flowerRAF = null;

  function createInkParticle(x, y) {
    inkParticles.push({
      x: x + (Math.random() - 0.5) * 8,
      y: y + (Math.random() - 0.5) * 8,
      r: Math.random() * 6 + 3,
      maxR: Math.random() * 14 + 10,
      alpha: 0.35 + Math.random() * 0.2,
      life: 1,
      decay: 0.025 + Math.random() * 0.015
    });
  }

  function emitInkTrail(x, y) {
    for (var i = 0; i < 3; i++) {
      createInkParticle(x, y);
    }
  }

  function updateAndDrawInk(ctx) {
    for (var i = inkParticles.length - 1; i >= 0; i--) {
      var p = inkParticles[i];
      p.r += (p.maxR - p.r) * 0.05;
      p.life -= p.decay;
      if (p.life <= 0) { inkParticles.splice(i, 1); continue; }
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(44, 44, 44, ' + (p.alpha * p.life) + ')';
      ctx.fill();
    }
  }

  function clearInk() { inkParticles.length = 0; }

  function initFlowerCanvas(canvasEl) {
    flowerCanvas = canvasEl;
    flowerCtx = canvasEl.getContext('2d');
    resizeFlower();
    window.addEventListener('resize', resizeFlower);
  }

  function resizeFlower() {
    if (!flowerCanvas) return;
    var rect = flowerCanvas.getBoundingClientRect();
    flowerCanvas.width = rect.width * (window.devicePixelRatio || 1);
    flowerCanvas.height = rect.height * (window.devicePixelRatio || 1);
    flowerCtx.setTransform(window.devicePixelRatio || 1, 0, 0, window.devicePixelRatio || 1, 0, 0);
  }

  function triggerFlowerBurst() {
    flowerParticles.length = 0;
    resizeFlower();
    var w = flowerCanvas.clientWidth;
    var h = flowerCanvas.clientHeight;
    var cx = w / 2, cy = h / 2;
    var colors = ['rgba(178, 34, 34, 0.85)', 'rgba(205, 92, 92, 0.75)', 'rgba(139, 69, 19, 0.65)', 'rgba(93, 123, 93, 0.6)'];
    for (var f = 0; f < 6; f++) {
      var angle = (Math.PI * 2 * f) / 6 + Math.random() * 0.3;
      var dist = 30 + Math.random() * 50;
      spawnFlower(cx + Math.cos(angle) * dist * 0.3, cy + Math.sin(angle) * dist * 0.3, 40 + Math.random() * 40, 6 + Math.floor(Math.random() * 4), colors[f % colors.length], 300 + f * 120);
    }
    for (var i = 0; i < 20; i++) {
      flowerParticles.push({
        type: 'dot',
        x: cx + (Math.random() - 0.5) * w * 0.8,
        y: cy + (Math.random() - 0.5) * h * 0.8,
        r: 1 + Math.random() * 3,
        alpha: 0,
        maxAlpha: 0.3 + Math.random() * 0.5,
        delay: Math.random() * 400,
        life: 2000,
        start: Date.now()
      });
    }
    if (flowerRAF) cancelAnimationFrame(flowerRAF);
    var startT = Date.now();
    function loop() {
      drawFlowers();
      if (Date.now() - startT < 3500) flowerRAF = requestAnimationFrame(loop);
    }
    loop();
  }

  function spawnFlower(cx, cy, maxSize, petals, color, delay) {
    flowerParticles.push({
      type: 'flower',
      x: cx, y: cy,
      size: 0, maxSize: maxSize,
      petals: petals,
      rotation: Math.random() * Math.PI * 2,
      color: color,
      alpha: 0, maxAlpha: parseFloat(color.match(/[\d.]+\)/)[0]),
      delay: delay,
      start: Date.now()
    });
  }

  function drawFlowers() {
    var now = Date.now();
    var ctx = flowerCtx;
    var w = flowerCanvas.clientWidth;
    var h = flowerCanvas.clientHeight;
    ctx.clearRect(0, 0, w, h);
    for (var i = flowerParticles.length - 1; i >= 0; i--) {
      var p = flowerParticles[i];
      var t = now - p.start - p.delay;
      if (t < 0) continue;
      if (p.type === 'flower') {
        var progress = Math.min(t / 2000, 1);
        var ease = 1 - Math.pow(1 - progress, 3);
        p.size = p.maxSize * ease;
        p.alpha = p.maxAlpha * (progress < 0.8 ? 1 : 1 - (progress - 0.8) * 5);
        if (progress >= 1) {
          p.alpha -= 0.005;
          if (p.alpha <= 0) { flowerParticles.splice(i, 1); continue; }
        }
        drawPetalFlower(ctx, p.x, p.y, p.size, p.petals, p.rotation, p.color.replace(/[\d.]+\)/, p.alpha.toFixed(3) + ')'));
      } else if (p.type === 'dot') {
        var lifeT = t / p.life;
        if (lifeT >= 1) { flowerParticles.splice(i, 1); continue; }
        p.alpha = lifeT < 0.3 ? lifeT / 0.3 * p.maxAlpha : p.maxAlpha * (1 - (lifeT - 0.3) / 0.7);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(44, 44, 44, ' + p.alpha + ')';
        ctx.fill();
      }
    }
  }

  function drawPetalFlower(ctx, cx, cy, size, petals, rotation, color) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rotation);
    for (var i = 0; i < petals; i++) {
      ctx.rotate((Math.PI * 2) / petals);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      var cp1x = size * 0.3, cp1y = -size * 0.2;
      var cp2x = size * 0.6, cp2y = -size * 0.7;
      var ex = 0, ey = -size;
      ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, ex, ey);
      ctx.bezierCurveTo(-cp2x, cp2y, -cp1x, cp1y, 0, 0);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = 'rgba(139, 69, 19, 0.3)';
      ctx.lineWidth = 0.5;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.12, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(218, 165, 32, 0.9)';
    ctx.fill();
    ctx.restore();
  }

  function drawSuccessFlash(ctx, w, h, progress) {
    var alpha = Math.sin(progress * Math.PI) * 0.2;
    ctx.fillStyle = 'rgba(178, 34, 34, ' + alpha + ')';
    ctx.fillRect(0, 0, w, h);
  }

  return {
    emitInkTrail: emitInkTrail,
    updateAndDrawInk: updateAndDrawInk,
    clearInk: clearInk,
    initFlowerCanvas: initFlowerCanvas,
    triggerFlowerBurst: triggerFlowerBurst,
    drawSuccessFlash: drawSuccessFlash
  };
})();
