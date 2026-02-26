import { FunctionComponent } from "preact";
import { stateScoreBoardId } from "@/state/summarySports";

export const StateScoreBoard: FunctionComponent = () => {
  return (
    <div className="relative flex flex-col w-full h-full">
      <iframe
        src={`https://sportradar.softo.io/?score_card_id=${stateScoreBoardId.value}&auth=m26tw4j7aufp0ssakg8my9sxnw7r6cuhebvpp1mfpblqyThHdw`}
        className="w-full md:h-[480px] md:min-h-[480px]"
      />
      {/* <iframe src={`https://vl.feedthebet.com/3d-live-animation/${sportName}/en/${eventId}?token=${accessToken.value}`} className="w-full h-full" /> */}
    </div>
  );
};
