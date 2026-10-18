// O expo-sqlite na web usa WebAssembly e SharedArrayBuffer: o Metro precisa servir .wasm
// e o servidor de desenvolvimento precisa dos headers COOP/COEP.
// O withNativewind compila as classes Tailwind (NativeWind v5) para o React Native.
const { getDefaultConfig } = require('expo/metro-config');
const { withNativewind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

config.resolver.assetExts.push('wasm');

config.server.enhanceMiddleware = (middleware) => (req, res, next) => {
  res.setHeader('Cross-Origin-Embedder-Policy', 'credentialless');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  middleware(req, res, next);
};

module.exports = withNativewind(config, { inlineRem: 16 });
