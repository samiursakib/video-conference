import { useEffect, useRef, useState } from "react";
import { BsFillSendFill } from "react-icons/bs";
import { IoMdArrowRoundBack } from "react-icons/io";
import avatarSkeletonMale from "../images/avatar-skeleton-male.png";
import { scrollToLastMessage, sendMessage } from "../utils/actions";
import { cn, findSocket } from "../utils/helper";
import Button from "./Button";
import Message from "./Message";

const ConversationContainer = ({
  conversations,
  conferenceId,
  socketsData,
  socket,
  setConversations,
}) => {
  const [message, setMessage] = useState("");
  const [scrolledHeight, setScrolledHeight] = useState(0);
  const [scrollBottom, setScrollBottom] = useState(true);
  const messageEndRef = useRef(null);
  const conversationContainer = useRef(null);

  function submit() {
    if (message.trim())
      sendMessage(socket, message, conferenceId, setMessage, setConversations);
  }
  const conversation = conversations[conferenceId];
  useEffect(() => {
    scrollToLastMessage(messageEndRef);
  }, [conversation, scrollBottom]);
  const onScroll = () => {
    const value =
      conversationContainer.current?.scrollHeight -
      conversationContainer.current?.clientHeight -
      conversationContainer.current?.scrollTop;
    setScrolledHeight(value);
  };

  return (
    <div
      aria-label="Conversation"
      className="chat flex flex-col border-l border-slate-700"
    >
      <h2 className="chat-title">Chat</h2>
      <div
        className="min-h-0 grow overflow-auto relative"
        ref={conversationContainer}
        onScroll={onScroll}
      >
        {Object.hasOwn(conversations, conferenceId) ? (
          <div className="flex flex-col">
            <ul className="flex flex-col gap-1">
              {conversations[conferenceId].map((m, id) => {
                const foundSocket = findSocket(socketsData, m.sender);
                return (
                  <Message
                    key={id}
                    sender={
                      foundSocket?.username === "username"
                        ? foundSocket?.id
                        : foundSocket?.username
                    }
                    avatar={avatarSkeletonMale}
                    msg={m.message}
                  />
                );
              })}
              <li ref={messageEndRef}></li>
            </ul>
          </div>
        ) : (
          <div className="h-full flex justify-center items-center">
            No message yet
          </div>
        )}
        <Button
          className={cn([
            "-rotate-90 fixed bottom-20 right-24",
            {
              "hidden hover:cursor-pointer": scrolledHeight <= 100,
            },
          ])}
          label="Latest message"
          onClick={() => setScrollBottom((prev) => !prev)}
          icon={<IoMdArrowRoundBack />}
          circle
        />
      </div>
      <div className="px-3 basis-16 flex justify-between items-center space-x-2">
        <input
          className="w-0 grow"
          type="text"
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.nativeEvent.isComposing)
              submit();
          }}
          value={message}
          aria-label="Message"
          placeholder="Write a message"
          onChange={(e) => setMessage(e.target.value)}
        />
        <Button
          className="rotate-45"
          label="Send"
          icon={<BsFillSendFill />}
          onClick={submit}
          disabled={!message.trim()}
          circle
        />
      </div>
    </div>
  );
};

export default ConversationContainer;
