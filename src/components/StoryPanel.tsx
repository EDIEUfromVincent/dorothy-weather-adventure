import { useCallback, useEffect, useState } from "react";
import { audioManager } from "../audio/AudioManager";
import { story } from "../data/story";
import { useStoryStore } from "../store/storyStore";
import type { Choice, Scene, Weather } from "../types/story";
import { spriteDataUrl } from "../art/sprites";
import { fx } from "./FxLayer";

const DIALOGUE_DELAY_MS = 350;

const O = "#3b2b33";
function WeatherIcon({ weather }: { weather: Weather }) {
  const common = { stroke: O, strokeWidth: 2.4, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  return (
    <svg className={`weather-icon weather-${weather}`} viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
      {weather === "sunny" || weather === "hot" ? (
        <g className="spin-slow">
          {Array.from({ length: 8 }, (_, i) => <line key={i} x1="20" y1="3" x2="20" y2="8" {...common} transform={`rotate(${i * 45} 20 20)`} />)}
          <circle cx="20" cy="20" r="9" fill={weather === "hot" ? "#ff9f43" : "#ffd93d"} {...common} />
        </g>
      ) : null}
      {weather === "windy" ? (
        <g fill="none" {...common} stroke="#3b2b33">
          <path className="gust g1" d="M5 14 h20 a5 5 0 1 0 -5 -5" />
          <path className="gust g2" d="M5 22 h26 a5 5 0 1 1 -5 5" />
          <path className="gust g3" d="M5 30 h12" />
        </g>
      ) : null}
      {weather === "raining" || weather === "snowing" ? (
        <path d="M10 22 a7 7 0 0 1 2 -13.6 a9 9 0 0 1 17 2 a6 6 0 0 1 1 11.6z" fill="#dfe8ef" {...common} />
      ) : null}
      {weather === "raining" ? [12, 20, 28].map((x, i) => <line key={x} className={`drop d${i}`} x1={x} y1="27" x2={x - 2} y2="33" {...common} stroke="#3f8fd1" />) : null}
      {weather === "snowing" ? [12, 20, 28].map((x, i) => <circle key={x} className={`flake d${i}`} cx={x} cy="30" r="2.2" fill="#fff" {...common} strokeWidth={1.4} />) : null}
    </svg>
  );
}

function Dialogue({ scene, words }: { scene: Scene; words: number }) {
  const tokens = scene.dialogue.text.split(/\s+/);
  return (
    <span className="dialogue-text" lang="en">
      {tokens.map((token, i) => (
        <span key={i} className={`word ${i === words ? "is-reading" : ""} ${words >= 0 && i < words ? "was-read" : ""}`}>{token} </span>
      ))}
    </span>
  );
}

function ChoiceButton({ choice, index, disabled, speaking, onChoose }: {
  choice: Choice; index: number; disabled: boolean; speaking: boolean; onChoose: (choice: Choice, origin?: DOMRect) => void;
}) {
  const handleReplay = () => { void audioManager.playVoice(choice.audioKey, choice.label); };
  return (
    <div className={`choice ${speaking ? "is-speaking" : ""}`} style={{ animationDelay: `${0.15 + index * 0.08}s` }}>
      <button className="choice-main" type="button" disabled={disabled} onClick={(event) => onChoose(choice, event.currentTarget.getBoundingClientRect())}>
        <kbd aria-hidden="true">{index + 1}</kbd>
        {choice.weather ? <WeatherIcon weather={choice.weather} /> : null}
        <span>{choice.label}<small>{choice.guide}</small></span>
      </button>
      <button className="choice-speaker" type="button" disabled={disabled} aria-label={`${choice.label} 다시 듣기`} onClick={handleReplay}>🔊</button>
    </div>
  );
}

function AdventureSummary() {
  const path = useStoryStore((state) => state.path);
  const phrases = useStoryStore((state) => state.phrases);
  return (
    <div className="summary">
      {path.length > 0 ? (
        <ol className="adventure-map" aria-label="나의 모험 경로">
          {path.map((stop, index) => <li key={`${stop}-${index}`} style={{ animationDelay: `${index * 0.15}s` }}>{stop}</li>)}
        </ol>
      ) : null}
      {phrases.length > 0 ? (
        <ul className="stamps" aria-label="복습한 영어 표현">
          {phrases.map((phrase, index) => (
            <li key={phrase.text} style={{ animationDelay: `${0.4 + index * 0.12}s`, rotate: `${((index * 37) % 9) - 4}deg` }}>
              <button type="button" onClick={() => { void audioManager.playVoice(`phrase_${index}`, phrase.text); }}>
                <em>{phrase.lesson}</em>{phrase.text}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export function StoryPanel({ scene, active, inert = false }: { scene: Scene; active: boolean; inert?: boolean }) {
  const badges = useStoryStore((state) => state.badges);
  const choose = useStoryStore((state) => state.choose);
  const preview = useStoryStore((state) => state.preview);
  const feedbackOpen = useStoryStore((state) => state.feedbackId !== null);
  const [pendingChoiceId, setPendingChoiceId] = useState<string | null>(null);
  const [wordIndex, setWordIndex] = useState(-1);
  const speakLine = useCallback(() => {
    void audioManager.playVoice(scene.dialogue.audioKey, scene.dialogue.text, { onWord: setWordIndex });
  }, [scene.dialogue.audioKey, scene.dialogue.text]);

  const handleChoice = useCallback(async (choice: Choice, origin?: DOMRect) => {
    if (pendingChoiceId || inert) return;
    setPendingChoiceId(choice.id);
    if (origin && !choice.feedbackId) {
      fx.burst(origin.left + origin.width * 0.3, origin.top + origin.height / 2);
      if (choice.badge && !useStoryStore.getState().badges.includes(choice.badge)) fx.fly(story.badges[choice.badge].emoji, origin);
    }
    preview(choice.id);
    if (choice.target === "oz" && choice.weather === "windy") audioManager.play("gust");
    if (!choice.feedbackId && !choice.restart && choice.badge) audioManager.play("chime");
    await audioManager.playVoice(choice.audioKey, choice.label);
    // Let the chosen weather play out for a moment before the page turns.
    if (choice.weather && !choice.feedbackId) await new Promise((resolve) => window.setTimeout(resolve, 900));
    if (choice.feedbackId) audioManager.play("wrong");
    else if (choice.badge) audioManager.play("correct");
    setPendingChoiceId(null);
    choose(choice.id);
  }, [choose, inert, pendingChoiceId, preview]);

  useEffect(() => {
    if (!active || inert) return;
    const timer = window.setTimeout(
      speakLine,
      DIALOGUE_DELAY_MS
    );
    return () => window.clearTimeout(timer);
  }, [active, inert, speakLine]);

  // Keyboard: 1–3 choose, R replays the line.
  useEffect(() => {
    if (!active || inert) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || feedbackOpen) return;
      const index = Number(event.key) - 1;
      if (index >= 0 && index < scene.choices.length) {
        event.preventDefault();
        const button = document.querySelectorAll(".text-page .choice")[index];
        void handleChoice(scene.choices[index], button?.getBoundingClientRect());
      } else if (event.key.toLowerCase() === "r") {
        speakLine();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, inert, feedbackOpen, handleChoice, scene, speakLine]);

  return (
    <div className={`story-panel ${inert ? "is-inert" : ""}`} aria-live={inert ? undefined : "polite"} aria-hidden={inert || undefined}>
      <div className="chapter">{scene.chapter}</div>
      <h1>{scene.title}</h1>
      <div className="ornament" aria-hidden="true"><span>❦</span></div>
      <div className={`dialogue ${scene.speaker ? "has-speaker" : ""} ${wordIndex >= 0 ? "is-talking" : ""}`}>
        {scene.speaker ? (
          <span className="speaker" aria-hidden="true">
            <img src={spriteDataUrl(scene.speaker.sprite)} alt="" />
            <b>{scene.speaker.name}</b>
          </span>
        ) : null}
        <Dialogue scene={scene} words={inert ? -1 : wordIndex} />
        <button
          className="dialogue-speaker"
          type="button"
          tabIndex={inert ? -1 : 0}
          aria-label="영어 문장 다시 듣기"
          onClick={speakLine}
        >🔊</button>
      </div>
      <p className="guide">{scene.guide}</p>
      {scene.ending ? <AdventureSummary /> : null}
      <div className="choices">
        {scene.choices.map((choice, index) => (
          <ChoiceButton
            key={choice.id}
            choice={choice}
            index={index}
            disabled={inert || pendingChoiceId !== null}
            speaking={pendingChoiceId === choice.id}
            onChoose={handleChoice}
          />
        ))}
      </div>
      <footer className="badges">
        <span>MY MAGIC BADGES · 나의 마법 배지</span>
        <div>
          {badges.length === 0 ? <i className="badge-empty">아직 배지가 없어요</i> : null}
          {badges.map((badgeId) => {
            const badge = story.badges[badgeId];
            return <span className="badge" key={badgeId} title={badge.label}>{badge.emoji}</span>;
          })}
        </div>
      </footer>
    </div>
  );
}
