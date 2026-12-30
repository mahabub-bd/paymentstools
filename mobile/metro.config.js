const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, '..');

const config = getDefaultConfig(projectRoot);

// Watch parent workspace so mobile can import shared pure-TS engines from ../src/utils & ../src/data
config.watchFolders = [workspaceRoot];

// Always resolve packages from mobile/node_modules first (avoid React version conflicts with root web app)
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
];

// Exclude root web node_modules and dist from Metro resolution
config.resolver.blockList = [
  new RegExp(`^${path.resolve(workspaceRoot, 'node_modules').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[/\\\\].*$`),
  new RegExp(`^${path.resolve(workspaceRoot, 'dist').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[/\\\\].*$`),
];

module.exports = config;
