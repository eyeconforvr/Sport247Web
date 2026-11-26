import { useState } from 'react';
import type { FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Send } from 'lucide-react';
import { api } from '../../api/requests';
import { cacheEvent, keys } from '../../api/query';
import { Button, ErrorState } from '../../components/ui';
export function CommentForm({ matchId }: { matchId: number }) {
  const client = useQueryClient();
  const [message, setMessage] = useState('');
  const mutation = useMutation({
    mutationFn: (comment: string) =>
      api.createCommentary(matchId, { message: comment, eventType: 'comment' }),
    onSuccess: (comment) => {
      cacheEvent(comment, client);
      void client.invalidateQueries({ queryKey: keys.events(matchId) });
      setMessage('');
    },
  });
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const comment = message.trim();
    if (comment && !mutation.isPending) mutation.mutate(comment);
  }
  return (
    <form onSubmit={submit} aria-label="Publish a match comment" className="space-y-4">
      <label htmlFor={`comment-${matchId}`}>Your comment</label>
      <textarea
        id={`comment-${matchId}`}
        name="message"
        rows={3}
        required
        maxLength={5000}
        value={message}
        disabled={mutation.isPending}
        placeholder="What’s your take on this match?"
        onChange={(event) => {
          setMessage(event.target.value);
          if (mutation.isSuccess || mutation.isError) mutation.reset();
        }}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted">Comments stay with this match.</p>
        <Button type="submit" disabled={mutation.isPending || !message.trim()}>
          <Send size={14} />
          {mutation.isPending ? 'Publishing…' : 'Publish Comment'}
        </Button>
      </div>
      {mutation.error && (
        <ErrorState title="Could not publish your comment" error={mutation.error} />
      )}
      {mutation.isSuccess && (
        <p role="status" className="text-xs text-green">
          Comment published.
        </p>
      )}
    </form>
  );
}
