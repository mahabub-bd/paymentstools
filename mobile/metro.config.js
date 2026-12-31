const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, '..');
const sharedSrcRoot = path.resolve(workspaceRoot, 'src');

const config = getDefaultConfig(projectRoot);

// Watch only shared ../src so Metro never double-crawls ../mobile/node_modules or root node_modules
config.watchFolders = [sharedSrcRoot];

// Always resolve packages from mobile/node_modules first (avoid React version conflicts with root web app)
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
];

// Support pnpm symlink/junction node_modules cleanly
config.resolver.unstable_enableSymlinks = true;

// Exclude root web node_modules, dist, and Android build outputs from Metro resolution
config.resolver.blockList = [
  new RegExp(`^${path.resolve(workspaceRoot, 'node_modules').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[/\\\\].*$`),
  new RegExp(`^${path.resolve(workspaceRoot, 'dist').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[/\\\\].*$`),
  new RegExp(`^${path.resolve(projectRoot, 'android', 'app', 'build').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[/\\\\].*$`),
  new RegExp(`^${path.resolve(projectRoot, 'android', 'app', '.cxx').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[/\\\\].*$`),
];

module.exports = config;
