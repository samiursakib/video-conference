import { MdVideocam } from "react-icons/md";

export default function Title({ socketId, connection, conference, transited }) {
  return (
    <header className="topbar">
      <div className="brand"><span><MdVideocam aria-hidden="true" /></span> Video conference</div>
      {transited && <strong className="conference-name">{conference}</strong>}
      <div className="connection" data-online={!!socketId} aria-live="polite">
        <span aria-hidden="true" />{socketId ? "Online" : connection}
      </div>
    </header>
  );
}
