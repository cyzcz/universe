import i18n from 'i18next';
import { DisplayedTransaction } from '@app/types/app-status';
import { TransactionType } from '../types';
import { useConfigUIStore } from '@app/store';

const EXPLICIT_TIMEZONE_RE = /[zZ]$|[+-]\d{2}:?\d{2}$/;

/**
 * Formats the blockchain timestamp from DisplayedTransaction into a readable format
 * @param timeString - ISO 8601 / RFC 3339 date string (e.g., "2025-05-13T05:25:43" or "2025-05-13T05:25:43+00:00")
 * @returns Formatted date string (e.g., "May 13, 05:25"), or "-" if invalid
 */
export const formatEffectiveDate = (timeString: string): string => {
    const trimmed = timeString?.trim();
    if (!trimmed) return '-';

    const appLanguage = useConfigUIStore.getState().application_language;
    const systemLang = useConfigUIStore.getState().should_always_use_system_language;
    const hasExplicitTimezone = EXPLICIT_TIMEZONE_RE.test(trimmed);
    const timestamp = `${trimmed}${hasExplicitTimezone ? '' : 'Z'}`;
    const date = new Date(timestamp);

    if (Number.isNaN(date.getTime())) {
        return '-';
    }

    const locale = systemLang ? undefined : appLanguage;

    const fmt = new Intl.DateTimeFormat(locale, {
        month: 'short',
        day: '2-digit',
        hour12: false,
        hour: 'numeric',
        minute: 'numeric',
    });

    return fmt.format(date);
};

export const resolveTransactionType = (transaction: DisplayedTransaction): TransactionType => {
    // Check if it's a coinbase (mining) transaction
    if (transaction.source === 'coinbase') {
        return 'mined';
    }
    // Check direction for sent/received
    if (transaction.direction === 'outgoing') {
        return 'sent';
    }
    return 'received';
};

export const resolveTransactionTitle = (transaction: DisplayedTransaction): string => {
    const itemType = resolveTransactionType(transaction);

    if (transaction.bridge_transaction_details) {
        return i18n.t('wallet:details.bridge-title');
    }

    const typeTitle = i18n.t(`common:${itemType}`);

    // For mined transactions, show block number
    if (itemType === 'mined' && transaction.blockchain.block_height) {
        return `${i18n.t('sidebar:block')} #${transaction.blockchain.block_height}`;
    }

    // If there's a non-blank message/memo, return it
    const trimmedMessage = transaction.message?.trim();
    if (trimmedMessage && !trimmedMessage.includes('<No message>')) {
        return trimmedMessage;
    }

    // Default to transaction type
    return typeTitle;
};
