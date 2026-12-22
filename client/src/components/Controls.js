import {
  MdArrowBack,
  MdCall,
  MdCallEnd,
  MdChat,
  MdMic,
  MdMicOff,
  MdVideocam,
  MdVideocamOff,
} from "react-icons/md";
export default function Controls({
  chat,
  toggleChat,
  back,
  active,
  start,
  end,
  local,
  toggle,
}) {
  return (
    <nav aria-label="Call controls">
      <button aria-label="Back" title="Back" onClick={back}>
        <MdArrowBack />
      </button>
      {local && (
        <>
          <button
            aria-label="Microphone"
            title="Microphone"
            aria-pressed={local.audio}
            onClick={() => toggle("audio")}
          >
            {local.audio ? <MdMic /> : <MdMicOff />}
          </button>
          <button
            aria-label="Camera"
            title="Camera"
            aria-pressed={local.video}
            onClick={() => toggle("video")}
          >
            {local.video ? <MdVideocam /> : <MdVideocamOff />}
          </button>
        </>
      )}
      <button
        className={active ? "danger" : "primary"}
        onClick={active ? end : start}
      >
        {active ? (
          <>
            <MdCallEnd />
            End
          </>
        ) : (
          <>
            <MdCall />
            Call
          </>
        )}
      </button>
      <button
        aria-label="Chat"
        title="Chat"
        aria-expanded={chat}
        onClick={toggleChat}
      >
        <MdChat />
      </button>
    </nav>
  );
}
