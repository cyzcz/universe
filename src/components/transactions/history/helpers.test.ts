import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useConfigUIStore } from '@app/store/useAppConfigStore';

vi.mock('@tauri-apps/api/window', () => ({
    getCurrentWindow: vi.fn(() => ({ listen: vi.fn(), onCloseRequested: vi.fn() })),
}));
import {
    DisplayedTransaction,
    TransactionDirection,
    TransactionDisplayStatus,
    TransactionSource,
} from '@app/types/app-status';
import { formatEffectiveDate, resolveTransactionTitle } from './helpers';

function makeTx(overrides: Partial<DisplayedTransaction> = {}): DisplayedTransaction {
    return {
        id: 1,
        direction: TransactionDirection.Incoming,
        source: TransactionSource.Transfer,
        status: TransactionDisplayStatus.Confirmed,
        amount: 1_000_000,
        message: '',
        blockchain: {
            block_height: 100,
            timestamp: '2025-05-13T05:25:43Z',
            confirmations: 3,
        },
        details: {
            sent_output_hashes: [],
            received_output_hashes: [],
            change_output_hashes: [],
        },
        ...overrides,
    } as DisplayedTransaction;
}

describe('transaction history helpers', () => {
    beforeEach(() => {
        useConfigUIStore.setState({
            application_language: 'en-US',
            should_always_use_system_language: false,
        });
    });

    describe('formatEffectiveDate', () => {
        it('formats RFC 3339 timestamps with explicit UTC or numeric offsets without throwing', () => {
            const expected = formatEffectiveDate('2025-05-13T05:25:43Z');
            expect(formatEffectiveDate('2025-05-13T05:25:43+00:00')).toBe(expected);
            expect(formatEffectiveDate('2025-05-13T07:25:43+02:00')).toBe(expected);
            expect(formatEffectiveDate('2025-05-13T00:25:43-05:00')).toBe(expected);
            expect(formatEffectiveDate('2025-05-13T05:25:43z')).toBe(expected);
        });

        it('returns "-" instead of throwing RangeError on empty or malformed timestamps', () => {
            expect(formatEffectiveDate('')).toBe('-');
            expect(formatEffectiveDate('not-a-timestamp')).toBe('-');
        });
    });

    describe('resolveTransactionTitle', () => {
        it('falls back to transaction type label when message contains only whitespace', () => {
            const tx = makeTx({ message: '   ' });
            expect(resolveTransactionTitle(tx)).toBe('common:received');
        });
    });
});
