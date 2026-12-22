import { useState } from "react";
import { IoEnter, IoLogOut } from "react-icons/io5";
import { MdJoinFull, MdLibraryAdd } from "react-icons/md";
import { findSocket } from "../utils/helper";
import Button from "./Button";

const Section = ({
  socket,
  setConferenceId,
  socketsData,
  title,
  list,
  forRooms,
  joinRoom,
  leaveRoom,
  joinedRooms,
  setJoinedRooms,
}) => {
  const [room, setRoom] = useState("");
  const enterConference = (conferenceId) => {
    setConferenceId(conferenceId);
  };
  return (
    <div className="grow">
      <div className="my-5 flex flex-col sm:flex-row items-start sm:justify-between">
        <div className="font-semibold uppercase">{title}</div>
        {forRooms && (
          <div className="w-full sm:w-64 flex items-center gap-2 mt-2 sm:mt-0">
            <input
              className="w-0 grow"
              type="text"
              value={room}
              maxLength={80}
              aria-label="Room name"
              placeholder="New room name"
              onChange={(e) => setRoom(e.target.value)}
            />
            <Button
              label="Create room"
              onClick={() => {
                joinRoom(socket, room.trim(), setJoinedRooms);
                setRoom("");
              }}
              icon={<MdLibraryAdd />}
              disabled={
                !room.trim() ||
                joinedRooms.includes(room.trim()) ||
                socketsData.some((s) => s.id === room.trim())
              }
              circle
            />
          </div>
        )}
      </div>
      {list?.length ? (
        <ul className="py-2 flex flex-col bg-lightblue shadow-md rounded-lg">
          {list.map((item) => (
            <li
              className="flex justify-between items-center pl-4 pr-2 rounded-md transition-all duration"
              key={item}
            >
              <span className="text-md min-w-0">
                {!forRooms ? findSocket(socketsData, item)?.username : item}
              </span>
              {forRooms ? (
                <span>
                  {!joinedRooms?.some((r) => r === item) ? (
                    <Button
                      label="Join"
                      onClick={() => joinRoom(socket, item, setJoinedRooms)}
                      icon={<MdJoinFull />}
                      circle
                    />
                  ) : (
                    <div className="flex space-x-2">
                      <Button
                        label="Enter"
                        onClick={() => enterConference(item)}
                        icon={<IoEnter />}
                        circle
                      />
                      <Button
                        label="Leave"
                        onClick={() => leaveRoom(socket, item, setJoinedRooms)}
                        icon={<IoLogOut />}
                        circle
                      />
                    </div>
                  )}
                </span>
              ) : (
                <span>
                  <Button
                    label="Enter"
                    onClick={() => enterConference(item)}
                    icon={<IoEnter />}
                    disabled={false}
                    circle
                  />
                </span>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <div className="h-28 flex justify-center items-center text-lg bg-lightblue shadow-md rounded-lg">
          No {title.toLowerCase()} available
        </div>
      )}
    </div>
  );
};

export default Section;
