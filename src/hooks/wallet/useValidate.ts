import { invoke } from '@tauri-apps/api/core';
import { useCallback, useRef, useState } from 'react';

function extractValidationError(error: unknown): string {
    if (error instanceof Error) return error.message;
    if (typeof error === 'string') return error;
    if (error && typeof error === 'object' && 'message' in error && typeof error.message === 'string') {
        return error.message;
    }
    return String(error);
}

export function useValidateTariAddress() {
    const [validationErrorMessage, setValidationErrorMessage] = useState<string | undefined>();
    const latestRequestIdRef = useRef(0);

    const validateAddress = useCallback(async (address: string) => {
        const requestId = ++latestRequestIdRef.current;
        try {
            await invoke('verify_address_for_send', { address });
            if (latestRequestIdRef.current === requestId) {
                setValidationErrorMessage(undefined);
            }
            return true;
        } catch (e) {
            if (latestRequestIdRef.current === requestId) {
                setValidationErrorMessage(extractValidationError(e));
            }
            return false;
        }
    }, []);

    const validateAmount = useCallback(async (amount: string) => {
        const requestId = ++latestRequestIdRef.current;
        try {
            await invoke('validate_minotari_amount', { amount });
            if (latestRequestIdRef.current === requestId) {
                setValidationErrorMessage(undefined);
            }
            return true;
        } catch (e) {
            if (latestRequestIdRef.current === requestId) {
                setValidationErrorMessage(extractValidationError(e));
            }
            return false;
        }
    }, []);

    return { validateAddress, validateAmount, validationErrorMessage };
}
