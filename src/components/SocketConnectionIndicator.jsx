import { LuUnplug } from "react-icons/lu";
import { PiPlugsConnectedFill } from "react-icons/pi";

const SocketConnectionIndicator = ({ connected }) => {
  return (
    <div>
      <span>
        Socket:{" "}
        <strong
          style={{
            color: connected ? "lightgreen" : "salmon",
          }}
        >
          {connected ? (
            <>
              <PiPlugsConnectedFill /> Connected
            </>
          ) : (
            <>
              Disconnected <LuUnplug />
            </>
          )}
        </strong>
      </span>
    </div>
  );
};

export default SocketConnectionIndicator;
