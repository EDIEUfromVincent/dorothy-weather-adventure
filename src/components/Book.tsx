import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { audioManager } from "../audio/AudioManager";
import { story } from "../data/story";
import { useStoryStore } from "../store/storyStore";
import type { SceneId } from "../types/story";
import { FeedbackModal } from "./FeedbackModal";
import { FxLayer } from "./FxLayer";
import { StoryPanel } from "./StoryPanel";

const StoryCanvas = lazy(() => import("./scene/StoryCanvas").then((module) => ({ default: module.StoryCanvas })));

const FLIP_MS = 1100;
const ART_SWAP_MS = 560;
const COVER_MS = 1500;

interface FlipState {
  from: SceneId;
  key: number;
}

export function Book() {
  const currentSceneId = useStoryStore((state) => state.currentSceneId);
  const storeWeather = useStoryStore((state) => state.weather);
  const previewWeather = useStoryStore((state) => state.previewWeather);
  const storm = useStoryStore((state) => state.storm);
  const hasOpened = useStoryStore((state) => state.hasOpened);
  const muted = useStoryStore((state) => state.muted);
  const openBook = useStoryStore((state) => state.openBook);
  const toggleMuted = useStoryStore((state) => state.toggleMuted);
  const spotlight = useStoryStore((state) => state.spotlight);
  const setSpotlight = useStoryStore((state) => state.setSpotlight);
  const pageNumber = useStoryStore((state) => state.history.length) * 2;

  // The left page lags behind the store until the turning leaf covers it.
  const [artSceneId, setArtSceneId] = useState<SceneId>(currentSceneId);
  const [flip, setFlip] = useState<FlipState | null>(null);
  const [popReady, setPopReady] = useState(false);
  const [coverGone, setCoverGone] = useState(false);
  const shownScene = useRef<SceneId>(currentSceneId);

  const weather = previewWeather ?? storeWeather;
  const artScene = story.scenes[artSceneId];
  const panelScene = story.scenes[currentSceneId];

  useEffect(() => audioManager.setMuted(muted), [muted]);
  useEffect(() => { audioManager.setWeather(!hasOpened ? "none" : storm ? "storm" : weather); }, [weather, storm, hasOpened]);

  // Page turn whenever the story moves to another scene.
  useEffect(() => {
    const from = shownScene.current;
    if (from === currentSceneId) return;
    shownScene.current = currentSceneId;
    setFlip({ from, key: Date.now() });
    audioManager.play("page");
    // Old cut-outs stay standing until the turning leaf hides them, then the new ones pop up on landing.
    const swap = window.setTimeout(() => { setPopReady(false); setArtSceneId(currentSceneId); }, ART_SWAP_MS);
    const land = window.setTimeout(() => { setFlip(null); setPopReady(true); }, FLIP_MS);
    return () => { window.clearTimeout(swap); window.clearTimeout(land); };
  }, [currentSceneId]);

  // Word bubbles fade away on their own, and never outlive their page.
  useEffect(() => {
    if (!spotlight) return;
    const timer = window.setTimeout(() => setSpotlight(null), 2600);
    return () => window.clearTimeout(timer);
  }, [spotlight, setSpotlight]);
  useEffect(() => { setSpotlight(null); }, [artSceneId, setSpotlight]);

  // Any first gesture unlocks audio (e.g. a reload that resumes mid-story).
  useEffect(() => {
    const unlock = () => { void audioManager.unlock(); };
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  const handleOpen = async () => {
    if (hasOpened) return;
    await audioManager.unlock();
    audioManager.play("cover");
    openBook();
    window.setTimeout(() => { setCoverGone(true); setPopReady(true); }, COVER_MS - 250);
  };

  const stageClass = [
    "book-stage",
    hasOpened ? "is-open" : "is-closed",
    weather === "windy" ? "is-windy" : "",
    storm ? "is-storm" : ""
  ].join(" ");

  return (
    <main className="app-shell">
      <div className="desk-lamp" aria-hidden="true" />
      <header className="topbar">
        <div className="brand"><span>✦</span>DOROTHY'S WEATHER ADVENTURE</div>
        <button type="button" className="sound-toggle" onClick={toggleMuted} aria-pressed={!muted}>
          {muted ? "🔇 소리 꺼짐" : "🔊 소리 켜짐"}
        </button>
      </header>
      <div className={stageClass}>
        <div className="book">
          <div className="book-board" aria-hidden="true" />
          <div className="page-stack page-stack-left" aria-hidden="true" />
          <div className="page-stack page-stack-right" aria-hidden="true" />

          <section className="book-page art-page" aria-label={`그림 페이지: ${artScene.caption}`}>
            <div className="scene-caption">{artScene.caption}</div>
            {hasOpened ? (
              <Suspense fallback={<div className="scene-fallback" role="status">팝업 장면을 펼치는 중…</div>}>
                <StoryCanvas scene={artScene} weather={weather} ready={popReady} />
              </Suspense>
            ) : null}
            {spotlight ? (
              <div key={spotlight.key} className="word-bubble" style={{ left: `${spotlight.x}%`, top: `${spotlight.y}%` }} role="status">
                <b lang="en">{spotlight.en}</b><small>{spotlight.ko}</small>
              </div>
            ) : null}
            {hasOpened && !spotlight ? <div className="tap-hint" aria-hidden="true">✨ 그림을 눌러 단어를 들어 보세요</div> : null}
            <div className="page-number left" aria-hidden="true">{pageNumber - 1}</div>
            <div className="gutter-shadow gutter-left" aria-hidden="true" />
          </section>

          <section className="book-page text-page">
            <StoryPanel key={panelScene.id} scene={panelScene} active={hasOpened && !flip} />
            <div className="page-number right" aria-hidden="true">{pageNumber}</div>
            <div className="gutter-shadow gutter-right" aria-hidden="true" />
            {flip ? <div key={flip.key} className="flip-cast-shadow" aria-hidden="true" /> : null}
          </section>

          {flip ? (
            <div key={flip.key} className="leaf" aria-hidden="true">
              <div className="leaf-face leaf-front">
                <StoryPanel scene={story.scenes[flip.from]} active={false} inert />
                <div className="leaf-shade" />
              </div>
              <div className="leaf-face leaf-back">
                <div className="leaf-back-art"><span>{story.scenes[currentSceneId].chapter}</span></div>
                <div className="leaf-shade" />
              </div>
            </div>
          ) : null}

          <div className="spine" aria-hidden="true" />

          {!coverGone ? (
            <button className="cover" type="button" onClick={handleOpen} aria-label="책을 열어 모험 시작하기">
              <span className="cover-face cover-front">
                <span className="cover-kicker">THE WONDERFUL WORLD OF OZ</span>
                <span className="cover-emblem" aria-hidden="true">
                  <svg viewBox="0 0 120 120" width="110" height="110">
                    <path d="M14 22 Q60 6 106 22 Q90 52 80 74 Q70 96 62 114 Q52 92 46 74 Q34 50 14 22z" fill="none" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" />
                    {[30, 48, 66, 84].map((y, i) => (
                      <path key={y} d={`M${30 + i * 7} ${y} q${30 - i * 7} 8 ${60 - i * 14} 0`} fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
                    ))}
                  </svg>
                </span>
                <strong>The Wizard<br />of Oz</strong>
                <span className="cover-subtitle">Dorothy's Weather Adventure</span>
                <b>{currentSceneId === story.startScene ? "책을 눌러 펼치기 · OPEN THE BOOK" : "이어서 읽기 · CONTINUE"}</b>
              </span>
              <span className="cover-face cover-inside" aria-hidden="true">
                <span>This book belongs to<br /><em>a brave reader</em></span>
              </span>
            </button>
          ) : null}
        </div>
      </div>
      <FeedbackModal />
      <FxLayer />
    </main>
  );
}
