import { render, waitFor } from '@testing-library/angular';
import { describe, expect, it } from 'vitest';
import { BipToastRegion } from './toast-region.component';
import { BipToast } from './toast.service';

/** `heights` y `onHeightChange` son internos: se leen/ejercitan por cast, solo en este spec. */
interface RegionInternals {
  heights: () => Record<number, number>;
  onHeightChange: (id: number, height: number) => void;
}

describe('BipToastRegion — mapa de alturas', () => {
  it('ignora la altura de un id que ya no está en items()', async () => {
    const { fixture } = await render(BipToastRegion);
    const region = fixture.componentInstance as unknown as RegionInternals;

    region.onHeightChange(999, 50);
    expect(region.heights()).toEqual({});
  });

  it('conserva la altura de un toast activo y la poda cuando el toast se elimina', async () => {
    const { fixture } = await render(BipToastRegion);
    const region = fixture.componentInstance as unknown as RegionInternals;
    const toast = fixture.debugElement.injector.get(BipToast);

    const id = toast.show({ message: 'Hola', duration: 0 });
    region.onHeightChange(id, 64);
    expect(region.heights()).toEqual({ [id]: 64 });

    toast.dismiss(id);
    await waitFor(() => expect(toast.items()).toHaveLength(0), { timeout: 2000 });
    expect(region.heights()).toEqual({});
  });
});
