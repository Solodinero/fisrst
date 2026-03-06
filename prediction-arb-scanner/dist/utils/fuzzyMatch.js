const SPLIT_RE = /[^a-z0-9]+/gi;
export function tokenize(value) {
    return new Set(value
        .toLowerCase()
        .split(SPLIT_RE)
        .map((token) => token.trim())
        .filter(Boolean));
}
export function jaccardSimilarity(a, b) {
    const setA = tokenize(a);
    const setB = tokenize(b);
    if (!setA.size && !setB.size)
        return 1;
    if (!setA.size || !setB.size)
        return 0;
    let intersection = 0;
    for (const token of setA) {
        if (setB.has(token))
            intersection += 1;
    }
    const union = new Set([...setA, ...setB]).size;
    return union === 0 ? 0 : intersection / union;
}
