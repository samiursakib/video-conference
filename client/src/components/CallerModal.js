import { useEffect, useRef } from "react";

export default function CallerModal({name,room,media,accept,reject}) {
  const ref=useRef(null);
  useEffect(()=>{ref.current.showModal()},[]);
  const type=media==="audio"?"audio":"video";
  return <dialog ref={ref} onCancel={reject} aria-label={`Incoming ${type} call`}>
    <p className="text-teal-300">Incoming {type} call</p>
    <h2 className="text-2xl font-semibold my-3">{name}</h2>
    <p>{room ? "Group call in " + room : "Private call"}</p>
    <p className="my-4 text-sm text-slate-300">{media==="audio"?"Accept to share your microphone.":"Accept to share your camera and microphone."}</p>
    <div className="flex gap-4 justify-center"><button className="danger" onClick={reject}>Decline</button><button className="primary" onClick={accept}>Accept</button></div>
  </dialog>;
}
