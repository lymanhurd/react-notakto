import { describe, expect, it, afterEach } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import SumGame from './SumGame';

afterEach(() => {
  cleanup();
  localStorage.clear();
  window.history.replaceState(null, '', '/');
});

describe('Game Sums page', () => {
  it('shows each nimber and the Nim sum, updated after a move', () => {
    window.history.replaceState(null, '', '/sum/?games=nim:5,nim:3');
    render(<SumGame />);
    expect(screen.getByText(/Nim sum: 5 ⊕ 3 =/)).toHaveTextContent('Nim sum: 5 ⊕ 3 = 6');
    // Take 2 stones from Game A's pile: 3 ⊕ 3 = 0.
    fireEvent.click(screen.getAllByRole('button', { name: 'Take 2 stones' })[0]);
    expect(screen.getByText(/Nim sum: 3 ⊕ 3 =/)).toHaveTextContent('= 0');
    expect(screen.getByText(/P-position\./)).toBeInTheDocument();
  });

  it('hides the tracker for challenge play', () => {
    render(<SumGame />);
    expect(screen.getByRole('region', { name: 'Nimber tracker' })).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Show nimber tracker'));
    expect(screen.queryByRole('region', { name: 'Nimber tracker' })).toBeNull();
  });

  it('loads a Grand Tournament board and hints the winning move', () => {
    render(<SumGame />);
    fireEvent.click(screen.getByRole('button', { name: /Board A/ }));
    expect(screen.getByText(/Nim sum: 2 ⊕ 4 ⊕ 4 =/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Hint' }));
    expect(screen.getByText(/split the group of 8 into/)).toBeInTheDocument();
  });

  it('the computer answers in one of the games', () => {
    window.history.replaceState(null, '', '/sum/?games=nim:4,kayles:3');
    render(<SumGame />);
    fireEvent.click(screen.getAllByRole('button', { name: 'Take 1 stone' })[0]);
    expect(screen.getByRole('status')).toHaveTextContent(/The computer will .* in Game [AB]/);
  });

  it('changes a game from the setup', () => {
    render(<SumGame />);
    fireEvent.change(screen.getByLabelText('Game A game'), { target: { value: 'wythoff' } });
    expect(screen.getByRole('heading', { name: /Wythoff's Nim \(3, 5\)/ })).toBeInTheDocument();
    act(() => {});
  });
});
