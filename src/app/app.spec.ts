import { render, screen } from '@testing-library/angular';
import { App } from './app';

describe('App', () => {
  it('renders the product name and the demo disclaimer', async () => {
    await render(App);

    expect(screen.getByRole('heading', { level: 1, name: 'open-checkin' })).toBeInTheDocument();
    expect(screen.getByText(/fictional airlines/i)).toBeInTheDocument();
  });
});
