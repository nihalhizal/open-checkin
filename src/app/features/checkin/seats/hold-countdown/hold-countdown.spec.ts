import { render, screen } from '@testing-library/angular';
import { I18n } from '../../../../core/i18n/i18n';
import { HoldCountdown } from './hold-countdown';

const NOW = new Date('2026-12-16T12:00:00Z').getTime();
const SECOND = 1000;

async function setup(expiresAt: number) {
  const expired = vi.fn();
  const view = await render(HoldCountdown, {
    inputs: { seatId: '12C', expiresAt },
    on: { expired },
    configureTestBed: (testBed) => testBed.inject(I18n).setLocale('en'),
  });
  const timer = () => screen.getByRole('timer', { name: 'Time left to confirm seat 12C' });
  const status = () => screen.getByRole('status');
  /** Moves the fake clock forward and renders the result. */
  const advance = async (ms: number) => {
    await vi.advanceTimersByTimeAsync(ms);
    view.fixture.detectChanges();
  };
  // Let Angular finish the first render before the test looks at the DOM.
  await advance(0);
  return { ...view, expired, timer, status, advance };
}

describe('HoldCountdown', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });

  afterEach(() => vi.useRealTimers());

  it('shows the time left as mm:ss in a labelled timer', async () => {
    const { timer } = await setup(NOW + 3 * 60 * SECOND);

    expect(timer()).toHaveTextContent('03:00');
    expect(screen.getByText('Seat 12C is held for you')).toBeInTheDocument();
  });

  it('counts down every second', async () => {
    const { timer, advance } = await setup(NOW + 3 * 60 * SECOND);

    await advance(SECOND);
    expect(timer()).toHaveTextContent('02:59');

    await advance(61 * SECOND);
    expect(timer()).toHaveTextContent('01:58');
  });

  it('rounds partial seconds up', async () => {
    const { timer } = await setup(NOW + 2500);

    expect(timer()).toHaveTextContent('00:03');
  });

  it('warns screen reader users once when 30 seconds are left', async () => {
    const { status, advance } = await setup(NOW + 40 * SECOND);

    expect(status()).toHaveTextContent(/^$/);

    await advance(10 * SECOND);
    expect(status()).toHaveTextContent(
      'Seat 12C will be released in 30 seconds unless you confirm.',
    );

    // The message does not change on every tick, so it is announced only once.
    await advance(5 * SECOND);
    expect(status()).toHaveTextContent(
      'Seat 12C will be released in 30 seconds unless you confirm.',
    );
  });

  it('emits expired exactly once, stops at 00:00 and says so', async () => {
    const { timer, status, expired, advance } = await setup(NOW + 5 * SECOND);

    await advance(4 * SECOND);
    expect(expired).not.toHaveBeenCalled();

    await advance(SECOND);
    expect(expired).toHaveBeenCalledTimes(1);
    expect(timer()).toHaveTextContent('00:00');
    expect(status()).toHaveTextContent('The hold on seat 12C has ended.');

    await advance(10 * SECOND);
    expect(expired).toHaveBeenCalledTimes(1);
    expect(timer()).toHaveTextContent('00:00');
  });

  it('starts over when a new hold replaces the old one', async () => {
    const { timer, status, expired, advance, rerender } = await setup(NOW + 35 * SECOND);

    await advance(5 * SECOND);
    expect(status()).not.toHaveTextContent(/^$/);

    await rerender({
      inputs: { seatId: '12C', expiresAt: NOW + 5 * SECOND + 3 * 60 * SECOND },
      partialUpdate: true,
    });
    await advance(0);
    expect(timer()).toHaveTextContent('03:00');
    expect(status()).toHaveTextContent(/^$/);

    // The old hold would have expired here; it must not fire any more.
    await advance(30 * SECOND);
    expect(expired).not.toHaveBeenCalled();
  });
});
