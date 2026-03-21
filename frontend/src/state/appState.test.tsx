import {render, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {describe, expect, it} from 'vitest';
import {APP_STATE_STORAGE_KEY} from '@/data/mockAppState';
import {AppStateProvider, useAppState} from '@/state/AppStateContext';

function Harness() {
  const {state, actions} = useAppState();

  return (
    <>
      <span>{state.ui.currentView}</span>
      <button onClick={() => actions.setCurrentView('projects')}>switch</button>
    </>
  );
}

describe('AppStateProvider', () => {
  it('updates the current view and persists it', async () => {
    const user = userEvent.setup();

    render(
      <AppStateProvider>
        <Harness />
      </AppStateProvider>,
    );

    await user.click(screen.getByRole('button', {name: 'switch'}));

    expect(screen.getByText('projects')).toBeInTheDocument();
    expect(localStorage.getItem(APP_STATE_STORAGE_KEY)).toContain('"currentView":"projects"');
  });
});