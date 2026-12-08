import { lazy, Suspense, useEffect } from "react";
import { audioManager } from "../audio/AudioManager";
import { story } from "../data/story";
import { useStoryStore } from "../store/storyStore";
import { FeedbackModal } from "./FeedbackModal";
import { StoryPanel } from "./StoryPanel";

const StoryCanvas = lazy(() => import("./scene/StoryCanvas").then((module) => ({ default: module.StoryCanvas })));

export function Book() {
  const currentSceneId = useStoryStore((state) => state.currentSceneId);
  const weather = useStoryStore((state) => state.weather);
  const hasOpened = useStoryStore((state) => state.hasOpened);
  const muted = useStoryStore((state) => state.muted);
  const openBook = useStoryStore((state) => state.openBook);
  const toggleMuted = useStoryStore((state) => state.toggleMuted);
  const scene = story.scenes[currentSceneId];

  useEffect(() => audioManager.setMuted(muted), [muted]);

  const handleOpen = async () => {
    await audioManager.unlock();
    audioManager.playSfx("sfx_page");
    audioManager.playBgm();
    openBook();
  };

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand"><span>✦</span>DOROTHY'S WEATHER ADVENTURE</div>
        <button type="button" className="sound-toggle" onClick={toggleMuted}>{muted ? "🔇 소리 꺼짐" : "🔊 소리 켜짐"}</button>
      </header>
      <div className="book-stage">
        <div className={`book ${hasOpened ? "is-open" : ""}`}>
          <section className="book-page art-page" aria-label="3D 팝업 장면">
            <div className="scene-caption">{scene.caption}</div>
            <Suspense fallback={<div className="scene-fallback" role="status">3D 장면을 준비하고 있습니다.</div>}>
              <StoryCanvas scene={scene} weather={weather} />
            </Suspense>
          </section>
          <StoryPanel key={scene.id} scene={scene} />
          <div className="spine" aria-hidden="true" />
          <div className="page-stack" aria-hidden="true" />
          <button className="cover" type="button" onClick={handleOpen} aria-label="책을 열어 모험 시작하기">
            <span className="cover-kicker">THE WONDERFUL WORLD OF OZ</span>
            <span className="cover-emblem" aria-hidden="true">🌪️</span>
            <strong>The Wizard<br />of Oz</strong>
            <span>Dorothy's Weather Adventure</span>
            <b>책을 눌러 펼치기 · OPEN THE BOOK</b>
          </button>
        </div>
      </div>
      <FeedbackModal />
    </main>
  );
}
