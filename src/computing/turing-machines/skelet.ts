// Skelet's 43 machines: the 5-state machines that Georgi Georgiev ("Skelet") could not settle with his
// 2003 program. Every one never halts; all were proved as part of the 2024 proof that BB(5) = 47,176,870.
// Codes and bbchallenge seed-database numbers are copied from bbchallenge.org/skelet
// (src/lib/machine_repertoire.ts in github.com/bbchallenge/bbchallenge), where each code was checked
// against Skelet's own notation at skelet.ludost.net/bb/nreg.html.

export interface SkeletMachine {
  /** Skelet's number for it, 1..43. */
  n: number;
  /** The machine code; --- is Skelet's halting rule. */
  code: string;
  /** The equivalent machine's number in the Busy Beaver Challenge seed database. */
  id: number;
}

export const SKELET: SkeletMachine[] = [
  { n: 1, code: '1LC1LE_---1LD_1RD0LD_1LA1RE_0LB0RC', id: 68329601 },
  { n: 2, code: '1LC0RE_---0RC_1RD0LA_1RA1RD_1LA0RB', id: 55767995 },
  { n: 3, code: '1LC0RA_---1LE_1RD0LB_1RA1RC_0LC1LD', id: 5950405 },
  { n: 4, code: '1LC0RD_---0LE_1RD1LC_1LE1RA_1LB0LD', id: 6897876 },
  { n: 5, code: '1LC1LA_---0LD_1RD0LE_1LA0RC_1RC0LB', id: 60581745 },
  { n: 6, code: '1LC0RB_---0RD_1LD0RA_1RE0LC_1RC1RE', id: 58211439 },
  { n: 7, code: '1LC0RB_---1RE_1LD1LA_1RA0LD_0RA1RC', id: 7196989 },
  { n: 8, code: '1LC0RB_---0RC_1LD0LC_0RE1LC_0RA1RE', id: 7728246 },
  { n: 9, code: '1LC1RD_---0LC_1RA1LC_1RE0RA_1LB0LE', id: 12554268 },
  { n: 10, code: '1LC0LA_---0LC_0RD1LA_1LB1RE_1RD0RE', id: 3810716 },
  { n: 11, code: '1LC0LA_---0RA_0RD1LA_0RE1RD_1LA0RB', id: 3810169 },
  { n: 12, code: '1LC0LE_---1LE_0RD1LA_0LA1RC_1RC0LB', id: 4982511 },
  { n: 13, code: '1LC0RB_---1RA_0LD1RE_0RE1LC_1RC0RA', id: 7566785 },
  { n: 14, code: '1LB---_1RC0RE_1LD0RB_0LD1LA_0RC0LA', id: 31357173 },
  { n: 15, code: '1LB---_1LC1RB_1RD1LE_1RB0RD_1LA0LC', id: 2204428 },
  { n: 16, code: '1LB---_0RC1LD_1RD1RC_1LE0LE_0LA0RB', id: 20569060 },
  { n: 17, code: '1LB---_0RC1LE_0RD1RC_1LA1RB_0LB0LA', id: 1365166 },
  { n: 18, code: '1LB---_0LC0RD_1LD0RE_1LE0LA_1RC0RD', id: 15439451 },
  { n: 19, code: '1LB---_0LC0LB_1RC0RD_1LA0RE_0RA0RE', id: 14536286 },
  { n: 20, code: '1LB---_0LC1LD_0RD1LC_1RE0LA_1LA0RE', id: 347505 },
  { n: 21, code: '1LC1LE_1LA---_1RD0RE_1RB1RE_1RC0LA', id: 9980689 },
  { n: 22, code: '1LC0LE_1RA---_1RD0LA_0RD1RB_0LC0RB', id: 45615747 },
  { n: 23, code: '1LC0RC_0LD---_1RD0LE_1LC0RE_1RA1LB', id: 6237150 },
  { n: 24, code: '1LC1LA_1RE---_1RD0RD_0RB0LE_0LA1RC', id: 60658955 },
  { n: 25, code: '1LC0RA_1LA---_1RD1LE_1RA0RD_0LE0RB', id: 47260245 },
  { n: 26, code: '1LC1RE_1RD---_1LD0LC_1RA1LD_1RB0RA', id: 13134219 },
  { n: 27, code: '1LC0RE_0LE---_1LD0LB_1RA0LA_0RA1RE', id: 7163434 },
  { n: 28, code: '1LC0LE_1RD---_1LB1LE_1RA1RE_1LA0RD', id: 5657318 },
  { n: 29, code: '1LC0RD_0LA---_1RA0LD_1RE1LB_1LC0RC', id: 6626162 },
  { n: 30, code: '1LC0LE_1RC---_0RD1LA_1RA0RE_1RB0LE', id: 4986661 },
  { n: 31, code: '1LC0RB_0RE---_0LD1LC_1LE0LC_1RA0RC', id: 56967673 },
  { n: 32, code: '1LC0RE_0LC---_0LD0LB_1RD0RA_1RA1LD', id: 6957734 },
  { n: 33, code: '1LC1RD_1RE---_0LD0LC_1RB0RA_1RA1LE', id: 11896833 },
  { n: 34, code: '1LC1RD_1RE---_0LD0LC_1RB0RA_1RA1LA', id: 11896832 },
  { n: 35, code: '1LC1RD_1RE---_0LD0LC_1RB0RA_1RA0RA', id: 11896831 },
  { n: 36, code: '1LC1RE_1RD---_0LD0LC_1RB1LA_1LD0RA', id: 13609549 },
  { n: 37, code: '1LC0RB_1RC---_0LD0RD_1RA0LE_1LD1LE', id: 7512832 },
  { n: 38, code: '1LC0LC_1LD---_0LB0RD_0RE1LA_1RA1RE', id: 35771936 },
  { n: 39, code: '1LB1LD_1RC---_1RE1RD_1LE0RC_1LA0LD', id: 9914965 },
  { n: 40, code: '1LB0LA_1RC---_0RC0RD_1LE0LB_0LE1LA', id: 3841616 },
  { n: 41, code: '1LB0RA_1LC---_0LD1RE_1LE0LA_1RC0RA', id: 5915217 },
  { n: 42, code: '1LB0RE_1LC---_0LD0LC_1RD0RA_0RB0RE', id: 57874080 },
  { n: 43, code: '1LB0RA_0LC---_1RC1LD_1LE1RA_0LB0RD', id: 5878998 },
];
