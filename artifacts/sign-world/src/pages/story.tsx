import { ArrowLeft } from 'lucide-react';
import { Link, useParams } from 'wouter';
import { StoryPlayer, getStory } from '@/modules/story-lessons';
import NotFound from '@/pages/not-found';

export default function StoryPage() {
  const { id } = useParams<{ id: string }>();
  const story = getStory(id);
  if (!story) return <NotFound />;
  return (
    <main className="sw-shell sw-quiz-page">
      <Link className="sw-nav-link" href="/stories"><ArrowLeft aria-hidden="true" size={14} /> All stories</Link>
      <h1 className="sw-learn-title">{story.emoji} {story.title}</h1>
      <StoryPlayer key={story.id} story={story} />
    </main>
  );
}
