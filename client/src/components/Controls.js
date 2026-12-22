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

export default function Controls({chat,toggleChat,back,active,start,end,local,toggle,media,canStartCall = true,joinExisting = false,joinCall}) {
  return <nav aria-label="Call controls">
    <button aria-label="Back" title="Back" onClick={back}><MdArrowBack /></button>
    {local && <>
      <button aria-label="Microphone" title="Microphone" aria-pressed={local.audio} onClick={()=>toggle("audio")}>{local.audio?<MdMic/>:<MdMicOff/>}</button>
      {media === "video" && <button aria-label="Camera" title="Camera" aria-pressed={local.video} onClick={()=>toggle("video")}>{local.video?<MdVideocam/>:<MdVideocamOff/>}</button>}
    </>}
    {active ? <button className="danger" onClick={end}><MdCallEnd/>End call</button> : joinExisting ? null : <>
      <button className="primary" disabled={!canStartCall} title={!canStartCall ? "Invite someone to the room first" : undefined} onClick={()=>start("audio")}><MdCall/>Audio call</button>
      <button className="primary" disabled={!canStartCall} title={!canStartCall ? "Invite someone to the room first" : undefined} onClick={()=>start("video")}><MdVideocam/>Video call</button>
    </>}
    <button aria-label="Chat" title="Chat" aria-expanded={chat} onClick={toggleChat}><MdChat/></button>
  </nav>;
}
