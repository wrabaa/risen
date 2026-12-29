// RISEN "My progress" (the last card on Home; it opens in place like the other cards): workouts per week, strength per exercise, body values. Reads only, saves nothing.
const spark = vs => {
  const lo = Math.min(...vs), span = Math.max(...vs) - lo || 1;
  return `<svg viewBox="0 0 76 30" aria-hidden="true"><path d="${vs.map((v, i) => `${i ? 'L' : 'M'}${(2 + i * 72 / (vs.length - 1 || 1)).toFixed(1)} ${(27 - (v - lo) / span * 24).toFixed(1)}`).join(' ')}"/></svg>`;
};
async function openProgress() {
  const [logs, sessions, body] = await Promise.all([RisenDB.all('logs'), RisenDB.all('sessions'), RisenDB.all('body')]);
  const one = v => String(Math.round(v * 10) / 10);
  const row = (name, vs, unit) => {
    const d = vs[vs.length - 1] - vs[0];
    return `<div class="card mprow"><div class="nm">${esc(name)}<small>${vs.length > 1 ? one(vs[0]) + ' → ' : ''}${one(vs[vs.length - 1])} ${unit}</small></div>${vs.length > 1 ? spark(vs) : ''}<span class="ch">${d > 0 ? '▲ +' + one(d) : d < 0 ? '▼ ' + one(-d) : ''}</span></div>`;
  };
  // workouts in each of the last 8 weeks (Monday to Sunday)
  const monday = new Date(); monday.setHours(12, 0, 0, 0); monday.setDate(monday.getDate() - (isoDay(monday) - 1));
  const weeks = [...Array(8)].map((_, i) => {
    const from = new Date(monday); from.setDate(from.getDate() - 7 * (7 - i)); const to = new Date(from); to.setDate(to.getDate() + 6);
    const a = dayKey(from), b = dayKey(to);
    return { n: sessions.filter(s => s.finishedAt && s.date >= a && s.date <= b).length, label: from.getDate() + '/' + (from.getMonth() + 1) };
  });
  const max = Math.max(1, ...weeks.map(w => w.n));
  // strength: best weight of each workout, per exercise, newest exercises first
  const by = new Map();
  for (const l of logs.slice().sort((a, b) => (a.at || a.date).localeCompare(b.at || b.date))) {
    const kg = Math.max(0, ...(l.sets || []).map(s => Number(s.kg) || 0));
    if (!kg) continue;
    if (!by.has(l.exerciseId)) by.set(l.exerciseId, []);
    by.get(l.exerciseId).push({ kg, at: l.at || l.date });
  }
  const strength = [...by].sort((a, b) => b[1][b[1].length - 1].at.localeCompare(a[1][a[1].length - 1].at))
    .map(([id, l]) => row(exerciseInfo(id).name, l.slice(-12).map(x => x.kg), 'kg')).join('');
  const kinds = new Map();
  for (const r of body.slice().sort((a, b) => (a.date + a.at).localeCompare(b.date + b.at))) { if (!kinds.has(r.kind)) kinds.set(r.kind, []); kinds.get(r.kind).push(r); }
  const NAMES = { age: 'Age', weight: 'Weight', height: 'Height', shoulders: 'Shoulders', wrist: 'Wrist', neck: 'Neck', chest: 'Chest', waist: 'Waist', hips: 'Hips', armL: 'Arm · left', armR: 'Arm · right', foreL: 'Forearm · left', foreR: 'Forearm · right', thighL: 'Thigh · left', thighR: 'Thigh · right', calfL: 'Calf · left', calfR: 'Calf · right' };
  const measures = [...kinds].filter(([k]) => k !== 'height' && k !== 'age').map(([k, l]) => row(NAMES[k] || l[0].label || 'Measurement', l.slice(-12).map(r => r.value), k === 'weight' ? 'kg' : 'cm')).join('');
  const none = t => `<p class="note">${t}</p>`;
  if (!$('myBody')) return;
  $('myBody').innerHTML = `<div class="label">Workouts per week</div><div class="card weeks">${weeks.map(w => `<div><span>${w.n || ''}</span><i style="height:${w.n / max * 60}%"></i>${w.label}</div>`).join('')}</div>
    <div class="label">Strength · best weight</div>${strength || none('Finish a workout with weights and it shows here.')}
    <div class="label">Body</div>${measures || none('Add your weight in Profile → Personal info.')}`;
}
