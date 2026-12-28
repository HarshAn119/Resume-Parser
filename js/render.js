// Paints the server's evaluation ({score, verdict, summary, strengths, gaps}) into the results section.
const byId = id => document.getElementById(id);

// textContent, not innerHTML: the LLM's text is untrusted.
function chips(items, el) {
  el.replaceChildren(...(items.length
    ? items.map(t => Object.assign(document.createElement('li'), { textContent: t }))
    : [Object.assign(document.createElement('li'), { className: 'empty-note', textContent: 'Nothing here.' })]));
}

export function renderResult(r) {
  const band = r.score >= 75 ? 'high' : r.score >= 50 ? 'mid' : 'low';
  byId('score-row').className = `score-row band-${band}`;
  byId('score').textContent = r.score;
  byId('verdict').textContent = `${r.verdict}: ${r.score}%`;
  byId('verdict-note').textContent = r.summary;
  chips(r.gaps, byId('missing'));
  chips(r.strengths, byId('matched'));
  byId('result').hidden = false;

  const needle = byId('needle');
  needle.style.left = '0%';
  requestAnimationFrame(() => requestAnimationFrame(() => { needle.style.left = `${r.score}%`; }));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  byId('result').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
}
