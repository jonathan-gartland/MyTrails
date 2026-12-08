const { getDefaultConfig } = require('expo/metro-config');
const { withUniwindConfig } = require('uniwind/metro');

const config = getDefaultConfig(__dirname);

// Offline trail tiles built by tiles/build-maine-trails.sh
config.resolver.assetExts.push('pmtiles');

module.exports = withUniwindConfig(config, {
  cssEntryFile: './src/global.css',
});
