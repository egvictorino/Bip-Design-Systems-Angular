import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  effect,
  inject,
  input,
  linkedSignal,
  untracked,
} from '@angular/core';
import { BipIdGenerator, injectBipLocale } from '@bip-design-systems/angular/core';
import { BipTooltip } from '@bip-design-systems/angular/tooltip';
import { BIP_SIDEBAR_CONTEXT } from './sidebar-context';
import { navigateSidebarItems } from './sidebar-navigation';

/**
 * `defaultOpen` es puramente no-controlado (como la referencia React: no hay `open`/
 * `onOpenChange`) — se lee una sola vez al construir. Colapsado: solo el ícono envuelto en
 * `[bipTooltip]`, sin lista visible en absoluto (no flyout) — igual que React. Se auto-cierra
 * cuando el sidebar colapsa.
 */
@Component({
  selector: 'bip-sidebar-submenu',
  imports: [BipTooltip],
  templateUrl: './sidebar-submenu.component.html',
  styleUrl: './sidebar-submenu.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'bip-sidebar-submenu' },
})
export class BipSidebarSubMenu {
  protected readonly locale = injectBipLocale();
  private readonly elementRef = inject(ElementRef<HTMLElement>);
  private readonly document = inject(DOCUMENT);

  protected readonly context = (() => {
    const ctx = inject(BIP_SIDEBAR_CONTEXT, { optional: true });
    if (!ctx) {
      throw new Error('<bip-sidebar-submenu> debe usarse dentro de <bip-sidebar>');
    }
    return ctx;
  })();

  readonly label = input.required<string>();
  readonly defaultOpen = input(false);
  readonly badge = input<number | string | undefined>(undefined);

  /**
   * Abierto/cerrado. `defaultOpen` se lee una sola vez (untracked) al calcular el valor inicial,
   * ya con los inputs aplicados; al colapsar el sidebar se cierra, y al expandirse conserva el
   * estado previo. Sigue siendo escribible (`toggle`, Escape).
   */
  protected readonly isOpen = linkedSignal<boolean, boolean>({
    source: () => this.context.isCollapsed(),
    computation: (collapsed, previous) =>
      collapsed ? false : (previous?.value ?? untracked(() => this.defaultOpen())),
  });
  protected readonly subMenuId = inject(BipIdGenerator).next('bip-sidebar-submenu');

  constructor() {
    // Escape cierra el submenú y devuelve el foco a su trigger sin importar qué item interno
    // tenga el foco — por eso es un listener a nivel documento (como el Escape de BipSidebar),
    // no un (keydown) solo en el propio botón trigger.
    effect((onCleanup) => {
      if (!this.isOpen() || this.context.isCollapsed()) return;
      const onKeydown = (event: KeyboardEvent): void => {
        if (event.key !== 'Escape') return;
        this.isOpen.set(false);
        const trigger: HTMLElement | null =
          this.elementRef.nativeElement.querySelector('[data-sidebar-item]');
        trigger?.focus();
      };
      this.document.addEventListener('keydown', onKeydown);
      onCleanup(() => this.document.removeEventListener('keydown', onKeydown));
    });
  }

  protected toggle(): void {
    this.isOpen.update((value) => !value);
  }

  protected onTriggerKeydown(event: KeyboardEvent): void {
    navigateSidebarItems(event, this.context.sidebarId, this.document);
  }
}
