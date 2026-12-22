import { useState } from "react";
import { useConference } from "./utils/effects";
import { joinRoom, leaveRoom } from "./utils/actions";
import PeerVideo from "./components/PeerVideo";
import Profile from "./components/Profile";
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
    users,
    rooms,
    joinedRooms,
    setJoinedRooms,
    conferenceId,
    setConferenceId,
    conversations,
    setConversations,
    call,
    controller,
  } = useConference();
  const [chat, setChat] = useState(true);
  const [name, setName] = useState("");
  const [modal, setModal] = useState(true);
  if (!socket) return null;
  const label = (id) => users.find((u) => u.id === id)?.username || id;
  function save() {
    socket.username = name.trim() || "Guest";
    setName(socket.username);
    socket.emit("changeData", socket.username);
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
    leaveRoom,
    joinedRooms,
    setJoinedRooms,
  };
  const inCall = call.active && !call.incoming;
  return (
    <main className="flex flex-col h-dvh">
      <Title
        socketId={socket.id}
        socketUsername={socket.username}
        conference={label(conferenceId)}
        transited={!!conferenceId}
      />
      {!conferenceId ? (
        <section className="p-4 overflow-auto">
          <Profile {...profile} avatarUrl={socket.avatarUrl} />
          <div className="sm:w-3/5 max-w-5xl mx-auto">
            <Section
              {...common}
              title="Users"
              list={users.map((u) => u.id).filter((id) => id !== socket.id)}
            />
            <Section {...common} title="Rooms" list={rooms} forRooms />
          </div>
        </section>
      ) : (
        <>
          <div className="workspace">
            <section className="stage">
              <div role="status">
                {(call.target === conferenceId && call.status) ||
                  "Ready to call"}
              </div>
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
            start={() => {
              if (window.innerWidth < 760) setChat(false);
              controller.start(conferenceId);
            }}
            end={() => controller.end()}
            toggle={controller.toggle}
            local={call.tiles?.find((t) => t.own)}
          />
        </>
      )}
      <Modal isModalOpen={modal} setIsModalOpen={setModal}>
        <UsernameModal {...profile} setIsModalOpen={setModal} />
      </Modal>
      {call.incoming && (
        <CallerModal
          name={label(call.host)}
          room={rooms.includes(call.target) ? call.target : null}
          accept={() => {
            setModal(false);
            if (window.innerWidth < 760) setChat(false);
            controller.accept();
          }}
          reject={() => controller.end("Declined")}
        />
      )}
    </main>
  );
}
