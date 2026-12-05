/** Sources cited on the cellular automata page. */
export interface Reference {
  id: string;
  /** Full citation, shown in the list at the bottom of the page. */
  cite: string;
  url?: string;
}

/** Sources cited on the page, in the order of the list at the bottom. */
export const REFERENCES = {
  nks: {
    id: 'ref-nks',
    cite: 'Stephen Wolfram, A New Kind of Science (Wolfram Media, 2002), chapter 3, section 2, "More Cellular Automata," from p. 53: all 256 elementary rules.',
    url: 'https://www.wolframscience.com/nks/p53/',
  },
  nksClasses: {
    id: 'ref-nks-classes',
    cite: 'Stephen Wolfram, A New Kind of Science (2002), "Four Classes of Behavior," p. 231.',
    url: 'https://www.wolframscience.com/nks/p231--four-classes-of-behavior/',
  },
  martinez: {
    id: 'ref-martinez',
    cite: 'Genaro J. Martínez, "A Note on Elementary Cellular Automata Classification," Journal of Cellular Automata 8(3–4), 233–259 (2013). arXiv:1306.5577.',
    url: 'https://arxiv.org/abs/1306.5577',
  },
  liPackard: {
    id: 'ref-li-packard',
    cite: 'Wentian Li and Norman Packard, "The Structure of the Elementary Cellular Automata Rule Space," Complex Systems 4(3), 281–297 (1990).',
    url: 'https://content.wolfram.com/sites/13/2018/02/04-3-3.pdf',
  },
  hedlund: {
    id: 'ref-hedlund',
    cite: 'G. A. Hedlund, "Endomorphisms and Automorphisms of the Shift Dynamical System," Mathematical Systems Theory 3(4), 320–375 (1969).',
    url: 'https://doi.org/10.1007/BF01691062',
  },
  amorosoPatt: {
    id: 'ref-amoroso-patt',
    cite: 'S. Amoroso and Y. N. Patt, "Decision Procedures for Surjectivity and Injectivity of Parallel Maps for Tessellation Structures," Journal of Computer and System Sciences 6, 448–464 (1972).',
    url: 'https://doi.org/10.1016/S0022-0000(72)80013-8',
  },
  kariVanierZeume: {
    id: 'ref-kari-vanier-zeume',
    cite: 'J. Kari, P. Vanier and T. Zeume, "Bounds on Non-surjective Cellular Automata," MFCS 2009, Lecture Notes in Computer Science 5734, 439–450.',
    url: 'https://doi.org/10.1007/978-3-642-03816-7_38',
  },
  kari2d: {
    id: 'ref-kari-2d',
    cite: 'J. Kari, "Reversibility of 2D Cellular Automata Is Undecidable," Physica D 45, 379–385 (1990); and "Reversibility and Surjectivity Problems of Cellular Automata," Journal of Computer and System Sciences 48, 149–182 (1994).',
    url: 'https://doi.org/10.1016/0167-2789(90)90195-U',
  },
  kariNotes: {
    id: 'ref-kari-notes',
    cite: 'Jarkko Kari, Cellular Automata, lecture notes, University of Turku. Covers the Garden of Eden theorem, balance, and the pair-graph tests for surjectivity and injectivity.',
    url: 'https://users.utu.fi/jkari/wp-content/uploads/sites/1251/2025/12/fullnotes.pdf',
  },
} satisfies Record<string, Reference>;

export type ReferenceKey = keyof typeof REFERENCES;

