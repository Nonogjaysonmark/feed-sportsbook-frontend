import { useRouteParams } from "@/hooks/useRotueParams";
import { accessToken } from "@/state/betState";
import { useEffect, useRef, useState } from "preact/hooks";

export const StateScoreBoard = () => {
  const { sportName, eventId } = useRouteParams();
  const [isAvailable, setIsAvailable] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (iframeRef.current) {
      const element = iframeRef.current.getElementsByClassName(
        "live-statistic-team-info",
      );
      if (element.length > 0) {
        setIsAvailable(true);
      }
    }
  }, [iframeRef.current]);

  return (
    <div className="flex items-center rounded-[16px] justify-center">
      <iframe
        ref={iframeRef}
        src={`https://vl.feedthebet.com/3d-live-animation/${sportName}/en/${eventId}?token=${accessToken.value}`}
        className={`w-full h-auto rounded-[16px] overflow-hidden ${isAvailable ? "min-h-[465px]" : "min-h-[360px]"}`}
      />
    </div>
  );
};
