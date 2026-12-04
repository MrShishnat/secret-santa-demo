export function fireworks(dialog) {
  const canvas = dialog.querySelector('canvas');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let animationFrame = 0;
  function stopFireworks() {
    cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
  }

  function startFireworks() {
    if (reducedMotion.matches) return;
    const context = canvas.getContext('2d');
    if (!context) return;

    const {width, height} = canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.scale(ratio, ratio);
    context.lineCap = 'round';

    const bursts = [[.18, .19, .32], [.82, .22, .58], [.12, .72, .79], [.86, .73, 1.03], [.51, .12, 1.21]];
    const colors = ['#ffe29b', '#ff828e', '#97edbc', '#fcf2d5', '#efa95f'];
    const speed = Math.min(210, Math.max(100, width * .37));
    const particles = bursts.flatMap(([x, y, delay], burst) => Array.from({length: 32}, (_, point) => {
      const angle = point / 32 * Math.PI * 2 + Math.random() * .18;
      const velocity = speed * (.55 + Math.random() * .65);
      return {
        x: x * width, y: y * height, delay, life: .82 + Math.random() * .58,
        vx: Math.cos(angle) * velocity, vy: Math.sin(angle) * velocity,
        color: colors[(burst + point % 3) % colors.length], size: 1 + Math.random() * 1.5,
      };
    }));

    const started = performance.now();
    function draw(now) {
      const elapsed = (now - started) / 1000;
      context.clearRect(0, 0, width, height);
      if (elapsed >= 2.7 || reducedMotion.matches) {
        animationFrame = 0;
        return;
      }
      for (const spark of particles) {
        const age = elapsed - spark.delay;
        if (age < 0 || age >= spark.life) continue;
        const distance = age / (1 + age * 1.1);
        const x = spark.x + spark.vx * distance;
        const y = spark.y + spark.vy * distance + 48 * age * age;
        const tail = Math.min(distance, .045);
        context.globalAlpha = (1 - age / spark.life) ** 1.4;
        context.strokeStyle = spark.color;
        context.lineWidth = spark.size;
        context.beginPath();
        context.moveTo(x - spark.vx * tail, y - (spark.vy + 96 * age) * tail);
        context.lineTo(x, y);
        context.stroke();
      }
      animationFrame = requestAnimationFrame(draw);
    }
    animationFrame = requestAnimationFrame(draw);
  }

  dialog.addEventListener('close', stopFireworks, {once: true});
  startFireworks();
}
