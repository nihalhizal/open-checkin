import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

/** Root shell. Brand header, language switcher and step layout arrive in M1. */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  template: `
    <main>
      <h1>open-checkin</h1>
      <p>Demo only: fictional airlines and data.</p>
      <router-outlet />
    </main>
  `,
  styleUrl: './app.scss',
})
export class App {}
