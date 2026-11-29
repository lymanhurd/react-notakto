// The animated "How to play" run-through for each game: a few scripted moves of a
// short game, one move per step. Each step's scene shows the position before the
// move, with the pieces being moved animated (CSS keyframes in howtoplay.css). With
// reduced motion, the pieces about to move are outlined instead.
//
// The scenes are pictures only (aria-hidden): every step's caption says in words
// what the picture shows.

import type { ReactNode } from 'react';
import {
  ChompScene, GridScene, GroupsScene, PinsScene, RowsScene, StripScene, TicTacToeScene, TrackScene,
} from './WalkthroughScenes';

export type Mover = 'you' | 'computer';

export interface Step {
  /** Whose move the step shows, if any. */
  who?: Mover;
  caption: ReactNode;
  scene: ReactNode;
}

export interface Walkthrough {
  title: string;
  steps: Step[];
}

// ---- Scripts ----------------------------------------------------

const STRATEGY_TIP = 'Want to win every time? The strategy is explained below the board, and Hint shows a winning move when you are stuck.';

const race = (said: Record<number, 'you' | 'computer'>, placed?: { n: number; who: 'you' | 'computer' }) =>
  <TrackScene target={21} cols={7} said={said} placed={placed} />;

const race21: Walkthrough = {
  title: 'Race to 21',
  steps: [
    { caption: 'Race to 21 starts with a total of 0. You and the computer take turns.', scene: race({}) },
    {
      who: 'you',
      caption: 'On your turn, add 1, 2 or 3 to the total and say the new number. You add 3 and say 3.',
      scene: race({}, { n: 3, who: 'you' }),
    },
    { who: 'computer', caption: 'The computer adds 3 and says 6.', scene: race({ 3: 'you' }, { n: 6, who: 'computer' }) },
    { who: 'you', caption: 'You add 3 and say 9.', scene: race({ 3: 'you', 6: 'computer' }, { n: 9, who: 'you' }) },
    {
      who: 'you',
      caption: 'A few turns later, you say 17.',
      scene: race({ 3: 'you', 6: 'computer', 9: 'you', 10: 'computer', 13: 'you', 15: 'computer' }, { n: 17, who: 'you' }),
    },
    {
      who: 'computer',
      caption: 'From 17 the computer can only reach 18, 19 or 20. It says 19.',
      scene: race({ 3: 'you', 6: 'computer', 9: 'you', 10: 'computer', 13: 'you', 15: 'computer', 17: 'you' }, { n: 19, who: 'computer' }),
    },
    {
      who: 'you',
      caption: 'You add 2 and say 21, so you win!',
      scene: race({ 3: 'you', 6: 'computer', 9: 'you', 10: 'computer', 13: 'you', 15: 'computer', 17: 'you', 19: 'computer' }, { n: 21, who: 'you' }),
    },
    {
      caption: 'Why was 17 so good? Work backwards from 21 to find more numbers like it. The strategy is below the board, and Hint shows a winning move when you are stuck.',
      scene: race({ 3: 'you', 6: 'computer', 9: 'you', 10: 'computer', 13: 'you', 15: 'computer', 17: 'you', 19: 'computer', 21: 'you' }),
    },
  ],
};

const nim: Walkthrough = {
  title: 'Nim',
  steps: [
    { caption: 'Nim starts with rows of stones. You and the computer take turns.', scene: <RowsScene rows={[2, 3, 4]} /> },
    {
      who: 'you',
      caption: 'On your turn, pick one row and take as many stones as you like from it. Click a stone to take it and every stone to its right. Here you take 3 from Row 3.',
      scene: <RowsScene rows={[2, 3, 4]} take={[{ row: 2, n: 3 }]} />,
    },
    { who: 'computer', caption: 'The computer takes all 3 stones from Row 2.', scene: <RowsScene rows={[2, 3, 1]} take={[{ row: 1, n: 3 }]} /> },
    { who: 'you', caption: 'You take 1 stone from Row 1.', scene: <RowsScene rows={[2, 0, 1]} take={[{ row: 0, n: 1 }]} /> },
    { who: 'computer', caption: 'The computer takes the other stone in Row 1.', scene: <RowsScene rows={[1, 0, 1]} take={[{ row: 0, n: 1 }]} /> },
    { who: 'you', caption: 'You take the very last stone, so you win!', scene: <RowsScene rows={[0, 0, 1]} take={[{ row: 2, n: 1 }]} /> },
    { caption: STRATEGY_TIP, scene: <RowsScene rows={[0, 0, 0]} /> },
  ],
};

const misere: Walkthrough = {
  title: 'Misère Nim',
  steps: [
    {
      caption: 'Misère Nim has the same rows and the same moves as Nim, but whoever takes the last stone loses.',
      scene: <RowsScene rows={[1, 1, 3]} />,
    },
    {
      who: 'you',
      caption: 'On your turn, take as many stones as you like from one row. You take 2 from Row 3, leaving three single stones.',
      scene: <RowsScene rows={[1, 1, 3]} take={[{ row: 2, n: 2 }]} />,
    },
    { who: 'computer', caption: 'The computer takes one of them.', scene: <RowsScene rows={[1, 1, 1]} take={[{ row: 0, n: 1 }]} /> },
    { who: 'you', caption: 'You take another, leaving just one stone.', scene: <RowsScene rows={[0, 1, 1]} take={[{ row: 1, n: 1 }]} /> },
    { who: 'computer', caption: 'The computer is forced to take the last stone, so it loses and you win!', scene: <RowsScene rows={[0, 0, 1]} take={[{ row: 2, n: 1 }]} /> },
    {
      caption: 'The trick is to play exactly as in Nim until the very end, then leave an odd number of single stones. The details are below the board.',
      scene: <RowsScene rows={[0, 0, 0]} />,
    },
  ],
};

const PILES = ['Pile A', 'Pile B'];

const wythoff: Walkthrough = {
  title: "Wythoff's Nim",
  steps: [
    { caption: "Wythoff's Nim has two piles of stones. You and the computer take turns.", scene: <RowsScene rows={[4, 6]} labels={PILES} /> },
    {
      who: 'you',
      caption: 'On your turn, take any number of stones from one pile, or the same number from both piles. You take 1 from both.',
      scene: <RowsScene rows={[4, 6]} labels={PILES} take={[{ row: 0, n: 1 }, { row: 1, n: 1 }]} />,
    },
    { who: 'computer', caption: 'The computer takes 2 stones from Pile B.', scene: <RowsScene rows={[3, 5]} labels={PILES} take={[{ row: 1, n: 2 }]} /> },
    {
      who: 'you',
      caption: 'You take 3 from both piles. That takes the last stone, so you win!',
      scene: <RowsScene rows={[3, 3]} labels={PILES} take={[{ row: 0, n: 3 }, { row: 1, n: 3 }]} />,
    },
    {
      caption: 'The Grid view is the same game. The marker sits at (Pile A, Pile B) and moves left, down, or diagonally down and left. Whoever reaches the corner wins. Here is the same game again.',
      scene: <GridScene size={7} path={[[4, 6], [3, 5], [3, 3], [0, 0]]} />,
    },
  ],
};

const silver: Walkthrough = {
  title: 'the Silver Dollar Game',
  steps: [
    { caption: 'Coins sit on a strip of squares, with a star at the left end.', scene: <StripScene squares={7} coins={[0, 2, 5]} /> },
    {
      who: 'you',
      caption: 'On your turn, slide one coin toward the star, as far as you like. You slide the last coin 2 squares.',
      scene: <StripScene squares={7} coins={[0, 2, 5]} move={{ from: 5, to: 3 }} />,
    },
    {
      who: 'computer',
      caption: "Coins can't jump over another coin or land on one. The computer slides the middle coin 1 square.",
      scene: <StripScene squares={7} coins={[0, 2, 3]} move={{ from: 2, to: 1 }} />,
    },
    { who: 'you', caption: 'You slide the last coin up against the others.', scene: <StripScene squares={7} coins={[0, 1, 3]} move={{ from: 3, to: 2 }} /> },
    {
      caption: "Every coin is packed against the star, so the computer can't move. You made the last move, so you win! The strategy below finds the Nim piles hiding in the gaps.",
      scene: <StripScene squares={7} coins={[0, 1, 2]} />,
    },
  ],
};

const grundy: Walkthrough = {
  title: "Grundy's Game",
  steps: [
    { caption: "Grundy's Game starts with one row of dots.", scene: <GroupsScene groups={[5]} /> },
    {
      who: 'you',
      caption: 'On your turn, split one group into two groups of different sizes by clicking the gap where you want to cut. You split 5 into 4 and 1.',
      scene: <GroupsScene groups={[4, 1]} split={1} />,
    },
    {
      who: 'computer',
      caption: "The computer splits 4 into 3 and 1. It couldn't make 2 and 2: the two parts must be different sizes.",
      scene: <GroupsScene groups={[3, 1, 1]} split={1} />,
    },
    { who: 'you', caption: 'You split 3 into 2 and 1.', scene: <GroupsScene groups={[2, 1, 1, 1]} split={1} /> },
    {
      caption: "Groups of 1 or 2 can't be split, so the computer is stuck. You made the last split, so you win! " + STRATEGY_TIP,
      scene: <GroupsScene groups={[2, 1, 1, 1]} />,
    },
  ],
};

const kayles: Walkthrough = {
  title: 'Kayles',
  steps: [
    { caption: 'Kayles starts with a row of pins.', scene: <PinsScene count={5} /> },
    {
      who: 'you',
      caption: 'On your turn, knock down one pin, or two pins standing side by side. You knock down the middle pin.',
      scene: <PinsScene count={5} knock={[2]} />,
    },
    {
      who: 'computer',
      caption: "The computer knocks down two neighbors on the left. Pins on opposite sides of a gap aren't neighbors.",
      scene: <PinsScene count={5} down={[2]} knock={[0, 1]} />,
    },
    { who: 'you', caption: 'You knock down the last two pins, so you win!', scene: <PinsScene count={5} down={[0, 1, 2]} knock={[3, 4]} /> },
    { caption: STRATEGY_TIP, scene: <PinsScene count={5} down={[0, 1, 2, 3, 4]} /> },
  ],
};

const chomp: Walkthrough = {
  title: 'Chomp',
  steps: [
    {
      caption: 'Chomp is played on a chocolate bar. The bottom left square (✕) is poisoned, and nobody can eat it.',
      scene: <ChompScene width={3} rows={[3, 3, 3]} />,
    },
    {
      who: 'you',
      caption: 'On your turn, chomp one square: you eat it and every square above it or to its right. You chomp the middle square.',
      scene: <ChompScene width={3} rows={[3, 3, 3]} bite={{ row: 1, col: 1 }} />,
    },
    { who: 'computer', caption: 'The computer chomps the end of the bottom row.', scene: <ChompScene width={3} rows={[3, 1, 1]} bite={{ row: 0, col: 2 }} /> },
    { who: 'you', caption: 'You copy it on the other arm, eating the top square.', scene: <ChompScene width={3} rows={[2, 1, 1]} bite={{ row: 2, col: 0 }} /> },
    { who: 'computer', caption: 'The computer eats the square next to the poison.', scene: <ChompScene width={3} rows={[2, 1, 0]} bite={{ row: 0, col: 1 }} /> },
    { who: 'you', caption: 'You eat the last good square.', scene: <ChompScene width={3} rows={[1, 1, 0]} bite={{ row: 1, col: 0 }} /> },
    {
      caption: 'Only the poison is left for the computer, so you win! ' + STRATEGY_TIP,
      scene: <ChompScene width={3} rows={[1, 0, 0]} />,
    },
  ],
};

const notakto: Walkthrough = {
  title: 'NoTakTo',
  steps: [
    { caption: "NoTakTo is tic-tac-toe where both players play X's.", scene: <TicTacToeScene xs={[]} /> },
    { who: 'you', caption: 'You play an X in the center.', scene: <TicTacToeScene xs={[]} placed={4} /> },
    { who: 'computer', caption: 'The computer plays an X in a corner.', scene: <TicTacToeScene xs={[4]} placed={0} /> },
    {
      who: 'you',
      caption: 'Three X\'s in a row (in any direction) kill the board, and you don\'t want to be the one who does it. You play here, safely.',
      scene: <TicTacToeScene xs={[4, 0]} placed={1} />,
    },
    { who: 'computer', caption: 'The computer plays another safe square.', scene: <TicTacToeScene xs={[4, 0, 1]} placed={5} /> },
    { who: 'you', caption: 'You play the last safe square. Now every empty square would make three in a row.', scene: <TicTacToeScene xs={[4, 0, 1, 5]} placed={6} /> },
    {
      who: 'computer',
      caption: 'The computer has to complete a line, so it kills the board. Whoever kills the last board loses, so you win!',
      scene: <TicTacToeScene xs={[4, 0, 1, 5, 6]} placed={2} />,
    },
    {
      caption: 'With several boards, a dead board is out of play and the game goes on until the last board dies. Hint shows the winning squares when you are stuck.',
      scene: <TicTacToeScene xs={[4, 0, 1, 5, 6, 2]} />,
    },
  ],
};

const daily: Walkthrough = {
  title: 'the Daily Challenge',
  steps: [
    {
      caption: "There's one new puzzle every day, the same for everyone: a position from Nim, Wythoff's Nim or Misère Nim. It's your move.",
      scene: <RowsScene rows={[2, 5, 6]} />,
    },
    {
      who: 'you',
      caption: 'Find a winning move. Click a stone to take it and every stone to its right. Here, taking 1 from Row 2 wins.',
      scene: <RowsScene rows={[2, 5, 6]} take={[{ row: 1, n: 1 }]} />,
    },
    {
      caption: "Not quite? You'll see how the computer would answer your move. Take as many tries as you need.",
      scene: <RowsScene rows={[2, 4, 6]} />,
    },
    {
      caption: "Solve it on consecutive days to build a streak. Weekends never break a streak. Stuck? Each puzzle links to its game, where you can practice against the computer.",
      scene: <RowsScene rows={[0, 0, 0]} />,
    },
  ],
};

export const WALKTHROUGHS: Record<string, Walkthrough> = {
  'race-to-21': race21,
  nim,
  'misere-nim': misere,
  wythoff,
  silver,
  grundy,
  kayles,
  chomp,
  notakto,
  daily,
};
