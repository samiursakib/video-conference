import { useState } from "react";
import { MdAdd, MdCall, MdGroups, MdPersonOutline } from "react-icons/md";

export default function Section({
  socket, setConferenceId, socketsData, list, forRooms, joinRoom, joinActiveCall, roomCalls = [],
  leaveRoom, joinedRooms, setJoinedRooms, unread,
}) {
  const [room, setRoom] = useState("");
  const name = room.trim();
  const disabled = !socket.connected || !name || joinedRooms.includes(name) ||
    socketsData.some(user => user.id === name);
  const Icon = forRooms ? MdGroups : MdPersonOutline;
  return (
    <section className="directory">
      <h2><Icon aria-hidden="true" /> {forRooms ? "Rooms" : "People"} <span>{list.length}</span></h2>
      {forRooms && (
        <form onSubmit={event => {
          event.preventDefault();
          if (disabled) return;
          joinRoom(socket, name, setJoinedRooms);
          setRoom("");
        }}>
          <input aria-label="Room name" placeholder="New room name" maxLength={80}
            value={room} onChange={event => setRoom(event.target.value)} />
          <button className="primary" disabled={disabled}><MdAdd aria-hidden="true" /> Create room</button>
        </form>
      )}
      {list.length ? (
        <ul>
          {list.map(id => {
            const name = forRooms ? id : socketsData.find(user => user.id === id)?.username || "Guest";
            const count = forRooms ? 0 : unread?.[id] || 0;
            const joined = joinedRooms.includes(id);
            const activeCall = forRooms && roomCalls.includes(id);
            return (
              <li key={id}>
                <span className="initial" aria-hidden="true">{name.slice(0, 1).toUpperCase()}</span>
                <span className="directory-name">{name}</span>
                {count > 0 && (
                  <span className="unread-count" aria-label={count === 1 ? "1 unread message" : `${count} unread messages`}>
                    {count}
                  </span>
                )}
                {activeCall && (
                  <span className="room-call-indicator" role="img" aria-label="Call in progress" title="Call in progress">
                    <MdCall aria-hidden="true" />
                  </span>
                )}
                {forRooms && !joined ? (
                  <button onClick={() => joinRoom(socket, id, setJoinedRooms)}>Join</button>
                ) : (
                  <button aria-label="Enter" onClick={() => setConferenceId(id)}>
                    {forRooms ? "Open room" : "Open chat"}
                  </button>
                )}
                {forRooms && joined && (
                  <button onClick={() => leaveRoom(socket, id, setJoinedRooms)}>Leave</button>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="directory-empty">
          <Icon aria-hidden="true" />
          <strong>{forRooms ? "No rooms available" : "No one else is here"}</strong>
          <p>{forRooms ? "Create a room for a group call." : "Share the lobby link so someone can join you."}</p>
        </div>
      )}
    </section>
  );
}
