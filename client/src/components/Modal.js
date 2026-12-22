import { useEffect, useRef } from "react";

export default function Modal({ isModalOpen, setIsModalOpen, children }) {
  const dialog = useRef(null);
  useEffect(() => {
    if (isModalOpen) dialog.current.showModal();
    else dialog.current.close();
  }, [isModalOpen]);
  return (
    <dialog ref={dialog} className="name-dialog" aria-labelledby="name-title"
      onCancel={() => setIsModalOpen(false)}>
      {isModalOpen && children}
    </dialog>
  );
}
