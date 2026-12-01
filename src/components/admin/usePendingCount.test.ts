import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { usePendingCount } from './usePendingCount';

const h = vi.hoisted(() => ({
  repo: {
    adminSubscriptionsOverview: vi.fn(),
    adminPendingNutritionists: vi.fn(),
  },
}));

vi.mock('../../data', () => ({ repo: h.repo }));

beforeEach(() => {
  vi.clearAllMocks();
});

describe('usePendingCount', () => {
  it('suma las suscripciones pendientes y las solicitudes de nutricionista pendientes', async () => {
    h.repo.adminSubscriptionsOverview.mockResolvedValue({ pending: [{}, {}], active: [{}] });
    h.repo.adminPendingNutritionists.mockResolvedValue([{ id: 'n-1' }]);

    const { result } = renderHook(() => usePendingCount(true));

    await waitFor(() => expect(result.current).toBe(3));
  });

  it('con cero pendientes en ambas listas devuelve 0', async () => {
    h.repo.adminSubscriptionsOverview.mockResolvedValue({ pending: [], active: [] });
    h.repo.adminPendingNutritionists.mockResolvedValue([]);

    const { result } = renderHook(() => usePendingCount(true));

    await waitFor(() => expect(h.repo.adminPendingNutritionists).toHaveBeenCalled());
    await waitFor(() => expect(result.current).toBe(0));
  });

  it('si falla una de las dos consultas devuelve null y no un número engañoso', async () => {
    h.repo.adminSubscriptionsOverview.mockResolvedValue({ pending: [{}], active: [] });
    h.repo.adminPendingNutritionists.mockRejectedValue(new Error('caída'));

    const { result } = renderHook(() => usePendingCount(true));

    await waitFor(() => expect(h.repo.adminPendingNutritionists).toHaveBeenCalled());
    await waitFor(() => expect(result.current).toBeNull());
  });

  it('sin habilitar no consulta nada', () => {
    renderHook(() => usePendingCount(false));

    expect(h.repo.adminSubscriptionsOverview).not.toHaveBeenCalled();
    expect(h.repo.adminPendingNutritionists).not.toHaveBeenCalled();
  });
});
