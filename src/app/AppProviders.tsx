/** @jsxImportSource preact */
import { FunctionComponent } from "preact";
import { I18nContext, I18nStore } from "@/shared/i18n/i18n";
import { RouterView } from "./router/RouterView";
import { ThemeProvider } from "./ThemProvider/ThemeContext";
import { SocketProvider } from "@/context/SocketContext";

interface AppProvidersProps {
  i18n: I18nStore;
  disallowUrlChange?: boolean;
}

export const AppProviders: FunctionComponent<AppProvidersProps> = ({
  i18n,
  disallowUrlChange,
}) => {
  return (
    <I18nContext.Provider value={i18n}>
      <SocketProvider>
        {/* <ThemeProvider> */}
        <RouterView disallowUrlChange={false} />
        {/* </ThemeProvider> */}
      </SocketProvider>
    </I18nContext.Provider>
  );
};
