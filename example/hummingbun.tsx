import { hummingbunBuild } from 'hummingbun';
import Template from './template';

await hummingbunBuild(
  {
    title: 'Hummingbun',
    subtitle: 'A modular static site generator',
    description: 'Fast, Modular, Simple static sites with Bun and Preact',
    copyright: '© Hummingbun by andirkh',
    orgName: 'Hummingbun',
    authorAvatar: '',
    authorName: 'Hummingbun',
    authorUrl: 'https://hummingbun.pouffer.com',
    language: 'en',
    googleSiteVerification: '',
    bingSiteVerification: '',
    siteUrl: 'https://hummingbun.pouffer.com',
    contentDir: 'content',
    staticDir: 'static',
    distributionDir: 'dist',
    kinuStylesheetPath: '../node_modules/kinu/dist/index.css',
    stylesheetPath: 'static/main.css',
    menu: [{ name: 'Home', url: '/' }],
    pageSize: 2,
    islandEntrypoints: ['islands.tsx'],
  },
  Template,
);
