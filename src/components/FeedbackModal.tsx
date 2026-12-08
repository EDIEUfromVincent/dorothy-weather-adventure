import { useEffect } from "react";
import { audioManager } from "../audio/AudioManager";
import { story } from "../data/story";
import { useStoryStore } from "../store/storyStore";

export function FeedbackModal() {
  const feedbackId = useStoryStore((state) => state.feedbackId);
  const dismiss = useStoryStore((state) => state.dismissFeedback);
  const feedback = feedbackId ? story.feedback[feedbackId] : null;

  useEffect(() => {
    if (!feedback) return;
    void audioManager.playVoice(feedback.audioKey, `${feedback.title} ${feedback.message}`);
  }, [feedback]);

  if (!feedback) return null;
  return (
    <div className="feedback-backdrop" role="presentation">
      <section className="feedback-card" role="dialog" aria-modal="true" aria-labelledby="feedback-title">
        <span className="feedback-emoji" aria-hidden="true">{feedback.emoji}</span>
        <h2 id="feedback-title">{feedback.title}</h2>
        <p>{feedback.message}</p>
        <button type="button" onClick={dismiss}>⏳ Try Again · 다시 해보기</button>
      </section>
    </div>
  );
}
