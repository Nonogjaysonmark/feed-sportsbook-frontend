import { useRouteParams } from "@/hooks/useRotueParams";
import { accessToken } from "@/state/betState";
import { useRef } from "preact/hooks";

export const StateScoreBoard = () => {
  const { sportName, eventId } = useRouteParams();
  const iframeRef = useRef<HTMLIFrameElement>(null);

  return (
    <div className="flex items-center rounded-[16px] justify-center">
      <iframe
        ref={iframeRef}
        src={`https://vl.feedthebet.com/3d-live-animation/${sportName}/en/${eventId}?token=${accessToken.value}`}
        className="w-full h-auto rounded-[16px] overflow-hidden min-h-[360px] max-h-[465px]"
      />
    </div>
  );
};
