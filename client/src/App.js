import { useEffect, useState } from "react";
import { useConference } from "./utils/effects";
import { joinActiveCall, joinRoom, leaveRoom } from "./utils/actions";
import PeerVideo from "./components/PeerVideo";
import { MdEdit, MdVideoCall } from "react-icons/md";
import Section from "./components/Section";
import Title from "./components/Title";
import Controls from "./components/Controls";
import ConversationContainer from "./components/ConversationContainer";
import Modal from "./components/Modal";
import UsernameModal from "./components/UsernameModal";
import CallerModal from "./components/CallerModal";
import "./output.css";

export default function App() {
  const {
    socket,
    connection,
    users,
    rooms,
    roomCalls,
    roomCounts,
    joinedRooms,
    setJoinedRooms,
    conferenceId,
    setConferenceId,
    unread,
    setUnread,
    conversations,
    setConversations,
    call,
    controller,
  } = useConference();
  const [chat, setChat] = useState(true);
  const [name, setName] = useState("");
  const [modal, setModal] = useState(true);
  const [named, setNamed] = useState(false);
  const activeUnread = unread[conferenceId];
  useEffect(() => {
    if (chat && conferenceId && activeUnread) {
      setUnread(prev => ({ ...prev, [conferenceId]: 0 }));
    }
  }, [chat, conferenceId, activeUnread, setUnread]);
  if (!socket) return null;
  const label = (id) => users.find((u) => u.id === id)?.username || id;
  function save() {
    socket.username = name.trim() || "Guest";
    setName(socket.username);
    socket.emit("changeData", socket.username);
    setNamed(true);
  }
  const profile = {
    socketUsername: name,
    setSocketUsername: setName,
    setRunSetUsername: save,
  };
  const common = {
    socket,
    setConferenceId,
    socketsData: users,
    joinRoom,
    joinActiveCall,
    roomCalls,
    roomCounts,
    leaveRoom,
    joinedRooms,
    setJoinedRooms,
  };
  const inCall = call.active && !call.incoming;
  const isRoom = rooms.includes(conferenceId);
  const roomHasOthers = !isRoom || (roomCounts[conferenceId] || 0) > 1;
  const canJoinRoomCall = isRoom && roomCalls.includes(conferenceId) && !call.active;
  return (
    <main className={conferenceId ? "app in-conference" : "app"}>
      <Title
        socketId={socket.id}
        connection={connection}
        conference={label(conferenceId)}
        transited={!!conferenceId}
      />
      {!named ? (
        <section className="name-gate"><div className="name-gate-content"><span className="gate-icon"><MdVideoCall /></span><h1>Welcome to the lobby</h1><p>Choose a display name to meet people and join calls.</p><button className="primary gate-name-button" onClick={() => {setName(""); setModal(true);}}>Set your name</button></div></section>
      ) : !conferenceId ? (
        <div className="lobby">
          <div className="lobby-intro">
            <h1>Lobby</h1>
            <button className="identity" onClick={() => {setName(socket.username || "");setModal(true)}}>
              <span className="initial">{(socket.username || "Guest")[0].toUpperCase()}</span>
              <span>{socket.username || "Set your name"}</span>
              <MdEdit aria-hidden="true" />
            </button>
            <p>Open a chat with someone online or create a room for a group call.</p>
          </div>
          {connection === "Offline" && (
            <p className="offline-note" role="status">The server is unavailable. We’ll keep trying to reconnect.</p>
          )}
          <div className="lobby-grid">
            <Section {...common} unread={unread} list={users.map(u => u.id).filter(id => id !== socket.id)} />
            <Section {...common} list={rooms} forRooms />
          </div>
        </div>
      ) : (
        <>
          <div className="workspace">
            <section className="stage">
              <div role="status">
                {(call.target === conferenceId && call.status) ||
                  "Ready to call"}
              </div>
              {!call.tiles?.length && (
                <div className="stage-empty">
                  <MdVideoCall aria-hidden="true" />
                  <h1>{label(conferenceId)}</h1>
                  <p>{canJoinRoomCall ? "A room call is already underway." : isRoom && !roomHasOthers ? "Invite someone to the room before starting a call." : inCall ? "Waiting for participants" : "Select Audio call or Video call to invite participants."}</p>
                  {canJoinRoomCall && <button className="primary stage-join-call" onClick={() => joinActiveCall(socket, conferenceId)}>Join call</button>}
                </div>
              )}
              {!!call.tiles?.length && (
                <div className="tiles" data-count={call.tiles.length}>
                  {call.tiles.map((tile) => (
                    <PeerVideo key={tile.id} {...tile} name={label(tile.id)} />
                  ))}
                </div>
              )}
            </section>
            {chat && (
              <ConversationContainer
                key={conferenceId}
                {...{ socket, conferenceId, conversations, setConversations }}
                socketsData={users}
              />
            )}
          </div>
          <Controls
            chat={chat}
            toggleChat={() => setChat(!chat)}
            back={() => {
              controller.end();
              setConferenceId("");
              setChat(true);
            }}
            active={inCall}
            canStartCall={roomHasOthers && !canJoinRoomCall}
            joinExisting={canJoinRoomCall}
            joinCall={() => joinActiveCall(socket, conferenceId)}
            start={(media) => {
              if (window.innerWidth < 760) setChat(false);
              controller.start(conferenceId, media);
            }}
            end={() => controller.end()}
            toggle={controller.toggle}
            media={call.media}
            local={call.tiles?.find((t) => t.own)}
          />
        </>
      )}
      <Modal isModalOpen={modal} setIsModalOpen={setModal}>
        <UsernameModal {...profile} setIsModalOpen={setModal} />
      </Modal>
      {call.incoming && (
        <CallerModal
          media={call.media}
          name={label(call.host)}
          room={rooms.includes(call.target) ? call.target : null}
          accept={() => {
            setNamed(true);setModal(false);
            if (window.innerWidth < 760) setChat(false);
            controller.accept();
          }}
          reject={() => controller.end("Declined")}
        />
      )}
    </main>
  );
}
