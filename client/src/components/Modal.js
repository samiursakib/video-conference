import { IoClose } from "react-icons/io5";
import Button from "./Button";

const Modal = ({ isModalOpen, setIsModalOpen, children }) => {
  return isModalOpen ? (
    <div className="absolute top-0 left-0 w-full h-full bg-black/90 grid place-items-center">
      <div className="px-8 py-16 bg-blue w-full max-w-96 h-64 shadow rounded relative">
        <Button
          label="Close"
          className="absolute top-3 right-3"
          onClick={() => setIsModalOpen(false)}
          icon={<IoClose />}
          disabled={false}
          circle
        />
        {children}
      </div>
    </div>
  ) : null;
};

export default Modal;
