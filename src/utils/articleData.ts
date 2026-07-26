import { randomUUID } from 'crypto';
import { ArticleData } from '../pages/EditorPage';

/**
 * Builds a unique article payload so tests remain independent and can run in parallel
 * without colliding on duplicate titles/slugs.
 */
export function generateArticleData(): ArticleData {
  const uniqueId = randomUUID().slice(0, 8);

  return {
    title: `QA Automation Article ${uniqueId}`,
    description: `Auto-generated description for regression test ${uniqueId}`,
    body: `Auto-generated body content for regression test ${uniqueId}.`,
  };
}
