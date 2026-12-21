import { useEffect, useRef, useState } from 'react';
import { Link, useParams, useLoaderData, useLocation } from 'react-router-dom';
import axios from 'axios';
import { getAuth } from 'firebase/auth';
import CommentsList from '../CommentsList';
import AddCommentForm from '../AddCommentForm';
import articles from '../article-content';
import useUser from '../useUser';
import { apiErrorMessage } from '../errorMessages';
import { countOf, readingMinutes } from '../articleStats';

async function authHeaders(user) {
  const token = user && await user.getIdToken();
  return token ? { authtoken: token } : {};
}

export default function ArticlePage() {
  const { hash } = useLocation();
  const conversationRef = useRef(null);
  const { name } = useParams();
  const data = useLoaderData();
  const [upvotes, setUpvotes] = useState(data.upvotes);
  const [upvoted, setUpvoted] = useState(data.upvoted);
  const [isUpvoting, setIsUpvoting] = useState(false);
  const [upvoteError, setUpvoteError] = useState('');
  const [comments, setComments] = useState(data.comments);

  const { isLoading, user } = useUser();

  const article = articles.find(a => a.name === name);
  useEffect(() => {
    if (hash === '#comments' && !isLoading) {
      conversationRef.current?.scrollIntoView();
      conversationRef.current?.focus({ preventScroll: true });
    }
  }, [hash, isLoading]);

  // Brings the visitor back to this article once they've logged in
  const logInLink = (anchor = '') => <Link to='/login' state={{ from: '/articles/' + name + anchor }}>Log in</Link>;

  async function onUpvoteClicked() {
    if (upvoted || isUpvoting) return;
    setIsUpvoting(true);
    setUpvoteError('');
    try {
      const response = await axios.post('/api/articles/' + name + '/upvote', null, { headers: await authHeaders(user) });
      setUpvotes(response.data.upvotes);
      setUpvoted(true);
    } catch (e) {
      if (e.response?.status === 403) {
        // Already counted, e.g. from another tab
        setUpvoted(true);
      } else {
        setUpvoteError(apiErrorMessage(e, "Your upvote couldn't be saved."));
      }
    } finally {
      setIsUpvoting(false);
    }
  }

  // Throws if the comment wasn't saved, so the form can keep the text and say so.
  async function onAddComment(text) {
    const response = await axios.post('/api/articles/' + name + '/comments', { text }, { headers: await authHeaders(user) });
    setComments(response.data.comments);
  }

  return (
    <>
    <title>{`${article.title} | Blogify`}</title>
    <h1>{article.title}</h1>
    <p className='article-details'>
      {readingMinutes(article)} min read
      {!data.unavailable && ` · ${countOf(upvotes, 'upvote')}`}
    </p>
    {article.content.map(p => <p key={p}>{p.split(/(`[^`]+`|react\.dev)/g).map((part, index) =>
      // The paragraph is static editorial text; fragments never change order.
      // eslint-disable-next-line @eslint-react/no-array-index-key
      <span key={index}>{part.startsWith('`') ? <code>{part.slice(1, -1)}</code> : part === 'react.dev' ? <a href='https://react.dev/learn'>react.dev</a> : part}</span>
    )}</p>)}
    {/* Asked for once the visitor has read the article, not before */}
    {!data.unavailable && (
      <div className='article-upvote'>
        {user && (
          // aria-disabled, not disabled, so the button keeps keyboard focus once it's pressed
          <button className='button-primary' aria-disabled={upvoted || isUpvoting} onClick={onUpvoteClicked}>
            {upvoted ? 'Upvoted' : 'Upvote'}
          </button>
        )}
        {upvoteError && <p role='alert' className='form-error'>{upvoteError}</p>}
        {!isLoading && !user && <p>{logInLink()} to upvote this article.</p>}
      </div>
    )}
    <p><Link to='/articles'>Back to all articles</Link></p>
    <section id='comments' ref={conversationRef} tabIndex={-1} aria-labelledby='comments-heading'>
    <h2 id='comments-heading'>Comments</h2>
    {data.unavailable ? (
      <p>Upvotes and comments couldn&apos;t be loaded. Try refreshing the page in a minute.</p>
    ) : (
      <>
      {user
        ? <AddCommentForm onAddComment={onAddComment} />
        : <p>{logInLink('#comments')} to add a comment</p>}
      <CommentsList comments={comments} />
      </>
    )}
    </section>
    </>
  );
}

export async function loader({ params }) {
  // Thrown responses are caught by the route's errorElement, which shows NotFoundPage.
  if (!articles.some(a => a.name === params.name)) {
    throw new Response('Not Found', { status: 404 });
  }

  // A signed-in visitor sends their token, so the response says whether they've
  // already upvoted. Wait for Firebase to restore the session first.
  const auth = getAuth();
  await auth.authStateReady();

  // The text is static, so a failed request still shows the article, just without
  // its upvotes and comments, instead of the error page.
  try {
    const response = await axios.get('/api/articles/' + params.name, { headers: await authHeaders(auth.currentUser) });
    const { upvotes, upvoted, comments } = response.data;
    return { upvotes, upvoted, comments };
  } catch {
    return { unavailable: true, upvotes: 0, upvoted: false, comments: [] };
  }
}
