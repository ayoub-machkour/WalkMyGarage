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
    fireEvent.change(screen.getByRole('combobox', { name: 'Material' }), { target: { value: 'glass' } });
    expect(usePlanStore.getState().plan.walls[wallId]!.surface).toEqual({ material: 'glass', color: null });
    fireEvent.change(screen.getByLabelText('Colour'), { target: { value: '#336699' } });
    expect(usePlanStore.getState().plan.walls[wallId]!.surface).toEqual({ material: 'glass', color: '#336699' });
  });
});
