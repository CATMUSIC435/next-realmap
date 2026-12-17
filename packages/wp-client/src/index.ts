export * from "./wpFetch";
export * from "./projects";
export {
  fetchNewsCategories,
  fetchNewsPage,
  fetchNewsList,
  fetchNewsBySlug,
  fetchNewsSitemapEntries,
  matchRelatedProjects,
  formatNewsDate,
  processArticleHtml,
  stripHtmlToText,
} from "./news";
export type {
  NewsCategory,
  NewsTag,
  NewsTocItem,
  NewsListItem,
  NewsDetail,
  NewsPageResult,
} from "./news";
