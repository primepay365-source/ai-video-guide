/* Prompt library. Concepts are built from subjects × shot ideas, then written in the style each tool responds to.
   Only syntax we could verify is used: Hailuo bracket camera commands, Higgsfield preset names, Midjourney parameters.
   Google Flow has no official slash commands: the "short starter" lines are plain words Veo reads as a prompt. */
window.TOOLS = {
  flow: { n: 'Google Flow / Veo', note: 'Veo makes sound too, so each prompt ends with an Audio line. Flow has no official slash commands: a short line like "/city fpv to storefront" only works because Veo reads the words.' },
  flora: { n: 'Flora', note: 'Flora is a canvas that chains other models (image, video, text). Recipes name example models; pick whichever your plan offers.' },
  claude: { n: 'Claude', note: 'Writing help: scripts, shot lists, hooks, captions and prompts for the other tools.' },
  runway: { n: 'Runway', note: 'Runway’s prompting guide suggests putting the camera move first, then the scene.' },
  kling: { n: 'Kling', note: 'Kling has a separate negative-prompt box; the last line goes there.' },
  sora: { n: 'Sora', note: 'Sora follows shot-by-shot descriptions and can make sound.' },
  pika: { n: 'Pika', note: 'Keep Pika prompts short. Pikaffects and Pikaframes are menu features, not prompt words.' },
  luma: { n: 'Luma', note: 'Luma responds to short “camera …” phrases and supports start/end keyframes.' },
  hailuo: { n: 'Hailuo / MiniMax', note: 'The [bracket] camera commands work with Hailuo’s Director models; you can combine up to three in one bracket.' },
  higgs: { n: 'Higgsfield', note: 'Pick the named preset in Higgsfield’s camera controls. Preset names change; check the current list.' },
  mj: { n: 'Midjourney', note: 'Makes the still first; then animate it in Midjourney video with a short motion prompt.' },
  seed: { n: 'Seedance', note: 'Seedance handles multi-shot prompts. Available in Dreamina/CapCut and other platforms; options vary.' },
  wan: { n: 'Wan', note: 'Open video model, used through apps and ComfyUI. Plain descriptive prompts work best.' },
  firefly: { n: 'Adobe Firefly', note: 'Describe the scene in the prompt; set shot size, angle and motion in Firefly’s camera controls.' }
};
window.PROMPTS = (() => {
const out = [];
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
// camera move vocabulary: sentence, Runway phrase, Hailuo bracket, Higgsfield preset (verified names only), Luma phrase, display name
const MP = {
  orbit: ['A slow 180-degree orbit', 'Slow orbit', '[Truck left, Pan right]', '360 Orbit', 'orbit left', 'Orbit 180°'],
  orbit360: ['A continuous 360-degree orbit', '360-degree orbit', '[Truck left, Pan right]', '360 Orbit', 'orbit 360', 'Orbit 360°'],
  lazysusan: ['A locked-off shot as the subject turns on a turntable', 'Static camera', '[Static shot]', 'Lazy Susan', 'static', 'Turntable'],
  pushin: ['A slow push in', 'Slow dolly in', '[Push in]', 'Dolly In', 'push in', 'Push in'],
  pullout: ['A slow pull back', 'Slow dolly out', '[Pull out]', null, 'pull out', 'Pull back'],
  crash: ['A fast crash zoom', 'Crash zoom in', '[Zoom in]', 'Crash Zoom In', 'crash zoom in', 'Crash zoom'],
  macro: ['An extreme macro close-up that slides slowly across', 'Macro tracking shot', '[Truck right]', null, 'macro, truck right', 'Macro slide'],
  drift: ['A slow floating drift', 'Gentle drift', '[Truck right]', null, 'slow drift', 'Drift'],
  craneUp: ['A rising crane shot', 'Crane up', '[Pedestal up, Tilt down]', null, 'crane up', 'Crane up'],
  craneDown: ['A descending crane shot', 'Crane down', '[Pedestal down, Tilt up]', null, 'crane down', 'Crane down'],
  topdown: ['A top-down overhead shot, slowly rotating', 'Overhead shot', '[Static shot]', null, 'top down', 'Top-down'],
  fpvFly: ['A fast FPV drone flight', 'FPV drone shot', '[Push in, Pedestal down]', 'FPV Drone', 'FPV fly-through', 'FPV fly'],
  fpvDive: ['An FPV drone dive', 'FPV drone dive', '[Pedestal down, Push in]', 'FPV Drone', 'FPV dive', 'FPV dive'],
  fpvThrough: ['An FPV fly-through', 'FPV fly-through', '[Push in]', 'FPV Drone', 'fly through', 'Fly-through'],
  fpvSkim: ['A low FPV ground skim', 'Low FPV shot', '[Push in]', 'FPV Drone', 'low fly-over', 'Ground skim'],
  fpvOrbit: ['A banking FPV orbit', 'FPV orbit', '[Truck left, Pan right]', 'FPV Drone', 'orbit', 'FPV orbit'],
  fpvRise: ['An FPV pull-away rise', 'FPV rise and pull back', '[Pull out, Pedestal up]', 'FPV Drone', 'pull out and rise', 'Pull-away rise'],
  track: ['A side tracking shot', 'Tracking shot', '[Tracking shot]', null, 'tracking shot', 'Tracking'],
  lead: ['A leading shot moving backward ahead of the subject', 'Leading dolly shot', '[Pull out]', null, 'pull out', 'Leading'],
  follow: ['A follow shot from behind', 'Follow shot', '[Tracking shot]', null, 'follow', 'Follow'],
  handheld: ['A handheld phone shot', 'Handheld', '[Shake]', null, 'handheld', 'Handheld'],
  static: ['A locked-off static shot', 'Static shot', '[Static shot]', null, 'static', 'Static'],
  dollyzoom: ['A dolly zoom (vertigo effect)', 'Dolly zoom', '[Push in, Zoom out]', null, 'dolly zoom', 'Dolly zoom'],
  whip: ['A fast whip pan', 'Whip pan', '[Pan right]', null, 'whip pan', 'Whip pan'],
  bullet: ['A bullet-time orbit around a frozen moment', 'Bullet time', '[Truck left, Pan right]', 'Bullet Time', 'orbit', 'Bullet time'],
  flyover: ['An aerial fly-over', 'Aerial drone shot', '[Push in, Tilt down]', null, 'aerial fly over', 'Fly-over'],
  truckR: ['A slow sideways truck right', 'Truck right', '[Truck right]', null, 'truck right', 'Truck right'],
  panR: ['A slow pan right', 'Pan right', '[Pan right]', null, 'pan right', 'Pan right'],
  riseReveal: ['A rising reveal from behind the foreground', 'Pedestal up reveal', '[Pedestal up]', null, 'pedestal up', 'Rise reveal'],
  reveal: ['A pull-back reveal from a tight detail', 'Pull-back reveal', '[Pull out]', null, 'pull out', 'Pull-back reveal'],
  hyperlapse: ['A hyperlapse', 'Hyperlapse', '[Push in]', null, 'hyperlapse', 'Hyperlapse'],
  timelapse: ['A locked-off time-lapse', 'Time-lapse', '[Static shot]', null, 'static time-lapse', 'Time-lapse'],
  rack: ['A rack focus from the foreground to the subject', 'Rack focus', '[Static shot]', null, 'rack focus', 'Rack focus'],
  pov: ['A first-person POV shot with hands in frame', 'POV handheld', '[Push in, Shake]', null, 'POV', 'POV'],
  spiral: ['A spiralling descent', 'Spiral orbit', '[Truck left, Pan right, Push in]', null, 'spiral down', 'Spiral'],
  robot: ['A fast robotic-arm camera swing', 'Robotic camera move', '[Truck left, Pan right, Push in]', 'Robot Arm', 'swing around', 'Robot arm']
};
const NEG = 'blurry, warped shapes, extra objects, melted text, watermark, flicker';
const FMT = {
  flow: c => ({ p: `${c.ca ? cap(c.act) : `${MP[c.m][0]} of ${c.subj} ${c.set}. ${cap(c.act)}`}. Lighting: ${c.light}. Style: ${c.style}. Vertical 9:16, 8 seconds. Audio: ${c.audio}.`, x: `Short starter (plain words, not an official command): ${c.short}` }),
  kling: c => ({ p: `${cap(c.subj)} ${c.set}, ${c.act}. Camera: ${MP[c.m][0].toLowerCase()}. ${cap(c.light)}. ${cap(c.style)}.\nNegative prompt: ${NEG}` }),
  runway: c => ({ p: `${MP[c.m][1]}: ${c.subj} ${c.set}. ${cap(c.act)}. ${cap(c.light)}, ${c.style}.` }),
  sora: c => ({ p: `Style: ${c.style}.\nShot: ${MP[c.m][0]} — ${c.subj} ${c.set}.\nAction: ${c.act}.\nLight: ${c.light}.\nSound: ${c.audio}.\nFormat: vertical 9:16.` }),
  hailuo: c => ({ p: `${MP[c.m][2]} ${cap(c.subj)} ${c.set}, ${c.act}. ${cap(c.light)}, ${c.style}.` }),
  higgs: c => ({ p: `Camera preset: ${MP[c.m][3]}\nPrompt: ${cap(c.subj)} ${c.set}, ${c.act}. ${cap(c.light)}. ${cap(c.style)}.` }),
  luma: c => ({ p: `${cap(c.subj)} ${c.set}. ${cap(c.act)}. camera ${MP[c.m][4]}. ${cap(c.light)}, ${c.style}.` }),
  pika: c => ({ p: `${cap(c.subj)} ${c.set}, ${c.act}, ${MP[c.m][0].toLowerCase()}, ${c.style}` }),
  mj: c => ({ p: `${cap(c.subj)} ${c.set}, ${c.light}, ${c.style}, cinematic product photograph --ar 9:16 --style raw --s 250`, x: `Animate it: use the image in Midjourney video with a short motion prompt such as “${c.act}, ${MP[c.m][0].toLowerCase()}” and --motion high (use low for subtle moves).` }),
  seed: c => ({ p: `Shot 1: ${MP[c.m][0]} of ${c.subj} ${c.set}. ${cap(c.act)}.\nShot 2: close-up detail of ${c.subj}, ${c.light}.\nStyle: ${c.style}, vertical 9:16.` }),
  wan: c => ({ p: `${cap(c.subj)} ${c.set}. ${cap(c.act)}. ${MP[c.m][0]}. ${cap(c.light)}. ${cap(c.style)}.` }),
  firefly: c => ({ p: `${cap(c.subj)} ${c.set}. ${cap(c.act)}. ${cap(c.light)}. ${cap(c.style)}.`, x: `Camera controls: match “${MP[c.m][0].toLowerCase()}” with the motion, shot size and angle settings.` }),
  flora: c => ({ p: `Flora canvas recipe\n1. Image block (e.g. Nano Banana or FLUX): "${c.subj} ${c.set}, ${c.light}, ${c.style}, vertical 9:16"\n2. Video block (e.g. Kling or Veo), fed by the image: "${c.act}, ${MP[c.m][0].toLowerCase()}"\n3. Duplicate the video block with a second model and compare side by side.` })
};
let n = 0;
function emit(tool, cat, title, c, v) {
  const r = FMT[tool](c);
  out.push({ id: 'p' + (n++), tool, cat, t: title, m: MP[c.m] ? MP[c.m][5] : '', p: r.p, x: r.x || '', v: tool === 'mj' ? Object.assign({}, v, { m: 'drift' }) : v });
}
// deterministic tool rotation; Higgsfield only where a verified preset matches the move
function pick(list, i, m) { for (let k = 0; k < list.length; k++) { const t = list[(i + k) % list.length]; if (t === 'higgs' && !MP[m][3]) continue; return t; } return list[0]; }
const ALL = ['flow', 'kling', 'runway', 'sora', 'higgs', 'hailuo', 'flow', 'luma', 'pika', 'mj', 'seed', 'kling', 'flora', 'wan', 'firefly', 'runway'];

function cat(id, subs, ideas, mk, tools = ALL) {
  let i = 0;
  subs.forEach((S, si) => ideas.forEach((I, ii) => {
    const c = mk(S, I);
    if (!c) return;
    const tool = pick(tools, si * 5 + ii * 3 + i++, c.m);
    emit(tool, id, `${S.n} · ${I.n}`, c, c.v);
  }));
}

/* ---------- Viral product ads ---------- */
const PROD = [
  { n: 'Perfume', d: 'a frosted glass perfume bottle with a heavy gold cap', s: 'perfume', hue: 330, ing: 'jasmine petals and curls of citrus peel', k: 'perfume' },
  { n: 'Face serum', d: 'an amber glass serum bottle with a black dropper', s: 'serum', hue: 30, ing: 'aloe slices and clear water droplets', k: 'serum' },
  { n: 'Energy drink', d: 'an ice-cold aluminium energy drink can covered in condensation', s: 'can', hue: 140, ing: 'ice cubes and lime wedges', k: 'energy drink' },
  { n: 'Sneaker', d: 'a white running sneaker with a bright orange sole', s: 'sneaker', hue: 20, ing: 'foam pellets and woven threads', k: 'sneaker' },
  { n: 'Headphones', d: 'matte black over-ear wireless headphones', s: 'headphones', hue: 260, ing: 'glowing soundwave rings and tiny chrome parts', k: 'headphones' },
  { n: 'Smartwatch', d: 'a titanium smartwatch with a glowing display', s: 'watch', hue: 200, ing: 'tiny gears and glass shards', k: 'smartwatch' },
  { n: 'Smartphone', d: 'a slim smartphone with an edge-to-edge screen', s: 'phone', hue: 220, ing: 'floating glass panes and app icons', k: 'phone' },
  { n: 'Supplement tub', d: 'a white supplement tub with a bold green label', s: 'bottle', hue: 100, ing: 'capsules and fresh green leaves', k: 'supplement' },
  { n: 'Lipstick', d: 'a gold lipstick tube with a deep red bullet', s: 'lipstick', hue: 350, ing: 'rose petals and pigment powder', k: 'lipstick' },
  { n: 'Cold brew', d: 'a glass cold brew bottle with a kraft paper label', s: 'bottle', hue: 25, ing: 'roasted coffee beans and ice', k: 'cold brew' },
  { n: 'Face cream', d: 'a frosted white face cream jar with a silver lid', s: 'jar', hue: 190, ing: 'soft cream swirls and white petals', k: 'face cream' },
  { n: 'Gold ring', d: 'a diamond solitaire ring in polished yellow gold', s: 'ring', hue: 45, ing: 'sparkles and ribbons of silk', k: 'ring' }
];
const PI_ = [
  { n: 'Splash burst', m: 'orbit', fx: 'splash', a: S => `a crown of clear water erupts around it and freezes mid-air`, set: 'on a wet black stone plinth', l: 'hard rim light from behind and a soft top light', st: 'high-end commercial, glossy reflections, crisp detail', au: 'deep whoosh, water splash, low bass hit', sh: 'splash orbit' },
  { n: 'Levitation turn', m: 'lazysusan', fx: 'levitate', a: S => `it floats a few centimetres above the plinth and turns slowly while dust motes drift through the light`, set: 'in a soft-lit studio with a seamless backdrop', l: 'large soft key light with a gentle floor reflection', st: 'minimal luxury ad, calm and clean', au: 'airy pad and a soft shimmer', sh: 'floating spin' },
  { n: 'Ingredient orbit', m: 'orbit360', fx: 'particles', a: S => `${S.ing} orbit around it in a slow ring`, set: 'on a mirror plinth against a deep coloured backdrop', l: 'glowing back light and crisp highlights', st: 'premium product film, shallow depth of field', au: 'gentle whooshes and a soft chime', sh: 'ingredients orbit' },
  { n: 'Crash zoom reveal', m: 'crash', a: S => `the camera crash-zooms from the wide studio straight onto the logo`, set: 'on a glossy pedestal in a big empty studio', l: 'punchy key light with dark edges', st: 'bold social ad, fast and energetic', au: 'a riser into a hard impact', sh: 'crash zoom logo' },
  { n: 'Light-trail wrap', m: 'orbit360', fx: 'trails', a: S => `ribbons of neon light spiral around it and leave glowing trails`, set: 'in a dark studio', l: 'lit only by the light trails and a thin rim light', st: 'futuristic commercial, long-exposure look', au: 'electric swoosh and a synth pulse', sh: 'neon light trails', dark: 1 },
  { n: 'Macro texture slide', m: 'macro', a: S => `close enough to see texture, edges and the embossed logo`, set: 'on a dark reflective surface', l: 'raking side light', st: 'macro lens, very shallow depth of field', au: 'quiet room tone and a soft tick', sh: 'macro details' },
  { n: 'Drop and land', m: 'pushin', fx: 'drop', a: S => `it drops into frame and lands on the plinth with a soft puff of dust`, set: 'in a clean bright studio', l: 'bright soft light', st: 'playful social ad, smooth slow motion on impact', au: 'a whoosh then a soft thud', sh: 'drop and land' },
  { n: 'Light sweep', m: 'drift', fx: 'sweep', a: S => `a slow band of light glides across it, catching every edge`, set: 'centred on a seamless coloured backdrop', l: 'a single moving strip light', st: 'elegant hero shot, rich colour', au: 'soft riser and a gentle sparkle', sh: 'light sweep hero' }
];
cat('Viral product ads', PROD, PI_, (S, I) => ({ subj: S.d, set: I.set, act: I.a(S), m: I.m, light: I.l, style: I.st, audio: I.au, short: `${S.k} ${I.sh}`, v: { w: 'studio', s: S.s, hue: S.hue, m: I.m, fx: I.fx, dark: I.dark } }));

/* ---------- Brand & commercial ---------- */
const BR = [
  { n: 'Specialty café', d: 'a small specialty coffee café', w: 'table', s: 'cup', hue: 28, craft: 'a barista pouring latte art into a ceramic cup', people: 'two friends laughing at a sunny window table', hero: 'a latte with a perfect rosetta on a wooden counter', k: 'cafe' },
  { n: 'Boutique gym', d: 'a boutique strength gym', w: 'room', var: 'gym', s: 'person', look: 'sport', craft: 'chalked hands gripping a knurled barbell', people: 'a coach high-fiving a member after a set', hero: 'a lifter locking out a heavy deadlift', k: 'gym' },
  { n: 'Boutique hotel', d: 'a boutique hotel', w: 'room', var: 'warm', s: 'none', craft: 'housekeeping folding crisp white linen', people: 'a couple dropping their bags and smiling at the view', hero: 'a sunlit suite with the curtains drifting open', k: 'hotel' },
  { n: 'Skincare brand', d: 'a clean skincare brand', w: 'studio', s: 'serum', hue: 30, craft: 'a dropper releasing a single golden drop', people: 'a woman applying serum in a bright bathroom', hero: 'the serum bottle on wet stone with soft reflections', k: 'skincare' },
  { n: 'Tech startup', d: 'a hardware tech startup', w: 'void', s: 'machine', var: 'device', hue: 210, craft: 'an engineer placing a tiny component on a circuit board', people: 'a small team gathered around a laptop, celebrating', hero: 'the device rotating as its parts gently separate', k: 'tech' },
  { n: 'Jewellery store', d: 'a fine jewellery store', w: 'studio', s: 'ring', hue: 45, dark: 1, craft: 'a jeweller setting a diamond under a loupe', people: 'a customer trying on a ring, eyes lighting up', hero: 'a gold ring turning on black velvet', k: 'jewellery' },
  { n: 'Bakery', d: 'a neighbourhood bakery', w: 'table', s: 'cake', hue: 20, craft: 'hands dusting flour over fresh dough', people: 'a child pressing their nose to the pastry case', hero: 'a glossy chocolate cake being sliced', k: 'bakery' },
  { n: 'Wellness centre', d: 'a modern wellness and recovery centre', w: 'spa', s: 'pod', craft: 'a staff member preparing a recovery pod', people: 'a client relaxing after a session, eyes closed', hero: 'a glowing recovery pod in a calm white room', k: 'wellness centre' }
];
const BI = [
  { n: 'Opening establisher', m: 'craneDown', a: S => `an opening shot descending into ${S.d} as the first light of the day comes in`, set: '', sh: 'opening crane down' },
  { n: 'Behind the craft', m: 'macro', a: S => `${S.craft}, in close detail`, sh: 'craft close-up' },
  { n: 'People moment', m: 'track', a: S => `${S.people}, natural and unposed`, sh: 'people moment', person: 1 },
  { n: 'Hero shot', m: 'orbit', a: S => `${S.hero}`, sh: 'hero orbit' },
  { n: 'Logo end card', m: 'pushin', fx: 'sweep', a: S => `the camera settles on ${S.hero}, leaving clean space on the right for the logo and tagline`, sh: 'logo end card' },
  { n: 'Day in the life', m: 'hyperlapse', a: S => `a quick time-lapse of a full day at ${S.d}, from opening to closing`, sh: 'day timelapse' }
];
cat('Brand & commercial', BR, BI, (S, I) => ({ subj: S.d, set: 'in a warm, inviting space', act: I.a(S), ca: 0, m: I.m, light: 'soft natural light with warm practical lamps', style: 'polished brand commercial, gentle colour grade, smooth camera', audio: 'warm acoustic music bed and subtle room ambience', short: `${S.k} ${I.sh}`, v: { w: S.w, var: S.var, s: I.person ? 'person' : S.s, look: S.look || 'def', hue: S.hue, m: I.m, fx: I.fx, dark: S.dark } }));

/* ---------- FPV ---------- */
const FP = [
  { n: 'City street → storefront', d: 'a busy city street that ends at a glowing boutique storefront', w: 'city', tod: 'dusk', s: 'storefront', l: 'dusk light with shop windows glowing', k: 'city fpv to storefront' },
  { n: 'Luxury villa', d: 'a modern hillside villa with an infinity pool', w: 'nature', tod: 'golden', s: 'house', l: 'golden-hour sun', k: 'villa fpv' },
  { n: 'Mountain ridge', d: 'a hiker standing on a rocky mountain ridge', w: 'nature', tod: 'day', s: 'person', look: 'street', l: 'clear midday sun', k: 'mountain fpv' },
  { n: 'Beach resort', d: 'a beachfront resort at sunset', w: 'nature', tod: 'golden', s: 'house', l: 'warm sunset glow', k: 'resort fpv' },
  { n: 'Restaurant interior', d: 'a candlelit restaurant with a chef at the pass', w: 'room', var: 'warm', s: 'person', l: 'warm candlelight and pendant lamps', k: 'restaurant fpv' },
  { n: 'Gym floor', d: 'a gym floor full of equipment and athletes', w: 'room', var: 'gym', s: 'person', look: 'sport', l: 'cool overhead strip lights', k: 'gym fpv' },
  { n: 'Mountain road', d: 'a sports car on a winding mountain road', w: 'road', s: 'car', hue: 0, l: 'late afternoon sun', k: 'car fpv' },
  { n: 'Night market', d: 'a neon night market packed with food stalls', w: 'city', tod: 'night', s: 'person', look: 'leather', l: 'neon signs and string lights', k: 'night market fpv' },
  { n: 'Forest cabin', d: 'a wooden cabin deep in a misty pine forest', w: 'nature', tod: 'dawn', s: 'house', l: 'soft misty dawn light', k: 'forest cabin fpv' },
  { n: 'Factory floor', d: 'a clean factory floor where robotic arms assemble an engine', w: 'void', s: 'machine', var: 'engine', hue: 20, l: 'cool industrial light', k: 'factory fpv' }
];
const FI = [
  { n: 'Dive to entrance', m: 'fpvDive', a: S => `an FPV drone dives from high above ${S.d} and pulls out just above the entrance` },
  { n: 'Street-level rush', m: 'fpvFly', a: S => `an FPV drone races low through ${S.d}, banking around corners, and stops right at the hero subject` },
  { n: 'Fly-through door', m: 'fpvThrough', a: S => `an FPV drone flies straight through the open front of ${S.d} and into the space` },
  { n: 'Ground skim', m: 'fpvSkim', a: S => `an FPV drone skims inches above the ground toward ${S.d}` },
  { n: 'Banking orbit', m: 'fpvOrbit', a: S => `an FPV drone whips around ${S.d} in a tight banking orbit` },
  { n: 'Pull-away rise', m: 'fpvRise', a: S => `an FPV drone starts close on ${S.d}, then pulls back and rockets up to reveal the whole area` }
];
cat('FPV', FP, FI, (S, I) => ({ subj: S.d, set: '', act: I.a(S), ca: 1, m: I.m, light: S.l, style: 'cinewhoop FPV look, slight fisheye, natural motion blur, smooth stabilised flight', audio: 'drone rush, wind and a driving beat', short: `${S.k}${I.m === 'fpvFly' ? '' : ' ' + I.n.toLowerCase()}`, v: { w: S.w, tod: S.tod, var: S.var, s: S.s, look: S.look, hue: S.hue, m: I.m } }));

/* ---------- Food ---------- */
const FD = [
  { n: 'Smash burger', d: 'a double smash burger with melting cheese', s: 'burger', hue: 20, pour: 'melted cheese', ing: 'pickles, onions and sesame seeds', pc: [246, 196, 67] },
  { n: 'Ramen', d: 'a steaming bowl of tonkotsu ramen with a soft egg', s: 'bowl', hue: 30, pour: 'rich golden broth', ing: 'spring onions, nori and chilli flakes', pc: [220, 170, 90] },
  { n: 'Pizza', d: 'a wood-fired margherita pizza', s: 'pizza', hue: 10, pour: 'a thin stream of olive oil', ing: 'basil leaves and torn mozzarella', pc: [200, 190, 60] },
  { n: 'Latte', d: 'a latte in a ceramic cup with latte art', s: 'cup', hue: 30, pour: 'silky steamed milk', ing: 'coffee beans and cinnamon', pc: [240, 230, 210] },
  { n: 'Chocolate cake', d: 'a glossy chocolate layer cake', s: 'cake', hue: 15, pour: 'warm chocolate ganache', ing: 'cocoa nibs and raspberries', pc: [70, 36, 24] },
  { n: 'Sushi platter', d: 'a sushi platter on dark slate', s: 'plate', hue: 350, pour: 'a drizzle of soy sauce', ing: 'sesame seeds and salmon roe', pc: [60, 30, 20] },
  { n: 'Berry smoothie', d: 'a berry smoothie in a tall glass', s: 'glass', hue: 330, pour: 'thick berry smoothie', ing: 'blueberries, strawberries and mint', pc: [200, 60, 110] },
  { n: 'Pancakes', d: 'a stack of fluffy pancakes with butter', s: 'stack', hue: 35, pour: 'maple syrup', ing: 'blueberries and powdered sugar', pc: [150, 80, 20] },
  { n: 'Biryani', d: 'a copper handi of saffron biryani', s: 'bowl', hue: 40, pour: 'a spoon of ghee', ing: 'fried onions, mint and saffron strands', pc: [240, 200, 100] },
  { n: 'Cocktail', d: 'a citrus cocktail in a coupe glass', s: 'glass', hue: 45, pour: 'the bright citrus cocktail', ing: 'orange peel twists and ice shards', pc: [255, 170, 60] },
  { n: 'Grain salad', d: 'a colourful grain salad bowl', s: 'bowl', hue: 100, pour: 'lemon tahini dressing', ing: 'pomegranate seeds, herbs and toasted nuts', pc: [240, 220, 160] },
  { n: 'Masala dosa', d: 'a crisp golden masala dosa with chutneys', s: 'plate', hue: 40, pour: 'a ladle of sambar', ing: 'curry leaves and mustard seeds', pc: [200, 110, 40] }
];
const FI2 = [
  { n: 'Hero pour', m: 'pushin', fx: 'pour', a: S => `a slow-motion pour of ${S.pour} over it` },
  { n: 'Steam close-up', m: 'macro', fx: 'steam', a: S => `wisps of steam curl up through the light` },
  { n: 'Ingredient drop', m: 'static', fx: 'ingredients', a: S => `${S.ing} fall in slow motion and land around it` },
  { n: 'Top-down flat lay', m: 'topdown', a: S => `the table is styled with napkins and cutlery as hands reach in from the edges` },
  { n: 'Table orbit', m: 'orbit', a: S => `the camera circles the dish as light glints off the sauce` },
  { n: 'First bite', m: 'handheld', fx: 'hand', a: S => `a hand reaches in and lifts the first bite, phone-camera feel` }
];
cat('Food', FD, FI2, (S, I) => {
  const ex = S.s === 'burger' && I.n === 'Ingredient drop';
  return { subj: S.d, set: 'on a rustic wooden table', act: ex ? 'the burger’s layers lift apart into an exploded stack, then drop back together' : I.a(S), m: I.m, light: 'warm window light from the side with a soft fill', style: 'appetising food commercial, rich colour, shallow depth of field', audio: 'sizzle, pour and gentle kitchen ambience', short: `${S.n.toLowerCase()} ${I.n.toLowerCase()}`, v: { w: 'table', s: ex ? 'machine' : S.s, var: ex ? 'burger' : undefined, fx: ex ? 'explode' : I.fx, hue: S.hue, m: I.m, pc: S.pc } };
});

/* ---------- Fashion ---------- */
const FS = [
  { n: 'Streetwear', d: 'a model in an oversized hoodie, cargo pants and chunky sneakers', look: 'street', w: 'city', tod: 'day' },
  { n: 'Silk saree', d: 'a model in a deep red silk saree with a gold zari border', look: 'saree', w: 'studio', hue: 350 },
  { n: 'Evening gown', d: 'a model in a flowing emerald evening gown', look: 'gown', w: 'runway' },
  { n: 'Summer linen', d: 'a model in a relaxed white linen set', look: 'linen', w: 'nature', tod: 'golden' },
  { n: 'Leather jacket', d: 'a model in a black leather biker jacket', look: 'leather', w: 'city', tod: 'night' },
  { n: 'Athleisure', d: 'a model in a matching sports bra and leggings set', look: 'sport', w: 'studio', hue: 200 },
  { n: 'Bridal lehenga', d: 'a bride in an ivory lehenga with fine embroidery', look: 'bridal', w: 'studio', hue: 40 },
  { n: 'Tailored suit', d: 'a model in a navy double-breasted suit', look: 'suit', w: 'city', tod: 'dusk' }
];
const FSI = [
  { n: 'Runway walk', m: 'lead', a: S => `walks confidently toward the camera` },
  { n: '360 freeze', m: 'bullet', a: S => `mid-twirl, fabric frozen in the air while time stands still` },
  { n: 'Fabric detail', m: 'macro', a: S => `the camera glides over the fabric, stitching and texture` },
  { n: 'City strut', m: 'track', a: S => `strides along the street with attitude` },
  { n: 'Spin reveal', m: 'lazysusan', fx: 'spin', a: S => `turns slowly on the spot to show the whole look` },
  { n: 'Wind & petals', m: 'drift', fx: 'petals', a: S => `stands still as wind lifts the fabric and petals drift past` }
];
cat('Fashion', FS, FSI, (S, I) => ({ subj: S.d, set: S.w === 'runway' ? 'on a lit runway' : S.w === 'city' ? 'on a city street' : S.w === 'nature' ? 'in a sunlit field' : 'in a minimal studio', act: I.a(S), m: I.m, light: 'soft key light with a strong rim light', style: 'high-fashion editorial film, 35mm look, rich colour', audio: 'confident fashion beat and fabric rustle', short: `${S.n.toLowerCase()} ${I.n.toLowerCase()}`, v: { w: S.w, tod: S.tod, hue: S.hue, s: 'person', look: S.look, m: I.m, fx: I.fx, D: I.m === 'macro' ? 2.2 : undefined } }));

/* ---------- Real estate ---------- */
const RE = [
  { n: 'Modern villa', d: 'a modern white villa with a pool', ext: 1, tod: 'golden' },
  { n: 'City apartment', d: 'a bright city apartment living room', var: 'light' },
  { n: 'Penthouse', d: 'a penthouse living room with skyline views at night', var: 'night' },
  { n: 'Beach house', d: 'a beach house with wide decks', ext: 1, tod: 'golden' },
  { n: 'Office space', d: 'a modern open-plan office', var: 'office' },
  { n: 'Farmhouse', d: 'a farmhouse surrounded by fields', ext: 1, tod: 'day' },
  { n: 'Studio flat', d: 'a cosy studio flat with warm lighting', var: 'warm' },
  { n: 'Duplex home', d: 'a contemporary duplex home', ext: 1, tod: 'dusk' }
];
const REX = [
  { n: 'Drone rise reveal', m: 'craneUp', a: S => `the camera rises from the front lawn to reveal the whole property and its surroundings` },
  { n: 'Fly-over', m: 'flyover', a: S => `an aerial pass over the roof and garden` },
  { n: 'Front door fly-through', m: 'fpvThrough', a: S => `a smooth glide up the path and in through the front door` },
  { n: 'Twilight time-lapse', m: 'timelapse', a: S => `day turns to dusk and the windows glow warm` },
  { n: 'Exterior orbit', m: 'orbit', a: S => `the camera circles the building to show every side` },
  { n: 'Walk-up push', m: 'pushin', a: S => `a steady walk up to the entrance` },
  { n: 'Top-down plot', m: 'topdown', a: S => `an overhead view of the plot, pool and landscaping` }
];
const REI = [
  { n: 'Slow glide', m: 'drift', a: S => `a slow glide through the room` },
  { n: 'Corner reveal', m: 'truckR', a: S => `the camera slides out from behind a wall to reveal the space` },
  { n: 'Pan across', m: 'panR', a: S => `a slow pan from the window to the living area` },
  { n: 'Window time-lapse', m: 'timelapse', a: S => `sunlight sweeps across the floor as the day passes` },
  { n: 'Walk-through', m: 'fpvThrough', a: S => `a smooth one-take walk-through from the entrance into the main room` },
  { n: 'Detail rack focus', m: 'rack', a: S => `focus shifts from a plant in the foreground to the room behind` },
  { n: 'Pull-back reveal', m: 'reveal', a: S => `start on a styled detail, then pull back to reveal the full room` }
];
RE.forEach((S, si) => (S.ext ? REX : REI).forEach((I, ii) => {
  const c = { subj: S.d, set: '', act: I.a(S), ca: 0, m: I.m, light: S.ext ? 'golden-hour sun with warm window glow' : 'soft daylight from large windows', style: 'luxury real estate film, straight verticals, smooth gimbal movement', audio: 'light piano and soft room ambience', short: `${S.n.toLowerCase()} ${I.n.toLowerCase()}` };
  c.set = S.ext ? 'at golden hour' : 'with styled furniture';
  emit(pick(ALL, si * 7 + ii * 3, I.m), 'Real estate', `${S.n} · ${I.n}`, c, S.ext ? { w: 'nature', tod: S.tod, s: 'house', m: I.m } : { w: 'room', var: S.var, s: 'none', m: I.m, fg: I.m === 'rack' ? 1 : 0 });
}));

/* ---------- Wellness ---------- */
const WL = [
  { n: 'Cold plunge', d: 'a steel cold plunge tub with icy water and drifting mist', w: 'spa', s: 'tub' },
  { n: 'Red light therapy', d: 'a person standing in front of a tall red light panel', w: 'room', var: 'red', s: 'person', post: 'red' },
  { n: 'Infrared sauna', d: 'a cedar infrared sauna with a warm glow', w: 'room', var: 'sauna', s: 'person', post: 'warm' },
  { n: 'Breathwork', d: 'a woman doing breathwork on a mat at sunrise', w: 'nature', tod: 'dawn', s: 'person', look: 'white', sit: 1 },
  { n: 'Hyperbaric chamber', d: 'a sleek hyperbaric chamber in a calm white room', w: 'spa', s: 'pod' },
  { n: 'IV lounge', d: 'a relaxed IV drip lounge with soft armchairs', w: 'room', var: 'spa', s: 'person', sit: 1 },
  { n: 'Float pod', d: 'a glowing float pod with soft blue light', w: 'spa', s: 'pod', post: 'cool' },
  { n: 'Yoga', d: 'a person holding a yoga pose in a sunlit studio', w: 'room', var: 'light', s: 'person', look: 'sport', up: 1 }
];
const WLI = [
  { n: 'Calm push-in', m: 'pushin', fx: 'mist', a: S => `a slow push in as soft mist drifts through the frame` },
  { n: 'Vapour close-up', m: 'macro', fx: 'steam', a: S => `close details of water, steam and textures` },
  { n: 'Slow orbit', m: 'orbit', a: S => `a gentle orbit that shows the whole setup` },
  { n: 'Top-down calm', m: 'topdown', a: S => `an overhead view, still and symmetrical` },
  { n: 'Soft pan', m: 'panR', a: S => `a slow pan across the room to the main subject` },
  { n: 'Floating drift', m: 'drift', a: S => `a weightless drift with soft focus at the edges` }
];
cat('Wellness', WL, WLI, (S, I) => ({ subj: S.d, set: '', act: I.a(S), m: I.m, light: 'soft diffused light, calm and clean', style: 'premium wellness film, slow and serene, muted natural palette', audio: 'calm ambient pad, slow breathing and water sounds', short: `${S.n.toLowerCase()} ${I.n.toLowerCase()}`, v: { w: S.w, tod: S.tod, var: S.var, s: S.s, look: S.look || 'white', sit: S.sit, up: S.up, m: I.m, fx: I.fx, post: S.post } }));

/* ---------- Cinematic ---------- */
const CN = [
  { n: 'Lone traveller', d: 'a lone traveller in a long coat on a mountain ridge', w: 'nature', tod: 'day', look: 'coat' },
  { n: 'Rainy neon street', d: 'a woman with a clear umbrella on a rainy neon street', w: 'city', tod: 'night', look: 'leather', fx: 'rain' },
  { n: 'Desert drive', d: 'a vintage car on an empty desert highway', w: 'road', s: 'car', hue: 160 },
  { n: 'Sunrise run', d: 'a runner on a hill at sunrise', w: 'nature', tod: 'dawn', look: 'sport' },
  { n: 'Misty forest', d: 'a figure walking through a misty pine forest', w: 'nature', tod: 'dawn', look: 'coat', fx: 'mist' },
  { n: 'Rooftop dusk', d: 'a man on a rooftop at dusk looking over the city', w: 'city', tod: 'dusk', look: 'suit' },
  { n: 'Rainy window', d: 'a woman reading by a rain-streaked café window', w: 'room', var: 'warm', look: 'def', fx: 'rain' },
  { n: 'Futuristic lab', d: 'a scientist in a white lab with glowing screens', w: 'void', look: 'white' },
  { n: 'Old bazaar', d: 'a bustling old bazaar at golden hour', w: 'city', tod: 'dusk', look: 'linen' },
  { n: 'Monsoon balcony', d: 'a cup of chai on a balcony during monsoon rain', w: 'room', var: 'warm', s: 'cup', fx: 'rain' }
];
const CNI = [
  { n: 'Vertigo push', m: 'dollyzoom', a: S => `the background stretches as realisation hits` },
  { n: 'Pull-back reveal', m: 'reveal', a: S => `start tight, then pull back to show how small they are in the world` },
  { n: 'Silhouette hold', m: 'static', a: S => `a still silhouette against a glowing sky, only the weather moving` },
  { n: 'Tracking follow', m: 'follow', a: S => `the camera follows from behind as they move forward` },
  { n: 'Whip pan', m: 'whip', a: S => `a whip pan lands on them mid-moment` },
  { n: 'Epic crane', m: 'craneUp', a: S => `the camera cranes up high to reveal the vast surroundings` }
];
cat('Cinematic', CN, CNI, (S, I) => ({ subj: S.d, set: '', act: I.a(S), m: I.m, light: 'motivated natural light with deep contrast', style: 'cinematic film still in motion, anamorphic lens, 2.39:1 feel, film grain', audio: 'atmospheric score and natural ambience', short: `${S.n.toLowerCase()} ${I.n.toLowerCase()}`, v: { w: S.w, tod: S.tod, var: S.var, s: S.s || 'person', look: I.n === 'Silhouette hold' ? 'dark' : S.look, hue: S.hue, m: I.m, fx: S.fx } }));

/* ---------- UGC ---------- */
const UG = [
  { n: 'Unboxing', d: 'a creator unboxing new earbuds at a desk', w: 'table', s: 'box', fx: 'hand' },
  { n: 'Skincare routine', d: 'a creator applying serum in a bathroom mirror', w: 'room', var: 'spa', s: 'person', look: 'white' },
  { n: 'Get ready with me', d: 'a creator getting ready for a night out', w: 'room', var: 'warm', s: 'person', look: 'gown' },
  { n: 'Product review', d: 'a creator talking to camera about a protein powder', w: 'room', var: 'light', s: 'person', look: 'sport' },
  { n: 'Café vlog', d: 'a creator filming their coffee at a café', w: 'table', s: 'cup', fx: 'hand' },
  { n: 'Gym check-in', d: 'a creator filming a quick gym routine', w: 'room', var: 'gym', s: 'person', look: 'sport' },
  { n: 'Recipe hands', d: 'hands making a quick smoothie at home', w: 'table', s: 'glass', fx: 'hand' },
  { n: 'Day in my life', d: 'a creator’s slow morning routine', w: 'room', var: 'light', s: 'person', look: 'linen' }
];
const UGI = [
  { n: 'Selfie talk', m: 'handheld', a: S => `holding the phone at arm’s length and talking to camera` },
  { n: 'Hand demo', m: 'macro', a: S => `close-up of hands showing the product, natural and unpolished` },
  { n: 'POV', m: 'pov', a: S => `first-person view with hands in frame` },
  { n: 'Snap zoom reaction', m: 'crash', a: S => `a quick snap zoom on their surprised reaction` },
  { n: 'Mirror shot', m: 'static', a: S => `filmed in a mirror with the phone visible` },
  { n: 'Walk & talk', m: 'lead', a: S => `walking and talking toward the camera` }
];
cat('UGC', UG, UGI, (S, I) => ({ subj: S.d, set: '', act: I.a(S), m: I.m, light: 'natural window light', style: 'authentic UGC, shot on a phone, slight handheld shake, casual framing', audio: 'natural voice and room sound, no music', short: `${S.n.toLowerCase()} ${I.n.toLowerCase()}`, v: { w: S.w, var: S.var, s: S.s, look: S.look, m: I.m, fx: S.fx, D: S.s === 'person' ? 2.2 : undefined, ty: S.s === 'person' ? 1.35 : undefined } }), ['flow', 'sora', 'kling', 'seed', 'runway', 'hailuo', 'flow', 'pika', 'wan']);

/* ---------- AI transitions (start & end frames) ---------- */
const TP = [
  { n: 'Day → night city', a: 'a city street at noon', b: 'the same street at night with neon signs', ca: 'C', cb: 'B' },
  { n: 'Product → ingredients', a: 'a skincare bottle on a plinth', b: 'the natural ingredients it’s made from', ca: 'A', cb: 'C' },
  { n: 'Sketch → real', a: 'a pencil sketch of a sneaker', b: 'the real sneaker on a pedestal', ca: 'G', cb: 'A' },
  { n: 'Empty → furnished', a: 'an empty room with bare walls', b: 'the same room fully furnished and styled', ca: 'H', cb: 'H' },
  { n: 'Raw → plated', a: 'raw ingredients on a board', b: 'the finished plated dish', ca: 'D', cb: 'D' },
  { n: 'Phone → world', a: 'a phone screen showing a beach photo', b: 'the real beach, wide and bright', ca: 'G', cb: 'C' },
  { n: 'Outfit change', a: 'a model in casual clothes', b: 'the same model in an evening outfit', ca: 'E', cb: 'C' },
  { n: 'Seasons change', a: 'a tree in spring blossom', b: 'the same tree in snowy winter', ca: 'C', cb: 'S' },
  { n: 'Logo → product', a: 'a brand logo on a dark background', b: 'the hero product in the same position', ca: 'G', cb: 'A' },
  { n: 'Before → after', a: 'a tired face before a treatment', b: 'the same face looking refreshed and glowing', ca: 'E', cb: 'E' },
  { n: 'Blueprint → building', a: 'an architectural blueprint', b: 'the finished building at golden hour', ca: 'G', cb: 'B' },
  { n: 'Coffee → café', a: 'a top-down coffee cup', b: 'the café full of people', ca: 'D', cb: 'H' }
];
const TPI = [
  { n: 'Morph (start/end frame)', id: 'morph', m: 'static', how: 'morphs smoothly from the first frame into the last frame' },
  { n: 'Fly-through object', id: 'through', m: 'pushin', how: 'the camera flies into a dark detail in the first scene and emerges in the second' },
  { n: 'Spin match', id: 'spin', m: 'orbit', how: 'the camera spins 180 degrees and lands on the second scene in the same framing' },
  { n: 'Whip into next scene', id: 'whip', m: 'whip', how: 'a fast whip pan blurs from the first scene into the second' }
];
let ti = 0;
const TT = ['flow', 'kling', 'luma', 'pika', 'runway', 'flora', 'seed'];
TP.forEach(S => TPI.forEach(I => {
  const tool = TT[ti++ % TT.length];
  let p;
  if (tool === 'flow') p = `Use Frames to Video.\nStart frame: ${S.a}.\nEnd frame: ${S.b}.\nPrompt: ${I.how}, seamless and continuous, cinematic, 8 seconds. Audio: a smooth whoosh into soft ambience.`;
  else if (tool === 'kling') p = `Start frame: ${S.a}. End frame: ${S.b}.\nPrompt: ${I.how}, seamless, no cuts, cinematic lighting.\nNegative prompt: ${NEG}`;
  else if (tool === 'luma') p = `Keyframes — start: ${S.a}; end: ${S.b}.\nPrompt: ${I.how}, one continuous shot.`;
  else if (tool === 'pika') p = `Pikaframes — first frame: ${S.a}; last frame: ${S.b}.\nPrompt: ${I.how}, smooth`;
  else if (tool === 'runway') p = `First frame: ${S.a}. Last frame: ${S.b} (use a model with first/last-frame input).\nPrompt: ${I.how}, seamless and continuous.`;
  else if (tool === 'seed') p = `Shot 1: ${S.a}.\nTransition: ${I.how}.\nShot 2: ${S.b}.\nStyle: cinematic, vertical 9:16.`;
  else p = `Flora canvas recipe\n1. Image block: "${S.a}"\n2. Image block: "${S.b}", same framing and lighting\n3. Video block with start + end frame inputs (e.g. Kling or Veo): "${I.how}, seamless"`;
  out.push({ id: 'p' + (n++), tool, cat: 'Transitions', t: `${S.n} · ${I.n}`, m: I.n.split(' (')[0], p, x: '', v: { k: 'tr', id: I.id, a: S.ca, b: S.cb, dir: 'l' } });
}));

/* ---------- Exploded & mechanical ---------- */
const EX = [
  { n: 'Smart speaker', d: 'a cylindrical smart speaker', var: 'device', hue: 210 },
  { n: 'Camera drone', d: 'a compact camera drone', var: 'drone', hue: 200 },
  { n: 'Engine', d: 'a polished four-cylinder engine', var: 'engine', hue: 20 },
  { n: 'Watch movement', d: 'a luxury mechanical watch', var: 'watch', hue: 40 },
  { n: 'Smartphone', d: 'a flagship smartphone', var: 'phone', hue: 230 },
  { n: 'Camera lens', d: 'a professional camera lens', var: 'lens', hue: 260 },
  { n: 'Headphones', d: 'premium over-ear headphones', var: 'headphones', hue: 280 },
  { n: 'Sneaker', d: 'a performance running sneaker', var: 'sneaker', hue: 20 },
  { n: 'Burger', d: 'a gourmet burger', var: 'burger', hue: 25, w: 'table' },
  { n: 'Skincare jar', d: 'a skincare cream jar', var: 'jar', hue: 190 }
];
const EXI = [
  { n: 'Explode & reassemble', m: 'orbit', ex: 'cycle', a: S => `its parts smoothly separate into an exploded view, hover, then snap back together` },
  { n: 'Floating exploded view', m: 'orbit', ex: 'hold', a: S => `every component floats apart in mid-air, perfectly aligned, slowly drifting` },
  { n: 'Assemble from parts', m: 'pushin', ex: 'assemble', a: S => `scattered components fly in and lock together into the finished product` },
  { n: 'Blueprint to real', m: 'drift', ex: 'hold', fx: 'sweep', a: S => `a glowing wireframe blueprint fills in with real materials, layer by layer` },
  { n: 'On-beat separation', m: 'lazysusan', ex: 'beat', a: S => `the parts jump apart and back on every beat while it turns` }
];
cat('Exploded & mechanical', EX, EXI, (S, I) => ({ subj: S.d, set: S.w === 'table' ? 'on a dark wooden surface' : 'against a dark technical backdrop', act: I.a(S), m: I.m, light: 'clean studio light with cool rim highlights', style: 'premium 3D product animation, precise engineering detail, smooth easing', audio: 'mechanical clicks, servo whirs and a deep impact when parts lock', short: `${S.n.toLowerCase()} ${I.n.toLowerCase()}`, v: { w: S.w || 'void', s: 'machine', var: S.var, hue: S.hue, m: I.m, ex: I.ex, fx: I.fx } }), ['flow', 'kling', 'higgs', 'runway', 'sora', 'flora', 'hailuo', 'luma', 'mj', 'seed']);

/* ---------- Automotive ---------- */
const AU = [
  { n: 'Sports coupe', d: 'a red sports coupe', hue: 0 }, { n: 'Electric SUV', d: 'a white electric SUV', hue: 210 }, { n: 'EV sedan', d: 'a deep blue electric sedan', hue: 220 },
  { n: 'Vintage roadster', d: 'a racing-green vintage roadster', hue: 140 }, { n: 'Pickup truck', d: 'a matte black pickup truck', hue: 260 }, { n: 'Hatchback', d: 'a bright yellow hatchback', hue: 50 }
];
const AUI = [
  { n: 'Side tracking', m: 'track', w: 'road', a: S => `the car cruises along a coastal road as the camera tracks alongside` },
  { n: 'Low front push', m: 'pushin', w: 'road', a: S => `a low push toward the front grille and headlights` },
  { n: 'Hero orbit', m: 'orbit', w: 'studio', a: S => `the car sits in a dark studio as the camera orbits, light rolling over the paint` },
  { n: 'Night light trails', m: 'static', w: 'road', tod: 'night', fx: 'carlights', a: S => `the car drives through the night leaving long light trails` },
  { n: 'Drone chase', m: 'craneUp', w: 'road', a: S => `a drone rises and chases the car along a winding road` },
  { n: 'Wheel macro', m: 'macro', w: 'studio', a: S => `extreme close-up of the wheel, brake caliper and tyre tread` }
];
cat('Automotive', AU, AUI, (S, I) => ({ subj: S.d, set: '', act: I.a(S), m: I.m, light: 'low golden sun with glossy reflections', style: 'car commercial, ultra-sharp, smooth stabilised camera', audio: 'engine growl, tyre hum and a cinematic hit', short: `${S.n.toLowerCase()} ${I.n.toLowerCase()}`, v: { w: I.w, tod: I.tod, s: 'car', hue: S.hue, m: I.m === 'track' ? 'carchase' : I.m, fx: I.fx, dark: I.w === 'studio' ? 1 : 0, D: I.w === 'studio' ? 5 : undefined } }));

/* ---------- Pika effects (menu features, verified names) ---------- */
[['Explode', 'explode', 'the product blasts apart into pieces'], ['Melt', 'melt', 'the product slowly melts into a glossy puddle'], ['Crush', 'squish', 'a hydraulic press crushes the product flat'], ['Inflate', 'inflate', 'the product puffs up like a balloon'], ['Squish', 'squish', 'the product squishes like soft jelly'], ['Cake-ify', 'none', 'the product is sliced open to reveal it’s cake inside']].forEach(([nm, fx, d]) => {
  out.push({ id: 'p' + (n++), tool: 'pika', cat: 'Pika effects', t: `Pikaffect · ${nm}`, m: 'Effect', p: `Upload a clean product photo, choose Pikaffects → ${nm}.\nOptional prompt: ${d}, studio background, satisfying`, x: 'Pikaffects is a menu of preset effects; the list changes, so check what’s currently offered.', v: fx === 'explode' ? { w: 'studio', s: 'machine', var: 'jar', m: 'static', fx: 'explode', hue: 190 } : { w: 'studio', s: 'can', hue: 140, m: 'static', fx: fx === 'none' ? 'sweep' : fx } });
});

/* ---------- Google Flow features ---------- */
const FF = [
  ['Frames to Video · product reveal', 'Use Frames to Video.\nStart frame: an empty marble plinth in a soft studio.\nEnd frame: the perfume bottle standing on the plinth.\nPrompt: the bottle materialises from swirling light and settles on the plinth, slow push in. Audio: shimmer and a soft bass swell.', { w: 'studio', s: 'perfume', m: 'pushin', fx: 'particles', hue: 330 }, 'Frames to Video takes a start and/or end image.'],
  ['Frames to Video · animate a still', 'Use Frames to Video with only a start frame (your best product photo).\nPrompt: slow 180-degree orbit, soft reflections moving across the surface, everything else stays still. Audio: quiet room tone.', { w: 'studio', s: 'serum', m: 'orbit', hue: 30 }, 'Best way to keep a real product looking accurate.'],
  ['Ingredients to Video · same product in every shot', 'Use Ingredients to Video. Add your product photo, a location image and a style image as ingredients.\nPrompt: the product on a café counter as a barista slides it toward camera, morning light, handheld. Audio: café ambience.', { w: 'table', s: 'cup', m: 'handheld' }, 'Ingredient support depends on the model you pick; check Flow’s model table.'],
  ['Extend · continue a shot', 'Select the finished clip and choose Extend.\nPrompt for the extension: the camera keeps pushing in until the logo fills the frame, light flares across. Audio: riser into a soft hit.', { w: 'city', tod: 'dusk', s: 'storefront', m: 'pushin' }, 'Extend continues from the end of the clip; some camera edits can’t be applied to extended clips.'],
  ['Camera motion control', 'Generate the shot, then use the Camera option on the clip and choose a motion such as dolly in or pan left, instead of describing it in the prompt.', { w: 'studio', s: 'watch', m: 'panL', hue: 200 }, 'Camera controls depend on the model and mode.'],
  ['Camera position control', 'Use the Camera option on the clip and choose a new camera position (e.g. lower angle) to re-frame the same moment.', { w: 'studio', s: 'sneaker', m: 'static', h: .5, hue: 20 }, 'Useful for coverage: same action, new angle.'],
  ['Scenebuilder · build the reel', 'Add your clips to Scenebuilder, put them in order, trim each with the handles, preview, then download the scene and finish the edit (captions, music) in your editor.', { k: 'pace', id: 'beat' }, 'Scenebuilder is for arranging and trimming; do captions and music in your editor.'],
  ['Short starter · what “/city fpv to storefront” really does', 'Flow has no official slash commands. Typing "/city fpv to storefront" works because Veo reads the words as a short prompt. For more control, expand it:\nAn FPV drone races low down a busy city street at dusk, banking past street lamps, and slows to a stop in front of a glowing boutique storefront. Style: cinewhoop look, motion blur. Vertical 9:16. Audio: drone rush into street ambience.', { w: 'city', tod: 'dusk', s: 'storefront', m: 'fpvFly' }, 'Short lines give the model more freedom; full prompts give you more control.']
];
FF.forEach(([t, p, v, x]) => out.push({ id: 'p' + (n++), tool: 'flow', cat: 'Flow features', t, m: 'Feature', p, x, v }));

/* ---------- Claude: scripts, shot lists, prompts ---------- */
const CB = [
  { n: 'Café', b: 'a specialty coffee café', aud: 'young professionals who work from cafés', off: 'a new single-origin pour-over menu' },
  { n: 'Skincare', b: 'a clean skincare brand', aud: 'women 22–35 with sensitive skin', off: 'a vitamin C serum launch' },
  { n: 'Gym', b: 'a boutique strength gym', aud: 'beginners nervous about lifting', off: 'a 2-week free trial' },
  { n: 'Real estate', b: 'a real estate agent', aud: 'first-time buyers', off: 'a new 3-bedroom listing' },
  { n: 'Restaurant', b: 'a modern Indian restaurant', aud: 'couples looking for date-night spots', off: 'a new tasting menu' },
  { n: 'Wellness centre', b: 'a recovery and wellness centre (cold plunge, sauna, red light)', aud: 'busy founders and athletes', off: 'an intro recovery session' }
];
const CT = [
  ['script', 'Reel script', b => `Write a 15-second Instagram Reel script for ${b.b}. Audience: ${b.aud}. Goal: promote ${b.off}.\nFormat as a table with columns: time (0–15s), visual, on-screen text (max 6 words), voiceover.\nStart with a hook in the first 1.5 seconds, keep one idea per shot, end with a clear call to action. Give me 3 hook options at the end.`],
  ['shots', 'Shot list', b => `Create a shot list for a 20-second Reel for ${b.b} promoting ${b.off}.\nFor each shot give: number, duration, shot size, camera angle, camera move, subject/action, lighting, and transition into the next shot.\nKeep it to 8–10 shots, mostly 1–3 seconds each, vertical 9:16.`],
  ['prompt', 'Shot list → video prompts', b => `Here is my shot list for ${b.b}: [paste shot list].\nTurn each shot into a ready-to-paste video prompt. Write two versions per shot: one for Google Veo (include an Audio line) and one for Kling (include a negative prompt line).\nKeep the same product description, lighting and colour palette in every prompt so the shots match.`],
  ['hooks', 'Hook ideas', b => `Give me 10 scroll-stopping hooks for a Reel by ${b.b} about ${b.off}, aimed at ${b.aud}.\nMix formats: a question, a bold claim, a "POV:", a mistake people make, a before/after, a number.\nFor each, suggest the opening visual that goes with it.`],
  ['caption', 'Caption + hashtags', b => `Write an Instagram caption for a Reel by ${b.b} promoting ${b.off}.\nFirst line must work as a hook on its own. 3 short lines max, one clear call to action, friendly tone, no exaggerated claims.\nThen suggest 8 hashtags: 3 broad, 3 niche, 2 local.`],
  ['board', 'Storyboard frames', b => `Write 6 storyboard frames for a Reel by ${b.b} promoting ${b.off}.\nFor each frame, write an image prompt I can paste into an image model: subject, setting, composition, lens, lighting, colour palette, vertical 9:16.\nKeep the same character/product description word-for-word across frames for consistency.`],
  ['music', 'Music brief', b => `Write a music brief for a 20-second Reel by ${b.b}.\nInclude: mood words, tempo (BPM range), genre references, instruments, structure (intro / build / drop / ending) with timings, and where the beat drops should land on the visuals. Suggest search terms for royalty-free libraries.`],
  ['edit', 'Edit plan', b => `I have these clips for ${b.b}: [list clips with durations].\nPlan the edit for a 15-second Reel at about 100 BPM: order of clips, cut points on beats, which transitions (whip, zoom, match cut), where to use speed ramps, text timing, and sound effects. Output as a timeline table.`],
  ['style', 'Video style guide', b => `Create a short video style guide for ${b.b}.\nCover: colour palette (hex codes), grade look, fonts for captions, caption style and placement for Reels safe zones, camera movement rules, transition rules, music mood, and 5 things to avoid. Keep it to one page.`],
  ['repurpose', 'Cut-downs & A/B hooks', b => `I have a 30-second ad for ${b.b} promoting ${b.off}: [paste script].\nCut it into: a 15-second version, a 7-second version, and 3 alternate openings to A/B test. Keep the same call to action. Explain what you removed and why.`]
];
CB.forEach(b => CT.forEach(([id, nm, f]) => out.push({ id: 'p' + (n++), tool: 'claude', cat: 'Writing & planning', t: `${b.n} · ${nm}`, m: '', p: f(b), x: '', v: { k: 'doc', id } })));
const CTOOL = [
  ['Google Flow / Veo', 'one detailed paragraph: shot and camera move, subject, setting, action, lighting, style, then "Audio:" with sound effects and ambience. Vertical 9:16, 8 seconds.'],
  ['Kling', 'subject, action, scene, then "Camera:" with the move, lighting and style. Add a separate negative-prompt line.'],
  ['Runway', 'start with the camera move, then a colon, then the scene, then details. Keep it under 60 words.'],
  ['Sora', 'Style line, then Shot, Action, Light and Sound lines. Describe one clear shot.'],
  ['Hailuo / MiniMax', 'start with bracket camera commands such as [Push in] or [Truck left, Pan right], then the scene.'],
  ['Higgsfield', 'name the camera preset to pick (e.g. Crash Zoom In, FPV Drone, Bullet Time, 360 Orbit), then the scene prompt.'],
  ['Luma', 'scene and action, then a short "camera …" phrase, then lighting and style.'],
  ['Pika', 'one short sentence: subject, action, camera, style.'],
  ['Midjourney', 'an image prompt for the first frame with --ar 9:16 and --style raw, plus a short motion prompt to animate it.'],
  ['Seedance', 'a multi-shot prompt: Shot 1, Shot 2 (and Shot 3 if needed), then Style.'],
  ['Flora', 'a canvas recipe: which image block and model, which video block and model, and the prompt for each.']
];
CTOOL.forEach(([t, f]) => out.push({ id: 'p' + (n++), tool: 'claude', cat: 'Writing & planning', t: `Prompt converter · ${t}`, m: '', p: `You are a video prompt writer. Rewrite my idea as a ${t} prompt.\nFormat: ${f}\nKeep product names, colours and the main subject exactly as I describe them. Give me 3 variations: safe, bold and very cinematic.\nMy idea: [describe the shot]`, x: '', v: { k: 'doc', id: 'prompt' } }));
[
  ['Prompt doctor', 'critique', 'Here is a video prompt that gave me a messy result: [paste prompt]. The problem was: [what went wrong].\nExplain what likely confused the model, then rewrite the prompt to fix it. Keep it the same length or shorter.'],
  ['Consistent character sheet', 'character', 'Create a character sheet I can reuse across AI video tools for: [describe person].\nGive one fixed description paragraph (face, hair, skin tone, build, outfit, accessories) and a short version under 25 words. Then list 5 things to keep identical in every prompt.'],
  ['Product description lock', 'character', 'Write a precise, reusable description of my product for AI image and video prompts: [paste product details or describe photo].\nCover shape, material, colours (with hex if possible), label layout and logo position. Give a long and a short version.'],
  ['Brand-safe claims check', 'critique', 'Check this Reel script and caption for claims that could be risky or misleading (health, results, comparisons): [paste].\nSuggest safer wording that keeps the energy.'],
  ['Turn a reference reel into a plan', 'shots', 'I like this reel’s style: [describe what happens shot by shot, or paste a transcript].\nBreak down its visual techniques (camera moves, transitions, pacing, text style, music sync) without copying its story. Then write an original shot list for my brand using the same techniques: [describe brand].'],
  ['30-day content calendar', 'edit', 'Make a 30-day Reels calendar for [business].\nMix: 40% educational, 30% behind the scenes, 20% product, 10% trends. For each day: hook, format, shot idea, and which AI tool or real footage to use.']
].forEach(([t, id, p]) => out.push({ id: 'p' + (n++), tool: 'claude', cat: 'Writing & planning', t, m: '', p, x: '', v: { k: 'doc', id } }));

return out;
})();
