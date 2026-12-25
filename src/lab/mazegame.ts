/**
 * "Be the model" on the Lab page: MazeEval played by a person who gets only
 * the text the models got. The map appears when the game is over.
 * Limits as in the paper: a tenth visit to one cell ends the game, and so
 * does running out of 3n² moves.
 */
import { canMove, dailySeed, DIRS, makeMaze, move, sight, solve, type Cell, type Dir, type Maze } from './maze';

const root = document.querySelector<HTMLElement>('[data-maze]');
if (root) start(root);

function start(root: HTMLElement) {
  const $ = <T extends HTMLElement>(name: string) => root.querySelector<T>(`[data-maze-${name}]`)!;
  const t = JSON.parse(root.dataset.strings!) as Record<string, string> & { dirs: Record<Dir, string>; short: Record<Dir, string> };
  const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k]));
  const board = $('board');
  const prompt = $('prompt');
  const log = $<HTMLOListElement>('log');
  const said = $('said');
  const result = $('result');
  const map = $('map');
  const controls = $('controls');
  const starts = [...root.querySelectorAll<HTMLButtonElement>('[data-maze-start]')];
  const moves = [...root.querySelectorAll<HTMLButtonElement>('[data-maze-move]')];

  let maze: Maze;
  let daily = 0; // the day's seed while its maze is being played
  let here: Cell = [0, 0];
  let path: Cell[] = [];
  let visits = new Map<string, number>();
  let used = 0;
  let walls = 0;
  let playing = false;

  const xy = (c: Cell) => `(${c[0]}, ${c[1]})`;
  const saw = () => DIRS.map((d) => `${sight(maze, here, d)}${t.short[d]}`).join(', ');

  function describe() {
    const goal = maze.n - 1;
    prompt.textContent = [
      t.see,
      ...DIRS.map((d) => {
        const far = sight(maze, here, d);
        let c = here;
        for (let i = 0; i < far; i++) c = move(c, d);
        return `- ${t.dirs[d]}: ${fill(far === 1 ? t.cell : t.cells, { n: far })}${far ? ` (${fill(t.to, { c: xy(c) })})` : ''}`;
      }),
      '',
      fill(t.position, { c: xy(here) }),
      fill(t.goal, { c: xy([goal, goal]) })
    ].join('\n');
  }

  function begin(n: number, seed: number) {
    maze = makeMaze(n, seed);
    here = [0, 0];
    path = [here];
    visits = new Map([[String(here), 1]]);
    used = walls = 0;
    playing = true;
    log.replaceChildren();
    said.textContent = '';
    map.replaceChildren();
    result.hidden = true;
    controls.hidden = false;
    board.hidden = false;
    describe();
    prompt.focus({ preventScroll: true });
  }

  function go(d: Dir) {
    if (!playing) return;
    used++;
    if (!canMove(maze, here, d)) {
      walls++;
      said.textContent = fill(t.wall, { d: t.dirs[d].toLocaleLowerCase() });
    } else {
      const li = document.createElement('li');
      const next = move(here, d);
      li.textContent = fill(t.moved, { from: xy(here), saw: saw(), d: t.dirs[d].toLocaleLowerCase(), to: xy(next) });
      log.append(li);
      log.scrollTop = log.scrollHeight;
      here = next;
      path.push(here);
      const count = (visits.get(String(here)) ?? 0) + 1;
      visits.set(String(here), count);
      said.textContent = count > 1 ? fill(t.again, { c: xy(here), n: count }) : '';
      describe();
      if (here[0] === maze.n - 1 && here[1] === maze.n - 1) return finish('won');
      if (count >= 10) return finish('loop');
    }
    if (used >= 3 * maze.n ** 2) finish('budget');
  }

  function finish(how: 'won' | 'loop' | 'budget' | 'gaveUp') {
    playing = false;
    controls.hidden = true;
    said.textContent = '';
    const steps = path.length - 1;
    const best = solve(maze);
    const lines = [
      fill(t[how], { steps, best: best.length - 1 }),
      fill(t.stats, { back: path.length - visits.size, walls }),
      fill(t[`models${maze.n}`], {})
    ];
    if (how === 'won' && daily) {
      try {
        localStorage.setItem('lab-maze', JSON.stringify({ day: daily, steps }));
      } catch {
        /* private window: the result just isn't remembered */
      }
      lines.push(t.tomorrow);
    }
    $('verdict').replaceChildren(
      ...lines.map((line) => Object.assign(document.createElement('p'), { textContent: line }))
    );
    draw(best);
    result.hidden = false;
    result.focus({ preventScroll: true });
    result.scrollIntoView({ block: 'nearest' });
  }

  /** The maze from above: walls in ink, the shortest route pale, the walk in rust. */
  function draw(best: Cell[]) {
    const S = 20;
    const size = maze.n * S;
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `-3 -3 ${size + 6} ${size + 6}`);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', t.mapLabel);
    const add = (tag: string, cls: string, attrs: Record<string, string | number>) => {
      const el = document.createElementNS(NS, tag);
      el.setAttribute('class', cls);
      for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
      svg.append(el);
      return el;
    };
    let ink = `M0 0H${size}V${size}H0Z`;
    for (let y = 0; y < maze.n; y++)
      for (let x = 0; x < maze.n; x++) {
        if (x < maze.n - 1 && !canMove(maze, [x, y], 'east')) ink += `M${(x + 1) * S} ${y * S}v${S}`;
        if (y < maze.n - 1 && !canMove(maze, [x, y], 'south')) ink += `M${x * S} ${(y + 1) * S}h${S}`;
      }
    // Repeated visits fan out a little, so a loop looks like a loop.
    const line = (cells: Cell[], spread: number) => {
      const seen = new Map<string, number>();
      return cells
        .map(([x, y], i) => {
          const k = seen.get(`${x},${y}`) ?? 0;
          seen.set(`${x},${y}`, k + 1);
          const off = spread * (k % 2 ? -1 : 1) * Math.ceil(k / 2);
          return `${i ? 'L' : 'M'}${(x + 0.5) * S + off} ${(y + 0.5) * S + off}`;
        })
        .join('');
    };
    add('path', 'maze-best', { d: line(best, 0) });
    add('path', 'maze-walls', { d: ink });
    const walk = add('path', 'maze-walk', { d: line(path, 1.3), pathLength: 1 });
    walk.setAttribute('style', `animation-duration:${Math.min(4, 0.6 + path.length * 0.05)}s`);
    add('circle', 'maze-start', { cx: S / 2, cy: S / 2, r: 4 });
    add('rect', 'maze-goal', { x: size - S / 2 - 4, y: size - S / 2 - 4, width: 8, height: 8 });
    map.replaceChildren(svg);
  }

  for (const b of starts) {
    b.addEventListener('click', () => {
      daily = b.dataset.mazeStart === 'daily' ? dailySeed(new Date()) : 0;
      begin(Number(b.dataset.size), daily || Math.floor(Math.random() * 2 ** 32));
    });
  }
  for (const b of moves) b.addEventListener('click', () => go(b.dataset.mazeMove as Dir));
  $('quit').addEventListener('click', () => playing && finish('gaveUp'));
  const keys: Record<string, Dir> = { ArrowUp: 'north', ArrowDown: 'south', ArrowRight: 'east', ArrowLeft: 'west' };
  board.addEventListener('keydown', (e) => {
    const d = keys[e.key];
    if (!d || !playing || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    go(d);
  });

  try {
    const last = JSON.parse(localStorage.getItem('lab-maze') ?? 'null');
    if (last?.day === dailySeed(new Date())) $('today').textContent = fill(t.today, { steps: last.steps });
  } catch {
    /* no storage, no reminder */
  }
}
