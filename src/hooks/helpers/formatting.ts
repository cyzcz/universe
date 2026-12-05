export function formatSecondsToMmSs(totalSeconds: number): string {
    const clampedSeconds = !Number.isFinite(totalSeconds) || totalSeconds <= 0 ? 0 : totalSeconds;
    const minutes = Math.floor(clampedSeconds / 60);
    const seconds = Math.floor(clampedSeconds % 60); // Use floor to handle potential floating point inputs gracefully

    const formattedMinutes = String(minutes).padStart(2, '0');
    const formattedSeconds = String(seconds).padStart(2, '0');

    return `${formattedMinutes}:${formattedSeconds}`;
}
