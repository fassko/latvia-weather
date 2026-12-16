/**
 * Note: When using the Node.JS APIs, the config file
 * doesn't apply. Instead, pass options directly to the APIs.
 *
 * All configuration options: https://remotion.dev/docs/config
 */

import { Config } from "@remotion/cli/config";
import { enableTailwind } from '@remotion/tailwind-v4';

Config.setRspack(true);
Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
Config.overrideWebpackConfig(enableTailwind);

// Rendering frames in parallel tabs makes text rasterise a hair differently per
// tab, which reads as shivering text once the frames are played back in
// sequence. One tab renders slower but perfectly steady.
Config.setConcurrency(1);
// The video is mostly flat colour with sharp text, so give the encoder headroom.
Config.setCrf(16);
