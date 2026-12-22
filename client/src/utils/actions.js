export const sendMessage = (socket, msg, to, setMessage, setConversations) => {
  socket.emit("sendMessage", msg, to);
  setMessage("");
  setConversations((prev) => {
    const oldConversation = Object.hasOwn(prev, to) ? prev[to] : [];
    const newConversation = [
      ...oldConversation,
      {
        sender: socket.id,
        message: msg,
        time: new Date().toLocaleString(),
      },
    ];
    return { ...prev, [to]: newConversation };
  });
};

export const joinRoom = (socket, room, setJoinedRooms) => {
  socket.emit("joinRoom", room);
  setJoinedRooms((prev) => [...prev, room]);
};

export const leaveRoom = (socket, room, setJoinedRooms) => {
  socket.emit("leaveRoom", room);
  setJoinedRooms((prev) => prev.filter((r) => room !== r));
};

export const scrollToLastMessage = (elem) => {
  elem.current?.scrollIntoView({ behavior: "smooth" });
};

export const joinActiveCall = (socket, room) => {
  socket.emit("joinActiveCall", room);
};
