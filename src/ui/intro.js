// Séquence d'introduction : logo NewGen Studio animé + jingle, puis carton-titre AIRPORT VIP LOGISTICS
const LOGO = `<svg class="logo" viewBox="0 0 100 100"><defs>
<linearGradient id="ngStroke" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#2f86ff"/></linearGradient>
<linearGradient id="ngFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#7db6ff"/></linearGradient></defs>
<polygon class="hex" points="89.8,73 50,96 10.2,73 10.2,27 50,4 89.8,27"/>
<path class="n1" d="M30 74V26h12v26z M30 26h12l28 48H58z"/><path class="n2" d="M70 26v48H58V48z"/><circle class="spark" cx="78" cy="22" r="5"/></svg>`;

export function playIntro(audio) {
  const el = document.getElementById('intro');
  el.innerHTML = `
    <div class="stage" id="st1">${LOGO}<div class="studio">NEW<b>GEN</b> STUDIO</div><div class="tagline">INDEPENDENT GAME STUDIO</div></div>
    <div class="stage" id="st2"><div class="presents">NEWGEN STUDIO PRÉSENTE</div><div class="title">AIRPORT VIP<span>LOGISTICS</span></div><div class="rule"></div></div>
    <div class="skip">ESPACE · PASSER</div>`;
  el.classList.remove('hidden');
  const st1 = el.querySelector('#st1'), st2 = el.querySelector('#st2');
  const timers = [];
  const at = (ms, f) => timers.push(setTimeout(f, ms));
  return new Promise(res => {
    let done = false;
    const finish = () => {
      if (done) return; done = true; timers.forEach(clearTimeout); removeEventListener('keydown', key); el.removeEventListener('click', finish);
      el.style.transition = 'opacity 1.4s ease'; el.style.opacity = '0';
      setTimeout(() => { el.classList.add('hidden'); el.style.opacity = ''; el.style.transition = ''; el.innerHTML = ''; }, 1450);
      res();
    };
    const key = e => { if (['Space', 'Escape', 'Enter'].includes(e.code)) finish(); };
    addEventListener('keydown', key); el.addEventListener('click', finish);
    at(300, () => { st1.classList.add('on'); audio.logoSting(); });
    at(6200, () => st1.classList.remove('on'));
    at(7500, () => { st2.classList.add('on'); audio.whoosh(1.6, 0.3); setTimeout(() => audio.boom(0.7), 900); });
    at(12200, finish);
  });
}
