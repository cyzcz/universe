/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { invoke } from '@tauri-apps/api/core';
import { useValidateTariAddress } from './useValidate';

const mockedInvoke = vi.mocked(invoke);

describe('useValidateTariAddress', () => {
    beforeEach(() => {
        mockedInvoke.mockReset();
    });

    it('captures plain string rejections from verify_address_for_send and validate_minotari_amount', async () => {
        mockedInvoke.mockRejectedValueOnce('Invalid Tari address checksum');
        const { result } = renderHook(() => useValidateTariAddress());

        let valid = true;
        await act(async () => {
            valid = await result.current.validateAddress('bad-address');
        });
        expect(valid).toBe(false);
        expect(result.current.validationErrorMessage).toBe('Invalid Tari address checksum');

        mockedInvoke.mockRejectedValueOnce('[insufficient_funds] Not enough available balance');
        await act(async () => {
            valid = await result.current.validateAmount('999999');
        });
        expect(valid).toBe(false);
        expect(result.current.validationErrorMessage).toBe('[insufficient_funds] Not enough available balance');
    });

    it('clears validationErrorMessage once a subsequent validation succeeds', async () => {
        mockedInvoke.mockRejectedValueOnce(new Error('Address malformed'));
        const { result } = renderHook(() => useValidateTariAddress());

        await act(async () => {
            await result.current.validateAddress('broken');
        });
        expect(result.current.validationErrorMessage).toBe('Address malformed');

        mockedInvoke.mockResolvedValueOnce(undefined);
        let ok = false;
        await act(async () => {
            ok = await result.current.validateAddress('f4valid_tari_address');
        });
        expect(ok).toBe(true);
        expect(result.current.validationErrorMessage).toBeUndefined();
    });

    it('ignores stale out-of-order validation rejections after a newer call succeeds', async () => {
        let rejectFirst!: (reason: unknown) => void;
        mockedInvoke
            .mockImplementationOnce(
                () =>
                    new Promise((_, reject) => {
                        rejectFirst = reject;
                    })
            )
            .mockResolvedValueOnce(undefined);

        const { result } = renderHook(() => useValidateTariAddress());

        let firstPromise!: Promise<boolean>;
        act(() => {
            firstPromise = result.current.validateAddress('partial-addr');
        });

        await act(async () => {
            const secondOk = await result.current.validateAddress('f4valid_tari_address');
            expect(secondOk).toBe(true);
        });

        await act(async () => {
            rejectFirst(new Error('Stale error from earlier keystroke'));
            const firstOk = await firstPromise;
            expect(firstOk).toBe(false);
        });

        expect(result.current.validationErrorMessage).toBeUndefined();
    });
});
