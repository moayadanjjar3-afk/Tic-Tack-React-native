const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Alias for socket.io-client to use browser version
config.resolver.alias = {
  'socket.io-client': 'socket.io-client/dist/socket.io.js',
  'engine.io-client': 'engine.io-client/dist/engine.io.js',
};

// Polyfill for global
config.resolver.extraNodeModules = {
  global: require.resolve('global'),
};

module.exports = config;