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
  const [socket, setSocket] = useState(null);
  const [users, setUsers] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [joinedRooms, setJoinedRooms] = useState([]);
  const [conferenceId, setConferenceId] = useState("");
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
    s.on("connect", () => {
      if (s.username) s.emit("changeData", s.username);
    });
    s.on("directory", (people, list) => {
      setUsers(people);
      setRooms(list);
    });
    s.on("receiveMessage", (message, sender, to) => {
      const key = to === s.id ? sender : to;
      setConversations((prev) => ({
        ...prev,
        [key]: [
          ...(Object.hasOwn(prev, key) ? prev[key] : []),
          { sender, message },
        ],
      }));
    });
    s.on("disconnect", () => {
      setRooms([]);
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
  };
}
