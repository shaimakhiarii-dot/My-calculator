const exprEl = document.getElementById('expr');
const resultEl = document.getElementById('result');
const mascot = document.getElementById('mascot');
const historyEl = document.getElementById('history');
const histEmpty = document.getElementById('histEmpty');
const histBtn = document.getElementById('histBtn');
const themeBtn = document.getElementById('themeBtn');
const soundBtn = document.getElementById('soundBtn');
const degBtn = document.getElementById('degBtn');

let expr = '';
let isDeg = true;
let soundOn = true;
let history = [];
let justEvaluated = false;

// ---------- Sound ----------
let audioCtx = null;
function beep(freq, dur, type='sine', vol=0.05){
  if(!soundOn) return;
  try{
    if(!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.value = vol;
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
    osc.stop(audioCtx.currentTime + dur);
  }catch(e){}
}
function chime(){
  beep(660,0.12,'triangle',0.06);
  setTimeout(()=>beep(880,0.18,'triangle',0.06),110);
  setTimeout(()=>beep(1100,0.22,'triangle',0.05),220);
}
function sadBeep(){
  beep(220,0.25,'sawtooth',0.05);
}

// ---------- Mascot & sparkles ----------
function setMascot(mood){
  mascot.classList.remove('happy','sad');
  if(mood){
    void mascot.offsetWidth;
    mascot.classList.add(mood);
  }
}
function sparkleBurst(){
  const wrap = mascot.parentElement;
  for(let i=0;i<6;i++){
    const s = document.createElement('span');
    s.className = 'sparkle';
    const angle = Math.random()*Math.PI*2;
    const dist = 40+Math.random()*30;
    s.style.setProperty('--dx', Math.cos(angle)*dist+'px');
    s.style.setProperty('--dy', Math.sin(angle)*dist - 20+'px');
    s.style.background = ['#7FE9D0','#FF8FC7','#B18AFF','#FFD3A8'][i%4];
    s.style.left = '50%';
    s.style.top = '10px';
    wrap.appendChild(s);
    requestAnimationFrame(()=> s.classList.add('go'));
    setTimeout(()=> s.remove(), 950);
  }
}

// ---------- Display ----------
function prettify(str){
  return str
    .replaceAll('*','\u00d7')
    .replaceAll('/','\u00f7')
    .replaceAll('sqrt(','\u221a(')
    .replaceAll('pi','\u03c0');
}
function updateDisplay(){
  exprEl.textContent = expr ? prettify(expr) : '\u00a0';
}

function pressKey(el){
  el.style.transform = 'translateY(3px) scale(.96)';
  setTimeout(()=> el.style.transform = '', 120);
}

function addToExpr(val){
  if(justEvaluated && /^[0-9.]/.test(val)){
    expr = '';
    resultEl.textContent = '0';
  }
  justEvaluated = false;
  expr += val;
  updateDisplay();
  setMascot(null);
  beep(520,0.06,'square',0.035);
}

document.querySelectorAll('[data-num]').forEach(btn=>{
  btn.addEventListener('click',()=>{
    pressKey(btn);
    addToExpr(btn.dataset.num);
  });
});
document.querySelectorAll('[data-op]').forEach(btn=>{
  btn.addEventListener('click',()=>{
    pressKey(btn);
    addToExpr(btn.dataset.op);
  });
});

document.getElementById('clearBtn').addEventListener('click',()=>{
  expr = '';
  resultEl.textContent = '0';
  updateDisplay();
  setMascot(null);
  beep(300,0.08,'square',0.04);
});

document.getElementById('delBtn').addEventListener('click',()=>{
  expr = expr.slice(0,-1);
  updateDisplay();
  beep(400,0.05,'square',0.03);
});

function safeEval(raw){
  let s = raw;
  s = s.replaceAll('^','**');
  s = s.replace(/(?<![a-zA-Z])e(?![a-zA-Z])/g,'Math.E');
  s = s.replaceAll('pi','Math.PI');
  s = s.replace(/sin\(([^()]*)\)/g, (m,g)=> `Math.sin(RADFN(${g}))`);
  s = s.replace(/cos\(([^()]*)\)/g, (m,g)=> `Math.cos(RADFN(${g}))`);
  s = s.replace(/tan\(([^()]*)\)/g, (m,g)=> `Math.tan(RADFN(${g}))`);
  s = s.replace(/log\(/g,'Math.log10(');
  s = s.replace(/ln\(/g,'Math.log(');
  s = s.replace(/sqrt\(/g,'Math.sqrt(');

  const RAD = (x)=> isDeg ? x*Math.PI/180 : x;
  // eslint-disable-next-line no-new-func
  const fn = new Function('RADFN', `return (${s});`);
  return fn(RAD);
}

function evaluate(){
  if(!expr){ return; }
  try{
    const val = safeEval(expr);
    if(val === undefined || val === null || Number.isNaN(val) || !Number.isFinite(val)){
      throw new Error('bad');
    }
    const rounded = Math.round(val*1e10)/1e10;
    resultEl.textContent = rounded;
    resultEl.classList.remove('pop'); void resultEl.offsetWidth; resultEl.classList.add('pop');
    addHistory(prettify(expr), rounded);
    setMascot('happy');
    sparkleBurst();
    chime();
    expr = String(rounded);
    justEvaluated = true;
    updateDisplay();
  }catch(err){
    resultEl.textContent = 'Oops';
    setMascot('sad');
    sadBeep();
    justEvaluated = true;
  }
}
document.getElementById('eqBtn').addEventListener('click', evaluate);

document.addEventListener('keydown',(e)=>{
  if(e.key >= '0' && e.key <= '9'){ addToExpr(e.key); }
  else if(['+','-','*','/','(',')','.'].includes(e.key)){ addToExpr(e.key); }
  else if(e.key === 'Enter' || e.key === '='){ evaluate(); }
  else if(e.key === 'Backspace'){ expr = expr.slice(0,-1); updateDisplay(); }
  else if(e.key === 'Escape'){ expr=''; resultEl.textContent='0'; updateDisplay(); }
});

// ---------- History ----------
function addHistory(exprStr, val){
  history.unshift({exprStr, val});
  if(history.length > 20) history.pop();
  renderHistory();
}
function renderHistory(){
  historyEl.innerHTML = '';
  if(history.length === 0){
    historyEl.appendChild(histEmpty);
    return;
  }
  history.forEach(h=>{
    const div = document.createElement('div');
    div.className = 'history-item';
    div.innerHTML = `<span>${h.exprStr}</span><span>= ${h.val}</span>`;
    div.addEventListener('click', ()=>{
      expr = String(h.val);
      justEvaluated = true;
      updateDisplay();
      beep(500,0.05,'square',0.03);
    });
    historyEl.appendChild(div);
  });
}

histBtn.addEventListener('click', ()=>{
  historyEl.classList.toggle('open');
  beep(450,0.05,'square',0.03);
});

themeBtn.addEventListener('click', ()=>{
  document.body.classList.toggle('dark');
  themeBtn.textContent = document.body.classList.contains('dark') ? 'LIGHT' : 'DARK';
  beep(500,0.06,'triangle',0.04);
});

soundBtn.addEventListener('click', ()=>{
  soundOn = !soundOn;
  soundBtn.textContent = soundOn ? 'SND' : 'MUTE';
  if(soundOn) beep(500,0.06,'triangle',0.04);
});

degBtn.addEventListener('click', ()=>{
  isDeg = !isDeg;
  degBtn.textContent = isDeg ? 'DEG' : 'RAD';
  beep(600,0.06,'triangle',0.04);
});

updateDisplay();

// Stretch the title so it spans the full width of the line
function fitTitle(){
  const wrap = document.querySelector('.page-title');
  const el = document.querySelector('.title');
  el.style.transform = 'scaleX(1)';
  const available = wrap.clientWidth;
  const natural = el.scrollWidth;
  if(natural > 0){
    const scale = available / natural;
    el.style.transform = `scaleX(${scale})`;
  }
}
window.addEventListener('load', fitTitle);
window.addEventListener('resize', fitTitle);
fitTitle();


