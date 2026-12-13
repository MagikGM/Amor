// Ilustraciones vectoriales de Marcos y Fany. Todas las escenas comparten las mismas caras y disfraces.
(() => {
  const ns = 'http://www.w3.org/2000/svg';
  const ink = '#4b393a';
  const cream = '#fff9ee';

  function heart(x, y, scale, angle = 0) {
    return `<path transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})" d="M0 1C-8-10-21 1-12 11L0 21Q17 8 15 1Q12-8 4-4Z" fill="#e899a6" stroke="#8d5458" stroke-width="2"/>`;
  }
  function glint(x, y, scale) {
    return `<path transform="translate(${x} ${y}) scale(${scale})" d="M0-9Q2-2 8 0Q2 2 0 10Q-2 2-8 0Q-2-2 0-9Z" fill="#ffdc86" stroke="#946e48" stroke-width="1.6"/>`;
  }

  const avocado = `
    <path d="M-9-59Q-16-77-5-84Q0-85 2-81Q-5-72-4-62" fill="#997451"/>
    <path d="M-4-70Q5-90 23-85Q22-69 8-67Q2-67-4-70Z" fill="#90ae72"/>
    <path d="M-1-70L15-80" fill="none" stroke="#56704b" stroke-width="2"/>
    <path d="M-2-67C20-68 33-55 40-34C47-14 67 3 68 25C70 51 48 69 4 71C-35 73-65 58-67 32C-69 8-51-8-42-30C-33-53-26-65-2-67Z" fill="#87a56c"/>
    <path d="M-1-57C18-58 26-44 33-25C39-9 59 9 58 28C57 48 37 61 5 62C-29 64-55 53-57 32C-60 11-42-4-35-23C-28-41-20-55-1-57Z" fill="#dce5a2" stroke="#627d50" stroke-width="2.2"/>
    <path d="M-49 34q-1 9 7 14m88-29 2 5" fill="none" stroke="#eff2c6" stroke-width="3"/>
    <path d="M-16 43C-16 31-7 23 2 22C14 22 23 32 23 42C23 52 14 58 4 58C-8 58-16 52-16 43Z" fill="#a57450" stroke-width="3"/>
    <path d="M-9 40q2-9 9-10" fill="none" stroke="#d7ac82" stroke-width="3"/>`;
  const starfruit = `
    <path d="M-7-61Q-3-79 8-81L12-76Q1-70 0-61Z" fill="#9a794b"/>
    <path d="M-2-63Q-14-82-28-75Q-23-62-8-60Z" fill="#99ad6d"/>
    <path d="M-6-66Q0-80 7-66L27-35Q29-31 34-30L68-24Q80-22 71-12L48 14Q45 17 46 22L51 55Q54 68 40 64L6 53Q1 51-4 54L-36 67Q-49 71-48 58L-45 23Q-44 18-48 15L-73-8Q-83-19-68-23L-34-31Q-29-32-26-37Z" fill="#f7cf66"/>
    <path d="M-4-59L-16-33M35-21l27 2M38 30l6 25M-32 35l-8 23M-42-13l-21-2" fill="none" stroke="#d29a49" stroke-width="3"/>
    <path d="M1-60l11 19M43-16l15 1M-37 47l-2 7" fill="none" stroke="#fff0b1" stroke-width="3.5"/>
    <path d="M-13 40q10 5 24-1" fill="none" stroke="#d7a246" stroke-width="2.4"/>`;

  function face(mood) {
    const happy = mood === 'happy' || mood === 'love';
    let eyes = '<ellipse cx="-18" cy="-8" rx="3.5" ry="4" fill="currentColor"/><ellipse cx="18" cy="-8" rx="3.5" ry="4" fill="currentColor"/>';
    if (happy) eyes = '<path d="M-24-6q6-9 12 0m24 0q6-9 12 0" fill="none"/>';
    if (mood === 'tired') eyes = '<path d="M-24-9q6 6 12 0m24 0q6 6 12 0" fill="none"/>';
    if (mood === 'sad' || mood === 'stress') eyes += '<path d="m-23-15 8-4m30 0 8 4" fill="none" stroke-width="2"/>';
    const mouth = ['miss','sad','stress'].includes(mood) ? '<path d="M-6 6q6-7 12 0" fill="none"/>' :
      ['tired','hungry'].includes(mood) ? '<ellipse cx="0" cy="4" rx="3" ry="4" fill="currentColor"/>' :
      '<path d="M-8-2q4 8 8 2q4 6 8-2" fill="none"/>';
    return `<g stroke-width="3.2">
      <path d="M-38-19Q-44-32-40-41Q-37-45-23-33Q-3-39 20-33L33-44Q40-48 40-28L40-20Q50-9 43 5Q36 22 6 24Q-25 26-38 12Q-49-2-38-19Z" fill="${cream}"/>
      <path d="m-36-37 7 6-7 2zm70-1-6 7 7 1Z" fill="#f2c4bd" stroke="none"/>
      <path d="m-10-32 1 6m7-7 1 7m8-7-1 6" stroke="#c9bfc1"/>
      <g stroke="none"><ellipse cx="-28" cy="1" rx="6" ry="3.4" fill="#efa8b5"/><ellipse cx="28" cy="1" rx="6" ry="3.4" fill="#efa8b5"/></g>
      ${eyes}${mouth}
      <path d="m-38-6-12-3m12 10-12 3m89-10 11-4m-11 11 12 2" fill="none" stroke-width="2.5"/>
    </g>`;
  }

  function kitten(who, mood = '', tailSide = 1) {
    const isMarcos = who === 'Marcos';
    const tail = `<g transform="scale(${tailSide} 1)"><path d="M30 42Q61 59 72 41Q75 37 75 29Q75 23 82 24Q89 25 87 37Q83 66 53 65Q36 65 24 56Z" fill="${cream}"/><path d="M79 28q4 2 5 5m-9 11 5 4" fill="none" stroke="#c6babb" stroke-width="3.5"/></g>`;
    const pawY = isMarcos ? 65 : 54;
    return `<g data-kitten="${who}">${tail}${isMarcos ? avocado : starfruit}${face(mood)}
      <g fill="${cream}" stroke-width="2.8"><ellipse cx="-21" cy="${pawY}" rx="10" ry="5"/><ellipse cx="22" cy="${pawY}" rx="10" ry="5"/>
      <ellipse cx="-27" cy="25" rx="7" ry="5.5" transform="rotate(16 -27 25)"/><ellipse cx="28" cy="25" rx="7" ry="5.5" transform="rotate(-16 28 25)"/></g></g>`;
  }

  function pair() {
    return `<ellipse cx="280" cy="264" rx="196" ry="13" fill="#b69d75" opacity=".26" stroke="none"/>
      <g transform="translate(203 171) rotate(7) scale(1.32)">${kitten('Marcos', '', -1)}</g>
      <g transform="translate(349 180) rotate(-9) scale(1.34)">${kitten('Fany')}</g>
      ${heart(99,90,.65,-20)}${heart(445,90,.72,15)}${glint(270,57,.8)}${glint(88,199,.65)}${glint(465,190,.6)}`;
  }
  function ticket() {
    const edge = 'M-67-32H68Q73-32 73-27V-13C59-12 59 11 73 11V26Q73 32 67 32H-67Q-73 32-73 26V13C-59 10-59-10-73-12V-26Q-73-32-67-32Z';
    return `<g transform="translate(99 76) rotate(-10)">
      <path d="${edge}" transform="translate(-2 5)" fill="#d89984" stroke-width="3"/>
      <path d="${edge}" fill="#f9d782" stroke-width="3.6"/>
      <path d="M-57-24H26M-57 24H26M48-24h12m-12 48h12" fill="none" stroke="#af794e" stroke-width="1.8"/>
      <path d="M35-28v56" fill="none" stroke-dasharray="3 5" stroke-width="2.3"/>
      <g transform="translate(-15 0) scale(.56)"><path d="M-29-2Q-34-14-31-23Q-28-27-16-16Q-1-22 14-16L26-25Q32-27 30-8Q38 2 29 12Q19 22 1 22Q-26 23-31 11Q-34 5-29-2Z" fill="${cream}"/><path d="M-19 1q3-5 6 0m19 0q4-5 7 0m-17 5q3 4 6 0q2 4 5-1" fill="none" stroke-width="3.5"/><path d="m-29 6-8-2m65 1 8-2" fill="none"/></g>
      ${heart(53,-6,.43,0)}${glint(-47,-4,.55)}${glint(13,6,.47)}</g>
      ${glint(35,35,.69)}${heart(164,37,.37,16)}`;
  }
  function scene(art, mood) {
    switch (art) {
      case 'couple': return pair();
      case 'ticket': return ticket();
      case 'letter': return `<g transform="translate(101 71) rotate(-9) scale(.7)">${kitten('Fany')}
        <path d="M-58 9L49 7L53 62L-55 64Z" fill="#fff3de"/><path d="M-58 9L-5 45L49 7M-55 64l35-29M53 62 17 34" fill="none" stroke="#ac7669" stroke-width="2.3"/>${heart(-4,32,.5)}</g>${heart(164,34,.42,16)}${glint(40,60,.7)}`;
      case 'photo': return `<g transform="translate(99 70) rotate(8) scale(.76)"><path d="M-65-67L63-66L62 70L-64 69Z" fill="#fffcf4"/><path d="M-53-54H50V40H-53Z" fill="#dfe8cf" stroke="#829174" stroke-width="2"/><g transform="translate(-3 -5) scale(.55)">${kitten('Marcos')}</g>${heart(-2,48,.4)}</g>${glint(35,64,.75)}${heart(159,37,.42,10)}`;
      case 'mood-marcos':
      case 'mood-fany': {
        const accent = ['love','mimos','miss'].includes(mood) ? heart(158,31,.53,9) :
          mood === 'tired' ? '<path d="M152 37h6l-6 7h6m3-20h9l-9 9h9" fill="none" stroke="#846e58" stroke-width="2"/>' :
          mood === 'happy' ? glint(158,35,.7) : '';
        return `<g transform="translate(97 76) scale(.75)">${kitten(art === 'mood-marcos' ? 'Marcos' : 'Fany', mood)}</g>${accent}`;
      }
      default: return '';
    }
  }
  function draw(svg, art, mood = '') {
    svg.dataset.art = art;
    svg.setAttribute('viewBox', art === 'couple' ? '0 0 560 325' : '0 0 200 138');
    svg.innerHTML = `<g color="${ink}" stroke="${ink}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">${scene(art, mood)}</g>`;
    return svg;
  }
  window.createCatArt = function (art, className, mood) {
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', className);
    svg.setAttribute('aria-hidden', 'true');
    return draw(svg, art, mood);
  };
  document.querySelectorAll('svg[data-art]').forEach(svg => draw(svg, svg.dataset.art));
})();
