import { useViewStore } from './viewStore';

const SPEEDS = [0.5, 1, 2, 4];

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

/** Presentation controls: room caption, play/pause, replay, progress, speed and exit. */
export function TourOverlay() {
  const tour = useViewStore((s) => s.tour);
  const toggle = useViewStore((s) => s.toggleTourPlay);
  const restart = useViewStore((s) => s.restartTour);
  const seek = useViewStore((s) => s.seekTour);
  const setSpeed = useViewStore((s) => s.setTourSpeed);
  const exit = useViewStore((s) => s.requestView);
  const done = tour.duration > 0 && tour.time >= tour.duration - 0.05;
  return (
    <>
      {tour.caption && (
        <div className="tour-caption" role="status" aria-live="polite">
          {tour.caption}
        </div>
      )}
      <div className="tour-bar" role="group" aria-label="Tour controls">
        <button onClick={toggle} aria-label={tour.playing ? 'Pause' : done ? 'Play again' : 'Play'} title="Play or pause (Space)">
          {tour.playing ? '❚❚' : '▶'}
        </button>
        <button onClick={restart} aria-label="Restart tour" title="Start again">
          ⟲
        </button>
        <input
          type="range"
          min={0}
          max={Math.max(1, Math.round(tour.duration * 10))}
          value={Math.round(tour.time * 10)}
          onChange={(e) => seek(Number(e.target.value) / 10)}
          aria-label="Tour position"
        />
        <span className="tour-time">
          {clock(tour.time)} / {clock(tour.duration)}
        </span>
        <select value={tour.speed} onChange={(e) => setSpeed(Number(e.target.value))} aria-label="Tour speed">
          {SPEEDS.map((s) => (
            <option key={s} value={s}>
              {s}×
            </option>
          ))}
        </select>
        <button className="tour-exit" onClick={() => exit('overview')} title="Leave the tour (Esc)">
          Exit tour
        </button>
      </div>
    </>
  );
}
