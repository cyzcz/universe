/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@app/test/test-utils';
import { SendReview } from './SendReview';

describe('SendReview', () => {
    it('formats IEEE-754 decimal XTM amounts accurately on review without underflowing by 0.01', () => {
        render(
            <SendReview
                status="reviewing"
                setStatus={vi.fn()}
                amount={1.13}
                address="f4dest_addr_example"
                feeMicroMinotari={1_250}
                handleClose={vi.fn()}
            />
        );

        expect(screen.getByText('1.13')).toBeInTheDocument();
    });

    it('formats decimal XTM amounts accurately on completed screen without float multiplication drift', () => {
        render(
            <SendReview
                status="completed"
                setStatus={vi.fn()}
                amount={19.99}
                address="f4dest_addr_example"
                handleClose={vi.fn()}
            />
        );

        expect(screen.getByText('19.99 XTM')).toBeInTheDocument();
    });
});
