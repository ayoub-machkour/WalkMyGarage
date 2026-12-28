import { act, fireEvent, render, screen } from '@testing-library/react';
import { App } from './App';
import { usePlanStore } from './store/planStore';

describe('App', () => {
  it('renders the editor with the starter plan and its rooms', () => {
    render(<App />);
    expect(screen.getByRole('application', { name: '2D plan editor' })).toBeInTheDocument();
    expect(screen.getByText('Room 1')).toBeInTheDocument();
    expect(screen.getByText('Room 2')).toBeInTheDocument();
  });

  it('switches tools from the toolbar and keyboard', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /^Wall$/ }));
    expect(usePlanStore.getState().tool).toBe('wall');
    fireEvent.keyDown(window, { key: 'v' });
    expect(usePlanStore.getState().tool).toBe('select');
  });

  it('shows wall properties when a wall is selected', () => {
    render(<App />);
    const wallId = Object.keys(usePlanStore.getState().plan.walls)[0]!;
    act(() => usePlanStore.getState().select({ kind: 'wall', id: wallId }));
    expect(screen.getByText('Keep fixed')).toBeInTheDocument();
  });

  it('gives a selected wall its own material from the panel', () => {
    render(<App />);
    const wallId = Object.keys(usePlanStore.getState().plan.walls)[0]!;
    act(() => usePlanStore.getState().select({ kind: 'wall', id: wallId }));
    // Two pickers: the outside finish first, then the inside one.
    fireEvent.change(screen.getAllByRole('combobox', { name: 'Material' })[0]!, { target: { value: 'glass' } });
    expect(usePlanStore.getState().plan.walls[wallId]!.surface).toEqual({ material: 'glass', color: null });
    fireEvent.change(screen.getAllByLabelText('Colour')[0]!, { target: { value: '#336699' } });
    expect(usePlanStore.getState().plan.walls[wallId]!.surface).toEqual({ material: 'glass', color: '#336699' });
    expect(usePlanStore.getState().plan.walls[wallId]!.inner).toBeUndefined();
  });

  it('gives the inside of a wall another material than the outside', () => {
    render(<App />);
    const wallId = Object.keys(usePlanStore.getState().plan.walls)[0]!;
    act(() => usePlanStore.getState().select({ kind: 'wall', id: wallId }));
    fireEvent.change(screen.getAllByRole('combobox', { name: 'Material' })[0]!, { target: { value: 'brick' } });
    fireEvent.change(screen.getAllByRole('combobox', { name: 'Material' })[1]!, { target: { value: 'oak' } });
    const wall = usePlanStore.getState().plan.walls[wallId]!;
    expect(wall.surface).toEqual({ material: 'brick', color: null });
    expect(wall.inner).toEqual({ material: 'oak', color: null });
  });
});
