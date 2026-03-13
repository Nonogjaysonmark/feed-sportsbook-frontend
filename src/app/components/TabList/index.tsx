/** @jsxImportSource preact */
import { FunctionComponent } from "preact";
import { useLocation } from "wouter-preact";
import { isMobile } from "@/state/isMobile";
import { useTranslate } from "@/shared/i18n/i18n";
import { useRouteParams } from "@/hooks/useRotueParams";
import { BASE_ASSET_PUBLIC_URL } from "@/shared/config/appConfig";
import { isOpenedSidebar } from "@/state/isOpenedSidebar";
import { isOpenedMyBet } from "@/state/betState";
import { showSearchState } from "@/state/showSearchState";

export const TabList: FunctionComponent = () => {
  const [location, setLocation] = useLocation();
  const { t } = useTranslate("navigation");
  const { pageName } = useRouteParams();

  const onClickLinkButton = (e: MouseEvent, path: string) => {
    e.stopPropagation();
    // Check if Control (Windows/Linux) or Cmd (Mac) is pressed
    if (e.ctrlKey || e.metaKey) {
      // Open in new tab with hash-based URL
      const fullUrl = `${window.location.origin}${window.location.pathname}#sportsbook=${path}`;
      window.open(fullUrl, "_blank");
    } else {
      // Normal navigation in same tab
      setLocation(path);
    }
  };

  const tabs = [
    { id: 1, label: t("sport"), key: "pre-match", route: "/" },
    {
      id: 2,
      label: t("live-betting"),
      key: "live",
      route: "event-view/live",
    },
  ];

  const isActive = (key: string) => {
    if (isMobile.value && isOpenedMyBet.value) {
      return key === "my-bets";
    }
    if (isMobile.value && isOpenedSidebar.value) {
      return key === "menu";
    }
    if (location === "/" && key === "pre-match") return true;
    return pageName === key;
  };

  return (
    <nav className="relative flex w-full min-h-[64px] py- items-center justify-center gap-10 px-4 bg-[var(--sub-element-secondary-dark)]">
      {/* <img
          className="h-full items-center object-cover"
          src={`${BASE_ASSET_PUBLIC_URL}/logo/stoiximan-logo.png`}
          alt="Logo"
        /> */}
      {/* <span className="px-[54px]"/> */}
      <div className="flex flex-1 items-center gap-8 justify-center">
        {tabs.map((tab) => {
          const active = isActive(tab.key);
          return (
            <div
              key={tab.id}
              onClick={(e) => {
                onClickLinkButton(e, tab.route);
                if (isMobile.value) {
                  isOpenedSidebar.value = false;
                  isOpenedMyBet.value = false;
                }
              }}
              className={`relative h-full text-[12px] text-[#FFFFFF] uppercase font-medium transition-colors cursor-pointer
                ${active ? "font-bold" : ""}
              `}
            >
              {tab.label}
              {active && (
                <div className="absolute -bottom-[24px] left-0 right-0 h-[4px] rounded-t-[2px] bg-[var(--primary-color)]" />
              )}
            </div>
          );
        })}

        {/* </div> */}
        {/* <div className="flex items-center gap-4 justify-end"> */}
        <button
          className={`relative flex md:hidden h-full text-[12px] text-[#FFFFFF] uppercase ${isActive("my-bets") ? "font-bold" : ""} transition-colors cursor-pointer`}
          onClick={(e) => {
            e.stopPropagation();
            if (isMobile.value) {
              isOpenedSidebar.value = false;
              isOpenedMyBet.value = !isOpenedMyBet.value;
            }
          }}
        >
          {/* <img
              src={`${BASE_ASSET_PUBLIC_URL}/stoiximan/icons/column.png`}
              alt="menu"
              className="w-5 min-w-5 object-contain brightness-0 invert cursor-pointer"
            /> */}
          {t("my-bets")}
          {isActive("my-bets") && (
            <div className="absolute -bottom-[24px] left-0 right-0 h-[4px] rounded-t-[2px] bg-[var(--primary-color)]" />
          )}
        </button>
        <button
          className={`relative flex md:hidden h-full text-[12px] text-[#FFFFFF] uppercase ${isActive("menu") ? "font-bold" : ""} transition-colors cursor-pointer`}
          onClick={(e) => {
            e.stopPropagation();
            if (isMobile.value) {
              isOpenedMyBet.value = false;
              isOpenedSidebar.value = !isOpenedSidebar.value;
            }
          }}
        >
          {/* <img
              src={`${BASE_ASSET_PUBLIC_URL}/stoiximan/icons/menu.png`}
              alt="menu"
              className="w-5 min-w-5  object-contain invert cursor-pointer"
            /> */}
          {t("menu")}
          {isActive("menu") && (
            <div className="absolute -bottom-[24px] left-0 right-0 h-[4px] rounded-t-[2px] bg-[var(--primary-color)]" />
          )}
        </button>
      </div>
      <button
        className={`relative flex items-center justify-end h-full pr-4 text-[12px] text-[#FFFFFF] uppercase ${isActive("search") ? "font-bold" : ""} transition-colors cursor-pointer`}
        onClick={() => (showSearchState.value = !showSearchState.value)}
      >
        {/* <sl-icon
          name="chevron-down"
          className="w-4 h-4 opacity-60 chevron-down-icon ml-1 transition-transform duration-200 ease-out group-open/e:rotate-180"
        /> */}
        <sl-icon
          name="search"
          className="min-w-5 search-icon min-h-5 w-5 h-5"
          style={{ color: "#FFFFFF" }}
        />
        {/* <img
            src={`${BASE_ASSET_PUBLIC_URL}/stoiximan/icons/menu.png`}
            alt="search"
            className="w-5 min-w-5 object-contain brightness-0 invert cursor-pointer"
          /> */}
      </button>
    </nav>
  );
};
