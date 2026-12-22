import { useEffect, useRef } from "react";
import { ImCheckmark } from "react-icons/im";
import Button from "./Button";

const UsernameModal = ({
  socketUsername,
  setSocketUsername,
  setRunSetUsername,
  setIsModalOpen,
}) => {
  const inputRef = useRef(null);
  useEffect(() => {
    inputRef.current.focus();
  }, []);
  return (
    <div>
      <div className="text-center font-bold">Set your username</div>
      <div className="mt-8 flex">
        <input
          ref={inputRef}
          aria-label="Your name"
          maxLength={60}
          style={{ fontSize: "16px", padding: "10px 15px" }}
          className="min-w-0 grow mr-2"
          type="text"
          value={socketUsername}
          onChange={(e) => setSocketUsername(e.target.value)}
        />
        <Button
          label="Save name"
          className="w-10 h-10"
          onClick={() => {
            setRunSetUsername(true);
            setIsModalOpen(false);
          }}
          icon={<ImCheckmark />}
          disabled={!socketUsername}
          circle
        />
      </div>
    </div>
  );
};

export default UsernameModal;
