import { useLoaderData } from 'react-router-dom';
import ArticlesList from "../ArticlesList";
import articles from "../article-content";
import { useArticleStats } from '../articleStats';

export default function ArticlesListPage() {
  const { statsPromise } = useLoaderData();
  const stats = useArticleStats(statsPromise);

  return (
    <>
    <title>Articles | Blogify</title>
    <h1>Articles</h1>
    <ArticlesList articles={articles} stats={stats} Heading='h2' />
    </>
  );
}
