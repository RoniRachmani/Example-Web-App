import { useState } from 'react';
import { MAX_COMMENT_LENGTH, countChars } from './text';
import { apiErrorMessage } from './errorMessages';

export default function AddCommentForm({ onAddComment }) {
  const [commentText, setCommentText] = useState('');
  const [isPosting, setIsPosting] = useState(false);
  const [error, setError] = useState('');
  // Counted like the server does, so emoji aren't counted twice as with maxLength
  const length = countChars(commentText.trim());
  const isTooLong = length > MAX_COMMENT_LENGTH;
  const cannotPost = !length || isTooLong || isPosting;

  async function submit(e) {
    e.preventDefault();
    if (cannotPost) return;
    setIsPosting(true);
    setError('');
    try {
      await onAddComment(commentText);
      setCommentText('');
    } catch (err) {
      // Keep the text, so nothing is lost if they try again
      setError(apiErrorMessage(err, "Your comment couldn't be posted."));
    } finally {
      setIsPosting(false);
    }
  }

  return (
    <form className='comment-form' onSubmit={submit}>
      <h3>Add a comment</h3>
      <label htmlFor='comment-text'>
        Comment
      </label>
      <textarea id='comment-text' rows={4} value={commentText} onChange={e => setCommentText(e.target.value)}
        aria-invalid={isTooLong || undefined} aria-describedby={isTooLong ? 'comment-length' : undefined} />
      {isTooLong && <p id='comment-length' className='field-error'>Comments can be at most {MAX_COMMENT_LENGTH} characters ({length} now).</p>}
      {error && <p role='alert' className='form-error'>{error}</p>}
      {/* aria-disabled keeps focus on the button after posting empties the box */}
      <button type='submit' aria-disabled={cannotPost}>Add comment</button>
    </form>
  )
}
