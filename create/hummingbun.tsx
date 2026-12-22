import { hummingbunBuild } from 'hummingbun';
import Template from './template';

// The optional third argument is an array of build-time plugins.
await hummingbunBuild(
  {
    title: '$PROJECT_NAME',
    subtitle: 'My beautiful site',
    description: 'A site built with Hummingbun',
    copyright: '© Your Name',
    orgName: 'Your Name',
    authorAvatar: '',
    authorName: 'Your Name',
    authorUrl: 'https://example.com',
    language: 'en',
    googleSiteVerification: '',
    bingSiteVerification: '',
    siteUrl: 'https://example.com',
    contentDir: 'content',
    staticDir: 'static',
    distributionDir: 'dist',
    kinuStylesheetPath: 'node_modules/kinu/dist/index.css',
    stylesheetPath: 'static/main.css',
    menu: [{ name: 'Home', url: '/' }],
    pageSize: 10,
  },
  Template,
);
