import { useEffect, useRef } from "react";
export default function CallerModal({ name, room, accept, reject }) {
  const ref = useRef(null);
  useEffect(() => {
    ref.current.showModal();
  }, []);
  return (
    <dialog ref={ref} onCancel={reject} aria-label="Incoming call">
      <p className="text-teal-300">Incoming video call</p>
      <h2 className="text-2xl font-semibold my-3">{name}</h2>
      <p>{room ? "Group call in " + room : "Private call"}</p>
      <p className="my-4 text-sm text-slate-300">
        Accept to share your camera and microphone.
      </p>
      <div className="flex gap-4 justify-center">
        <button className="danger" onClick={reject}>
          Reject
        </button>
        <button className="primary" onClick={accept}>
          Accept
        </button>
      </div>
    </dialog>
  );
}
