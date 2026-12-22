import type { TemplateConfig } from 'hummingbun';
import type { ExampleSiteConfig } from '../site.config';
import NotFoundPage from './NotFoundPage';
import PostList from './PostList';
import PostPage from './PostPage';
import TaxonomyIndex from './TaxonomyIndex';

const Template: TemplateConfig<ExampleSiteConfig> = {
  PostTemplate: PostPage,
  PostListTemplate: PostList,
  TaxonomyTemplate: TaxonomyIndex,
  NotFoundTemplate: NotFoundPage,
};

export default Template;
