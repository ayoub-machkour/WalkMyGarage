import { emptyPlan } from './defaults';
import { renameRoom, updateCornice, updateSettings } from './settings';

describe('settings commands', () => {
  it('patches settings and cornice independently', () => {
    const plan = updateCornice(updateSettings(emptyPlan(), { showRoof: true }), { profile: 'cove' });
    expect(plan.settings.showRoof).toBe(true);
    expect(plan.settings.cornice.profile).toBe('cove');
    expect(plan.settings.cornice.exterior).toBe(true);
  });

  it('names rooms and clears empty names', () => {
    const named = renameRoom(emptyPlan(), 'k', '  Salon ');
    expect(named.roomNames).toEqual({ k: 'Salon' });
    expect(renameRoom(named, 'k', ' ').roomNames).toEqual({});
  });
});
