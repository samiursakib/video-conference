import { useEffect, useState } from "react";
import { io } from "socket.io-client";
import { createCalls } from "./calls";

const url = new URL(
  process.env.REACT_APP_SERVER_URL ||
    (process.env.NODE_ENV === "development"
      ? "http://localhost:8080"
      : window.location.origin),
);

export function useConference() {
  const [connection, setConnection] = useState("Connecting…");
  const [socket, setSocket] = useState(null);
  const [users, setUsers] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [roomCalls, setRoomCalls] = useState([]);
  const [roomCounts, setRoomCounts] = useState({});
  const [joinedRooms, setJoinedRooms] = useState([]);
  const [conferenceId, setConferenceId] = useState("");
  const [unread, setUnread] = useState({});
  const [conversations, setConversations] = useState({});
  const [call, setCall] = useState({ status: "" });
  const [controller, setController] = useState(null);
  useEffect(() => {
    const s = io(url.origin);
    s.avatarUrl =
      "images/avatar" + (1 + Math.floor(Math.random() * 5)) + ".png";
    const calls = createCalls(s, url, setCall, setConferenceId);
    setController(calls);
    setSocket(s);
    s.on("connect_error", () => setConnection("Offline"));
    s.on("connect", () => {
      setConnection("Online");
      if (s.username) s.emit("changeData", s.username);
    });
    s.on("registered", data => {
      s.username = data.username;
    });
    s.on("directory", (people, list, activeCalls = [], counts = {}) => {
      setUsers(people);
      setRooms(list);
      setRoomCalls(activeCalls);
      setRoomCounts(counts);
    });
    s.on("receiveMessage", (message, sender, to) => {
      const privateMessage = to === s.id;
      const key = privateMessage ? sender : to;
      if (privateMessage) {
        setUnread(prev => ({ ...prev, [sender]: (prev[sender] || 0) + 1 }));
      }
      setConversations((prev) => ({
        ...prev,
        [key]: [
          ...(Object.hasOwn(prev, key) ? prev[key] : []),
          { sender, message },
        ],
      }));
    });
    s.on("disconnect", () => {
      setConnection("Offline");
      setRooms([]);
      setRoomCalls([]);
      setRoomCounts({});
      setUsers([]);
      setJoinedRooms([]);
      setConferenceId("");
    });
    const close = () => {
      calls.end();
      s.disconnect();
    };
    const restore = (e) => {
      if (e.persisted) s.connect();
    };
    window.addEventListener("pagehide", close);
    window.addEventListener("pageshow", restore);
    return () => {
      window.removeEventListener("pagehide", close);
      window.removeEventListener("pageshow", restore);
      close();
      s.removeAllListeners();
    };
  }, []);
  return {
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
  };
}
