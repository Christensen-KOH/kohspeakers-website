import { useState } from 'react';
import idioms from '../data/data.json';

export default function IdiomCarousel() {
  const [index, setIndex] = useState(0);
  if (idioms.length === 0) return null;
  const item = idioms[index];
  const prev = () => setIndex((i) => (i > 0 ? i - 1 : idioms.length - 1));
  const next = () => setIndex((i) => (i < idioms.length - 1 ? i + 1 : 0));

  return (
    <div className="carousel-container">
      <button className="carousel-btn" aria-label="Previous Idiom" onClick={prev}>
        &#10094;
      </button>
      <div id="idiom-display">
        <div className="learning-card">
          <h3>{item.idiom}</h3>
          <p className="tag">
            <strong>Level:</strong> {item.level}
          </p>
          <p>
            <strong>Meaning:</strong> {item.meaning}
          </p>
          <blockquote>"{item.example}"</blockquote>
          <p className="card-count">
            Card {index + 1} of {idioms.length}
          </p>
        </div>
      </div>
      <button className="carousel-btn" aria-label="Next Idiom" onClick={next}>
        &#10095;
      </button>
    </div>
  );
}
