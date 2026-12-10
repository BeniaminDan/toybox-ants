export const TAU = Math.PI * 2;

export const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

// The shortest turn from one angle to another, between -π and π.
export function turnTo(from, to) {
    return ((((to - from + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
}

// A random number in a [low, high] range.
export const between = ([low, high], random) => low + random() * (high - low);
