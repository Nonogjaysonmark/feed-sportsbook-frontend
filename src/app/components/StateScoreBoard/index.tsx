import { useRouteParams } from "@/hooks/useRotueParams";
import { accessToken } from "@/state/betState";

export const StateScoreBoard = () => {
  const { sportName, eventId } = useRouteParams();
  return (
    <div className="flex items-center justify-center">
      <iframe
        src={`https://vl.feedthebet.com/3d-live-animation/${sportName}/en/${eventId}?token=${accessToken.value}`}
        className="w-full h-auto min-h-[465px]"
      />
    </div>
  );
};
