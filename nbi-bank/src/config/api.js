const normalizeBaseUrl = (value, variableName) => {
    if (!value) {
        throw new Error(`Missing required environment variable: ${variableName}`);
    }

    return value.replace(/\/+$/, "");
};

export const API_BASE_URL = normalizeBaseUrl(
    import.meta.env.VITE_API_BASE_URL,
    "VITE_API_BASE_URL"
);
export const NEWS_API_BASE_URL = normalizeBaseUrl(
    import.meta.env.VITE_NEWS_API_BASE_URL,
    "VITE_NEWS_API_BASE_URL"
);
export const CURRENCY_API_BASE_URL = normalizeBaseUrl(
    import.meta.env.VITE_CURRENCY_API_BASE_URL,
    "VITE_CURRENCY_API_BASE_URL"
);
export const MARKET_DATA_API_BASE_URL = normalizeBaseUrl(
    import.meta.env.VITE_MARKET_DATA_API_BASE_URL,
    "VITE_MARKET_DATA_API_BASE_URL"
);
export const ICON_API_BASE_URL = normalizeBaseUrl(
    import.meta.env.VITE_ICON_API_BASE_URL,
    "VITE_ICON_API_BASE_URL"
);
export const NEWS_API_KEY = import.meta.env.VITE_NEWS_API_KEY || "";

export const apiUrl = (path) =>
    new URL(path.replace(/^\/+/, ""), `${API_BASE_URL}/`).toString();

export const externalApiUrl = (baseUrl, params = {}) => {
    const url = new URL(baseUrl);

    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
            url.searchParams.set(key, value);
        }
    });

    return url.toString();
};

export const iconUrl = (path) =>
    new URL(path, `${ICON_API_BASE_URL}/`).toString();
