'use strict';

// The curved props share one transparent WebGL canvas. Coordinates are in a
// square around the character, with a separate rotation and depth per prop.
function createOrnaments(canvas) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, powerPreference: 'low-power' });
  if (!gl) return null;
  const program = gl.createProgram();
  const shader = (type, source) => {
    const part = gl.createShader(type);
    gl.shaderSource(part, source);
    gl.compileShader(part);
    if (!gl.getShaderParameter(part, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(part));
    gl.attachShader(program, part);
    gl.deleteShader(part);
  };
  shader(gl.VERTEX_SHADER, `
    attribute vec3 point;
    attribute vec3 normal;
    uniform vec3 center;
    uniform vec3 turn;
    varying vec3 n;
    varying vec3 p;
    void main() {
      vec3 s = sin(turn), c = cos(turn);
      mat3 x = mat3(1,0,0,0,c.x,s.x,0,-s.x,c.x);
      mat3 y = mat3(c.y,0,-s.y,0,1,0,s.y,0,c.y);
      mat3 z = mat3(c.z,s.z,0,-s.z,c.z,0,0,0,1);
      mat3 spin = z*y*x;
      n = spin*normal;
      p = spin*point;
      float depth = 1.0-p.z*0.0012;
      vec2 screen = center.xy + p.xy*center.z/depth;
      gl_Position = vec4(screen.x/500.0-1.0,1.0-screen.y/500.0,-p.z*.003,1.);
    }`);
  shader(gl.FRAGMENT_SHADER, `
    precision mediump float;
    uniform vec3 paint;
    varying vec3 n;
    varying vec3 p;
    void main() {
      vec3 normal = normalize(n);
      if(normal.z<0.) normal *= -1.;
      vec3 l = normalize(vec3(-.36,-.75,.62));
      float light = dot(normal,l)*.5+.5;
      float gloss = max(0.,dot(normal,normalize(vec3(-.3,-.55,.8))));
      float edge = pow(1.-max(0.,normal.z),2.);
      vec3 tint = paint * mix(vec3(.61,.52,.78),vec3(1.24,1.17,1.14),light);
      tint += vec3(.12,.09,.12)*pow(gloss,7.)+vec3(.42,.36,.34)*pow(gloss,36.);
      tint += vec3(.34,.39,.46)*edge+vec3(.12,.075,.07)*max(0.,normal.x);
      gl_FragColor = vec4(tint,1.);
    }`);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  const center = gl.getUniformLocation(program, 'center');
  const turn = gl.getUniformLocation(program, 'turn');
  const paint = gl.getUniformLocation(program, 'paint');
  const point = gl.getAttribLocation(program, 'point');
  const normal = gl.getAttribLocation(program, 'normal');
  gl.enableVertexAttribArray(point);
  gl.enableVertexAttribArray(normal);

  function mesh(position, color, steps = 64) {
    const vertices = [];
    const indices = [];
    const bands = 28;
    const difference = (a, b) => a.map((value,i) => value-b[i]);
    for (let j=0; j<=bands; j++) {
      const phi = Math.PI * (j/bands - .5);
      for (let i=0; i<=steps; i++) {
        const a = i*2*Math.PI/steps;
        const b = phi*.999;
        const [x,y,z] = difference(position(a+.001,b), position(a-.001,b));
        const [u,v,w] = difference(position(a,b+.001), position(a,b-.001));
        const direction = [y*w-z*v,z*u-x*w,x*v-y*u];
        const length = Math.hypot(...direction) || 1;
        vertices.push(...position(a,phi), ...direction.map(k => k/length));
        if (i<steps && j<bands) {
          const start = j*(steps+1)+i;
          const end = start+steps+1;
          indices.push(start,start+1,end,end,start+1,end+1);
        }
      }
    }
    const vb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,vb);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
    const ib = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
    return () => {
      gl.bindBuffer(gl.ARRAY_BUFFER,vb);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);
      gl.vertexAttribPointer(point,3,gl.FLOAT,false,24,0);
      gl.vertexAttribPointer(normal,3,gl.FLOAT,false,24,12);
      gl.uniform3fv(paint,color);
      gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
    };
  }

  const {sin,cos,sign,abs} = Math;
  function rounded(x,y,z,w,h,d,power,angle,color) {
    const curve = v => sign(v)*abs(v)**power;
    return mesh((a,b) => {
      const u = w*curve(cos(a)*cos(b));
      const v = h*curve(sin(a)*cos(b));
      return [x+cos(angle)*u-sin(angle)*v,y+sin(angle)*u+cos(angle)*v,z+d*curve(sin(b))];
    },color,40);
  }
  const lilac = [.32,.57,1];
  const azure = [.12,.48,.99];
  const white = [1,1,1];
  const gold = [1,.71,.16];
  const cobalt = [.14,.36,1];
  const music = [
    rounded(-31,30,0,26,20,18,.89,-.44,lilac),
    rounded(34,15,0,26,20,18,.89,-.44,lilac),
    rounded(-15,-8,0,9,40,9,.46,0,lilac),
    rounded(50,-24,0,9,40,9,.46,0,lilac),
    rounded(17,-48,0,44,13,11,.41,-.24,lilac)
  ];
  const chat = [
    rounded(0,0,0,66,49,33,.68,0,azure),
    rounded(-24,40,0,12,23,11,.85,.56,azure),
    ...[-28,0,28].map(x=>rounded(x,0,31,8,8,5,1,0,white))
  ];
  const star = [mesh((a,b) => {
    const r = (44+11*sin(5*a)+1.5*sin(10*a-Math.PI/2))*cos(b);
    return [r*cos(a),r*sin(a),21*sin(b)];
  },gold,90)];
  const heart = [mesh((a,b) => {
    const x = 16*sin(a)**3;
    const y = -(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a));
    return [x*3*cos(b),y*3*cos(b),25*sin(b)];
  },cobalt,90)];
  const ball = [rounded(0,0,0,10,10,10,1,0,white)];
  const pearl = [rounded(0,0,0,10,10,10,1,0,gold)];
  const props = [
    [music,175,222,1.15,-.31], [chat,827,232,1.14,.19],
    [heart,832,785,1.00,.22], [star,142,746,1.07,-.22],
    [star,674,94,.54,.16], [ball,96,415,.88,0],
    [ball,918,411,.6,0], [pearl,910,660,.94,0], [ball,341,839,1.1,0]
  ];
  return (t,dx,dy,pop) => {
    const size = Math.min(1450,Math.ceil(canvas.clientWidth*Math.min(devicePixelRatio,2)));
    if (size && canvas.width !== size) {
      canvas.width = canvas.height = size;
      gl.viewport(0,0,size,size);
    }
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    props.forEach(([objects,x,y,r,spin], i) => {
      const phase = t + i*1.44;
      const depth = (i%3+1)*12;
      const move = dx*depth + (x-500)*pop*.09;
      const rise = dy*depth + (y-500)*pop*.09;
      gl.uniform3f(center,x+move+9*cos(phase),y+rise+13*sin(phase*1.25),r*(1+pop*.12));
      gl.uniform3f(turn,.18*sin(phase)+dy*.24,.37*cos(phase*.8)+dx*.36,spin+.12*sin(phase*.89)+pop*.16);
      for (const draw of objects) draw();
    });
  };
}

function animateScene() {
  const stage = select('.scene');
  const mascot = select('.mascot');
  const control = select('.motion');
  const canvas = select('#ornaments');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = reduce.matches;
  let draw;
  try {
    draw = createOrnaments(canvas);
  } catch (error) {
    console.warn('WebGL', error);
  }
  if (!draw) canvas.classList.add('fallback');
  let pointerX = 0, pointerY = 0, x = 0, y = 0;
  let running = false, visible = true, frame = 0, clock = 0, last = 0, pop = 0;
  const hero = select('#home');
  const greeting = select('#greeting');
  const tips = ['Gõ /help để xem lệnh nhé!', 'Nghe nhạc với /music play', 'Thử vẽ cùng /image nhé!', 'Đi câu với /play fish nào!'];
  let tip = 0, timer;
  mascot.addEventListener('click', () => {
    greeting.textContent = tips[tip];
    tip = (tip+1)%tips.length;
    pop = paused ? 0 : 1;
    clearTimeout(timer);
    timer = setTimeout(() => { greeting.textContent = ''; },3400);
  });
  hero.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch' || paused) return;
    const box = hero.getBoundingClientRect();
    pointerX = event.clientX/box.width*2-1;
    pointerY = (event.clientY-box.top)/box.height*2-1;
  });
  hero.addEventListener('pointerleave', () => { pointerX = pointerY = 0; });

  function render(now) {
    const dt = Math.min(.05,(now-last)/1000);
    last = now;
    if (running) clock += dt;
    x += (pointerX-x)*.075;
    y += (pointerY-y)*.075;
    pop *= Math.exp(-dt*4);
    stage.style.setProperty('--dx',-x*9+'px');
    stage.style.setProperty('--dy',-y*8-pop*18+'px');
    stage.style.setProperty('--turn',x*11+'deg');
    stage.style.setProperty('--tilt',-y*7+'deg');
    draw?.(clock,x,y,pop);
    if (running) frame = requestAnimationFrame(render);
  }
  function update() {
    document.body.classList.toggle('paused',paused);
    control.title = paused ? 'Bật chuyển động' : 'Tạm dừng chuyển động';
    control.setAttribute('aria-label',control.title);
    cancelAnimationFrame(frame);
    running = !paused && visible && !document.hidden && !movie.open;
    if (!running) x = y = pointerX = pointerY = pop = 0;
    render(performance.now());
  }
  control.addEventListener('click', () => { paused = !paused; update(); });
  reduce.addEventListener('change', () => { paused = reduce.matches; update(); });
  document.addEventListener('visibilitychange', update);
  new MutationObserver(update).observe(movie,{attributes:true,attributeFilter:['open']});
  new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    update();
  }).observe(stage);
  canvas.addEventListener('webglcontextlost', () => { canvas.classList.add('fallback'); draw = null; });
  update();
}
animateScene();
