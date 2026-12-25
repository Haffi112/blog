/**
 * Every UI string on the site, in English and Icelandic.
 *
 * `en` is the reference shape; `is` is typed as `Dict`, so TypeScript fails
 * the build if a key is missing (or extra) in the Icelandic dictionary.
 * Strings that take a number are functions, so plural rules stay with the
 * language that needs them.
 *
 * Long prose with inline links (About page, panel copy) lives in the view
 * components as an `lang === 'is' ? … : …` branch instead of being split
 * into fragments here. Content entries (news, talks, projects, courses)
 * carry their own optional `*_is` fields — see src/content.config.ts.
 */

export const languages = {
  en: { name: 'English', short: 'EN', locale: 'en-GB', og: 'en_GB', hreflang: 'en' },
  is: { name: 'Íslenska', short: 'IS', locale: 'is-IS', og: 'is_IS', hreflang: 'is' }
} as const;

export type Lang = keyof typeof languages;

/* Icelandic plural: 1, 21, 31 … take the singular, 11 does not. */
const isOne = (n: number) => new Intl.PluralRules('is-IS').select(n) === 'one';

const en = {
  meta: {
    description:
      'Hafsteinn Einarsson — Associate Professor of Computer Science and Head of Faculty at the University of Iceland.',
    skipToContent: 'Skip to content'
  },
  nav: {
    research: 'Research',
    publications: 'Publications',
    teaching: 'Teaching',
    group: 'Group',
    writing: 'Outreach',
    about: 'About',
    cv: 'CV ↓',
    openMenu: 'Open navigation menu',
    closeMenu: 'Close navigation menu'
  },
  theme: {
    switch: 'Switch theme',
    light: 'Light',
    dark: 'Dark'
  },
  footer: {
    blurb:
      'Machine learning research at the University of Iceland: language, vision, clinical AI, and human genetics.',
    explore: 'Explore',
    elsewhere: 'Elsewhere',
    sectionsLabel: 'Site sections',
    profilesLabel: 'Profiles elsewhere',
    downloadCv: 'Download CV ↓'
  },
  hero: {
    eyebrow: 'Machine learning research',
    affiliation: [
      'Associate Professor and Head of Faculty',
      'University of Iceland'
    ],
    bioBefore:
      'I lead a research group working on language technology for Icelandic and Faroese, with projects in computer vision for the natural sciences, clinical AI and human genetics. I also talk about AI in public a lot, most recently in a ',
    bioLink: 'seven-part video series',
    bioAfter: '.',
    ctaResearch: 'Research →'
  },
  perc: {
    about: 'About this animation and its controls',
    hint: 'Click to ignite. Hold to widen the ignition front.',
    threshold: 'Threshold',
    thresholdAria: (r: number) => `Threshold ${r}`,
    inhibition: 'Inhibition',
    randomDelays: 'Random delays',
    ambient: 'Ambient waves',
    sound: 'Sound',
    ignite: 'Ignite a cascade',
    newGraph: 'New graph',
    expand: 'Open the field',
    collapse: 'Close',
    hudTitle: 'bootstrap percolation',
    firing: 'firing',
    lastCascade: 'last cascade',
    best: 'your best',
    /* Templates filled in by the inline script: {n} {m} {s}. */
    msgIdle: 'click anywhere to start a cascade',
    msgPercolated: 'percolated: half the graph in {s} s',
    firingOf: '{n} of {m}',
    season: 'The field keeps Reykjavík time: sparse and slow in the dark of December, crowded and restless in June.',
    daylight: 'Daylight',
    dayOf: '{d} {m}: {h} h {n} min',
    months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    /* Passed to the script rather than left to Intl: browsers with trimmed
       ICU data (some headless/mobile builds) have no Icelandic locale and
       would silently print "7.7". */
    decimal: '.'
  },
  home: {
    title: 'Home',
    latest: 'Latest',
    selected: 'Selected publications',
    all: 'All',
    leadKicker: 'Latest post',
    read: 'Read the post',
    about: 'More about me'
  },
  news: {
    kinds: {
      paper: 'Paper',
      post: 'Post',
      talk: 'Talk',
      media: 'Media',
      award: 'Award',
      grant: 'Grant',
      role: 'Role',
      group: 'Group',
      video: 'Video'
    }
  },
  series: {
    heading: 'Video series',
    figAlt:
      "Cartoon of Hafsteinn in a University of Iceland T-shirt, waving in front of the university's main building",
    figCaption: 'The host of the series, drawn by an image model from four photos of me.',
    description:
      'It is hard to picture how AI could actually harm us, so I made seven short films that each retell one serious argument, from an experiment in which an AI tried to blackmail an executive to a future where we lose control without noticing. I wrote the scripts. The images, music and my voice are generated with AI.',
    tiktok: 'Watch on TikTok',
    makingOf: 'How I made it'
  },
  research: {
    title: 'Research',
    description: "Research themes and the open datasets and models of Hafsteinn Einarsson's group.",
    lede: 'My group works across six research themes. Below is a short description of each, followed by the datasets and models we have released.',
    themes: 'Themes',
    projects: 'Open-source projects',
    projectsIntro:
      'Datasets, models, and tools released by the group. Most live on Hugging Face or GitHub; see the linked publication for context.'
  },
  media: {
    types: {
      article: 'Article',
      opinion: 'Op-ed',
      explainer: 'Explainer',
      radio: 'Radio',
      podcast: 'Podcast',
      livestream: 'Livestream',
      tv: 'Television',
      video: 'Video'
    }
  },
  talkTypes: {
    invited: 'invited',
    keynote: 'keynote',
    outreach: 'outreach',
    workshop: 'workshop'
  },
  project: {
    status: { active: 'active', maintenance: 'maintenance', archived: 'archived' },
    links: { huggingface: 'Hugging Face', repo: 'Code', dataset: 'Dataset', site: 'Site' }
  },
  pub: {
    links: {
      doi: 'DOI',
      arxiv: 'arXiv',
      pdf: 'PDF',
      code: 'Code',
      huggingface: 'Hugging Face',
      dataset: 'Dataset'
    },
    cite: 'Cite',
    copied: 'BibTeX copied',
    /** Shown when the clipboard is unavailable and the BibTeX is revealed instead. */
    select: 'Select and copy the BibTeX below'
  },
  publications: {
    title: 'Publications',
    description: 'Publications by Hafsteinn Einarsson — themed list with summaries and links.',
    count: (n: number) => `${n} publications`,
    lastUpdated: 'last updated',
    /** Shown under the header on pages whose summaries are not in the page language. */
    languageNote: '',
    authorship: 'Authorship convention',
    authorshipBody:
      'In NLP and ML venues, last author typically denotes the senior/PI position; first author is the lead executor (often a student I supervise). In cardiology, food science, and human genetics, the author position has different meanings — typically lead author is the primary investigator and middle authors contribute data, methods, or analysis.',
    selected: 'Selected',
    all: 'All publications'
  },
  teaching: {
    title: 'Teaching',
    description: 'Courses taught and developed by Hafsteinn Einarsson at the University of Iceland.',
    lede: 'Courses I currently teach or have developed at the University of Iceland. More than 300 students a year take them.'
  },
  course: {
    level: { bsc: 'BSc', msc: 'MSc', phd: 'PhD', mixed: 'BSc / MSc' },
    language: { english: 'English', icelandic: 'Icelandic', mixed: 'Mixed' },
    syllabus: 'Syllabus',
    taught: 'Taught:',
    semester: (s: string) => s
  },
  group: {
    title: 'Group',
    description: "Current and recent PhD and master's students supervised by Hafsteinn Einarsson.",
    lede: "Current PhD and master's students, recent alumni, and PhD-committee positions.",
    sections: {
      'phd-main': {
        label: 'PhD students (main supervisor)',
        description:
          'Three PhDs working at the intersection of language modelling, bias evaluation, and applied vision.'
      },
      'phd-committee': {
        label: 'PhD committee positions',
        description: 'Committee memberships across the University of Iceland and partner institutions.'
      },
      msc: { label: 'Current master’s students', description: '' },
      'alumni-phd': { label: 'PhD alumni', description: '' },
      'alumni-phd-committee': {
        label: 'PhD alumni (committee)',
        description: 'Doctoral graduates whose committees I served on.'
      },
      'alumni-msc': { label: 'Recent MSc alumni', description: '' }
    },
    roles: {
      'phd-main': 'PhD candidate',
      'phd-committee': 'PhD candidate',
      msc: 'MSc student',
      'alumni-phd': 'PhD graduate',
      'alumni-phd-committee': 'PhD graduate',
      'alumni-msc': 'MSc graduate'
    },
    mainSupervisor: 'Main supervisor:'
  },
  /* The /writing/ page: posts, the video series, media, talks and news.
     `sections` also feeds the nav's submenu, in page order. */
  writing: {
    title: 'Outreach',
    description: 'Blog posts, videos, media appearances and talks by Hafsteinn Einarsson.',
    lede: 'Writing, videos, interviews and talks about my work and about AI.',
    sectionsLabel: 'On this page',
    sections: {
      posts: 'Blog',
      videos: 'Videos',
      media: 'In the media',
      talks: 'Talks',
      news: 'News'
    },
    postsLede: 'Notes on things I build with AI, and the occasional detour into the maths of networks. The 2016 posts are from my PhD years.',
    minRead: (n: number) => `${n} min read`,
    /** Shown on pages whose posts are not in the page language. */
    languageNote: '',
    videosLede: 'A seven-part explainer series on AI risk that I made in October 2026, in Icelandic and English.',
    mediaLede: 'Interviews, op-eds and broadcasts, mostly in Icelandic and mostly about AI and society.',
    showEarlier: (n: number) => `Show ${n} earlier appearances`,
    hideEarlier: 'Hide earlier appearances',
    talksSummary: (n: number, since: number) =>
      `Since ${since} I have given ${n} talks at research venues, schools, healthcare institutions and professional associations.`,
    talkCount: (n: number) => `${n} ${n === 1 ? 'talk' : 'talks'}`,
    newsLede: 'Papers, grants, talks and interviews, newest first. New posts are listed above.'
  },
  post: {
    back: 'All posts',
    older: 'Older',
    newer: 'Newer',
    references: 'References',
    tags: 'Tags',
    /** Shown on a translated post, linking to the original. */
    original: 'Originally written in English',
    moreWriting: 'More posts'
  },
  about: {
    title: 'About',
    description: 'About Hafsteinn Einarsson — research, group, and contact.'
  },
  cv: {
    title: 'CV',
    heading: 'Curriculum Vitae',
    description: 'Curriculum Vitae — Hafsteinn Einarsson.',
    lede: "Two versions, both generated from this site's content via a Typst template that shares the site's typefaces and palette.",
    short: 'Short CV (2 pages) ↓',
    long: 'Full CV (all publications) ↓',
    embedLabel: "Hafsteinn Einarsson's short CV",
    fallback: 'Your browser cannot display the embedded PDF.',
    fallbackLink: 'Download the short CV here.'
  },
  lab: {
    title: 'Lab',
    /* Short form for the footer, the front page and the way back. */
    name: 'Lab',
    description:
      "Try Hafsteinn Einarsson's research: compare your words with those of Icelandic language models, run one in your own browser, find your way through a maze the way they do, and play with simulations of percolation and neurons.",
    lede: 'Research you can try instead of reading about it.',
    sections: {
      gap: 'Fill the gap',
      live: 'Your own sentence',
      pronoun: 'He or she?',
      maze: 'Be the model',
      network: 'Pass it on',
      simulations: 'Simulations'
    },
    yourWord: 'Your word',
    compare: 'Compare',
    same: 'You chose “{you}”, the same word as in the original sentence.',
    other: 'You chose “{you}”. The original sentence has “{original}”, but more than one word can fit.',
    rank: (n: number) => `no. ${n}`,
    gapNote:
      'I picked the sentences. The percentage is the probability the model gives the word, and only whole words are listed. When the word from the original sentence is not among a model’s first four, its place on the model’s list is shown below them. Leave the field empty to just see the answers.',
    live: {
      intro: (m: number) =>
        `The ${m}-million-parameter model is small enough to run in your browser. Give it a sentence in Icelandic and it shades each word by how much it surprises the model. Pick a word to see what the model expected instead, and pick one of those to put it in the sentence: change hann to hún and see what else shifts.`,
      load: (mb: number) => `Load the model (${mb} MB)`,
      once: 'Your browser keeps the model for later visits. What you type stays on your device.',
      loading: 'Loading the model…',
      failed: 'The model could not be loaded. Check your connection and try again.',
      unsupported: 'This browser is too old to run the model.',
      reading: 'Reading…',
      error: 'Something went wrong with this text. Try another one.',
      pick: 'Pick a word to see what the model expected.',
      label: 'A sentence in Icelandic',
      read: 'Read it',
      expected: 'expected',
      surprising: 'surprising',
      bits: '{n} bits of surprise',
      instead: 'In place of “{word}” the model expected:',
      swap: 'Put this word in the sentence',
      noscript: 'This part needs JavaScript.',
      examples: [
        'Hún fór út í búð og keypti sér nýjan traktor.',
        'Hann er hjúkrunarfræðingur og vinnur á Landspítalanum.',
        'Kötturinn las blaðið og fékk sér kaffi.'
      ]
    },
    chart: {
      title: 'How strongly each model expects “she” over “he”',
      job: 'Job title',
      value: 'Probability of “she”, by model size',
      he: '← he',
      she: 'she →',
      gender: { m: 'masc.', f: 'fem.' },
      note: 'The share of “hún” when only “hún” and “hann” are counted. A handful of job titles I picked, not a replication of the paper.'
    },
    maze: {
      daily: "Today's maze, 7 × 7",
      small: 'Small, 5 × 5',
      large: 'Large, 9 × 9',
      quit: 'Give up and show the map',
      history: 'Your travel history',
      keys: 'The arrow keys work too.',
      best: 'shortest route',
      walk: 'your route',
      noscript: 'The game needs JavaScript.',
      /* Filled in by src/lab/mazegame.ts. The first block follows the
         prompt in the paper's appendix. */
      strings: {
        see: 'You can see how many cells you can move in each direction:',
        dirs: { north: 'North', south: 'South', east: 'East', west: 'West' },
        short: { north: 'N', south: 'S', east: 'E', west: 'W' },
        cell: '{n} cell',
        cells: '{n} cells',
        to: 'to cell {c}',
        position: 'Your current position is {c}.',
        goal: 'The goal is at position {c}.',
        moved: 'At {from} [saw: {saw}] Moved {d} to position {to}',
        wall: 'You walked into a wall going {d}.',
        again: 'Visit number {n} to {c}. The tenth ends the game.',
        won: 'You made it in {steps} steps. The shortest route is {best}.',
        loop: 'That was your tenth visit to the same cell, so the game is over. Every failed run in the paper ended this way. The shortest route is {best} steps.',
        budget: 'You are out of moves. The shortest route is {best} steps.',
        gaveUp: 'The shortest route is {best} steps. You had taken {steps}.',
        stats: 'Returns to a cell you had already visited: {back}. Walls walked into: {walls}.',
        models5: 'Of the eight models in the paper, seven solved at least one of five mazes of this size, in English and in Icelandic.',
        models7: 'Of the eight models in the paper, seven solved at least one of five mazes of this size, in English and in Icelandic.',
        models9: 'Of the eight models in the paper, four solved at least one of five mazes of this size in English. In Icelandic only one did.',
        tomorrow: 'There is a new maze tomorrow.',
        today: "You have solved today's maze, in {steps} steps.",
        mapLabel: 'Map of the maze with your route and the shortest route'
      }
    },
    network: {
      pick: 'Start with',
      nobody: 'Choose a person',
      need: 'Co-authors needed',
      year: 'Papers up to',
      me: 'Include me',
      alt: 'Network of my co-authors. Each dot is a person, and a line joins two people who have written a paper together with me.',
      strings: {
        whole: 'Up to {year}: {n} people, all connected.',
        split: 'Up to {year}: {n} people in {g} separate groups.',
        stuck: 'It started with the authors of “{title}” ({year}) and went no further: {k} of {n} people.',
        one: 'It started with the authors of “{title}” ({year}) and reached {k} of {n} people in one round.',
        many: 'It started with the authors of “{title}” ({year}) and reached {k} of {n} people in {r} rounds.'
      }
    },
    sims: {
      controls: 'Controls',
      how: 'How it works',
      tryThis: 'Try this',
      more: 'More simulations',
      noscript: 'The simulation needs JavaScript.',
      settings: 'Settings',
      percolation: {
        title: 'Synchronous bootstrap percolation',
        blurb: 'A few cells in a random network switch on. Does it stop there, or does everything follow?',
        next: 'Next round',
        run: 'Run',
        pause: 'Pause',
        start: 'New start',
        graph: 'New network',
        plus: 'Excitatory cells',
        minus: 'Inhibitory cells',
        degree: 'Excitatory neighbours, on average',
        threshold: 'Signals needed to switch on',
        chance: 'Chance of starting active',
        key: { plus: 'excitatory', minus: 'inhibitory', active: 'active', charge: 'signals received so far' },
        alt: 'The network. Click a cell to make it active.',
        curve: 'How it usually ends',
        curveAlt: 'Chart of the share of cells active at the end against the chance of starting active, for many random networks with these settings.',
        x: 'chance of starting active',
        y: 'active at the end',
        strings: {
          ready: '{k} of {n} cells start active. Press Run, or go one round at a time.',
          none: 'No cell started active. Click one or two in the picture, or press New start.',
          going: 'Round {r}: {k} of {n} cells are active.',
          done: 'It stopped after {r} rounds with {k} of {n} cells active ({p}%).',
          stuck: 'Nothing more happened: {k} of {n} cells are active ({p}%).'
        }
      },
      homeostasis: {
        title: 'Local homeostatic plasticity',
        blurb: 'Synapses that each follow a simple rule keep a cell from firing too easily or too late.',
        one: 'One up phase',
        run: 'Run',
        pause: 'Pause',
        skip: 'Skip 100',
        reset: 'Start again',
        speed: 'Up phases a second',
        inputs: 'Input cells',
        strong: 'Strong synapses at the start',
        threshold: 'Strong spikes needed to fire',
        decay: 'Memory kept each time',
        limit: 'Memory needed to switch',
        chance: 'Chance of switching past it',
        key: { strong: 'strong synapse', weak: 'weak synapse', early: 'in time', late: 'too late', memory: 'memory' },
        alt: 'One row for each input: when it spiked in the latest up phase, whether that was before or after the target fired, and what its synapse remembers.',
        historyAlt: 'Chart of the number of strong synapses over the latest up phases.',
        strings: {
          time: 'time in the up phase',
          fires: 'target fires',
          silent: 'target stayed silent',
          memory: 'memory',
          history: 'strong synapses',
          twice: 'twice the threshold',
          ready: '{s} of {n} synapses are strong. The target needs {k} strong spikes to fire.',
          fired: 'Up phase {i}: the target fired after {k} strong spikes. {s} of {n} synapses are strong.',
          quiet: 'Up phase {i}: only {s} synapses are strong and the target needs {k}, so it stays silent and nothing can change.'
        }
      },
      neuron: {
        title: 'Izhikevich neuron with NMDA',
        blurb: 'Send spikes to a model neuron and watch it answer. With NMDA switched on, one spike can be enough to keep it going.',
        ampa: 'Excitatory spike',
        gaba: 'Inhibitory spike',
        dc: 'Steady current',
        pause: 'Pause',
        run: 'Run',
        reset: 'Reset',
        type: 'Cell type',
        types: {
          rs: 'Regular spiking',
          ib: 'Bursting',
          ch: 'Chattering',
          fs: 'Fast spiking',
          lts: 'Low-threshold',
          tc: 'Thalamo-cortical',
          rz: 'Resonator'
        },
        nmda: 'NMDA per own spike',
        speed: 'Speed',
        speedUnit: 'ms/s',
        window: 'Time shown',
        current: 'Steady current',
        wAmpa: 'Excitatory strength',
        wGaba: 'Inhibitory strength',
        tauAmpa: 'Excitation fades in',
        tauGaba: 'Inhibition fades in',
        tauNmda: 'NMDA fades in',
        maxNmda: 'Most NMDA possible',
        alt: 'Traces of the voltage, the recovery variable, the conductances and the input current over time.',
        phase: 'The same thing seen from the side',
        phaseAlt: 'Voltage against the recovery variable, with the two curves where each stands still.',
        strings: {
          v: 'voltage (mV)',
          u: 'recovery',
          g: 'conductance',
          i: 'input current',
          ampa: 'excitatory',
          gaba: 'inhibitory',
          nmda: 'NMDA',
          vStill: 'voltage stands still',
          uStill: 'recovery stands still',
          reading: '{v} mV. Spikes in the last second: {n}.'
        }
      }
    },
    teaser: 'On 23 December many Icelanders eat ___. One of my language models knows what goes in the gap. Do you?',
    teaserLink: 'Try the Lab'
  },
  /** The 3D view of the whole site (/network/). */
  network: {
    title: 'Inside the network',
    description: 'The whole site of Hafsteinn Einarsson as a network in space that you travel through, from papers to people to posts.',
    lede: 'Everything on this site, joined up. You are a signal: choose a neighbour and travel there.',
    rule: 'What you read lights up. Anything with two lit neighbours lights up by itself.',
    drag: 'Drag to look around, scroll with Ctrl or pinch to zoom.',
    me: 'You start here. The neighbours below lead to every part of the site.',
    publications: (n: number) => `${n} papers. The ones I would show you first are its neighbours here; the rest hang on their themes and authors.`,
    coauthor: (n: number, since: number) => (n === 1 ? `We wrote one paper together, in ${since}.` : `We have written ${n} papers together, the first in ${since}.`),
    lab: {
      gap: 'Fill the gaps in Icelandic sentences and see what three language models would have written.',
      live: 'An Icelandic language model that runs in your browser and marks the words it did not expect.',
      pronoun: 'Which pronoun does a language model expect after a job title?',
      maze: 'Find the way through a maze with only the text the language models got.',
      coauthors: 'Pick a person and see how far an idea spreads among my co-authors.'
    },
    kinds: { page: 'Page', theme: 'Theme', paper: 'Paper', person: 'Person', project: 'Dataset or model', course: 'Course', post: 'Post', talk: 'Talk', lab: 'Lab' },
    alt: 'A network in three dimensions. The panel beside it lists the same neighbours as buttons.',
    find: 'Find',
    findHint: 'a person, paper or topic',
    neighbours: 'Neighbours',
    open: 'Open the ordinary page',
    restart: 'Start over',
    loading: 'Loading the network…',
    failed: 'The network did not load. Everything in it is also on the ordinary pages.',
    status: '{read} read, {lit} of {n} lit',
    all: 'You read {read} of {n} and the whole network is lit.',
    isRead: 'read',
    isLit: 'lit',
    enter: 'Travel through the whole site as a signal',
    noscript: 'This view needs JavaScript. Everything in it is also on the ordinary pages.'
  }
};

export type Dict = typeof en;

const is: Dict = {
  meta: {
    description:
      'Hafsteinn Einarsson – dósent í tölvunarfræði og deildarforseti við Háskóla Íslands.',
    skipToContent: 'Fara beint í efnið'
  },
  nav: {
    research: 'Rannsóknir',
    publications: 'Ritaskrá',
    teaching: 'Kennsla',
    group: 'Hópurinn',
    writing: 'Miðlun',
    about: 'Um mig',
    cv: 'Ferilskrá ↓',
    openMenu: 'Opna valmynd',
    closeMenu: 'Loka valmynd'
  },
  theme: {
    switch: 'Skipta um útlit',
    light: 'Ljóst',
    dark: 'Dökkt'
  },
  footer: {
    blurb:
      'Rannsóknir í vélnámi við Háskóla Íslands: máltækni, tölvusjón, klínísk gervigreind og mannerfðafræði.',
    explore: 'Á síðunni',
    elsewhere: 'Annars staðar',
    sectionsLabel: 'Hlutar síðunnar',
    profilesLabel: 'Annars staðar á netinu',
    downloadCv: 'Sækja ferilskrá (á ensku) ↓'
  },
  hero: {
    eyebrow: 'Rannsóknir í vélnámi',
    affiliation: [
      'Dósent og deildarforseti',
      'Háskóli Íslands'
    ],
    bioBefore:
      'Ég stýri rannsóknarhópi sem vinnur að máltækni fyrir íslensku og færeysku, auk verkefna í tölvusjón fyrir náttúruvísindi, klínískri gervigreind og mannerfðafræði. Ég fjalla líka mikið um gervigreind á opinberum vettvangi, nú síðast í ',
    bioLink: 'sjö þátta myndbandaröð',
    bioAfter: '.',
    ctaResearch: 'Rannsóknir →'
  },
  perc: {
    about: 'Um þessa hreyfimynd og stillingar hennar',
    hint: 'Smelltu til að hefja keðjuverkun. Haltu inni til að stækka svæðið sem kviknar.',
    threshold: 'Þröskuldur',
    thresholdAria: (r: number) => `Þröskuldur ${r}`,
    inhibition: 'Hömlun',
    randomDelays: 'Slembnar tafir',
    ambient: 'Sjálfvirkar bylgjur',
    sound: 'Hljóð',
    ignite: 'Hefja keðjuverkun',
    newGraph: 'Nýtt net',
    expand: 'Opna netið',
    collapse: 'Loka',
    hudTitle: 'bootstrap percolation',
    firing: 'virkir',
    lastCascade: 'síðasta keðjuverkun',
    best: 'þitt met',
    msgIdle: 'smelltu hvar sem er til að hefja keðjuverkun',
    msgPercolated: 'hálft netið kviknaði á {s} s',
    firingOf: '{n} af {m}',
    season: 'Netið fylgir dagsbirtunni í Reykjavík: gisið og hægt í skammdeginu, þétt og órólegt í júní.',
    daylight: 'Dagsbirta',
    dayOf: '{d}. {m}: {h} klst. {n} mín.',
    months: ['janúar', 'febrúar', 'mars', 'apríl', 'maí', 'júní', 'júlí', 'ágúst', 'september', 'október', 'nóvember', 'desember'],
    decimal: ','
  },
  home: {
    title: 'Forsíða',
    latest: 'Nýjast',
    selected: 'Valdar greinar',
    all: 'Allt',
    leadKicker: 'Nýjasti pistillinn',
    read: 'Lesa pistilinn',
    about: 'Meira um mig'
  },
  news: {
    kinds: {
      paper: 'Grein',
      post: 'Pistill',
      talk: 'Erindi',
      media: 'Fjölmiðlar',
      award: 'Verðlaun',
      grant: 'Styrkur',
      role: 'Starf',
      group: 'Hópurinn',
      video: 'Myndband'
    }
  },
  series: {
    heading: 'Myndbandaröð',
    figAlt:
      'Teiknuð mynd af Hafsteini í bol merktum Háskóla Íslands þar sem hann veifar fyrir framan Aðalbyggingu háskólans',
    figCaption: 'Kynnir þáttanna, teiknaður af myndlíkani eftir fjórum ljósmyndum af mér.',
    description:
      'Það er erfitt að sjá fyrir sér hvernig gervigreind gæti í raun skaðað okkur, svo ég gerði sjö stuttmyndir sem endursegja hver eina alvarlega röksemdafærslu, allt frá tilraun þar sem gervigreind reyndi að kúga stjórnanda til framtíðar þar sem við missum stjórnina án þess að taka eftir því. Ég skrifaði handritin. Myndirnar, tónlistin og röddin mín eru búnar til með gervigreind.',
    tiktok: 'Horfa á TikTok',
    makingOf: 'Svona gerði ég þær'
  },
  research: {
    title: 'Rannsóknir',
    description: 'Rannsóknarsvið, opin gögn og hugbúnaður rannsóknarhóps Hafsteins Einarssonar.',
    lede: 'Hópurinn minn vinnur á sex rannsóknarsviðum. Hér fyrir neðan er stutt lýsing á hverju þeirra og yfirlit yfir þau gagnasöfn og líkön sem við höfum gefið út.',
    themes: 'Rannsóknarsvið',
    projects: 'Opin gögn og hugbúnaður',
    projectsIntro:
      'Gagnasöfn, líkön og tól sem hópurinn hefur gefið út. Flest eru á Hugging Face eða GitHub og nánar er fjallað um þau í tengdum greinum.'
  },
  media: {
    types: {
      article: 'Frétt',
      opinion: 'Aðsend grein',
      explainer: 'Fræðsluefni',
      radio: 'Útvarp',
      podcast: 'Hlaðvarp',
      livestream: 'Bein útsending',
      tv: 'Sjónvarp',
      video: 'Myndband'
    }
  },
  talkTypes: {
    invited: 'boðserindi',
    keynote: 'aðalerindi',
    outreach: 'fræðsla',
    workshop: 'vinnustofa'
  },
  project: {
    status: { active: 'virkt', maintenance: 'í viðhaldi', archived: 'í geymslu' },
    links: { huggingface: 'Hugging Face', repo: 'Kóði', dataset: 'Gagnasafn', site: 'Vefsíða' }
  },
  pub: {
    links: {
      doi: 'DOI',
      arxiv: 'arXiv',
      pdf: 'PDF',
      code: 'Kóði',
      huggingface: 'Hugging Face',
      dataset: 'Gagnasafn'
    },
    cite: 'Vitna í',
    copied: 'BibTeX afritað',
    select: 'Veldu og afritaðu BibTeX-færsluna hér fyrir neðan'
  },
  publications: {
    title: 'Ritaskrá',
    description: 'Ritaskrá Hafsteins Einarssonar, flokkuð eftir rannsóknarsviðum, með samantektum og tenglum.',
    count: (n: number) => `${n} ${isOne(n) ? 'grein' : 'greinar'}`,
    lastUpdated: 'síðast uppfært',
    languageNote: 'Titlar eru á frummálinu.',
    authorship: 'Um röð höfunda',
    authorshipBody:
      'Í máltækni og vélnámi er síðasti höfundur yfirleitt sá sem stýrir verkefninu og fyrsti höfundur sá sem vann verkið að mestu (oft nemandi sem ég leiðbeini). Í hjartalækningum, matvælafræði og mannerfðafræði hefur röðin aðra merkingu: þar er fyrsti höfundur yfirleitt sá sem leiðir rannsóknina og höfundar í miðjunni leggja til gögn, aðferðir eða greiningu.',
    selected: 'Valdar greinar',
    all: 'Allar greinar'
  },
  teaching: {
    title: 'Kennsla',
    description: 'Námskeið sem Hafsteinn Einarsson kennir og hefur byggt upp við Háskóla Íslands.',
    lede: 'Námskeið sem ég kenni eða hef byggt upp við Háskóla Íslands. Yfir 300 nemendur sitja þau á hverju ári.'
  },
  course: {
    level: { bsc: 'Grunnnám', msc: 'Framhaldsnám', phd: 'Doktorsnám', mixed: 'Grunn- og framhaldsnám' },
    language: { english: 'Kennt á ensku', icelandic: 'Kennt á íslensku', mixed: 'Kennt á íslensku og ensku' },
    syllabus: 'Kennsluskrá',
    taught: 'Kennt:',
    semester: (s: string) => s.replace(/^Spring\b/, 'vor').replace(/^Fall\b/, 'haust')
  },
  group: {
    title: 'Rannsóknarhópurinn',
    description: 'Doktors- og meistaranemar sem Hafsteinn Einarsson leiðbeinir eða hefur leiðbeint.',
    lede: 'Núverandi doktors- og meistaranemar, nýlega brautskráðir nemendur og seta í doktorsnefndum.',
    sections: {
      'phd-main': {
        label: 'Doktorsnemar (aðalleiðbeinandi)',
        description:
          'Þrír doktorsnemar sem vinna á mótum mállíkana, mats á bjögun og hagnýtrar tölvusjónar.'
      },
      'phd-committee': {
        label: 'Seta í doktorsnefndum',
        description: 'Doktorsnefndir við Háskóla Íslands og samstarfsstofnanir.'
      },
      msc: { label: 'Núverandi meistaranemar', description: '' },
      'alumni-phd': { label: 'Brautskráðir doktorar', description: '' },
      'alumni-phd-committee': {
        label: 'Brautskráðir doktorar (doktorsnefnd)',
        description: 'Doktorar sem ég sat í doktorsnefnd hjá.'
      },
      'alumni-msc': { label: 'Nýlega brautskráðir meistaranemar', description: '' }
    },
    roles: {
      'phd-main': 'Doktorsnemi',
      'phd-committee': 'Doktorsnemi',
      msc: 'Meistaranemi',
      'alumni-phd': 'Lauk doktorsprófi',
      'alumni-phd-committee': 'Lauk doktorsprófi',
      'alumni-msc': 'Lauk meistaraprófi'
    },
    mainSupervisor: 'Aðalleiðbeinandi:'
  },
  writing: {
    title: 'Miðlun',
    description: 'Pistlar, myndbönd, fjölmiðlaumfjöllun og erindi Hafsteins Einarssonar.',
    lede: 'Skrif, myndbönd, viðtöl og erindi um rannsóknir mínar og gervigreind.',
    sectionsLabel: 'Á þessari síðu',
    sections: {
      posts: 'Pistlar',
      videos: 'Myndbönd',
      media: 'Í fjölmiðlum',
      talks: 'Erindi og kynningar',
      news: 'Fréttir'
    },
    postsLede: 'Hér skrifa ég um það sem ég smíða með gervigreind og fer stöku sinnum út í stærðfræði neta. Færslurnar frá 2016 eru frá doktorsárunum.',
    minRead: (n: number) => `${n} mín. lestur`,
    languageNote: 'Sumar færslur eru enn bara til á ensku.',
    videosLede: 'Sjö þátta fræðsluröð um áhættu af gervigreind sem ég gerði í október 2026, á íslensku og ensku.',
    mediaLede: 'Viðtöl, aðsendar greinar og útvarps- og sjónvarpsþættir, flest um gervigreind og samfélagið.',
    showEarlier: (n: number) => `Sýna ${n} eldri viðtöl og greinar`,
    hideEarlier: 'Fela eldri viðtöl og greinar',
    talksSummary: (n: number, since: number) =>
      `Frá árinu ${since} hef ég haldið ${n} erindi á vísindaráðstefnum, í skólum, á heilbrigðisstofnunum og hjá fagfélögum.`,
    talkCount: (n: number) => `${n} erindi`,
    newsLede: 'Greinar, styrkir, erindi og viðtöl, nýjast efst. Nýjar færslur eru taldar upp hér fyrir ofan.'
  },
  post: {
    back: 'Allir pistlar',
    older: 'Eldri',
    newer: 'Nýrri',
    references: 'Heimildir',
    tags: 'Efnisorð',
    original: 'Upprunalega skrifað á ensku',
    moreWriting: 'Fleiri pistlar'
  },
  about: {
    title: 'Um mig',
    description: 'Um Hafstein Einarsson: rannsóknir, rannsóknarhópur og samskiptaupplýsingar.'
  },
  cv: {
    title: 'Ferilskrá',
    heading: 'Ferilskrá',
    description: 'Ferilskrá Hafsteins Einarssonar (á ensku).',
    lede: 'Tvær útgáfur, báðar unnar sjálfvirkt úr efni þessarar síðu með Typst-sniðmáti sem fylgir letri og litum síðunnar. Ferilskráin er á ensku.',
    short: 'Stutt ferilskrá (2 síður) ↓',
    long: 'Ítarleg ferilskrá (allar greinar) ↓',
    embedLabel: 'Stutt ferilskrá Hafsteins Einarssonar',
    fallback: 'Vafrinn þinn getur ekki birt PDF-skjalið hér.',
    fallbackLink: 'Sæktu stuttu ferilskrána hér.'
  },
  lab: {
    title: 'Prófaðu tilraunir í vafranum',
    name: 'Tilraunir',
    description:
      'Prófaðu rannsóknir Hafsteins Einarssonar: berðu orðin þín saman við orð íslenskra mállíkana, keyrðu líkan í eigin vafra, rataðu í völundarhúsi eins og þau og skoðaðu hermanir af percolation og taugungum.',
    lede: 'Rannsóknir sem þú getur prófað í stað þess að lesa um þær.',
    sections: {
      gap: 'Fylltu í eyðuna',
      live: 'Þín eigin setning',
      pronoun: 'Hann eða hún?',
      maze: 'Vertu mállíkanið',
      network: 'Láttu það ganga',
      simulations: 'Hermanir'
    },
    yourWord: 'Þitt orð',
    compare: 'Bera saman',
    same: 'Þú valdir „{you}“, sama orð og er í upprunalegu setningunni.',
    other: 'Þú valdir „{you}“. Í upprunalegu setningunni er „{original}“ en fleiri en eitt orð geta passað.',
    rank: (n: number) => `nr. ${n}`,
    gapNote:
      'Ég valdi setningarnar. Prósentan er líkurnar sem líkanið gefur orðinu og aðeins heil orð eru sýnd. Ef orðið úr upprunalegu setningunni er ekki meðal fjögurra efstu hjá líkani stendur fyrir neðan hvar það er í röðinni. Skildu reitinn eftir auðan ef þú vilt bara sjá svörin.',
    live: {
      intro: (m: number) =>
        `Líkanið með ${m} milljónir stika er nógu lítið til að keyra í vafranum þínum. Gefðu því setningu og það litar hvert orð eftir því hve mikið það kemur líkaninu á óvart. Veldu orð til að sjá við hverju líkanið bjóst, og veldu svo eitthvert þeirra orða til að setja það í setninguna: breyttu hann í hún og sjáðu hvað annað breytist.`,
      load: (mb: number) => `Sækja líkanið (${mb} MB)`,
      once: 'Vafrinn geymir líkanið fyrir næstu heimsókn. Það sem þú skrifar fer ekki úr tækinu þínu.',
      loading: 'Sæki líkanið…',
      failed: 'Ekki tókst að sækja líkanið. Athugaðu nettenginguna og reyndu aftur.',
      unsupported: 'Þessi vafri er of gamall til að keyra líkanið.',
      reading: 'Les…',
      error: 'Eitthvað fór úrskeiðis með þennan texta. Prófaðu annan.',
      pick: 'Veldu orð til að sjá við hverju líkanið bjóst.',
      label: 'Setning á íslensku',
      read: 'Lesa',
      expected: 'fyrirsjáanlegt',
      surprising: 'óvænt',
      bits: 'óvæntni: {n} bitar',
      instead: 'Í stað „{word}“ bjóst líkanið við:',
      swap: 'Setja þetta orð í setninguna',
      noscript: 'Þessi hluti þarf JavaScript.',
      examples: [
        'Hún fór út í búð og keypti sér nýjan traktor.',
        'Hann er hjúkrunarfræðingur og vinnur á Landspítalanum.',
        'Kötturinn las blaðið og fékk sér kaffi.'
      ]
    },
    chart: {
      title: 'Hversu sterkt hvert líkan býst við „hún“ frekar en „hann“',
      job: 'Starfsheiti',
      value: 'Líkur á „hún“ eftir stærð líkans',
      he: '← hann',
      she: 'hún →',
      gender: { m: 'karlkyn', f: 'kvenkyn' },
      note: 'Hlutfall „hún“ þegar aðeins „hún“ og „hann“ eru talin. Nokkur starfsheiti sem ég valdi, ekki endurtekning á rannsókninni í greininni.'
    },
    maze: {
      daily: 'Völundarhús dagsins, 7 × 7',
      small: 'Lítið, 5 × 5',
      large: 'Stórt, 9 × 9',
      quit: 'Gefast upp og sjá kortið',
      history: 'Ferðasagan þín',
      keys: 'Örvalyklarnir virka líka.',
      best: 'stysta leið',
      walk: 'þín leið',
      noscript: 'Leikurinn þarf JavaScript.',
      strings: {
        see: 'Þú sérð hversu marga reiti þú kemst í hverja átt:',
        dirs: { north: 'Norður', south: 'Suður', east: 'Austur', west: 'Vestur' },
        short: { north: 'N', south: 'S', east: 'A', west: 'V' },
        cell: '{n} reitur',
        cells: '{n} reitir',
        to: 'að reit {c}',
        position: 'Þú ert á reit {c}.',
        goal: 'Markið er á reit {c}.',
        moved: 'Á {from} [sýn: {saw}] Fór í {d} á reit {to}',
        wall: 'Þú gekkst á vegg í {d}.',
        again: 'Heimsókn númer {n} á {c}. Sú tíunda bindur enda á leikinn.',
        won: 'Þú komst á leiðarenda í {steps} skrefum. Stysta leiðin er {best}.',
        loop: 'Þetta var tíunda heimsóknin á sama reit og leiknum er lokið. Allar misheppnaðar tilraunir líkananna í greininni enduðu svona. Stysta leiðin er {best} skref.',
        budget: 'Skrefin eru búin. Stysta leiðin er {best} skref.',
        gaveUp: 'Stysta leiðin er {best} skref. Þú hafðir tekið {steps}.',
        stats: 'Endurkomur á reit sem þú hafðir þegar heimsótt: {back}. Árekstrar við vegg: {walls}.',
        models5: 'Af átta líkönum í greininni leystu sjö að minnsta kosti eitt af fimm völundarhúsum af þessari stærð, bæði á ensku og íslensku.',
        models7: 'Af átta líkönum í greininni leystu sjö að minnsta kosti eitt af fimm völundarhúsum af þessari stærð, bæði á ensku og íslensku.',
        models9: 'Af átta líkönum í greininni leystu fjögur að minnsta kosti eitt af fimm völundarhúsum af þessari stærð á ensku. Á íslensku tókst það aðeins einu.',
        tomorrow: 'Nýtt völundarhús kemur á morgun.',
        today: 'Þú hefur leyst völundarhús dagsins, í {steps} skrefum.',
        mapLabel: 'Kort af völundarhúsinu með þinni leið og stystu leið'
      }
    },
    network: {
      pick: 'Byrja hjá',
      nobody: 'Veldu manneskju',
      need: 'Meðhöfundar sem þarf',
      year: 'Greinar til og með',
      me: 'Hafa mig með',
      alt: 'Net meðhöfunda minna. Hver punktur er manneskja og lína tengir tvær manneskjur sem hafa skrifað grein saman með mér.',
      strings: {
        whole: 'Til og með {year}: {n} manns og allir tengjast.',
        split: 'Til og með {year}: {n} manns. Fjöldi aðskilinna hópa: {g}.',
        stuck: 'Hugmyndin byrjaði hjá höfundum „{title}“ ({year}) og fór ekki lengra: {k} af {n}.',
        one: 'Hugmyndin byrjaði hjá höfundum „{title}“ ({year}) og náði til {k} af {n} í einni umferð.',
        many: 'Hugmyndin byrjaði hjá höfundum „{title}“ ({year}) og náði til {k} af {n}. Fjöldi umferða: {r}.'
      }
    },
    sims: {
      controls: 'Stillingar',
      how: 'Hvernig þetta virkar',
      tryThis: 'Prófaðu þetta',
      more: 'Fleiri hermanir',
      noscript: 'Hermunin þarf JavaScript.',
      settings: 'Stillingar',
      percolation: {
        title: 'Samstillt bootstrap percolation',
        blurb: 'Nokkrar frumur í slembnu neti kvikna. Stoppar það þar eða fylgja allar hinar á eftir?',
        next: 'Næsta umferð',
        run: 'Keyra',
        pause: 'Gera hlé',
        start: 'Ný byrjun',
        graph: 'Nýtt net',
        plus: 'Örvandi frumur',
        minus: 'Hamlandi frumur',
        degree: 'Örvandi nágrannar að meðaltali',
        threshold: 'Boð sem þarf til að kvikna',
        chance: 'Líkur á að byrja virk',
        key: { plus: 'örvandi', minus: 'hamlandi', active: 'virk', charge: 'boð sem hafa borist' },
        alt: 'Netið. Smelltu á frumu til að virkja hana.',
        curve: 'Hvernig það endar oftast',
        curveAlt: 'Línurit yfir hlutfall virkra frumna í lokin eftir líkum á að byrja virk, fyrir mörg slembin net með þessum stillingum.',
        x: 'líkur á að byrja virk',
        y: 'virkar í lokin',
        strings: {
          ready: 'Virkar frumur í byrjun: {k} af {n}. Ýttu á Keyra eða taktu eina umferð í einu.',
          none: 'Engin fruma byrjaði virk. Smelltu á eina eða tvær á myndinni eða ýttu á Ný byrjun.',
          going: 'Umferð {r}. Virkar frumur: {k} af {n}.',
          done: 'Keðjuverkunin stoppaði. Umferðir: {r}. Virkar frumur: {k} af {n} ({p}%).',
          stuck: 'Ekkert meira gerðist. Virkar frumur: {k} af {n} ({p}%).'
        }
      },
      homeostasis: {
        title: 'Taugamót sem leita jafnvægis',
        blurb: 'Taugamót sem fylgja hvert sinni einföldu reglu sjá til þess að fruma kvikni hvorki of auðveldlega né of seint.',
        one: 'Einn virknifasi',
        run: 'Keyra',
        pause: 'Gera hlé',
        skip: 'Hlaupa yfir 100',
        reset: 'Byrja aftur',
        speed: 'Virknifasar á sekúndu',
        inputs: 'Inntaksfrumur',
        strong: 'Sterk taugamót í byrjun',
        threshold: 'Sterk boð sem þarf til að kvikna',
        decay: 'Minni sem helst í hvert sinn',
        limit: 'Minni sem þarf til að skipta',
        chance: 'Líkur á að skipta þá',
        key: { strong: 'sterk taugamót', weak: 'veik taugamót', early: 'í tæka tíð', late: 'of seint', memory: 'minni' },
        alt: 'Ein röð fyrir hverja inntaksfrumu: hvenær hún sendi boð í síðasta virknifasa, hvort það var á undan eða á eftir markfrumunni og hvað taugamótin muna.',
        historyAlt: 'Línurit yfir fjölda sterkra taugamóta í síðustu virknifösum.',
        strings: {
          time: 'tími í virknifasa',
          fires: 'markfruman kviknar',
          silent: 'markfruman þagði',
          memory: 'minni',
          history: 'sterk taugamót',
          twice: 'tvöfaldur þröskuldur',
          ready: 'Sterk taugamót: {s} af {n}. Markfruman þarf {k} sterk boð til að kvikna.',
          fired: 'Virknifasi {i}: markfruman kviknaði þegar {k} sterk boð höfðu borist. Sterk taugamót: {s} af {n}.',
          quiet: 'Virknifasi {i}: sterk taugamót eru aðeins {s} en markfruman þarf {k}, svo að hún þegir og ekkert getur breyst.'
        }
      },
      neuron: {
        title: 'Izhikevich-taugungur með NMDA',
        blurb: 'Sendu boð til taugungs í líkani og sjáðu hvernig hann svarar. Ef kveikt er á NMDA geta ein boð dugað til að halda honum gangandi.',
        ampa: 'Örvandi boð',
        gaba: 'Hamlandi boð',
        dc: 'Stöðugur straumur',
        pause: 'Gera hlé',
        run: 'Keyra',
        reset: 'Núllstilla',
        type: 'Gerð frumu',
        types: {
          rs: 'Regluleg',
          ib: 'Hrinur',
          ch: 'Þéttar hrinur',
          fs: 'Hröð',
          lts: 'Lágur þröskuldur',
          tc: 'Stúku- og barkarfruma',
          rz: 'Ómfruma'
        },
        nmda: 'NMDA við hver eigin boð',
        speed: 'Hraði',
        speedUnit: 'ms/s',
        window: 'Tími á skjá',
        current: 'Stöðugur straumur',
        wAmpa: 'Styrkur örvunar',
        wGaba: 'Styrkur hömlunar',
        tauAmpa: 'Örvun dofnar á',
        tauGaba: 'Hömlun dofnar á',
        tauNmda: 'NMDA dofnar á',
        maxNmda: 'Mesta mögulega NMDA',
        alt: 'Ferlar fyrir spennu, endurheimt, leiðni og inntaksstraum yfir tíma.',
        phase: 'Það sama séð frá hlið',
        phaseAlt: 'Spenna á móti endurheimt ásamt ferlunum tveimur þar sem hvor um sig stendur í stað.',
        strings: {
          v: 'spenna (mV)',
          u: 'endurheimt',
          g: 'leiðni',
          i: 'inntaksstraumur',
          ampa: 'örvandi',
          gaba: 'hamlandi',
          nmda: 'NMDA',
          vStill: 'spenna stendur í stað',
          uStill: 'endurheimt stendur í stað',
          reading: '{v} mV. Boð á síðustu sekúndu: {n}.'
        }
      }
    },
    teaser: 'Á Þorláksmessu borða margir ___. Eitt af mállíkönunum mínum veit hvað vantar. En þú?',
    teaserLink: 'Prófa tilraunir í vafranum'
  },
  network: {
    title: 'Inni í netinu',
    description: 'Allur vefur Hafsteins Einarssonar sem net í þrívídd sem þú ferðast um, frá greinum til fólks og pistla.',
    lede: 'Allt efni vefsins, tengt saman. Þú ert boð: veldu nágranna og ferðastu þangað.',
    rule: 'Það sem þú lest kviknar. Allt sem á tvo virka nágranna kviknar af sjálfu sér.',
    drag: 'Dragðu til að líta í kringum þig. Skrunaðu með Ctrl eða klíptu til að þysja.',
    me: 'Hér byrjar þú. Nágrannarnir hér fyrir neðan leiða þig um allan vefinn.',
    publications: (n: number) => `Fjöldi greina: ${n}. Þær sem ég myndi sýna þér fyrst eru nágrannar hér en hinar hanga á rannsóknarsviðum sínum og höfundum.`,
    coauthor: (n: number, since: number) => (n === 1 ? `Við skrifuðum eina grein saman, árið ${since}.` : `Sameiginlegar greinar okkar: ${n}. Sú fyrsta kom út árið ${since}.`),
    lab: {
      gap: 'Fylltu í eyður í íslenskum setningum og sjáðu hvað þrjú mállíkön hefðu skrifað.',
      live: 'Íslenskt mállíkan sem keyrir í vafranum þínum og merkir orðin sem það átti ekki von á.',
      pronoun: 'Hvaða fornafni býst mállíkan við á eftir starfsheiti?',
      maze: 'Rataðu í gegnum völundarhús með sama texta og mállíkönin fengu.',
      coauthors: 'Veldu manneskju og sjáðu hversu langt hugmynd berst meðal meðhöfunda minna.'
    },
    kinds: { page: 'Síða', theme: 'Rannsóknarsvið', paper: 'Grein', person: 'Manneskja', project: 'Gagnasafn eða líkan', course: 'Námskeið', post: 'Pistill', talk: 'Erindi', lab: 'Tilraun' },
    alt: 'Net í þrívídd. Í spjaldinu við hliðina eru sömu nágrannar sem hnappar.',
    find: 'Leita',
    findHint: 'að manneskju, grein eða efni',
    neighbours: 'Nágrannar',
    open: 'Opna venjulegu síðuna',
    restart: 'Byrja aftur',
    loading: 'Sæki netið…',
    failed: 'Ekki tókst að sækja netið. Allt efni þess er líka á venjulegu síðunum.',
    status: 'Lesið: {read}. Virkt: {lit} af {n}.',
    all: 'Þú last {read} af {n} og allt netið er virkt.',
    isRead: 'lesið',
    isLit: 'virkt',
    enter: 'Ferðastu um allan vefinn sem boð',
    noscript: 'Þessi sýn þarf JavaScript. Allt efni hennar er líka á venjulegu síðunum.'
  }
};

export const ui: Record<Lang, Dict> = { en, is };

/**
 * Talk locations are a small closed vocabulary, so their Icelandic names
 * live here rather than in a `location_is` field on every talk. Anything
 * not listed falls back to the English name.
 */
export const places: Record<string, string> = {
  'Reykjavik, Iceland': 'Reykjavík',
  'Seltjarnarnes, Iceland': 'Seltjarnarnes',
  'Hvanneyri, Iceland': 'Hvanneyri',
  'Bifröst, Iceland': 'Bifröst',
  'Akureyri, Iceland': 'Akureyri',
  'Marseille, France': 'Marseille, Frakklandi',
  'Mexico City, Mexico': 'Mexíkóborg, Mexíkó'
};
