const DEFAULT_STATE = {
    textSize: null,
    lineHeight: null,
    letterSpacing: null,
    highContrast: null,
    darkMode: false,
    grayscale: false,
    warmMode: false,
    dyslexiaFont: false,
    readingGuide: false,
    readingMask: false,
    highlightLinks: false,
    highlightHeadings: false,
    highlightFocus: false,
    bigCursor: false,
    disableAnimations: false,
};

const CLASS_PREFIX = 'erma-a11y';

const FEATURE_CLASSES = {
    textSize: {
        110: `${CLASS_PREFIX}-text-110`,
        120: `${CLASS_PREFIX}-text-120`,
        130: `${CLASS_PREFIX}-text-130`,
    },
    lineHeight: {
        1.5: `${CLASS_PREFIX}-lh-150`,
        1.75: `${CLASS_PREFIX}-lh-175`,
        2: `${CLASS_PREFIX}-lh-200`,
    },
    letterSpacing: {
        slight: `${CLASS_PREFIX}-ls-slight`,
        medium: `${CLASS_PREFIX}-ls-medium`,
        large: `${CLASS_PREFIX}-ls-large`,
    },
    highContrast: {
        dark: `${CLASS_PREFIX}-contrast-dark`,
        light: `${CLASS_PREFIX}-contrast-light`,
    },
    darkMode: `${CLASS_PREFIX}-dark-mode`,
    grayscale: `${CLASS_PREFIX}-grayscale`,
    warmMode: `${CLASS_PREFIX}-warm-mode`,
    dyslexiaFont: `${CLASS_PREFIX}-dyslexia-font`,
    highlightLinks: `${CLASS_PREFIX}-highlight-links`,
    highlightHeadings: `${CLASS_PREFIX}-highlight-headings`,
    highlightFocus: `${CLASS_PREFIX}-highlight-focus`,
    bigCursor: `${CLASS_PREFIX}-big-cursor`,
    disableAnimations: `${CLASS_PREFIX}-reduce-motion`,
};

const ALL_CLASSES = [
    ...Object.values(FEATURE_CLASSES.textSize),
    ...Object.values(FEATURE_CLASSES.lineHeight),
    ...Object.values(FEATURE_CLASSES.letterSpacing),
    ...Object.values(FEATURE_CLASSES.highContrast),
    FEATURE_CLASSES.darkMode,
    FEATURE_CLASSES.grayscale,
    FEATURE_CLASSES.warmMode,
    FEATURE_CLASSES.dyslexiaFont,
    FEATURE_CLASSES.highlightLinks,
    FEATURE_CLASSES.highlightHeadings,
    FEATURE_CLASSES.highlightFocus,
    FEATURE_CLASSES.bigCursor,
    FEATURE_CLASSES.disableAnimations,
];

export function createDefaultState() {
    return { ...DEFAULT_STATE };
}

export function loadState(storageKey) {
    try {
        const stored = window.localStorage.getItem(storageKey);

        if (!stored) {
            return createDefaultState();
        }

        return { ...createDefaultState(), ...JSON.parse(stored) };
    } catch {
        return createDefaultState();
    }
}

export function saveState(storageKey, state) {
    try {
        window.localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
        // Ignore storage errors (private browsing, quota exceeded, etc.)
    }
}

const LEGACY_CLASSES = [
    `${CLASS_PREFIX}-reading-guide`,
    `${CLASS_PREFIX}-reading-mask`,
];

export function applyState(state) {
    const root = document.documentElement;

    [...ALL_CLASSES, ...LEGACY_CLASSES].forEach((className) => {
        root.classList.remove(className);
    });

    Object.entries(FEATURE_CLASSES).forEach(([feature, classNameOrMap]) => {
        const value = state[feature];

        if (typeof classNameOrMap === 'string') {
            if (value) {
                root.classList.add(classNameOrMap);
            }

            return;
        }

        if (value && classNameOrMap[value]) {
            root.classList.add(classNameOrMap[value]);
        }
    });

    if (state.disableAnimations) {
        pauseAutoplayMedia();
    }
}

function pauseAutoplayMedia() {
    document.querySelectorAll('video, audio').forEach((media) => {
        if (!media.paused) {
            media.pause();
        }

        media.removeAttribute('autoplay');
    });
}

export function resetState(storageKey) {
    const state = createDefaultState();
    saveState(storageKey, state);
    applyState(state);

    return state;
}
