import { FunctionComponent } from "preact";
import { stateScoreBoardId } from "@/state/summarySports";
import { useRouteParams } from "@/hooks/useRotueParams";
import { accessToken } from "@/state/betState";

export const StateScoreBoard: FunctionComponent = () => {
  const { sportName, eventId } = useRouteParams();
  return (
    <div className="w-full">
      <div className="relative w-full aspect-square">
        {/* <iframe
        src={`https://sportradar.softo.io/?score_card_id=${stateScoreBoardId.value}&auth=m26tw4j7aufp0ssakg8my9sxnw7r6cuhebvpp1mfpblqyThHdw`}
        className="w-full md:h-[480px] md:min-h-[480px]"
      /> */}
        <iframe
          src={`https://vl.feedthebet.com/3d-live-animation/${sportName}/en/${eventId}?token=${accessToken.value}`}
          className="absolute inset-0 w-full h-full"
        />
      </div>
    </div>
  );
};
