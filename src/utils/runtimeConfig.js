function readRuntimeConfig() {
  if (typeof window === "undefined") {
    return {};
  }

  return window.__BRIGHTLEARN_CONFIG__ || {};
}

export function getGeminiApiKey() {
  const runtimeConfig = readRuntimeConfig();
  const runtimeKey = runtimeConfig.GEMINI_API_KEY?.trim();
  if (runtimeKey) {
    return runtimeKey;
  }

  if (typeof __GEMINI_API_KEY__ !== "undefined") {
    return String(__GEMINI_API_KEY__).trim();
  }

  return "";
}
