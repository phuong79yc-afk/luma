'use strict';

function createLatencyChart(container) {
  const canvas = container.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const tooltip = container.querySelector('output');
  const period = document.querySelector('#period');
  const average = document.querySelector('#average');
  const peak = document.querySelector('#peak');
  const message = document.querySelector('#graph-empty');
  const formatTime = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' });
  let history = [];
  let points = [];
  let selected = -1;
  let failure = false;

  function draw() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const scale = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.scale(scale, scale);
    ctx.font = '700 12px Nunito, sans-serif';
    const dark = document.documentElement.dataset.theme === 'dark';
    ctx.fillStyle = dark ? '#bac9e5' : '#596786';
    const now = Date.now();
    const span = Number(period.value) * 60000;
    const data = history.filter(sample => sample.time >= now - span);
    const values = data.map(sample => sample.value);
    const max = Math.max(0, ...values);
    const step = Math.max(5, Math.ceil(max / 16) * 5);
    tooltip.hidden = true;
    average.textContent = '';
    peak.textContent = '';
    points = [];
    if (!data.length) {
      message.hidden = false;
      message.textContent = failure ? 'Chưa có số liệu độ trễ.' : 'Đang nhận số liệu…';
      return;
    }
    const mean = Math.round(values.reduce((sum, v) => sum + v, 0) / data.length);
    average.textContent = 'Trung bình ' + mean + ' ms';
    peak.textContent = 'Cao nhất ' + max + ' ms';
    message.hidden = true;
    const left = ctx.measureText(step * 4 + ' ms').width + 12;
    const right = width - 18;
    const bottom = height - 25;
    const top = 10;
    for (let i = 0; i <= 4; i++) {
      const y = bottom - (bottom-top) * i / 4;
      ctx.textAlign = 'left';
      ctx.fillText(i * step + ' ms', 0, y + 4);
      ctx.strokeStyle = dark ? '#445879' : '#e4e9f6';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(left, y);
      ctx.lineTo(right, y);
      ctx.stroke();
    }
    ctx.textAlign = 'center';
    const ticks = width < 380 ? 3 : 5;
    for (let i = 0; i <= ticks; i++) {
      const time = now - span + span * i / ticks;
      ctx.fillText(formatTime.format(time),left + (right-left)*i/ticks,height - 2);
    }
    points = data.map(item => ({
      ...item,
      x: right - (now-item.time)*(right-left)/span,
      y: bottom - (bottom-top)*item.value/(4*step)
    }));
    const shade = ctx.createLinearGradient(0, top, 0, bottom);
    shade.addColorStop(0, '#5e7df856');
    shade.addColorStop(1, '#859dff08');
    ctx.setLineDash([]);
    ctx.lineWidth = 2.8;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const line = dark ? '#8cafff' : '#4b63ea';
    function dot(point, color) {
      ctx.beginPath();
      ctx.arc(point.x,point.y,5,0,Math.PI*2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.stroke();
    }
    // A break in sampling is a gap, not a measured line.
    let start = 0;
    while (start < points.length) {
      let end = start;
      ctx.beginPath();
      ctx.moveTo(points[start].x,points[start].y);
      while (end+1 < points.length && points[end+1].time - points[end].time < 45000) {
        const a = points[end];
        const b = points[++end];
        const middle = (a.x + b.x)/2;
        ctx.bezierCurveTo(middle,a.y,middle,b.y,b.x,b.y);
      }
      ctx.strokeStyle = line;
      ctx.stroke();
      ctx.lineTo(points[end].x,bottom);
      ctx.lineTo(points[start].x,bottom);
      ctx.closePath();
      ctx.fillStyle = shade;
      ctx.fill();
      dot(points[end],line);
      start = end+1;
    }
    dot(points[values.indexOf(max)],'#fa9464');
    const point = points[selected];
    if (point) {
      ctx.lineWidth = 1;
      ctx.strokeStyle = '#8598ef';
      ctx.beginPath();
      ctx.moveTo(point.x, point.y);
      ctx.lineTo(point.x, bottom);
      ctx.stroke();
      ctx.lineWidth = 2.6;
      dot(point,line);
      tooltip.textContent = new Date(point.time).toLocaleTimeString('vi-VN') + ' · ' + point.value + ' ms';
      tooltip.hidden = false;
      tooltip.style.left = Math.max(0,Math.min(point.x-65,width-tooltip.offsetWidth))+'px';
      tooltip.style.top = (point.y < 40 ? point.y+12 : point.y-43)+'px';
    }
  }

  canvas.addEventListener('pointermove', event => {
    if (!points.length) return;
    const x = event.offsetX;
    const closest = points.reduce((a,b) => Math.abs(x-a.x) < Math.abs(x-b.x) ? a : b);
    const index = points.indexOf(closest);
    if (index !== selected) {
      selected = index;
      draw();
    }
  });
  container.addEventListener('keydown', event => {
    if (!['ArrowLeft','ArrowRight'].includes(event.key) || !points.length) return;
    event.preventDefault();
    const delta = event.key === 'ArrowLeft' ? -1 : 1;
    selected = selected < 0 ? points.length-1 : Math.max(0,Math.min(points.length-1,selected+delta));
    draw();
  });
  function reset() {
    selected = -1;
    draw();
  }
  container.addEventListener('pointerleave', reset);
  container.addEventListener('blur', reset);
  period.addEventListener('change', reset);
  new MutationObserver(reset).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  new ResizeObserver(draw).observe(container);
  document.fonts.ready.then(draw);
  return {
    update(ping, time = Date.now()) {
      failure = !Number.isFinite(ping) || ping < 0;
      history = history.filter(sample => sample.time >= time-1800000);
      if (!failure) {
        const last = history.at(-1);
        if (last && time - last.time < 5000) history.pop();
        history.push({ value: Math.round(ping), time });
      }
      reset();
    },
    seed(samples) {
      history = samples;
      reset();
    }
  };
}
