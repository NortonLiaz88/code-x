// const {getDefaultConfig, mergeConfig} = require('@react-native/metro-config');
// const path = require('path');
// const escape = require('escape-string-regexp');
// const exclusionList = require('metro-config/src/defaults/exclusionList');
// const defaultAssetExts =
//   require('metro-config/src/defaults/defaults').assetExts;

// const defaultConfig = getDefaultConfig(__dirname);
// const {assetExts, sourceExts} = defaultConfig.resolver;

// /**
//  * Metro configuration
//  * https://facebook.github.io/metro/docs/configuration
//  *
//  * @type {import('metro-config').MetroConfig}
//  */
// const config = {
//   transformer: {
//     babelTransformerPath: require.resolve('react-native-svg-transformer'),
//     getTransformOptions: async () => ({
//       transform: {
//         experimentalImportSupport: false,
//         inlineRequires: true,
//       },
//     }),
//   },
//   resolver: {
//     assetExts: [
//       assetExts.filter(ext => ext !== 'svg'),
//       // ...defaultAssetExts,
//       // 'bin',
//       // 'mil',
//     ],
//     sourceExts: [...sourceExts, 'svg'],
//   },
// };

// module.exports = mergeConfig(defaultConfig, config);

// const {getDefaultConfig, mergeConfig} = require('@react-native/metro-config');
// const defaultAssetExts =
//   require('metro-config/src/defaults/defaults').assetExts;
// const defaultConfig = getDefaultConfig(__dirname);
// const {assetExts, sourceExts} = defaultConfig.resolver;

// /**
//  * Metro configuration
//  * https://facebook.github.io/metro/docs/configuration
//  *
//  * @type {import('metro-config').MetroConfig}
//  */
// const config = {
//   transformer: {
//     babelTransformerPath: require.resolve('react-native-svg-transformer'),
//   },
//   resolver: {
//     assetExts: [...assetExts.filter(ext => ext !== 'svg'), 'bin', 'mil'],
//     sourceExts: [...sourceExts, 'svg'],
//   },
// };

// module.exports = mergeConfig(defaultConfig, config);

// metro.config.js
const {getDefaultConfig, mergeConfig} = require('@react-native/metro-config');
const {
  wrapWithReanimatedMetroConfig,
} = require('react-native-reanimated/metro-config');

// Configurações padrão e extensões de assets e sources
const defaultConfig = getDefaultConfig(__dirname);
const {assetExts, sourceExts} = defaultConfig.resolver;

/**
 * Metro configuration
 * https://facebook.github.io/metro/docs/configuration
 *
 * @type {import('metro-config').MetroConfig}
 */
const config = {
  transformer: {
    babelTransformerPath: require.resolve('react-native-svg-transformer'),
  },
  resolver: {
    assetExts: [...assetExts.filter(ext => ext !== 'svg'), 'bin', 'mil'],
    sourceExts: [...sourceExts, 'svg'],
    // Metro follows package "exports" since RN 0.79. axios lists its Node
    // build under "default" before "react-native", so without "browser"
    // the bundle picks the Node build and fails on require('url').
    // No "import": it makes @babel/runtime resolve its ESM helpers, and
    // require() of those returns an object ("_interopRequireDefault is not
    // a function").
    unstable_conditionNames: ['require', 'react-native', 'browser'],
  },
};

// Mescla a configuração padrão com as novas configurações e envolve com o Reanimated
module.exports = wrapWithReanimatedMetroConfig(
  mergeConfig(defaultConfig, config),
);
