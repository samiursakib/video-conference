export default function UsernameModal({
  socketUsername, setSocketUsername, setRunSetUsername, setIsModalOpen,
}) {
  return (
    <form onSubmit={event => {
      event.preventDefault();
      setRunSetUsername();
      setIsModalOpen(false);
    }}>
      <h2 id="name-title">What should people call you?</h2>
      <p>Your display name appears in the lobby and on calls.</p>
      <label htmlFor="display-name">Your name</label>
      <input id="display-name" value={socketUsername} maxLength={60}
        onChange={event => setSocketUsername(event.target.value)} />
      <div className="dialog-actions">
        <button type="button" onClick={() => setIsModalOpen(false)}>Cancel</button>
        <button className="primary" disabled={!socketUsername.trim()}>Save</button>
      </div>
    </form>
  );
}
