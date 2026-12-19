function GameBoard({
  question,
  selectedIndex,
  onAnswer,
  onNext
}) {
  const answered = selectedIndex !== null;

  function getNumberClass(index) {
    if (!answered) {
      return "number-card";
    }

    if (index === question.incorrectIndex) {
      return "number-card correct";
    }

    if (index === selectedIndex) {
      return "number-card incorrect";
    }

    return "number-card";
  }

  return (
    <section className="game-board">
      <h2>Find the incorrect number</h2>

      <p className="description">
        One number violates the Fibonacci pattern.
      </p>

      <div
        className="number-grid"
        style={{
          "--sequence-length":
            question.displayedSequence.length
        }}
      >
        {question.displayedSequence.map(
          (number, index) => (
            <button
              key={`${question.id}-${index}`}
              className={getNumberClass(index)}
              onClick={() => onAnswer(index)}
              disabled={answered}
            >
              {number}
            </button>
          )
        )}
      </div>

      {answered && (
        <div className="feedback">
          {selectedIndex === question.incorrectIndex ? (
            <h3 className="success-text">
              Correct! +{question.points} points
            </h3>
          ) : (
            <h3 className="error-text">
              Incorrect! You lost one life.
            </h3>
          )}

          <p>
            {question.incorrectValue} should be{" "}
            <strong>
              {question.correctValue}
            </strong>.
          </p>

          <button
            className="primary-button"
            onClick={onNext}
          >
            Next Question
          </button>
        </div>
      )}
    </section>
  );
}

export default GameBoard;