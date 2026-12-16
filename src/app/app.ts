import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

/** Root component. Layout lives in BrandShell because it depends on the active airline. */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  template: `<router-outlet />`,
})
export class App {}
