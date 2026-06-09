const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Allow Metro to bundle .glb and .gltf 3D model files as assets
config.resolver.assetExts.push('glb', 'gltf', 'bin', 'hdr');

module.exports = config;
