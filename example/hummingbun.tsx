import { hummingbunBuild } from 'hummingbun';
import Template from './template';
import { plugins } from './plugins';
import { siteConfig } from './site.config';
import { userConfig } from './user.config';

await hummingbunBuild({ ...siteConfig, ...userConfig }, Template, plugins);
