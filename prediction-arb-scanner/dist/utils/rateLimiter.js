import chalk from 'chalk';
export function delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}
export async function fetchWithRetry(url, init = {}, opts) {
    let attempt = 0;
    let delayMs = opts.initialDelayMs;
    let lastError;
    while (attempt <= opts.maxRetries) {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), opts.timeoutMs);
        try {
            const response = await fetch(url, { ...init, signal: controller.signal });
            clearTimeout(timeout);
            if (response.ok)
                return response;
            if (response.status >= 400 && response.status < 500 && response.status !== 429) {
                throw new Error(`Non-retriable client error ${response.status} for ${url}`);
            }
            if (attempt === opts.maxRetries) {
                throw new Error(`Max retries reached (${response.status}) for ${url}`);
            }
            const retryAfterHeader = response.headers.get('retry-after');
            const retryAfterMs = retryAfterHeader ? Number(retryAfterHeader) * 1000 : null;
            const waitMs = response.status === 429 && retryAfterMs && Number.isFinite(retryAfterMs)
                ? retryAfterMs
                : delayMs;
            console.warn(chalk.yellow(`[retry] ${url} -> ${response.status}; waiting ${waitMs}ms`));
            await delay(waitMs);
            delayMs *= 2;
            attempt += 1;
        }
        catch (error) {
            clearTimeout(timeout);
            lastError = error;
            if (attempt === opts.maxRetries)
                break;
            console.warn(chalk.yellow(`[retry] ${url} -> ${error.message}; waiting ${delayMs}ms`));
            await delay(delayMs);
            delayMs *= 2;
            attempt += 1;
        }
    }
    throw lastError instanceof Error ? lastError : new Error(`Request failed for ${url}`);
}
