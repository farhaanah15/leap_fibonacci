export const EMPTY_PLAYER = {
  participantId: "",
  age: "",
  gender: "",
  education: "",
  consent: false
};

export function playerIsValid(p) {
  return (
    p.participantId.trim() !== "" &&
    Number(p.age) >= 5 &&
    Number(p.age) <= 120 &&
    p.consent
  );
}

export default function PlayerForm({ player, onChange }) {
  function set(field, value) {
    onChange({ ...player, [field]: value });
  }

  return (
    <div className="player-form">
      <h2>Player Info</h2>

      <input
        placeholder="Name or ID *"
        value={player.participantId}
        onChange={e => set("participantId", e.target.value)}
      />

      <input
        type="number"
        min="5"
        max="120"
        placeholder="Age *"
        value={player.age}
        onChange={e => set("age", e.target.value)}
      />

      <select value={player.gender} onChange={e => set("gender", e.target.value)}>
        <option value="">Gender (optional)</option>
        <option>Female</option>
        <option>Male</option>
        <option>Other</option>
        <option>Prefer not to say</option>
      </select>

      <select value={player.education} onChange={e => set("education", e.target.value)}>
        <option value="">Education / occupation (optional)</option>
        <option>School student</option>
        <option>University student</option>
        <option>Working professional</option>
        <option>Other</option>
      </select>



      <label className="consent-row">
        <input
          type="checkbox"
          checked={player.consent}
          onChange={e => set("consent", e.target.checked)}
        />
        I agree that my game data and the info above can be collected for this study. *
      </label>
    </div>
  );
}
