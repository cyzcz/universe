import { MiningAlgorithm } from '@app/types/events-payloads';
import i18n from 'i18next';
import { TimeParts } from '@app/types/mining/schedule.ts';

export enum FormatPreset {
    PERCENT = 'percent',
    XTM_DECIMALS = 'xtm-decimals',
    XTM_COMPACT = 'xtm-compact',
    XTM_LONG = 'xtm-crypto',
    XTM_LONG_DEC = 'xtm-long',
    DECIMAL_COMPACT = 'decimal-compact',
    COMPACT = 'compact',
}

const removeDecimals = (value: number, decimals: number) => {
    return value / Math.pow(10, decimals);
};

const removeXTMCryptoDecimals = (value: number) => {
    return removeDecimals(value, 6);
};

/**
    ## Workaround for forced rounding up by Intl.NumberFormat
    ** 1234 => 0
    ** 1234567 => 1230000
    ** 123456789 => 123450000
    ** 12345678987654 => 12345678980000
*/
const roundToTwoDecimals = (val: number, decimals = 6) => {
    if (!Number.isFinite(val) || val === 0) return 0;
    if (decimals <= 2) return val;
    const sign = Math.sign(val);
    const abs = Math.abs(val);
    const step = Math.pow(10, decimals - 2);
    const result = sign * (abs - (abs % step));
    return result === 0 ? 0 : result;
};

/**
    ## Workaround for forced rounding up by Intl.NumberFormat
    ** 1234 => 0
    ** 1234567 => 1230000
    ** 123456789 => 123450000
    ** 12345678987654 => 12340000000000
*/
const roundCompactDecimals = (value: number, decimals = 6) => {
    if (!Number.isFinite(value) || value === 0) return 0;
    const sign = Math.sign(value);
    const abs = Math.abs(value);

    if (decimals > 0) {
        if (abs < Math.pow(10, decimals - 2)) return 0;
        if (abs < Math.pow(10, decimals)) return roundToTwoDecimals(value, decimals);
    }

    let unitIndex = 0;
    let formattedValue = abs;
    while (formattedValue >= 1000) {
        formattedValue /= 1000;
        unitIndex++;
    }

    let truncated: number;
    const flooredAbs = Math.floor(abs);
    if (unitIndex === 0) {
        truncated = Math.floor(abs * 100) / 100;
    } else if (unitIndex <= 5 && Number.isSafeInteger(flooredAbs)) {
        const step = Math.pow(10, 3 * unitIndex - 2);
        truncated = flooredAbs - (flooredAbs % step);
    } else {
        formattedValue = Math.floor((formattedValue + 1e-12) * 100) / 100;
        truncated = formattedValue * Math.pow(1000, unitIndex);
    }

    const result = sign * truncated;
    return result === 0 ? 0 : result;
};

const SHARED_FORMAT_OPTIONS: Intl.NumberFormatOptions = {
    maximumFractionDigits: 2,
    notation: 'standard',
    style: 'decimal',
};
const formatValue = (value: number, options: Intl.NumberFormatOptions = {}): string =>
    Intl.NumberFormat(i18n.language, { ...SHARED_FORMAT_OPTIONS, ...options }).format(value);

const formatPercent = (value = 0) => formatValue(value, { style: 'percent' });

const formatXTMDecimals = (value: number) =>
    formatValue(removeXTMCryptoDecimals(value), {
        style: 'decimal',
        minimumFractionDigits: value !== 0 ? 6 : undefined,
        maximumFractionDigits: undefined,
    });

const formatXTMCompact = (value: number) => {
    const strippedValue = removeXTMCryptoDecimals(roundCompactDecimals(value));
    const absStripped = Math.abs(strippedValue);
    const minimumFractionDigits = absStripped > 1 && absStripped % 1 === 0 ? 0 : 2;
    const options: Intl.NumberFormatOptions = {
        minimumFractionDigits,
        notation: 'compact',
    };
    return formatValue(strippedValue, options);
};

const formatXTMLong = (value: number) => formatValue(removeXTMCryptoDecimals(roundToTwoDecimals(value)));

const formatXTMLongDec = (value: number, maxFractionDigits = 4) =>
    formatValue(removeXTMCryptoDecimals(value), {
        maximumFractionDigits: maxFractionDigits,
        minimumFractionDigits: 2,
    });

const formatDecimalCompact = (value: number) => formatValue(value);

export function formatNumber(value: number, preset: FormatPreset): string {
    switch (preset) {
        case FormatPreset.COMPACT:
            if (Math.abs(value) < 10000) {
                return formatDecimalCompact(value);
            }
            return formatValue(roundCompactDecimals(value, 0), {
                notation: 'compact',
            });
        case FormatPreset.PERCENT:
            return formatPercent(value);
        case FormatPreset.XTM_COMPACT:
            if (value / 1_000_000 < 0.01 && value > 0) {
                return `< 0.01`;
            }
            return formatXTMCompact(value);
        case FormatPreset.XTM_LONG:
            return formatXTMLong(value);
        case FormatPreset.XTM_LONG_DEC: {
            return formatXTMLongDec(value);
        }
        case FormatPreset.XTM_DECIMALS:
            return formatXTMDecimals(value);
        case FormatPreset.DECIMAL_COMPACT:
            return formatDecimalCompact(value);
        default:
            console.error('Unknown format preset:', preset);
            return '-';
    }
}

interface Hashrate {
    value: number;
    unit: string;
}

const HASHRATE_BASE_UNITS: Record<MiningAlgorithm, 'G' | 'H'> = {
    [MiningAlgorithm.C29]: 'G',
    [MiningAlgorithm.RandomX]: 'H',
};

const HASHRATE_PREFIXES = ['', 'k', 'M', 'G', 'T', 'P'] as const;

export function formatHashrate(hashrate: number, joinUnit = true, algo = MiningAlgorithm.C29): Hashrate {
    const unit = HASHRATE_BASE_UNITS[algo];
    if (!Number.isFinite(hashrate) || hashrate <= 0) {
        return {
            value: 0,
            unit: `${unit}/s`,
        };
    }
    const fixed = (val: number, dec = 2) => Number(val.toFixed(val >= 100 ? 1 : dec));

    let tier = 0;
    let scaled = hashrate;
    while (tier < HASHRATE_PREFIXES.length - 1) {
        const dec = tier === 0 ? 1 : 2;
        if (scaled < 1000 && fixed(scaled, dec) < 1000) {
            break;
        }
        scaled /= 1000;
        tier++;
    }

    const prefix = HASHRATE_PREFIXES[tier];
    const dec = tier === 0 ? 1 : 2;
    return {
        value: fixed(scaled, dec),
        unit: tier === 0 ? `${unit}/s` : joinUnit ? ` ${prefix}${unit}/s` : prefix,
    };
}

export const formatCountdown = (targetDate: string): string => {
    const now = new Date().getTime();
    const target = new Date(targetDate).getTime();
    const difference = target - now;

    if (difference <= 0) {
        return '0D 0H 0M';
    }

    const days = Math.floor(difference / (1000 * 60 * 60 * 24));
    const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));

    return `${days}D ${hours}H ${minutes}M`;
};

export const fmtTimeUnit = (n: number): string => String(n).padStart(2, '0');
export const fmtTimePartString = (t: TimeParts): string =>
    `${fmtTimeUnit(t.hour)}:${fmtTimeUnit(t.minute)} ${t.timePeriod}`;

/**
 * Format amount with max 3 characters, no decimals if no space available
 */
export function formatAmountWithKM(value: number): string {
    if (!Number.isFinite(value) || value === 0) return '0';

    const sign = value < 0 ? '-' : '';
    const abs = Math.abs(value);

    if (abs < 999.5) {
        if (abs >= 99.95) return `${sign}${Math.round(abs)}`;
        if (abs >= 9.995) return `${sign}${abs.toFixed(1)}`;
        return `${sign}${abs.toFixed(2)}`;
    } else if (abs < 999_500) {
        const kValue = abs / 1000;
        if (kValue >= 9.95) return `${sign}${Math.round(kValue)}k`;
        return `${sign}${kValue.toFixed(1)}k`;
    } else {
        const mValue = abs / 1_000_000;
        if (mValue >= 9.95) return `${sign}${Math.round(mValue)}m`;
        return `${sign}${mValue.toFixed(1)}m`;
    }
}

export { formatDecimalCompact, roundToTwoDecimals, removeDecimals, removeXTMCryptoDecimals, formatValue };
