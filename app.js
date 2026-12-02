// Fitder v2: real accounts and shared data through Supabase.
// Everything that comes from the database is treated as text and escaped
// before it touches the page.
{
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const seeded = s => { let x = hash(s) % 2147483646 + 1; return () => (x = x * 16807 % 2147483647) / 2147483647; };
const pick = (a, r = Math.random) => a[Math.floor(r() * a.length)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const JMU = /@(dukes\.)?jmu\.edu$/i;

// Small per-user browser storage, only for fictional-profile swipes and UI conveniences.
let lsPrefix = 'fitder2.';
const LS = {
  get(k, d) { try { const v = localStorage.getItem(lsPrefix + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(lsPrefix + k, JSON.stringify(v)); } catch (e) {} }
};

// ---------------------------------------------------------------- content
const CAST = [
{id:'chad',name:'Chad Brockington',headline:'Chief Curl Officer | Thought Leader in Bicep Peak Synergy',company:'Iron Paradise Fitness',loc:'Squat rack 2',open:'Spotting',split:'Arms, arms, arms',take:'Legs are a social construct.',exp:[['Chief Curl Officer','Iron Paradise Fitness','2019 to present'],['Mirror Operations Intern','Planet of Gains','2017 to 2019']],skills:[['Curling in the squat rack',99],['Mirror strategy',64],['Leg day avoidance',41]],green:['Brings chalk to share'],red:['Curls in the squat rack','20-minute mirror check'],badges:['Grunts Audibly','Mirror Strategist'],like:.9,hue:205},
{id:'brenda',name:'Brenda Okafor',headline:'VP of Leg Day Operations',company:'Quadzilla Holdings',loc:'Hack squat',open:'Accountability partner',split:'Legs, legs, more legs',take:'I have never skipped leg day. I have skipped weddings.',exp:[['VP of Leg Day Operations','Quadzilla Holdings','2018 to present'],['Junior Lunge Associate','Walking Lunge Partners','2015 to 2018']],skills:[['Making you do walking lunges',88],['Hamstring stakeholder management',52]],green:['Re-racks weights','Wipes the bench'],red:['Will make you lunge across the parking lot'],badges:['Survived Leg Day','Re-Rack Royalty','First One Here'],like:.45,hue:350},
{id:'kyle',name:'Kyle "Spreadsheet" Nguyen',nick:'Kyle',headline:'Senior Progressive Overload Analyst',company:'Pivot Table Strength Co.',loc:'Bench 4, laptop open',open:'Accountability partner',split:'Push / Pull / Legs',take:'If it is not logged, it did not happen.',exp:[['Senior Progressive Overload Analyst','Pivot Table Strength Co.','2021 to present'],['Rep Counting Contractor','Freelance','2019 to 2021']],skills:[['Excel',97],['Estimating RPE to two decimals',61],['Unsolicited quarterly reports',33]],green:['Asks before working in','Re-racks weights'],red:['Sends you a quarterly report on your form'],badges:['Re-Rack Royalty'],like:.7,hue:160},
{id:'gary',name:'Gary Mulvaney',headline:'Retired | Treadmill Incline Consultant (15%, 3.0 mph)',company:'Self-employed',loc:'Treadmill 1, since 1998',open:'Walking buddy',split:'Incline walk with a newspaper',take:'Back in my day we did not have creatine. We had raw eggs and spite.',exp:[['Treadmill Incline Consultant','Self-employed','1998 to present'],['Regional Sales Manager','A company he will describe for 40 minutes','1971 to 1998']],skills:[['Knowing everyone by name',120],['Incline walking',87],['Weather small talk',76]],green:['Knows everyone by name','Wipes the bench'],red:['Will tell you about 1987'],badges:['First One Here','Spotted 5 Strangers'],like:.95,hue:35},
{id:'priya',name:'Priya Raman',headline:'Head of Cardio Stakeholder Relations',company:'StairMaster Collective',loc:'Stair machine, level 14',open:'Walking buddy',split:'Cardio only, emotionally',take:'The stair machine is a personality, and I have it.',exp:[['Head of Cardio Stakeholder Relations','StairMaster Collective','2020 to present']],skills:[['Stair climbing',91],['Zero eye contact mid-set',58]],green:['Wipes the bench','Knows when to stop talking'],red:['Will out-climb you and say nothing'],badges:['First One Here'],like:.55,hue:280},
{id:'tanner',name:'Tanner Hollis',headline:'Founder and CEO, Pre-Workout Enthusiasm LLC',company:'Pre-Workout Enthusiasm LLC',loc:'Water fountain, vibrating',open:'Spotting',split:'Bro split (chest every Monday)',take:'Pre-workout is a beverage and also a personality.',exp:[['Founder and CEO','Pre-Workout Enthusiasm LLC','2022 to present'],['Brand Ambassador','A supplement company that no longer exists','2021 to 2022']],skills:[['Hype',95],['Shaker bottle percussion',71],['Sitting still',1]],green:['Spots without touching the bar'],red:['Talks during your set'],badges:['Pre-Workout Dependent','Grunts Audibly'],like:.85,hue:20},
{id:'marisol',name:'Marisol Vega',headline:'Principal Powerlifting Engineer | 4-plate deadlift',company:'Deadlift Dynamics',loc:'Platform 1, in a chalk cloud',open:'Spotting',split:'Squat, bench, deadlift, repeat',take:'Seeking someone to load my plates. Will not reciprocate.',exp:[['Principal Powerlifting Engineer','Deadlift Dynamics','2016 to present']],skills:[['Deadlift',140],['Correct but unsolicited form tips',72]],green:['Brings chalk to share','Spots without touching the bar'],red:['Critiques your hip hinge from across the room'],badges:['Grunts Audibly','Re-Rack Royalty','Survived Leg Day'],like:.4,hue:0},
{id:'derek',name:'Derek Whitfield',headline:'Fitness Influencer (0 followers) | Tripod Placement Specialist',company:'Content Creation (self-funded)',loc:'Wherever the lighting is best',open:'Someone to hold the phone',split:'Whatever looks good on camera',take:'If you did not post it, you did not lift it.',exp:[['Tripod Placement Specialist','Content Creation','2023 to present']],skills:[['Tripod placement',84],['Ring light logistics',47],['Lifting',3]],green:['Asks before working in'],red:['Films everyone in the background'],badges:['Mirror Strategist'],like:.8,hue:190},
{id:'linda',name:'Linda Park',headline:'Regional Director of Zumba',company:'Hip Hop Cardio Partners',loc:'Studio B',open:'Walking buddy',split:'Dance cardio, 6 days a week',take:'Rhythm is a form of cardio and most of you are out of shape.',exp:[['Regional Director of Zumba','Hip Hop Cardio Partners','2012 to present']],skills:[['Choreography',78],['Motivational yelling',69]],green:['Knows everyone by name'],red:['Will recruit you to the 6 AM class'],badges:['First One Here','Spotted 5 Strangers'],like:.75,hue:320},
{id:'steve',name:'Big Steve',nick:'Big Steve',headline:'Unemployed | Lives here, possibly',company:'The Gym (unofficially)',loc:'Everywhere at once',open:'Spotting anyone, anytime',split:'Yes',take:'I have never been seen leaving the gym and I never will be.',exp:[['Resident','The Gym','Since before the gym opened']],skills:[['Spotting strangers',500],['Being here',365]],green:['Spots without touching the bar','Re-racks weights'],red:['Has never been seen leaving'],badges:['Spotted 5 Strangers','First One Here','Re-Rack Royalty','Survived Leg Day','Grunts Audibly'],like:.98,hue:120},
{id:'hunter',name:'Hunter Lowe',headline:'Takedown Pipeline Manager | Club Wrestling',company:'The Wrestling Room',loc:'Mat 2, drilling',open:'Accountability partner',split:'Practice, then more practice',take:'A singlet is business casual.',exp:[['Takedown Pipeline Manager','The Wrestling Room','2022 to present']],skills:[['Hand fighting',83],['Mat cleaning compliance',64]],green:['Spots without touching the bar'],red:['Will shoot a double-leg if startled'],badges:['Survived Leg Day','Cardio Hater'],like:.65,hue:230},
{id:'ashley',name:'Ashley Brooks',headline:'Director of Hot Girl Walks',company:'Walk and Talk Inc.',loc:'The loop around campus',open:'Walking buddy',split:'Walks, with commentary',take:'A walk is a workout and I will not be taking questions.',exp:[['Director of Hot Girl Walks','Walk and Talk Inc.','2021 to present']],skills:[['Podcast curation',88],['Iced coffee logistics',80]],green:['Always on time'],red:['Will narrate the entire group chat drama'],badges:['First One Here'],like:.6,hue:300},
{id:'stretch',name:'Dr. Phil Stretchman',nick:'Dr. Stretchman',headline:'Mobility Evangelist | 70 min stretching, 5 min lifting',company:'Foam Roll Ventures',loc:'The entire mat area',open:'Accountability partner',split:'Stretching, mostly',take:'You are not tight. You are emotionally guarded.',exp:[['Mobility Evangelist','Foam Roll Ventures','2018 to present']],skills:[['Foam rolling',93],['Occupying floor space',90]],green:['Knows when to stop talking'],red:['Blocks the stretching area for an hour'],badges:['Cardio Hater'],like:.5,hue:95}
].map(p => ({...p, fict: true}));
const OPEN = ['Spotting','Walking buddy','Accountability partner','A worthy nemesis'];
const SPLITS = ['Push / Pull / Legs','Bro split (chest every Monday)','Arms, arms, arms','Full body, 3 days a week','Cardio only, emotionally','Whatever the vibes say'];
const GREEN = ['Re-racks weights','Wipes the bench','Brings chalk to share','Asks before working in','Spots without touching the bar','Knows when to stop talking'];
const RED = ['Curls in the squat rack','20-minute mirror check','Talks during your set','Films everyone in the background','Leaves plates on the leg press','Grunts at a 15 lb dumbbell'];
const BADGES = ['Survived Leg Day','Grunts Audibly','Spotted 5 Strangers','First One Here','Pre-Workout Dependent','Re-Rack Royalty','Cardio Hater','Mirror Strategist'];
const EQUIP = ['Squat rack','Bench','Leg press','Dumbbells','Cable machine','Treadmill','Stair machine','Barbell','Locker room','Water fountain','Other'];
const JOKES = ['you both skip legs','you both think rest days are a myth','you both own the same gym shorts','you both pretend to read the whiteboard workout','you both hate the cable machine line','you both drink pre-workout at 9 PM','you both say "last set" four times'];
const ENDS = ['Showing up','Re-racking (allegedly)','Not curling in the squat rack','Strong eye contact between sets','Cardio (we think)','Leadership in the warm-up area'];
const NEWS = [['Local man discovers he has legs','12,408 readers'],['Squat rack curling hits record high','8,921 readers'],['Gary named Treadmill Employee of the Month, again','5,330 readers'],['Opinion: rest days are a myth','3,101 readers'],['Pre-workout shortage sparks panic at water fountain','2,744 readers'],['Study: 9 in 10 people say "last set" and keep going','1,980 readers']];
const PLAN = {
  ex:['400 calf raises','a 2-hour bicep summit','synchronized lat pulldowns','one heavy set of hip thrusts, then a debrief',"farmer's carries to the parking lot and back",'100 burpees and 1 apology','a silent 45-minute stair machine session','leg day (non-negotiable)','walking lunges across the entire Quad','competitive foam rolling'],
  time:['Tuesday, 5:47 AM','Saturday, 11:58 PM','Wednesday, 4:20 AM sharp','Sunday, during the game','Thursday, 6:03 AM (do not be late)','Monday, 7:00 AM (International Chest Day)'],
  loc:['Squat rack 3 (the good one)','The corner with the broken cable machine','Treadmill row, beside Gary','The stretching mats (displacing Dr. Stretchman)','The parking lot, weather permitting','Whichever bench has the fewest sweat outlines'],
  dress:['Business casual (stringer tank and slacks)','Matching sets mandatory','Wrestling singlet','Full suit, no exceptions','Whatever you slept in']
};

// ---------------------------------------------------------------- setup
const cfg = window.FITDER_CONFIG || {};
if (!window.supabase || !cfg.supabaseUrl || !cfg.supabaseKey) {
  document.body.innerHTML = '<p style="padding:40px;font:18px system-ui">Fitder could not start. Check that config.js has your Supabase URL and publishable key, and that the Supabase script loaded.</p>';
  throw new Error('Fitder config missing');
}
const sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey);

const S = {
  user: null, me: null, profs: [], swipes: {}, matches: [], incidents: [], endorsed: new Set(),
  hist: [], local: { dec: {}, matches: [] }, mine: [], seen: []
};
const saveLocal = () => { LS.set('dec', S.local.dec); LS.set('lmatches', S.local.matches); LS.set('mine', S.mine); LS.set('seen', S.seen); };

const toCard = r => {
  const since = new Date(r.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  return { id: r.id, real: true, name: r.name, headline: r.headline || 'Fitder member', company: r.gym || 'JMU', loc: 'JMU',
    open: r.open_to || 'Spotting', split: r.split || 'Undisclosed', take: r.take || 'No controversial takes yet. Suspicious.',
    green: r.green || [], red: r.red || [], badges: r.badges || [], skills: [],
    exp: [[r.headline || 'Member', r.gym || 'JMU', 'Member since ' + since]], hue: hash(r.id) % 360 };
};
const realById = id => S.profs.find(p => p.id === id);
const byId = id => realById(id) || CAST.find(p => p.id === id);
const first = p => p.nick || String(p.name).split(' ')[0];
const meCard = () => S.me ? toCard(S.me) : null;
const otherOf = m => m.user_a === S.user.id ? m.user_b : m.user_a;
const deckList = () => S.profs.filter(p => p.id !== S.user.id && !S.swipes[p.id]).map(toCard).concat(CAST.filter(p => !S.local.dec[p.id]));

// ---------------------------------------------------------------- rendering helpers
const MEDAL = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M7 1h4l1 6-3 1zM17 1h-4l-1 6 3 1z" fill="var(--blue)"/><circle cx="12" cy="15" r="7.5" fill="var(--nem)"/><path d="M12 10.5l1.4 2.9 3.1.4-2.3 2.1.6 3.1-2.8-1.6-2.8 1.6.6-3.1-2.3-2.1 3.1-.4z" fill="var(--card)"/></svg>';
const av = (p, cls = 'av') => {
  const ini = String(p.name).replace(/".*?"/g, '').replace(/^Dr\.\s*/, '').split(/\s+/).filter(Boolean).map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const h = Number(p.hue ?? hash(p.id) % 360) || 0;
  return `<svg class="${cls}" viewBox="0 0 100 100" role="img" aria-label="${esc(p.name)}"><circle cx="50" cy="50" r="50" fill="hsl(${h} 50% 30%)"/><circle cx="50" cy="50" r="41" fill="hsl(${h} 52% 40%)"/><text x="50" y="50" dy=".35em" text-anchor="middle" font-family="Source Sans 3,sans-serif" font-weight="800" font-size="38" fill="#fff">${esc(ini)}</text></svg>`;
};
const compat = p => { const m = S.me; const r = seeded(p.id + (m ? m.id : '')); const pct = Math.min(99, Math.floor(51 + r() * 48)); let joke = pick(JOKES, r); if (m && m.split && m.split === p.split) joke = 'you both do ' + p.split.toLowerCase(); return { pct, joke }; };
const lis = a => a && a.length ? a.map(x => `<li>${esc(x)}</li>`).join('') : '<li>None disclosed</li>';

function card(p, opts = {}) {
  const c = compat(p);
  const tag = p.fict ? '<span class="fict">Fitder Original (fictional)</span>' : (p.id === S.user?.id || opts.preview ? '<span class="real">You</span>' : '<span class="real">JMU member</span>');
  return `<article class="pc" style="--h:${Number(p.hue) || 0}"><div class="ban"></div><div class="pcb">${av(p)}
<h2>${esc(p.name)} ${tag}</h2>
<p class="hl">${esc(p.headline)}</p><p class="meta">${esc(p.company)}, ${esc(p.loc)}</p>
<p class="opento"><b>Open to:</b> ${esc(p.open)}</p>
<div class="compat"><b>${c.pct}%</b><span>match: ${esc(c.joke)}</span></div>
<div class="sec"><h3>Most controversial gym take</h3><p class="take">"${esc(p.take)}"</p></div>
<div class="sec"><h3>Experience</h3><ul class="exp">${p.exp.map(e => `<li><span class="lg">${esc(String(e[1])[0] || '?')}</span><div><b>${esc(e[0])}</b><span>${esc(e[1])}, ${esc(e[2])}</span></div></li>`).join('')}</ul></div>
<div class="sec"><h3>Training split</h3><p>${esc(p.split)}</p></div>
${p.skills.length ? `<div class="sec"><h3>Skills and endorsements</h3><ul class="skills">${p.skills.map(s => `<li>${esc(s[0])}<span>${s[1] > 99 ? '99+' : Number(s[1])} endorsements</span></li>`).join('')}</ul></div>` : ''}
<div class="sec flags"><div class="fg"><h4>Green flags</h4><ul>${lis(p.green)}</ul></div><div class="fr"><h4>Red flags</h4><ul>${lis(p.red)}</ul></div></div>
<div class="sec"><h3>Badges</h3><div class="badges">${p.badges.length ? p.badges.map(b => `<span class="bdg">${MEDAL}${esc(b)}</span>`).join('') : '<span class="meta">No badges yet. Keep grinding.</span>'}</div></div>
${p.real && !opts.preview && p.id !== S.user?.id ? `<button class="report" data-report="${esc(p.id)}">Report this profile</button>` : ''}
</div></article>`;
}

let tt; const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 3600); };
const oops = (what, error) => { console.error(what, error); toast(`Could not ${what}. Check your connection and try again.`); };

// ---------------------------------------------------------------- modal
const ov = $('#ov'); let lastFocus = null, ctx = null;
const confetti = () => { const cols = ['#d62f2f','#2a5bd7','#e8b923','#2e9e5b','#222']; let h = ''; for (let i = 0; i < 28; i++) h += `<i style="left:${Math.random() * 100}%;--s:${14 + Math.random() * 26}px;--c:${pick(cols)};--d:${1.6 + Math.random() * 1.6}s;--w:${Math.random() * .6}s"></i>`; return h; };
function openModal(html, conf) { $('#dlgBody').innerHTML = html; $('#conf').innerHTML = conf && !reduce ? confetti() : ''; lastFocus = document.activeElement; ov.hidden = false; $('#dlg').focus(); }
function closeModal() { ov.hidden = true; ctx = null; if (lastFocus && lastFocus.focus) lastFocus.focus(); }
const YOU = { id: 'you', name: 'You', hue: 212 };
const pairHTML = p => `<div class="pair">${av(meCard() || YOU, '')}${av(p, '')}</div>`;
const genPlan = () => ({ ex: pick(PLAN.ex), time: pick(PLAN.time), loc: pick(PLAN.loc), dress: pick(PLAN.dress) });
const partyHTML = p => `<p class="kick">New connection</p><h2>Congratulations! You and ${esc(first(p))} are now connected.</h2>${pairHTML(p)}<p>${esc(first(p))} has endorsed you for <b>${esc(pick(ENDS))}</b>.</p><p class="meta">${p.real ? 'This one is real. You both said you would spot each other, so go make it happen.' : 'You are now ' + esc(first(p)) + "'s " + pick(['3rd', '47th', 'only', 'favorite (unconfirmed)']) + ' spotter this quarter.'}</p><div class="dbtns"><button class="btn" data-act="sched">Schedule a workout</button><button class="btn o" data-act="close">Keep swiping</button></div>`;
const planHTML = (p, plan) => `<p class="kick">Meeting invite</p><h2>Joint Venture: ${esc(first(p))} and You</h2>${pairHTML(p)}<dl class="dl"><dt>When</dt><dd>${esc(plan.time)}</dd><dt>Where</dt><dd>${esc(plan.loc)}</dd><dt>Workout</dt><dd>${esc(plan.ex)}</dd><dt>Dress code</dt><dd>${esc(plan.dress)}</dd><dt>Agenda</dt><dd><ol><li>Icebreaker (one silent nod)</li><li>Warm-up (optional, per Legal)</li><li>The workout</li><li>Synergy</li><li>Q&amp;A in the parking lot</li></ol></dd></dl>${p.real ? '<p class="meta">Both of you see this same invite. Coordinate the real details in person.</p>' : ''}<div class="dbtns"><button class="btn" data-act="accept">Accept invite</button><button class="btn o" data-act="repropose">Propose new time</button></div>`;
const nemHTML = p => { const r = seeded('nem' + p.id); return `<p class="kick nm">Hostile takeover</p><h2>${esc(first(p))} is now your official gym nemesis.</h2>${pairHTML(p)}<table class="kpi"><tr><td>Bench time overlap</td><td>${Math.floor(60 + r() * 39)}%</td></tr><tr><td>Times they took "your" squat rack</td><td>${Math.floor(3 + r() * 30)}</td></tr><tr><td>Their wipe-down compliance</td><td>${Math.floor(r() * 40)}%</td></tr><tr><td>Projected rivalry length</td><td>FY2027 and beyond</td></tr></table><p class="meta">${p.real ? 'They are not notified. This rivalry lives only in your heart.' : 'A copy of this notice has been sent to nobody. Glare accordingly.'}</p><div class="dbtns"><button class="btn" data-act="close">Proceed with rivalry</button></div>`; };

// Plans live on the real match row (shared by both people) or in local storage for fictional matches.
function getPlanRef(p) {
  if (p.real) { const m = S.matches.find(x => otherOf(x) === p.id); return m ? { plan: m.plan, set: async plan => { const { error } = await sb.from('matches').update({ plan }).eq('user_a', m.user_a).eq('user_b', m.user_b); if (error) return oops('save the invite', error); m.plan = plan; } } : null; }
  const m = S.local.matches.find(x => x.id === p.id); return m ? { plan: m.plan, set: async plan => { m.plan = plan; saveLocal(); } } : null;
}
async function showPlan(p, fresh) {
  const ref = getPlanRef(p); if (!ref) return;
  let plan = ref.plan;
  if (!plan || fresh) { plan = genPlan(); await ref.set(plan); }
  ctx = { p }; renderNetwork(); openModal(planHTML(p, plan));
}
$('#dlgBody').addEventListener('click', async e => {
  const b = e.target.closest('[data-act]'); if (!b) return; const a = b.dataset.act;
  if (a === 'close') closeModal();
  else if (a === 'sched' && ctx) showPlan(ctx.p);
  else if (a === 'accept') { toast('Invite accepted. Calendar blocked. No take-backs.'); closeModal(); }
  else if (a === 'repropose' && ctx) showPlan(ctx.p, true);
  else if (a === 'sendReport' && ctx) {
    const reason = $('#repReason').value.trim(); if (!reason) { $('#repReason').focus(); return; }
    b.disabled = true;
    const { error } = await sb.from('reports').insert({ target: ctx.id, reason: reason.slice(0, 300) });
    if (error) { b.disabled = false; return oops('send the report', error); }
    closeModal(); toast('Report sent. Thank you for keeping Fitder safe.');
  }
  else if (a === 'confirmDelete') {
    b.disabled = true;
    const { error } = await sb.from('profiles').delete().eq('id', S.user.id);
    if (error) { b.disabled = false; return oops('delete your profile', error); }
    S.me = null; S.swipes = {}; S.matches = []; closeModal(); await loadAll(); location.hash = 'me'; route(); toast('Profile deleted.');
  }
});
$('#xBtn').addEventListener('click', closeModal);
ov.addEventListener('click', e => { if (e.target === ov) closeModal(); });

// ---------------------------------------------------------------- deck
let busy = false;
function renderDeck() {
  const list = deckList(); const d = $('#deck');
  $('#count').textContent = list.length ? `${list.length} candidate${list.length === 1 ? '' : 's'} in your pipeline` : '';
  $('#acts').style.visibility = list.length ? 'visible' : 'hidden';
  if (!list.length) { d.innerHTML = `<div class="pc empty"><h2>Your pipeline is empty.</h2><p class="meta">You have reviewed every candidate. Invite more Dukes, or consider networking in person (terrifying).</p><div class="dbtns"><button class="btn" data-restart>Reset Fitder Originals</button></div></div>`; return; }
  d.innerHTML = `<div class="ghost g2"></div><div class="ghost"></div><div class="swipe" id="top"><span class="stamp y">WOULD SPOT</span><span class="stamp n">PASS</span>${card(list[0])}</div>`;
  bindDrag($('#top'));
}
$('#deck').addEventListener('click', e => {
  if (e.target.closest('[data-restart]')) { S.local.dec = {}; S.local.matches = []; saveLocal(); renderAll(); toast('The Fitder Originals are back in your pipeline.'); }
  const r = e.target.closest('[data-report]'); if (r) openReport(r.dataset.report);
});
function openReport(id) {
  const p = realById(id); if (!p) return; ctx = { id };
  openModal(`<p class="kick nm">Safety</p><h2>Report ${esc(first(toCard(p)))}</h2><p>Reports go privately to the Fitder admin. The person is not told who reported them.</p><label class="f" style="margin-top:10px">What is wrong?<textarea id="repReason" maxlength="300" placeholder="Harassment, fake profile, inappropriate content..."></textarea></label><div class="dbtns"><button class="btn d" data-act="sendReport">Send report</button><button class="btn o" data-act="close">Cancel</button></div>`);
}
function bindDrag(el) {
  let sx = 0, sy = 0, dx = 0, on = false, hz = false, pid = null; const ys = el.querySelector('.stamp.y'), ns = el.querySelector('.stamp.n');
  el.addEventListener('pointerdown', e => { if (e.button !== 0 || busy || e.target.closest('button')) return; sx = e.clientX; sy = e.clientY; dx = 0; on = true; hz = false; pid = e.pointerId; });
  el.addEventListener('pointermove', e => {
    if (!on || e.pointerId !== pid) return; const mx = e.clientX - sx, my = e.clientY - sy;
    if (!hz) { if (Math.abs(mx) > 8 && Math.abs(mx) > Math.abs(my)) { hz = true; try { el.setPointerCapture(pid); } catch (_) {} el.classList.add('drag'); } else if (Math.abs(my) > 10) { on = false; return; } else return; }
    dx = mx; el.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`; ys.style.opacity = Math.max(0, Math.min(1, dx / 100)); ns.style.opacity = Math.max(0, Math.min(1, -dx / 100));
  });
  const end = () => { if (!on) return; on = false; if (!hz) return; el.classList.remove('drag'); if (dx > 110) decide('spot'); else if (dx < -110) decide('nope'); else { el.style.transform = ''; ys.style.opacity = 0; ns.style.opacity = 0; } };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
}
function decide(kind) {
  if (busy) return; if (kind === 'undo') return undo();
  const p = deckList()[0]; if (!p) return; busy = true;
  const c = $('#top'); const cls = { spot: 'out-r', nope: 'out-l', nemesis: 'out-d' }[kind];
  const done = () => { busy = false; commit(p, kind); };
  if (c && !reduce) { c.classList.remove('drag'); c.style.transform = ''; c.classList.add(cls); setTimeout(done, 240); } else done();
}
async function commit(p, kind) {
  const k = kind === 'nope' ? 'pass' : kind;
  if (p.real) {
    S.swipes[p.id] = k; S.hist.push({ id: p.id, real: true }); renderAll();
    const { error } = await sb.from('swipes').insert({ target: p.id, kind: k });
    if (error) { delete S.swipes[p.id]; S.hist.pop(); renderAll(); return oops('save that swipe', error); }
    if (k === 'spot') {
      const { data, error: e2 } = await sb.from('matches').select('*').or(`user_a.eq.${p.id},user_b.eq.${p.id}`);
      if (!e2 && data && data.length) { S.matches = S.matches.filter(m => otherOf(m) !== p.id).concat(data); markSeen(p.id); renderAll(); return celebrate(p); }
      return toast(`Application received. If ${first(p)} spots you back, it is a match.`);
    }
  } else {
    S.local.dec[p.id] = k; S.hist.push({ id: p.id, real: false });
    if (k === 'spot' && Math.random() < (p.like ?? .75)) { S.local.matches.unshift({ id: p.id, plan: null }); saveLocal(); renderAll(); return celebrate(p); }
    saveLocal(); renderAll();
    if (k === 'spot') return toast(`Application received. ${first(p)} will get back to you in 6 to 8 business days.`);
  }
  if (k === 'pass') toast(pick(['Rejection letter sent.', 'Thank you for your interest. We are moving forward with other spotters.', 'Candidate archived. HR will not be in touch.']));
  else if (k === 'nemesis') openModal(nemHTML(p));
}
function celebrate(p) { ctx = { p }; if (Math.random() < .5) openModal(partyHTML(p), true); else showPlan(p); }
async function undo() {
  const h = S.hist.pop(); if (!h) return toast('Nothing to rescind. Your record is spotless.');
  if (h.real) {
    const { error } = await sb.from('swipes').delete().eq('swiper', S.user.id).eq('target', h.id);
    if (error) { S.hist.push(h); return oops('rescind that', error); }
    delete S.swipes[h.id]; S.matches = S.matches.filter(m => otherOf(m) !== h.id);
  } else { delete S.local.dec[h.id]; S.local.matches = S.local.matches.filter(m => m.id !== h.id); saveLocal(); }
  renderAll(); toast('Decision rescinded. Legal has been notified.');
}
$('#acts').addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (b) decide(b.dataset.d); });

// ---------------------------------------------------------------- rails
function realNemeses() { return Object.entries(S.swipes).filter(([, v]) => v === 'nemesis').map(([id]) => realById(id)).filter(Boolean).map(toCard); }
function fictNemeses() { return Object.entries(S.local.dec).filter(([, v]) => v === 'nemesis').map(([id]) => CAST.find(p => p.id === id)).filter(Boolean); }
function markSeen(id) { if (!S.seen.includes(id)) { S.seen.push(id); saveLocal(); } }
function renderSide() {
  const m = meCard();
  const all = Object.values(S.swipes).concat(Object.values(S.local.dec));
  const spots = all.filter(x => x === 'spot').length;
  const conns = S.matches.length + S.local.matches.length, nem = realNemeses().length + fictNemeses().length;
  $('#railL').innerHTML = m ? `<div class="pc mini" style="--h:${Number(m.hue) || 0}"><div class="ban"></div><div class="pcb">${av(m)}<h3>${esc(m.name)}</h3><p class="meta">${esc(m.headline)}</p></div><div class="stats"><div class="stat"><span>Profile views</span><b>3 (all Gary)</b></div><div class="stat"><span>Spot rate</span><b>${all.length ? Math.round(spots / all.length * 100) : 0}%</b></div><div class="stat"><span>Connections</span><b>${conns}</b></div><div class="stat"><span>Nemeses</span><b>${nem}</b></div></div></div>` : '';
  const unseen = S.matches.filter(x => !S.seen.includes(otherOf(x))).length;
  $('#netPill').textContent = unseen ? String(unseen) : '';
}
$('#news').innerHTML = NEWS.map(n => `<li><b>${esc(n[0])}</b><span>${esc(n[1])}</span></li>`).join('');

// ---------------------------------------------------------------- network
function renderNetwork() {
  const real = S.matches.map(m => ({ p: realById(otherOf(m)), plan: m.plan, isNew: !S.seen.includes(otherOf(m)) })).filter(x => x.p).map(x => ({ ...x, p: toCard(x.p) }));
  const fict = S.local.matches.map(m => ({ p: CAST.find(c => c.id === m.id), plan: m.plan })).filter(x => x.p);
  const rows = real.concat(fict);
  $('#netList').innerHTML = rows.length ? rows.map(({ p, plan, isNew }) => `<div class="box row">${av(p, 'avs')}<div><h3>${esc(p.name)} ${p.fict ? '<span class="fict">Fictional</span>' : isNew ? '<span class="real">New match</span>' : ''}</h3><p>${esc(p.headline)}</p></div><button class="btn s ${plan ? 'o' : ''}" data-sched="${esc(p.id)}">${plan ? 'View invite' : 'Schedule workout'}</button>${plan ? `<div class="plan"><b>${esc(plan.time)}:</b> ${esc(plan.ex)}, ${esc(plan.loc)}</div>` : ''}</div>`).join('') : '<div class="box emptyrow">No connections yet. Swipe right on someone. Big Steve says yes to everyone.</div>';
  const ns = realNemeses().concat(fictNemeses());
  $('#nemList').innerHTML = ns.length ? ns.map(p => `<div class="box row">${av(p, 'avs')}<div><h3>${esc(p.name)} ${p.fict ? '<span class="fict">Fictional</span>' : ''}</h3><p>${esc(p.headline)}</p></div><button class="btn s d" data-forgive="${esc(p.id)}">Forgive</button><div class="plan nm"><b>Rivalry status:</b> active. Known offense: ${esc((p.red && p.red[0]) || 'existing')}.</div></div>`).join('') : '<div class="box emptyrow">No nemeses yet. A champion needs a rival.</div>';
}
$('#v-network').addEventListener('click', async e => {
  const s = e.target.closest('[data-sched]'), f = e.target.closest('[data-forgive]');
  if (s) { const id = s.dataset.sched; const r = realById(id); const p = r ? toCard(r) : CAST.find(c => c.id === id); if (p) showPlan(p); }
  if (f) {
    const id = f.dataset.forgive;
    if (realById(id)) { const { error } = await sb.from('swipes').delete().eq('swiper', S.user.id).eq('target', id); if (error) return oops('forgive them', error); delete S.swipes[id]; }
    else { delete S.local.dec[id]; saveLocal(); }
    S.hist = S.hist.filter(x => x.id !== id); renderAll(); toast('Rivalry dissolved. They are back in your pipeline.');
  }
});

// ---------------------------------------------------------------- incidents
$('#iEq').innerHTML = EQUIP.map(x => `<option>${esc(x)}</option>`).join('');
function ago(t) { const s = (Date.now() - new Date(t)) / 1000; if (s < 3600) return Math.max(1, Math.round(s / 60)) + ' min ago'; if (s < 86400) return Math.round(s / 3600) + ' hr ago'; return Math.round(s / 86400) + ' days ago'; }
function renderIncidents() {
  $('#feed').innerHTML = S.incidents.length ? S.incidents.map(x => { const on = S.endorsed.has(x.id); const mine = S.mine.includes(x.id); return `<article class="box post"><div class="pmeta"><span class="tag">${esc(x.equipment)}</span><span>${esc(x.happened || 'Unknown time')}</span><span>Anonymous member, ${esc(ago(x.created_at))}</span></div><p>${esc(x.message)}</p><div class="dbtns" style="margin-top:0"><button class="endorse ${on ? 'on' : ''}" data-end="${Number(x.id)}" aria-pressed="${on}">${on ? 'Endorsed' : 'Endorse'} (${Number(x.endorse_count)})</button>${mine ? `<button class="endorse" data-delinc="${Number(x.id)}">Delete my report</button>` : ''}</div></article>`; }).join('') : '<div class="box emptyrow">No reports yet. Suspiciously well-behaved gym.</div>';
}
$('#feed').addEventListener('click', async e => {
  const b = e.target.closest('[data-end]'), d = e.target.closest('[data-delinc]');
  if (b) {
    const id = Number(b.dataset.end); const inc = S.incidents.find(x => x.id === id); if (!inc) return; b.disabled = true;
    if (S.endorsed.has(id)) { const { error } = await sb.from('endorsements').delete().eq('incident_id', id).eq('user_id', S.user.id); if (error) { b.disabled = false; return oops('remove that endorsement', error); } S.endorsed.delete(id); inc.endorse_count = Math.max(0, inc.endorse_count - 1); }
    else { const { error } = await sb.from('endorsements').insert({ incident_id: id }); if (error) { b.disabled = false; return oops('endorse that', error); } S.endorsed.add(id); inc.endorse_count += 1; }
    renderIncidents();
  }
  if (d) {
    const id = Number(d.dataset.delinc); d.disabled = true;
    const { error } = await sb.from('incidents').delete().eq('id', id); if (error) { d.disabled = false; return oops('delete that report', error); }
    S.incidents = S.incidents.filter(x => x.id !== id); S.mine = S.mine.filter(x => x !== id); saveLocal(); renderIncidents(); toast('Report deleted.');
  }
});
$('#iForm').addEventListener('submit', async e => {
  e.preventDefault(); const msg = $('#iMsg').value.trim();
  if (!msg) { toast('Your statement is empty. Even Gary writes something.'); $('#iMsg').focus(); return; }
  const btn = e.submitter || $('#iForm button'); btn.disabled = true;
  const { data, error } = await sb.from('incidents').insert({ equipment: $('#iEq').value, happened: $('#iWhen').value.trim().slice(0, 60), message: msg.slice(0, 400) }).select('id').single();
  btn.disabled = false; if (error) return oops('file that report', error);
  S.mine.push(data.id); saveLocal(); $('#iMsg').value = ''; $('#iWhen').value = '';
  await loadIncidents(); renderIncidents(); toast('Report filed. The offender has not been notified, but they will feel it.');
});

// ---------------------------------------------------------------- leaderboard
function renderLeaders() {
  const rows = S.profs.map(toCard).concat(CAST).map(p => { const e = p.skills.reduce((a, s) => a + Number(s[1]), 0); return { p, e, b: p.badges.length, score: p.badges.length * 100 + e }; }).sort((a, b) => b.score - a.score);
  $('#lbTitle').textContent = rows.length ? `${first(rows[0].p)} leads the gym in clout` : 'Clout leaderboard';
  $('#lbBody').innerHTML = rows.map((r, i) => `<tr class="${r.p.id === S.user.id ? 'me' : ''}"><td class="rank" data-l="Rank">${i + 1}</td><td data-l="Member"><div class="who">${av(r.p, '')}<div><b>${esc(r.p.name)}${r.p.id === S.user.id ? ' (you)' : ''}</b><span>${r.p.fict ? 'Fitder Original (fictional)' : esc(r.p.badges[0] || 'JMU member')}</span></div></div></td><td class="num" data-l="Badges">${r.b}</td><td class="num" data-l="Endorsements">${r.e}</td><td class="num" data-l="Clout score">${r.score.toLocaleString()}</td></tr>`).join('');
}

// ---------------------------------------------------------------- my profile
const chips = (name, arr) => arr.map(v => `<label class="chip"><input type="checkbox" name="${name}" value="${esc(v)}"><span>${esc(v)}</span></label>`).join('');
$('#fGreen').innerHTML = chips('green', GREEN); $('#fRed').innerHTML = chips('red', RED); $('#fBadges').innerHTML = chips('badges', BADGES);
$('#fOpen').innerHTML = OPEN.map(x => `<option>${esc(x)}</option>`).join(''); $('#fSplit').innerHTML = SPLITS.map(x => `<option>${esc(x)}</option>`).join('');
const checked = n => $$(`input[name=${n}]:checked`).map(i => i.value);
function readForm() {
  return { name: $('#fName').value.trim().slice(0, 40), headline: $('#fHead').value.trim().slice(0, 80), gym: $('#fCo').value.trim().slice(0, 50),
    open_to: $('#fOpen').value, split: $('#fSplit').value, take: $('#fTake').value.trim().slice(0, 160),
    green: checked('green'), red: checked('red'), badges: checked('badges') };
}
function fillForm(r) {
  $('#fName').value = r ? r.name : ''; $('#fHead').value = r ? r.headline : ''; $('#fCo').value = r ? r.gym : '';
  $('#fOpen').value = r && OPEN.includes(r.open_to) ? r.open_to : OPEN[0]; $('#fSplit').value = r && SPLITS.includes(r.split) ? r.split : SPLITS[0]; $('#fTake').value = r ? r.take : '';
  ['green', 'red', 'badges'].forEach(n => $$(`input[name=${n}]`).forEach(i => i.checked = !!(r && (r[n] || []).includes(i.value))));
}
function updatePreview() {
  const f = readForm();
  const row = { ...f, id: S.user ? S.user.id : 'preview', name: f.name || 'Your Name', headline: f.headline || 'Aspiring Spotter | Open to Work(outs)', created_at: S.me ? S.me.created_at : new Date().toISOString() };
  $('#preview').innerHTML = card(toCard(row), { preview: true });
  $('#fSave').textContent = S.me ? 'Save changes' : 'Publish my profile';
}
$('#pForm').addEventListener('input', updatePreview);
$('#pForm').addEventListener('submit', async e => {
  e.preventDefault(); const f = readForm();
  if (!f.name) { toast('Add a name first. Even Big Steve has a name.'); $('#fName').focus(); return; }
  const btn = $('#fSave'); btn.disabled = true;
  const q = S.me ? sb.from('profiles').update(f).eq('id', S.user.id).select().single() : sb.from('profiles').insert({ id: S.user.id, ...f }).select().single();
  const { data, error } = await q; btn.disabled = false;
  if (error) return oops('save your profile', error);
  const isNew = !S.me; S.me = data; S.profs = S.profs.filter(p => p.id !== data.id).concat(data);
  renderAll(); updatePreview(); $('#needProfile').hidden = true;
  toast(isNew ? 'Profile published. Gary has already viewed it.' : 'Profile updated.');
  if (isNew) location.hash = 'deck';
});
$('#cForm').addEventListener('submit', async e => {
  e.preventDefault(); const body = $('#cMsg').value.trim();
  if (!body) { toast('Write a message first.'); $('#cMsg').focus(); return; }
  const btn = e.submitter || $('#cForm button'); btn.disabled = true;
  const { error } = await sb.from('messages').insert({ body: body.slice(0, 1000) });
  btn.disabled = false; if (error) return oops('send your message', error);
  $('#cMsg').value = ''; toast('Message sent. The Fitder team will see it soon.');
});
$('#footContact').addEventListener('click', e => { e.preventDefault(); if (!S.user) { location.href = 'privacy.html#contact'; return; } location.hash = 'me'; setTimeout(() => { const c = $('#contact'); if (c) c.scrollIntoView(); }, 50); });
$('#signOut').addEventListener('click', async () => { await sb.auth.signOut(); location.hash = ''; });
$('#delProfile').addEventListener('click', () => {
  if (!S.me) return toast('You do not have a profile yet.');
  openModal(`<p class="kick nm">Careful</p><h2>Delete your Fitder profile?</h2><p>This removes your profile, your swipes and your matches for everyone. It cannot be undone.</p><div class="dbtns"><button class="btn d" data-act="confirmDelete">Delete my profile</button><button class="btn o" data-act="close">Cancel</button></div>`);
});

// ---------------------------------------------------------------- data loading
async function loadIncidents() {
  const [inc, ends] = await Promise.all([
    sb.from('incidents').select('id,equipment,happened,message,endorse_count,created_at').order('created_at', { ascending: false }).limit(100),
    sb.from('endorsements').select('incident_id')
  ]);
  if (inc.error) oops('load incident reports', inc.error); else S.incidents = inc.data;
  if (!ends.error) S.endorsed = new Set(ends.data.map(x => x.incident_id));
}
async function loadAll() {
  const [me, profs, sw, ms] = await Promise.all([
    sb.from('profiles').select('*').eq('id', S.user.id).maybeSingle(),
    sb.from('profiles').select('*').order('created_at', { ascending: false }).limit(500),
    sb.from('swipes').select('target,kind'),
    sb.from('matches').select('*')
  ]);
  if (profs.error) oops('load profiles', profs.error);
  S.me = me.data || null; S.profs = profs.data || [];
  S.swipes = {}; (sw.data || []).forEach(x => S.swipes[x.target] = x.kind);
  S.matches = ms.data || [];
  await loadIncidents();
}

// ---------------------------------------------------------------- routing
const VIEWS = ['login', 'deck', 'network', 'incidents', 'leaderboard', 'me']; let cur = 'login';
function route() {
  let h = location.hash.slice(1);
  if (!S.user) h = 'login';
  else if (!S.me) h = 'me';
  else if (!VIEWS.includes(h) || h === 'login') h = 'deck';
  cur = h;
  document.body.classList.toggle('out', !S.user);
  $('#needProfile').hidden = !(S.user && !S.me);
  VIEWS.forEach(v => $('#v-' + v).classList.toggle('on', v === cur));
  $$('nav a').forEach(a => { const on = a.getAttribute('href') === '#' + cur; a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  if (cur === 'network') { S.matches.forEach(m => markSeen(otherOf(m))); renderSide(); setTimeout(renderNetwork, 1500); }
}
window.addEventListener('hashchange', () => { route(); window.scrollTo(0, 0); });
document.addEventListener('keydown', e => {
  if (!ov.hidden) { if (e.key === 'Escape') closeModal(); return; }
  if (cur !== 'deck') return; const t = document.activeElement && document.activeElement.tagName; if (/INPUT|TEXTAREA|SELECT/.test(t || '')) return;
  if (e.key === 'ArrowRight') decide('spot'); else if (e.key === 'ArrowLeft') decide('nope'); else if (e.key === 'ArrowDown') { e.preventDefault(); decide('nemesis'); } else if (e.key === 'u' || e.key === 'U') undo();
});
function renderAll() { if (!S.user) return; renderDeck(); renderSide(); renderNetwork(); renderIncidents(); renderLeaders(); }

// ---------------------------------------------------------------- sign in
$('#loginDemo').innerHTML = card(CAST[9]);
let loginEmail = '';
const lErr = m => { $('#lErr').textContent = m || ''; };
function showStep(code) { $('#stepEmail').style.display = code ? 'none' : 'grid'; $('#stepCode').style.display = code ? 'grid' : 'none'; lErr(''); (code ? $('#lCode') : $('#lEmail')).focus(); }
function authMessage(error) {
  const m = String(error && (error.code || error.message) || '');
  if (/not_authorized|not authorized/i.test(m)) return 'Sign-in emails are not set up for this address yet. The Fitder admin needs to finish email setup.';
  if (/rate|429|too many/i.test(m)) return 'Too many code requests. Wait a few minutes and try again.';
  if (/database error|saving new user/i.test(m)) return 'Fitder is JMU only. Use your @dukes.jmu.edu or @jmu.edu email.';
  if (/expired|invalid|otp/i.test(m)) return 'That code did not work. It may have expired, so request a new one.';
  return 'Something went wrong. Try again in a moment.';
}
$('#loginForm').addEventListener('submit', async e => {
  e.preventDefault(); lErr('');
  if ($('#stepCode').style.display !== 'grid') {
    const email = $('#lEmail').value.trim().toLowerCase();
    if (!JMU.test(email)) return lErr('Fitder is JMU only. Use your @dukes.jmu.edu or @jmu.edu email.');
    const b = $('#lSend'); b.disabled = true; b.textContent = 'Sending...';
    const { error } = await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
    b.disabled = false; b.textContent = 'Email me a sign-in code';
    if (error) { console.error(error); return lErr(authMessage(error)); }
    loginEmail = email; $('#lSentTo').textContent = email; showStep(true);
  } else {
    const token = $('#lCode').value.replace(/\s/g, '');
    if (!/^\d{6,10}$/.test(token)) return lErr('Enter the number code from the email.');
    const b = $('#lVerify'); b.disabled = true; b.textContent = 'Checking...';
    const { error } = await sb.auth.verifyOtp({ email: loginEmail, token, type: 'email' });
    b.disabled = false; b.textContent = 'Sign in';
    if (error) { console.error(error); return lErr(authMessage(error)); }
  }
});
$('#lBack').addEventListener('click', () => showStep(false));

// ---------------------------------------------------------------- boot
let booted = null;
async function boot(session) {
  const uid = session && session.user ? session.user.id : null;
  if (uid === booted) return; booted = uid;
  if (!uid) { S.user = null; route(); return; }
  S.user = session.user; lsPrefix = 'fitder2.' + uid + '.';
  S.local.dec = LS.get('dec', {}); S.local.matches = LS.get('lmatches', []); S.mine = LS.get('mine', []); S.seen = LS.get('seen', []); S.hist = [];
  $('#acctEmail').textContent = 'Signed in as ' + (session.user.email || 'a JMU member') + '. Other members never see your email.';
  $('#deck').innerHTML = '<div class="loading">Loading your pipeline...</div>';
  await loadAll(); fillForm(S.me); updatePreview(); renderAll(); route();
}
sb.auth.onAuthStateChange((_event, session) => { setTimeout(() => boot(session), 0); });
sb.auth.getSession().then(({ data }) => boot(data.session));
route();
}
