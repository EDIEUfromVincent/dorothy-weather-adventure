import { useEffect, useState } from "react";
import { audioManager } from "../audio/AudioManager";
import { story } from "../data/story";
import { useStoryStore } from "../store/storyStore";
import type { Choice, Scene } from "../types/story";

function ChoiceButton({ choice, disabled, onChoose }: { choice: Choice; disabled: boolean; onChoose: (choice: Choice) => void }) {
  const handleReplay = (event: React.MouseEvent) => {
    event.preventDefault();
    void audioManager.playVoice(choice.audioKey, choice.label);
  };
  return (
    <div className={`choice ${disabled ? "is-speaking" : ""}`}>
      <button className="choice-main" type="button" disabled={disabled} onClick={() => onChoose(choice)}>
        {choice.label}<small>{choice.guide}</small>
      </button>
      <button className="choice-speaker" type="button" disabled={disabled} aria-label={`${choice.label} 다시 듣기`} onClick={handleReplay}>🔊</button>
    </div>
  );
}

function AdventureMap({ path }: { path: string[] }) {
  if (path.length === 0) return null;
  return (
    <ol className="adventure-map" aria-label="나의 모험 경로">
      {path.map((stop, index) => <li key={`${stop}-${index}`}>{stop}</li>)}
    </ol>
  );
}

export function StoryPanel({ scene }: { scene: Scene }) {
  const badges = useStoryStore((state) => state.badges);
  const path = useStoryStore((state) => state.path);
  const hasOpened = useStoryStore((state) => state.hasOpened);
  const choose = useStoryStore((state) => state.choose);
  const [pendingChoiceId, setPendingChoiceId] = useState<string | null>(null);

  const handleChoice = async (choice: Choice) => {
    if (pendingChoiceId) return;
    setPendingChoiceId(choice.id);
    await audioManager.playVoice(choice.audioKey, choice.label);
    audioManager.playSfx(choice.feedbackId ? "sfx_wrong" : "sfx_page");
    setPendingChoiceId(null);
    choose(choice.id);
  };

  useEffect(() => {
    if (!hasOpened) return;
    const timer = window.setTimeout(
      () => { void audioManager.playVoice(scene.dialogue.audioKey, scene.dialogue.text); },
      450
    );
    return () => window.clearTimeout(timer);
  }, [hasOpened, scene.dialogue.audioKey, scene.dialogue.text]);

  return (
    <section className="story-panel" aria-live="polite">
      <div className="chapter">{scene.chapter}</div>
      <h1>{scene.title}</h1>
      <div className="dialogue">
        <span>{scene.dialogue.text}</span>
        <button
          className="dialogue-speaker"
          type="button"
          aria-label="영어 문장 다시 듣기"
          onClick={() => { void audioManager.playVoice(scene.dialogue.audioKey, scene.dialogue.text); }}
        >🔊</button>
      </div>
      <p className="guide">{scene.guide}</p>
      {scene.ending ? <AdventureMap path={path} /> : null}
      <div className="choices">
        {scene.choices.map((choice) => (
          <ChoiceButton key={choice.id} choice={choice} disabled={pendingChoiceId !== null} onChoose={handleChoice} />
        ))}
      </div>
      <footer className="badges">
        <span>MY MAGIC BADGES · 나의 마법 배지</span>
        <div>
          {badges.map((badgeId) => {
            const badge = story.badges[badgeId];
            return <span className="badge" key={badgeId} title={badge.label}>{badge.emoji}</span>;
          })}
        </div>
      </footer>
    </section>
  );
}
