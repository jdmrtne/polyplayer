// Opening screen: one of your real photos as an instant print, with the name and day count written under it.
export function StartScreen({ name, days, photo, onStart }: { name: string; days: number | null; photo?: string; onStart: () => void }) {
  return (
    <div className="start">
      <div className="start-wrap">
        <figure className="start-print">
          {photo ? <img src={photo} alt="" /> : <div className="start-blank">♥</div>}
          <figcaption>
            Happy monthsary, {name.trim() || "love"}
            {days !== null && <small>{days} {days === 1 ? "day" : "days"} of us</small>}
          </figcaption>
        </figure>
        <button type="button" className="start-btn" onClick={onStart}>Press start</button>
      </div>
    </div>
  );
}
