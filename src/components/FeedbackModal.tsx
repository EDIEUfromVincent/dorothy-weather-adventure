import { useEffect, useRef } from "react";
import { audioManager } from "../audio/AudioManager";
import { story } from "../data/story";
import { useStoryStore } from "../store/storyStore";

const RETRY_LABEL: Record<string, string> = {
  color: "⏳ 마법 시계 돌리기 · Try Again",
  age: "⏳ 마법 시계 돌리기 · Try Again",
  doughnut: "🔍 다시 찾아보기 · Try Again",
  eraser: "🔍 다시 찾아보기 · Try Again",
  who: "🔍 다시 찾아보기 · Try Again",
  fly: "💃 다른 행동 고르기 · Try Again"
};

export function FeedbackModal() {
  const feedbackId = useStoryStore((state) => state.feedbackId);
  const dismiss = useStoryStore((state) => state.dismissFeedback);
  const feedback = feedbackId ? story.feedback[feedbackId] : null;
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!feedback) return;
    button.current?.focus();
    void audioManager.playVoice(feedback.audioKey, `${feedback.title} ${feedback.message}`);
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") dismiss(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [feedback, dismiss]);

  if (!feedback) return null;
  return (
    <div className="feedback-backdrop" role="presentation">
      <section className="feedback-card" role="dialog" aria-modal="true" aria-labelledby="feedback-title">
        <span className="feedback-emoji" aria-hidden="true">{feedback.emoji}</span>
        <h2 id="feedback-title">{feedback.title}</h2>
        <p>{feedback.message}</p>
        <button ref={button} type="button" onClick={() => { audioManager.stopVoice(); dismiss(); }}>
          {RETRY_LABEL[feedback.id] ?? "⏳ Try Again · 다시 해보기"}
        </button>
      </section>
    </div>
  );
}
