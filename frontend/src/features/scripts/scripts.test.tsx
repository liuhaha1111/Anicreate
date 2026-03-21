import {render, screen, within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {beforeEach, describe, expect, it} from 'vitest';
import App from '@/App';
import {AppStateProvider} from '@/state/AppStateContext';

function renderApp() {
  return render(
    <AppStateProvider>
      <App />
    </AppStateProvider>,
  );
}

async function openScripts(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', {name: /scripts/i}));
}

async function createScript(user: ReturnType<typeof userEvent.setup>, title: string, summary = 'Pilot draft') {
  await user.click(screen.getByRole('button', {name: /new script/i}));
  const dialog = within(screen.getByRole('dialog', {name: /new script/i}));
  await user.type(dialog.getByLabelText(/script title/i), title);
  await user.type(dialog.getByLabelText(/script summary/i), summary);
  await user.click(dialog.getByRole('button', {name: /save script/i}));
}

async function createScene(user: ReturnType<typeof userEvent.setup>, title: string) {
  await user.click(screen.getByRole('button', {name: /new scene/i}));
  const dialog = within(screen.getByRole('dialog', {name: /new scene/i}));
  await user.type(dialog.getByLabelText(/scene title/i), title);
  await user.click(dialog.getByRole('button', {name: /save scene/i}));
}

describe('script management', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('creates a script for the current project', async () => {
    const user = userEvent.setup();

    renderApp();

    await openScripts(user);
    await createScript(user, 'Episode 1');

    expect(screen.getByRole('button', {name: /open script episode 1/i})).toBeInTheDocument();
    expect(screen.getByDisplayValue('Episode 1')).toBeInTheDocument();
  });

  it('creates scenes and switches the active scene editor', async () => {
    const user = userEvent.setup();

    renderApp();

    await openScripts(user);
    await createScript(user, 'Episode 1');
    await createScene(user, 'Workshop');
    await user.type(screen.getByLabelText(/scene content/i), 'Aelin welds the damaged mech arm.');

    await createScene(user, 'Escape');
    const sceneContent = screen.getByLabelText(/scene content/i);
    await user.clear(sceneContent);
    await user.type(sceneContent, 'Alarm sirens echo across the dock.');

    await user.click(screen.getByRole('button', {name: /open scene workshop/i}));
    expect(screen.getByDisplayValue('Aelin welds the damaged mech arm.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', {name: /open scene escape/i}));
    expect(screen.getByDisplayValue('Alarm sirens echo across the dock.')).toBeInTheDocument();
  });

  it('restores scripts and scenes after remounting from local storage', async () => {
    const user = userEvent.setup();

    const firstRender = renderApp();

    await openScripts(user);
    await createScript(user, 'Episode 2', 'Docking sequence');
    await createScene(user, 'Docking Bay');
    await user.type(screen.getByLabelText(/scene content/i), 'The crew prepares the shuttle for launch.');

    firstRender.unmount();

    renderApp();

    await openScripts(user);

    await user.click(screen.getByRole('button', {name: /open script episode 2/i}));
    await user.click(screen.getByRole('button', {name: /open scene docking bay/i}));

    expect(screen.getByDisplayValue('Episode 2')).toBeInTheDocument();
    expect(screen.getByDisplayValue('The crew prepares the shuttle for launch.')).toBeInTheDocument();
  });
});
