import {render, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {describe, expect, it} from 'vitest';
import App from '@/App';
import {AppStateProvider} from '@/state/AppStateContext';

describe('app shell navigation', () => {
  it('switches views from the sidebar', async () => {
    const user = userEvent.setup();

    render(
      <AppStateProvider>
        <App />
      </AppStateProvider>,
    );

    await user.click(screen.getByRole('button', {name: /projects/i}));

    expect(screen.getByRole('heading', {name: /project management/i})).toBeInTheDocument();
  });
});