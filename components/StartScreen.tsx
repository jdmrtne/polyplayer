// Opening screen: the art is a picture; name, day count and Press Start are live on top of it.
// All positions are in the pixels of card.webp (792 x 1020).
export function StartScreen({ name, days, onStart }: { name: string; days: number | null; onStart: () => void }) {
  const who = (name.trim() || "Love").toUpperCase(), count = days === null ? "" : `${days} ${days === 1 ? "DAY" : "DAYS"}`;
  return (
    <div className="start">
      <div className="start-card">
        <img src="/start/card.webp" alt="" width={792} height={1020} />
        <svg viewBox="0 0 792 1020" role="img" aria-label={`Happy monthsary, ${who}. ${count && `Player 1 and Player 2: ${count}`}`}>
          <text x="105" y="50" fontSize="31" fontWeight="600" fill="#6e1442">Now playing: {count || "our story"}</text>
          <text className="start-name" x="396" y="622" textAnchor="middle" {...(who.length > 5 && { textLength: 320, lengthAdjust: "spacingAndGlyphs" as const })}>{who}</text>
          {days !== null && <text x="438" y="746" textAnchor="middle" fill="#6e1442" fontWeight="700" fontSize="66">{days}<tspan fontSize="40" dx="12">{days === 1 ? "DAY" : "DAYS"}</tspan></text>}
        </svg>
        <button type="button" className="start-btn" aria-label="Press start" onClick={onStart}>
          <img src="/start/button.webp" alt="" width={508} height={130} />
        </button>
      </div>
    </div>
  );
}
